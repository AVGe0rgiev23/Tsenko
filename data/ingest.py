import argparse
import csv
import io
import json
import re
import shutil
import tempfile
import time
from datetime import date, timedelta
from itertools import chain as chain_lines
from pathlib import Path, PurePosixPath
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from zipfile import ZipFile

import duckdb

from data.database import DATABASE_PATH, DATA_DIR, initialize_database


FIRST_DAY = date(2025, 11, 1)
EURO_START = date(2026, 1, 1)
ARCHIVE_URL = "https://kolkostruva.bg/opendata_files/{day}.zip"
EKATTE_URL = "https://www.nsi.bg/nrnm/ekatte/territorial-units/json"
USER_AGENT = "Tsenko/1.0 (public archive importer)"
HEADER = (
    "Населено място", "Търговски обект", "Наименование на продукта",
    "Код на продукта", "Категория", "Цена на дребно", "Цена в промоция",
)
CHAIN_NAMES = {"130007884": "Billa", "131129282": "Kaufland", "131071587": "Lidl"}
ONE_DAY = timedelta(days=1)


def download(url: str, target: Path) -> None:
    if target.exists():
        return
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=target.parent, suffix=".part", delete=False) as output:
        partial = Path(output.name)
    try:
        request = Request(url, headers={"User-Agent": USER_AGENT})
        with urlopen(request, timeout=60) as response, partial.open("wb") as output:
            shutil.copyfileobj(response, output)
        if target.suffix == ".zip":
            with ZipFile(partial):
                pass
        if not target.exists():
            partial.replace(target)
    finally:
        partial.unlink(missing_ok=True)


def chain_name(filename: str) -> str:
    label, _, company_id = filename.removesuffix(".csv").rpartition("_")
    if not company_id.isdigit():
        label = filename[:-4]
    return CHAIN_NAMES.get(company_id, label.split(" (", 1)[0].strip())


def clean(value: str) -> str:
    return value.strip().strip('"').strip()


def stage_archive(archive_path: Path, stage: Path):
    reports = []
    file_anomalies = []
    with ZipFile(archive_path) as archive, stage.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output)
        for member in archive.infolist():
            if member.is_dir() or not member.filename.lower().endswith(".csv"):
                continue
            filename = PurePosixPath(member.filename).name
            chain = chain_name(filename)
            reports.append((chain, filename))
            with archive.open(member) as binary, io.TextIOWrapper(
                binary, encoding="utf-8-sig", errors="replace", newline=""
            ) as stream:
                first_line = stream.readline()
                reader = csv.reader(chain_lines((first_line,), stream), skipinitialspace=True)
                header = tuple(clean(field) for field in next(reader, []))
                if len(header) != len(set(header)) or not set(HEADER).issubset(header):
                    file_anomalies.append((chain, filename, 1, "Unexpected CSV header"))
                    continue
                if re.search(r'(?:^|,)\s+"', first_line):
                    file_anomalies.append((chain, filename, 1, "Extra whitespace in quoted header; recovered"))
                positions = [header.index(field) for field in HEADER]
                while True:
                    source_row = reader.line_num + 1
                    row = next(reader, None)
                    if row is None:
                        break
                    if not row:
                        continue
                    if len(row) != len(header):
                        file_anomalies.append((chain, filename, source_row, "Unexpected column count"))
                        continue
                    values = [clean(row[position]) for position in positions]
                    writer.writerow((chain, filename, source_row, *values))
    if not reports:
        raise ValueError(f"No CSV files in {archive_path}")
    return reports, file_anomalies


def load_day(connection, day: date, archive: Path) -> None:
    with tempfile.TemporaryDirectory(dir=archive.parent) as temporary:
        stage = Path(temporary) / "rows.csv"
        reports, file_anomalies = stage_archive(archive, stage)
        connection.begin()
        try:
            connection.execute("CREATE TEMP TABLE import_day AS SELECT $1::DATE AS date, $2::BOOLEAN AS converted",
                               [day, day < EURO_START])
            connection.executemany("INSERT INTO reports VALUES (?, ?, ?)",
                                   [(day, *report) for report in set(reports)])
            if file_anomalies:
                connection.executemany(
                    "INSERT INTO anomalies (date, type, chain, source_file, source_row, value) "
                    "VALUES (?, 'broken_header', ?, ?, ?, ?)",
                    [(day, *anomaly) for anomaly in file_anomalies],
                )
            if stage.stat().st_size:
                connection.execute("SET VARIABLE import_path = ?", [str(stage)])
                connection.execute((DATA_DIR / "load_prices.sql").read_text(encoding="utf-8"))
            connection.execute("INSERT INTO loaded_days VALUES (?)", [day])
            refresh_missing_chains(connection, day)
            refresh_missing_chains(connection, day + ONE_DAY)
            connection.execute("DROP TABLE import_day")
            connection.commit()
        except Exception:
            connection.rollback()
            raise


def refresh_missing_chains(connection, day: date) -> None:
    connection.execute("DELETE FROM anomalies WHERE date = ? AND type = 'chain_not_reported'", [day])
    connection.execute(
        """
        INSERT INTO anomalies (date, type, chain, value, source_file)
        SELECT current_day.date, 'chain_not_reported', previous.chain,
               'Present in the preceding day''s archive', current_day.date::VARCHAR || '.zip'
        FROM loaded_days current_day
        JOIN reports previous ON previous.date = current_day.date - 1
        WHERE current_day.date = ? AND NOT EXISTS (
            SELECT 1 FROM reports current_report
            WHERE current_report.date = current_day.date AND current_report.chain = previous.chain
        )
        GROUP BY current_day.date, previous.chain
        """,
        [day],
    )


def load_settlements(connection, path: Path) -> None:
    settlements = json.loads(path.read_text(encoding="utf-8-sig"))
    names = {
        row["ekatte"]: row["name"]
        for row in settlements
        if re.fullmatch(r"[0-9]{5}", row.get("ekatte", "")) and row.get("name")
    }
    connection.execute(
        "INSERT OR REPLACE INTO settlements SELECT unnest(?::VARCHAR[]), unnest(?::VARCHAR[])",
        [list(names), list(names.values())],
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Load daily price archives into DuckDB")
    parser.add_argument("start", type=date.fromisoformat)
    parser.add_argument("end", nargs="?", type=date.fromisoformat)
    parser.add_argument("--raw-dir", type=Path, default=DATA_DIR / "raw")
    parser.add_argument("--database", type=Path, default=DATABASE_PATH)
    parser.add_argument("--local-only", action="store_true")
    args = parser.parse_args()
    end = args.end or args.start
    if not FIRST_DAY <= args.start <= end:
        parser.error(f"Require {FIRST_DAY} <= start <= end")

    args.database.parent.mkdir(parents=True, exist_ok=True)
    with duckdb.connect(str(args.database), config={"threads": 4}) as connection:
        initialize_database(connection)
        ekatte = args.raw_dir / "ekatte.json"
        if not args.local_only:
            download(EKATTE_URL, ekatte)
        if ekatte.exists():
            load_settlements(connection, ekatte)
        loaded = {row[0] for row in connection.execute("SELECT date FROM loaded_days").fetchall()}
        for offset in range((end - args.start).days + 1):
            day = args.start + timedelta(days=offset)
            if day in loaded:
                continue
            archive = args.raw_dir / f"{day}.zip"
            if not archive.exists() and not args.local_only:
                try:
                    download(ARCHIVE_URL.format(day=day), archive)
                except HTTPError as error:
                    if error.code not in (404, 410):
                        raise
                finally:
                    time.sleep(1)
            if not archive.exists():
                print(f"{day}: archive unavailable", flush=True)
                continue
            load_day(connection, day, archive)
            print(f"{day}: loaded", flush=True)


if __name__ == "__main__":
    main()
