# Ценко — мобилното приложение

Приложението за телефон, направено с Expo (SDK 58), Expo Router и TypeScript.
Сайтът в `frontend/` само представя Ценко; самият продукт е тук.

## Как се пуска

Трябва ти Node 20 или по-нов и приложението **Expo Go** на телефона
(App Store / Google Play).

```bash
cd mobile
npm install
npm start
```

Сканирай QR кода от терминала: на Android с Expo Go, на iPhone с камерата.
Телефонът и компютърът трябва да са в една мрежа. Ако мрежата не пуска
(хотелски или училищен Wi-Fi), стартирай с `npx expo start --tunnel`.

В браузъра: `npm run web`.

## Бекенд или тестови данни

Без настройки приложението ползва тестови данни (лентата „ТЕСТОВИ ДАННИ“).
За истинския бекенд копирай `.env.example` като `.env` и попълни
`EXPO_PUBLIC_API_URL`. След промяна в `.env` презареди приложението (а ако не се хване — спри и пусни `npm start` наново).

Как екраните говорят с бекенда (Г3):

```ts
import { api, ApiError } from '@/lib/api/client';
import { useCity } from '@/lib/city';

const city = useCity();                       // { code: '07079', name: 'Бургас' }
await api.getProducts(city.code);
await api.postReceipt(photoUri);              // JPEG от камерата / галерията
await api.getAudit({ kind: 'zero_price' });   // филтрите са по желание
```

- Всяка грешка е `ApiError`: `message` е на български и се показва както е; `code` казва какво
  е станало (`'rate_limited'`, `'receipt_unreadable'`, `'offline'`, `'timeout'`…), `status` е HTTP кодът.
- Всяка заявка носи `X-Device-Id` (случаен, пази се на телефона; само за лимитите на бекенда).
- При старт приложението вика `GET /health`; ако не отговаря, всеки `<Screen>` показва
  „Сървърът не е достъпен.“ с бутон „Опитай пак“.
- Градът се избира от бутона горе вдясно и от екрана при първо отваряне (`src/app/city.tsx`);
  пази се на телефона, по подразбиране Бургас. Списъкът е от `GET /cities`.

## Пускане за всички (Г5)

Трябва адресът на качения бекенд (#30), напр. `https://tsenko-api.example`. Без него и APK-то,
и уеб версията тръгват с тестовите данни.

**Уеб версия (Vercel, отваря се на всеки телефон, вкл. iPhone):**
1. Във Vercel: *Add New → Project* → това repo → **Root Directory: `mobile`**. Останалото идва от
   `mobile/vercel.json` (`expo export -p web` → `dist`).
2. *Settings → Environment Variables*: `EXPO_PUBLIC_API_URL` = адресът на бекенда. После *Redeploy*.
3. Бекендът трябва да позволява адреса на уеб версията в `CORS_ORIGINS` (кажи на бекенда).

**APK за Android (EAS):**
```bash
cd mobile
npx eas-cli login                       # Expo акаунтът (georgi2323)
npx eas-cli init                        # веднъж: свързва проекта с expo.dev
npx eas-cli env:set --name EXPO_PUBLIC_API_URL --value https://… --environment preview --visibility plaintext
npx eas-cli build -p android --profile preview
```
Накрая EAS дава линк към APK-то: отваря се на Android телефон и се инсталира. Безплатната опашка
може да чака 15–30 минути — пусни го рано. Профилите са в `eas.json` (`preview` = APK).

**Сайтът:** линковете в `frontend/src/components/landing/AppCta.tsx` (`APP_WEB_URL`, `APP_APK_URL`).

### Бележката с тестови данни

С тестовите данни всяка снимка дава една и съща примерна бележка. За да видиш
другите изходи, сложи в `.env` `EXPO_PUBLIC_MOCK_RECEIPT=`:

- `review`: бележката не се е прочела докрай (`needs_review`);
- `late`: цените за деня още не са публикувани (излизат на следващия ден);
- `error`: грешка, например без интернет.

„Сподели доказателство“ работи само с истинския бекенд (картинката се рисува там).

## Проверки преди PR

```bash
npm run lint
npm run typecheck
```

И двете трябва да минават без грешки. `typecheck` има нужда от типовете на
маршрутите: ако се оплаче от непознат маршрут, пусни веднъж `npm start`.

## Структура

```
src/
  app/                  екраните (всеки файл е маршрут)
    _layout.tsx         коренът: шрифт, тема, стек, „За Ценко“ като modal
    (tabs)/
      _layout.tsx       трите таба, горе градът и бутонът (i)
      index.tsx         Кошница: избор на продукти — Лея, Л1
      receipt.tsx       Бележката не лъже: снимка → проверка → резултат — Катето, К1/К2
      audit.tsx         Одит           — Лея, Л3
    basket-result.tsx   Кошница: сравнение — Лея, Л2
    about.tsx           За Ценко       — Лея, Л4
  components/           общите компоненти (виж по-долу)
  content/facts.ts      проверените числа от сайта (копие на frontend/src/content/facts.ts)
  lib/
    api/                клиент, типове и тестови данни (типовете са копие от frontend/)
    receiptPhoto.ts     снимка от камерата или галерията → JPEG до 1600 px, качество 0,7
    evidence.ts         „Сподели доказателство“: PNG от бекенда → споделяне → изтриване
    basket.tsx          кошницата: продукт → брой, докато приложението е отворено
    city.tsx            избраният град: useCity(), пази се на телефона (Г3)
    deviceId.ts         X-Device-Id: случаен, създава се веднъж
    serverStatus.tsx    GET /health при старт → лентата „Сървърът не е достъпен“
    search.ts           търсене: кирилица и латиница се намират взаимно
    useRequest.ts       зареждане от API: зарежда / грешка / опитай пак
    format.ts           „2,99 €“, „+0,40 €“, „3 769“, „26.11.2026“
  theme/
    tokens.ts           цветове, размери (копие на frontend/src/design/tokens.ts)
    ThemeProvider.tsx   тъмна/светла/като телефона, запомня се на телефона
    fonts.ts            Manrope с българските форми на буквите
```

Във `src/app/` стоят само екрани. Всичко останало (компоненти, hooks,
API клиент) е извън нея. Импортите са с `@/`, например
`import { Button } from '@/components/Button'`.

## Дизайн: като сайта

Същата посока C2 „Скала“ като на сайта: тъмен фон, маслинен акцент, едно
огромно число на екран, скала с магазините, Ценко с балонче. Цветовете се
вземат само от `usePalette()`, текстът само през `<AppText>`.

| Компонент | За какво |
| --- | --- |
| `Screen` | Всеки екран: фон, отстъпи, скрол, бутон долу (`footer`), лента горе (`banner`) |
| `AppText` | Текст: `label`, `body`, `bodyLarge`, `strong`, `title`, `display` |
| `HeroNumber` | Огромното число с ред отгоре и изречение отдолу (`tone="hot"` за надплащане) |
| `PriceScale` | Скалата: магазините от най-евтиния до най-скъпия, със скоба над разликата |
| `Button` | Голям бутон, 56 px; `primary` (един на екран) или `secondary` |
| `StatusIcon` | Статус на ред от бележката: икона + `STATUS_LABEL` + `STATUS_COLOR` |
| `Card` | Тиха повърхност за находки и бележки |
| `SourceNote` | „Източник: КЗП · kolkostruva.bg, архив …“ под всяко число |
| `MockBanner` | Лентата „ТЕСТОВИ ДАННИ“ над екран с mock данни |
| `Mascot` | Ценко, с балонче (`says`) |
| `ThemeSwitch` | Като телефона / Тъмна / Светла |
| `CityChip` | Градът горе вдясно (Г3 го прави избор на град) |

Без `EXPO_PUBLIC_API_URL` всички екрани вървят с тестовите данни и лентата
„ТЕСТОВИ ДАННИ“ отгоре.

## Правила

- Библиотеки се слагат с `npx expo install <пакет>`, не с `npm install`,
  за да вземем версиите за нашия SDK.
- Само библиотеки, които работят в Expo Go (демото е през Expo Go).
- Шрифтът е готов в `assets/fonts/`; не слагай `@expo-google-fonts/manrope` (няма българските форми).
- Цифрите идват от бекенда. Приложението ги показва, не ги смята.
- Текст поне 15 px, бутони поне 44 px. Статус никога само с цвят.
- Отделен branch за всяка задача, PR и review от другия. Без commit-и в `main`.

## Уеб версия

```bash
npm run export:web
```

Резултатът е в `dist/`, статичен сайт (single-page), готов за Vercel.
