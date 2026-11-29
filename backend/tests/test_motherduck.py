import importlib
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch


class DatabaseSettingTest(unittest.TestCase):
    def load(self, env: dict, dotenv: str | None = None):
        import data.database as database
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, env, clear=False):
            for key in ("TSENKO_DATABASE", "MOTHERDUCK_TOKEN"):
                if key not in env:
                    os.environ.pop(key, None)
            root_env = Path(tmp) / ".env"
            if dotenv is not None:
                root_env.write_text(dotenv, encoding="utf-8")
            with patch.object(Path, "resolve", lambda self: Path(tmp) / "data" / "database.py"):
                module = importlib.reload(database)
                return module.MOTHERDUCK_DATABASE, module.DATABASE_PATH.name, module.motherduck_token()

    def tearDown(self):
        import data.database as database
        importlib.reload(database)

    def test_default_is_the_local_file(self):
        self.assertEqual(self.load({}), (None, "prices.duckdb", ""))

    def test_motherduck_from_the_root_env_file(self):
        found = self.load({}, 'TSENKO_DATABASE=md:tsenko\nMOTHERDUCK_TOKEN="abc"\n')
        self.assertEqual(found[0], "md:tsenko")
        self.assertEqual(found[2], "abc")

    def test_environment_wins_over_the_file(self):
        found = self.load({"TSENKO_DATABASE": "other.duckdb"}, "TSENKO_DATABASE=md:tsenko\n")
        self.assertEqual(found[:2], (None, "other.duckdb"))


class RemoteQueryTest(unittest.TestCase):
    def test_queries_reuse_one_motherduck_connection(self):
        from backend.app.repositories import prices
        cursor = MagicMock()
        cursor.__enter__.return_value = cursor
        cursor.execute.return_value.description = [("code",), ("name",)]
        cursor.execute.return_value.fetchall.return_value = [("07079", "Бургас")]
        connection = MagicMock()
        connection.cursor.return_value = cursor
        with patch.object(prices, "MOTHERDUCK_DATABASE", "md:tsenko"), \
             patch.object(prices, "motherduck_token", lambda: "tok"), \
             patch.object(prices, "_remote", None), \
             patch.object(prices.duckdb, "connect", return_value=connection) as connect:
            self.assertEqual(prices.list_cities(), [{"code": "07079", "name": "Бургас"}])
            prices.list_cities()
        connect.assert_called_once_with("md:tsenko", config={"motherduck_token": "tok"})


if __name__ == "__main__":
    unittest.main()
