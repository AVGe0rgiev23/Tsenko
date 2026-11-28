<div align="center">

<img src="frontend/public/brand/mascot.png" alt="Ценко, енотът" width="160" />

# Ценко

### Бележката не лъже.
*The receipt doesn't lie.*

**Държавата събира 1,1 милиона цени всеки ден. Никой не ги проверява. Ценко ги проверява.**

[![LiberHack 2026](https://img.shields.io/badge/LiberHack-2026_·_Бургас-c0392b)](#-екип)
[![Данни: КЗП](https://img.shields.io/badge/данни-КЗП_·_kolkostruva.bg-1f6f43)](https://kolkostruva.bg/opendata)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
![Expo](https://img.shields.io/badge/app-Expo_·_React_Native-000020?logo=expo)
![FastAPI](https://img.shields.io/badge/API-FastAPI_·_Python-009688?logo=fastapi&logoColor=white)
![DuckDB](https://img.shields.io/badge/data-DuckDB-fff000?logo=duckdb&logoColor=black)
![Gemini](https://img.shields.io/badge/AI-Gemini-4285F4?logo=googlegemini&logoColor=white)

[Проблемът](#-проблемът) · [Какво прави](#-какво-прави-ценко) · [Пример](#-истински-пример) · [Как работи](#-как-работи) · [Пусни го](#-пусни-го-за-5-минути) · [API](#-api) · [Екип](#-екип) · [🇬🇧 English](#-english)

</div>

---

## 🔥 Проблемът

Големите търговски вериги са длъжни всеки ден да подават цените си на **Комисията за защита на потребителите** ([kolkostruva.bg](https://kolkostruva.bg/opendata)). Данните са публични, но:

- **никой не ги проверява**: подават ги самите търговци;
- **са огромни**: около **1 098 150 цени** в 63 файла само за един ден;
- **не отговарят на простия въпрос**: „Къде да пазарувам, за да не надплащам, и платих ли това, което магазинът е обявил?“

Ние ги отворихме. Ето какво има вътре (архив от **26.11.2026**, всяко число води до ред в официалния файл):

| | Какво открихме | Източник |
|---|---|---|
| 🧈 | **Едно и също масло President 125 г, същия ден, Бургас: 2,99 € в Kaufland и 4,29 € в Billa (+43 %)** | `Кауфланд …_131129282.csv` ред 120169 · `Билла …_130007884.csv` ред 8112 |
| 🏷️ | **168 „промоции“, по-скъпи от редовната цена** (напр. шампоан Garnier: 2,49 € редовна, 3,29 € „промоция“) и още **6 390 „промоции“ без никаква отстъпка** | `Lilly Drogerie …_201035329.csv` ред 100518 |
| 🕳️ | **299 нулеви цени, 3 318 повторени реда, 2 повредени файла** в официалните данни | [data/README.md](data/README.md#pitch-source-checks) |
| 🏙️ | **Мит:** веригите *не* са по-скъпи в Бургас, отколкото в София (Lidl 762/762, Kaufland 2 144/2 144 еднакви цени). Разликата е между веригите на една и съща улица. | [data/README.md](data/README.md#pitch-source-checks) |

> Не казваме, че някой мами. Казваме, че никой не проверява. **Сега всеки може.**

---

## 📱 Какво прави Ценко

Ценко е **мобилно приложение** (Android, iPhone чрез браузър, Expo Go) с три функции:

<table>
<tr>
<td width="33%" valign="top">

### 🛒 Моята кошница
Избираш града и продуктите, които купуваш всяка седмица. Ценко показва колко струва **точно тази кошница** във всеки магазин около теб и колко надплащаш.

</td>
<td width="33%" valign="top">

### 🧾 Бележката не лъже
Снимаш касовата бележка. Ценко сравнява **всеки ред** с цената, която **същият магазин е обявил пред държавата за същия ден**. Резултатът е доказателство, което можеш да споделиш.

</td>
<td width="33%" valign="top">

### 🔎 Одит на държавата
Всеки ден автоматично: нулеви цени, „промоции“ над редовната цена, повторени редове, повредени файлове, вериги, които не са подали данни. Всяко с линк към оригиналния ред.

</td>
</tr>
</table>

<details>
<summary><b>🛒 Как точно работи кошницата</b></summary>

<br>

Различните вериги кодират един и същ продукт различно, а в официалните данни **няма общ баркод**:

| | Billa | Kaufland |
|---|---|---|
| Име в официалния файл | UHT МЛЯКО 3,2% MEGGLE 1Л | Meggle Краве мляко UHT 3,2% 1л |
| Код | `38904557` | `00400141` |

Затова поддържаме **ръчно проверен речник** ([data/seed_staples.sql](data/seed_staples.sql)): за всеки основен продукт кодът му във всяка верига, проверен по марка, категория, разфасовка и масленост.

1. Взимаме последния ден с данни за града.
2. За всеки продукт намираме цената му във всеки магазин.
3. Сумираме в **цели евроцентове** (никакви закръгляния с плаваща запетая).
4. „Най-евтин“ се избира **само между магазини с пълната кошница**. Непълните се показват отделно, с липсващите продукти.

</details>

<details>
<summary><b>🧾 Как точно работи проверката на бележка</b></summary>

<br>

1. **Снимката** се смалява в телефона и се праща на бекенда. Там се проверява дали наистина е снимка, обръща се правилно, маха се GPS/EXIF и **никога не се записва на диск**.
2. **AI (Google Gemini) само преписва** бележката: магазин, дата, редове, цени **точно както са отпечатани**. Не смята нищо.
3. **Кодът смята всичко**: превръща цените в центове, закача отстъпките към реда им, проверява *количество × цена = сума на реда* и *сбор на редовете = обща сума*. Номерата на карти се скриват.
4. Ако нещо не се чете сигурно, Ценко **не гадае**: казва кой ред е проблемен и предлага нова снимка.
5. **Магазинът** се намира в официалните данни по верига, град и адрес.
6. **Всеки ред** се сравнява с цената на този магазин за датата на бележката:

| | Статус | Значение |
|---|---|---|
| 🟢 | `match` | платено = обявено |
| 🟡 | `rounding` | разлика до 0,05 € (закръгляне) |
| 🔴 | `higher` | платено повече от обявеното |
| 🔵 | `lower` | платено по-малко |
| ⚪ | `not_found` | продуктът не е в официалните данни или съвпадението не е сигурно. **Показва се, но никога не се брои.** |

7. **Доказателството**: PNG с бележката, магазина, датата и всяко съвпадение с файла и реда от КЗП, готово за споделяне.

</details>

<details>
<summary><b>🔎 Как точно работи одитът</b></summary>

<br>

При всяко зареждане на дневния архив се записват аномалиите с файла и реда, от които идват:
`promo_above_regular`, `zero_price`, `non_numeric_price`, `chain_not_reported`, `invalid_category`, `broken_header`, `promo_equals_regular`, `duplicate_row`.

Подреждат се по значимост: първо това, което подвежда купувача, после повредените данни, после шумът.

</details>

---

## 🧪 Истински пример

Истинска касова бележка: **Kaufland Бургас-Меден рудник, 18.11.2026**, 5 продукта, 10,63 €.

| Ред на бележката | Платено | Обявено пред КЗП | Резултат |
|---|---|---|---|
| Roshen шоколад 80г | 1,49 € | 1,49 € · `Кауфланд България_131129282.csv` ред 94010 | 🟢 съвпада |
| Fuze Tea лимон | 1,78 € | — | ⚪ никоя верига не го е подала на 18.11 |
| Fuze Tea 1,5л | 1,78 € | — | ⚪ никоя верига не го е подала на 18.11 |
| Balkan Чабата 240г | 2,79 € | — | ⚪ никоя верига не го е подала на 18.11 |
| Balkan Чабата 260г | 2,79 € | — | ⚪ никоя верига не го е подала на 18.11 |

**Четене: 5/5 реда, дата, сума и магазин, правилно, за около 3 секунди.** Сивите редове не са грешка: веригите подават само около 2 000 продукта на обект, а не целия си асортимент. Ценко показва това честно, вместо да „намери“ грешен продукт.

---

## ⚙️ Как работи

```mermaid
flowchart LR
    KZP[("КЗП · kolkostruva.bg<br/>дневни ZIP архиви")] -->|"data/ingest.py"| DB[("DuckDB<br/>prices · anomalies<br/>staple_products")]
    subgraph Backend ["backend/ · FastAPI"]
        API["/cities · /products · /basket<br/>/receipt · /audit"]
    end
    DB --> API
    API <-->|"само преписване на бележката"| AI["Google Gemini"]
    App["📱 mobile/<br/>Expo приложение"] -->|HTTPS| API
    Web["🌐 frontend/<br/>сайт за представяне"]
```

<details>
<summary><b>Пътят на една бележка</b> (диаграма)</summary>

```mermaid
sequenceDiagram
    participant U as 📱 Приложение
    participant B as Бекенд
    participant G as Gemini
    participant D as DuckDB
    U->>B: POST /receipt (снимка, X-Device-Id)
    B->>B: проверка, смаляване, без EXIF
    B->>G: снимката + инструкции
    G-->>B: JSON: редове и цени, както са отпечатани
    B->>B: центове, отстъпки, суми, needs_review
    B->>D: магазинът и цените му за датата
    D-->>B: официални редове (файл + ред)
    B-->>U: 🟢🟡🔴⚪ по редове + обобщение
```

</details>

### 🛡️ Правилата, по които е построен

- **AI никога не смята пари и не измисля цени.** Само чете текст и предлага съвпадения между дадени кандидати. Всяка сметка е код.
- **Всяко число има източник**: файлът и редът от КЗП, и датата.
- **Несигурното не се брои.** Само сигурни съвпадения влизат в сумите.
- **Не казваме „измама“.** Казваме „несъответствие“. Една бележка доказва една покупка, не престъпление.
- **Снимките не се пазят.** Ключовете за AI са само на сървъра.

---

## 🗂️ Структура

| Папка | Какво е | Технология |
|---|---|---|
| [`mobile/`](mobile/README.md) | **Приложението**: основният продукт | Expo, React Native, TypeScript |
| [`frontend/`](frontend/) | Сайтът, който представя Ценко | Next.js, Tailwind |
| [`backend/`](backend/README.md) | API: кошница, бележка, одит | Python, FastAPI |
| [`data/`](data/README.md) | Изтегляне, почистване и зареждане на архивите | Python, DuckDB |

Три слоя, всеки говори само със съседния: **приложение → API → данни**.

---

## 🚀 Пусни го за 5 минути

<details open>
<summary><b>1. Данни и бекенд</b></summary>

```bash
python3 -m venv .venv && source .venv/bin/activate
python -m pip install -r backend/requirements.txt

# Зареди един ден (или период: 2026-10-29 2026-11-28)
python -m data.ingest 2026-11-27

cp .env.example .env   # после попълни AI_PROVIDER=gemini и AI_API_KEY (безплатен ключ от Google AI Studio)
python -m uvicorn backend.app.main:app --reload
```

`http://localhost:8000/health` → `{"status":"ok"}`. Без AI ключ всичко работи освен четенето на бележки.

</details>

<details>
<summary><b>2. Приложението</b></summary>

```bash
cd mobile
npm install
cp .env.example .env   # EXPO_PUBLIC_API_URL = адресът на бекенда (не localhost, ако е на телефон)
npm start              # сканирай QR кода с Expo Go
```

Без `EXPO_PUBLIC_API_URL` приложението върви с тестови данни. Подробно: [mobile/README.md](mobile/README.md).

</details>

<details>
<summary><b>3. Публичен адрес за демото (Cloudflare Tunnel)</b></summary>

```bash
python -m backend.scripts.serve_demo --tunnel
```

Отпечатва `EXPO_PUBLIC_API_URL=https://….trycloudflare.com` за `mobile/.env`. Телефоните работят от всяка мрежа. Без `--tunnel`: само в същата Wi-Fi мрежа.

</details>

<details>
<summary><b>4. Сайтът</b></summary>

```bash
cd frontend
npm install
npm run dev   # http://localhost:3000
```

</details>

<details>
<summary><b>5. Тестове</b></summary>

```bash
python -m pip install -r backend/requirements-dev.txt
python -m pytest backend               # бекенд, без мрежа и без AI ключ
cd mobile && npm run lint && npm run typecheck
```

</details>

---

## 🔌 API

| Метод | Път | Какво връща |
|---|---|---|
| `GET` | `/health` | `{"status": "ok"}` |
| `GET` | `/cities` | градовете с данни (`{"code": "07079", "name": "Бургас"}`) |
| `GET` | `/products?city=07079` | основните продукти с цените им по магазини |
| `POST` | `/basket` | суми по магазини, покритие, най-евтин пълен магазин, надплащане |
| `POST` | `/receipt` | `photo` (multipart) → редове 🟢🟡🔴⚪, обобщение, `needs_review` |
| `POST` | `/receipt?format=png` | същото като доказателство (PNG) |
| `GET` | `/audit?kind=&chain=` | аномалиите в официалните данни, с файл и ред |

Всяка грешка: `{"error": "<код>", "message": "<текст на български>"}`. Пълна документация на работещ бекенд: `/docs`.

---

## ⚠️ Какво *не* можем да кажем (честно)

- Официалната цена е **обявената** цена, не непременно цената на рафта или на касата във всеки момент. Затова сравняваме със **същия магазин, същия ден**.
- Веригите подават **около 2 000 продукта на обект**, не целия асортимент. Много редове от бележка законно остават ⚪.
- Цените с **карта за лоялност** не са в официалните данни.
- Данните за ден D се публикуват на ден D+1. Бележка от днес се проверява утре.

---

## 👥 Екип

Направено за **48 часа** на **LiberHack 2026**, Бургас (27–29 ноември 2026).

| | Роля |
|---|---|
| [@AVGe0rgiev23](https://github.com/AVGe0rgiev23) | AI четене на бележки, одит API, интеграция |
| [@RFHristova23](https://github.com/RFHristova23) | Данни: изтегляне, почистване, DuckDB, доказателство PNG |
| [@KBPozharliev23](https://github.com/KBPozharliev23) | Речник на продуктите, кошница, сравнение на бележки |
| [@GZPavlov23](https://github.com/GZPavlov23) | Дизайн, сайт, мобилна обвивка и API клиент, пускане |
| [@EDZalinskaya23](https://github.com/EDZalinskaya23) | Екрани: кошница, бележка, достъпност |
| [@LESusova23](https://github.com/LESusova23) | Мобилно приложение: кошница, одит, „За Ценко“ |

**Данни:** отворени данни на КЗП, [kolkostruva.bg/opendata](https://kolkostruva.bg/opendata). Населени места: [НСИ, ЕКАТТЕ](https://www.nsi.bg/nrnm/ekatte/territorial-units).
**Лиценз:** [MIT](LICENSE).

> **Системата разчита на мълчанието ти. Бележката не лъже.**

---

## 🇬🇧 English

<details>
<summary><b>Read in English</b></summary>

<br>

**Tsenko: the receipt doesn't lie.** Bulgarian retail chains must report their prices to the Commission for Consumer Protection every day: about **1.1 million prices** a day, public but unchecked and unusable for ordinary people. Tsenko checks them.

**What we found** (archive of 26 Nov 2026, every figure traceable to a source line):
- The same President butter 125 g, same day, same city (Burgas): **€2.99 at Kaufland, €4.29 at Billa (+43%)**.
- **168 "promotions" priced above the regular price**, and **6,390 "promotions" with no discount at all**.
- **299 zero prices, 3,318 duplicate rows and 2 broken files** in the official data.
- Myth busted: big chains are *not* pricier in Burgas than in Sofia. The gap is between chains on the same street.

**What the app does**
- 🛒 **My basket**: what your weekly basket costs in every store in your city, compared on hand-verified identical products, in integer cents, "cheapest" only among stores that have the full basket.
- 🧾 **The receipt doesn't lie**: photograph a receipt. Gemini only *transcribes* it; code does every calculation. Each line is compared with the price the **same store reported for the same day**: 🟢 match, 🟡 rounding, 🔴 paid more, ⚪ not in the data (shown, never counted). Share the result as a source-backed evidence PNG.
- 🔎 **State data audit**: zero prices, promotions above the regular price, duplicates, broken files and missing chains, each linked to the original file and line.

**Real test:** a Kaufland Burgas receipt of 18 Nov 2026 was read correctly (5/5 lines, date, total, store) in about 3 s. Roshen chocolate matched the reported €1.49 exactly; the other four products were not reported by any chain that day, and Tsenko says so instead of guessing.

**Principles:** the AI never calculates money or invents prices; every number has a source; uncertain matches are never counted; we say "discrepancy", never "fraud"; receipt photos are never stored.

**Stack:** Expo / React Native app (`mobile/`), Next.js website (`frontend/`), FastAPI backend (`backend/`), DuckDB data layer (`data/`), Google Gemini for receipt transcription. See [Run it](#-пусни-го-за-5-минути) above; the commands are the same.

Built in 48 hours at **LiberHack 2026**, Burgas. Data: Bulgarian Commission for Consumer Protection open data. Licence: MIT.

</details>
