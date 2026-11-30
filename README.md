# Seminar

Основа застосунку для невеликого каталогу навчальних Markdown-шпаргалок. Перший PR містить стартовий екран, health API, SQLite, міграції та середовище розробки. Каталог, адміністрування, Android-офлайн і розгортання додаються окремими PR.

## Вимоги

- Node.js 24 LTS (`nvm use`), npm 11.
- Android: JDK 21, Android SDK Platform 36, Build Tools 36.0.0. Рекомендовано Android Studio 2025.2.1 або новішу.
- Для `better-sqlite3` на платформі без готового бінарного модуля потрібні Python і C/C++ build tools.

## Запуск

```sh
npm ci
cp .env.example .env
npm run db:migrate
npm run dev
```

Вебклієнт: <http://127.0.0.1:5173>. Сервер: <http://127.0.0.1:3000>.

```sh
curl --fail http://127.0.0.1:3000/api/health
# {"status":"ok"}
```

Vite пересилає `/api` на локальний порт 3000. Якщо змінюєте `PORT`, змініть також proxy у `apps/client/vite.config.ts`. Стартовий екран самодостатній і не потребує API; підключення каталогу та адреса віддаленого API для Android — наступні PR. `vite preview` лише показує зібраний клієнт; production proxy/хостинг ще не налаштовані.

Кореневий `.env` читає лише сервер. Відносний `DATABASE_PATH` визначається від кореня репозиторію незалежно від робочого каталогу. Типова база — `data/seminar.db`; файли БД, `.env`, ключі підпису та результати збірки ігноруються Git. Змінні `VITE_*` потрапляють у публічний клієнт і не повинні містити секретів.

## Структура

```text
apps/client/          React + Vite + Capacitor
  android/            нативний Android-проєкт
apps/server/          Fastify + better-sqlite3 + Drizzle
  src/db/schema.ts    схема БД
  drizzle/            SQL-міграції та метадані
packages/shared/      спільні TypeScript-типи й Zod-схеми
```

Спільний пакет має явну збірку та ESM exports; кореневі команди спочатку збирають його. Після зміни `packages/shared/src` перезапустіть `npm run dev`, щоб перебудувати пакет.

## Команди

| Команда | Призначення |
| --- | --- |
| `npm run dev` | Клієнт і сервер у режимі розробки |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript усіх пакетів і конфігурацій |
| `npm test` | Контракт health, повторне застосування міграцій і збереження даних |
| `npm run build` | Збірка спільного пакета, сервера й клієнта |
| `npm start` | Запуск зібраного сервера (після build) |
| `npm run db:generate -- --name=change` | Генерація SQL-міграції після зміни схеми |
| `npm run db:migrate` | Застосування міграцій |
| `npm run android:sync` | Збірка вебклієнта й синхронізація Capacitor |
| `npm run android:debug` | Синхронізація та debug APK |
| `npm run android:open -w @seminar/client` | Відкриття Android Studio |

SQL і метадані міграцій комітяться разом. Сервер застосовує відсутні міграції перед запуском; помилка міграції зупиняє запуск. Початкова таблиця `app_metadata` — технічна основа без даних каталогу. SQLite використовує WAL і foreign keys. `npm start` очікує наявність `apps/server/drizzle` поряд із `dist`; майбутній deployment має включати обидва каталоги.

## Android

Встановіть SDK і JDK, далі налаштуйте локальне середовище (приклад macOS):

```sh
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
npm run android:debug
```

Альтернатива `ANDROID_HOME` — файл `apps/client/android/local.properties` з `sdk.dir=/absolute/path/to/sdk` (не комітиться). Gradle wrapper входить у репозиторій; перша збірка завантажує Gradle та Maven-залежності. APK: `apps/client/android/app/build/outputs/apk/debug/app-debug.apk`. Встановлення на підключений пристрій/емулятор:

```sh
adb install -r apps/client/android/app/build/outputs/apk/debug/app-debug.apk
```

Нативний проєкт комітиться; вебресурси та конфігурація всередині Android assets відновлюються через `npm run android:sync`. Офлайн-каталог, локальна SQLite на пристрої та синхронізація ще не реалізовані.

## Перевірки та CI

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run android:debug
```

GitHub Actions виконує ці перевірки, перевіряє скомпільований сервер через HTTP і зберігає debug APK як артефакт. Локально health можна перевірити через `npm start` та `curl` вище.

## Git-процес

1. `main` містить погоджений мінімальний README-коміт для створення першого PR.
2. Початкова ініціалізація виконується в `develop`, PR: `develop` → `main`.
3. PR залишається відкритим до явного схвалення власника в GitHub або команди в чаті з посиланням чи номером PR. Успішний CI та відкриття PR не дозволяють злиття. Автоматичне злиття не вмикаємо.
4. Після першого злиття кожна зміна починається від актуальної `main` у `feature/*`, `fix/*`, `chore/*` або `docs/*` та повертається окремим PR безпосередньо в `main`, також лише після підтвердження.

Наступні PR: каталог і API → адмінпанель із серверною сесією → Android та офлайн → версійоване оновлення каталогу → VPS, Docker Compose, Caddy й резервне копіювання. Припущення MVP: один адміністратор, без користувацької реєстрації та вкладень; офлайн лише на Android; SSR для SEO не входить до MVP.

## Відомі обмеження залежностей

`npm audit` повідомляє про 4 moderate findings у dev-залежності Drizzle Kit через старий транзитивний esbuild (`GHSA-67mh-4wv8-2f99`). Міграції генеруються CLI; esbuild dev server не використовується. Запропонований npm автоматичний fix знижує Drizzle Kit до несумісної старої версії, тому не застосований.
