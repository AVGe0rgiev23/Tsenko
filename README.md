# Ценко *(работно име / working name)*

> **Бележката не лъже.** — *The receipt doesn't lie.*

## 🇧🇬 Какво е това

Държавата събира цените в големите търговски вериги всеки ден, но никой не ги
проверява. Ценко ги проверява и показва на всеки човек колко надплаща:

- **Моята кошница** — колко струва твоята кошница във всеки магазин в града ти.
- **Бележката не лъже** — снимаш касовата бележка и виждаш дали платената цена
  съвпада с цената, която същият магазин е обявил пред държавата за същия ден.
- **Одит на данните** — несъответствия в официалните данни (нулеви цени,
  „промоции“, по-скъпи от редовната цена, и др.).

Проектът се разработва по време на **LiberHack 2026** (Бургас, 27–29 ноември 2026).

## 🇬🇧 What is this

The state collects supermarket prices every day, but nobody checks them. Tsenko
checks them and shows every person how much they overpay: basket comparison
per store, receipt check against the officially reported price, and an audit of
problems in the official data.

Built during **LiberHack 2026** (Burgas, 27–29 November 2026).

## Източник на данните / Data source

Отворени данни на Комисията за защита на потребителите (КЗП) —
[kolkostruva.bg/opendata](https://kolkostruva.bg/opendata).
Open data published by the Bulgarian Commission for Consumer Protection.

## Части / Parts

- `mobile/` — приложението за телефон (Expo). Как се пуска: [mobile/README.md](mobile/README.md).
- `frontend/` — сайтът, който представя Ценко (Next.js).
- `backend/` — API и обработка на данните (Python).

## Статус / Status

В разработка. Инструкции за инсталиране ще бъдат добавени.
Work in progress. Setup instructions will follow.

## Лиценз / Licence

Отворен код под лиценз [MIT](LICENSE). / Open source under the [MIT licence](LICENSE).
