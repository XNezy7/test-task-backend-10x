## WB Box Tariffs Service

Сервис, который раз в час забирает тарифы коробов WB по `/api/v1/tariffs/box`, хранит историю в PostgreSQL и актуализирует тарифы в нескольких Google-таблицах (лист `stocks_coefs`) с сортировкой по коэффициенту.

### Кратко, что умеет

- **Сбор тарифов WB**
  - запрашивает тарифы по дате (`date` в WB API, `YYYY-MM-DD`);
  - записывает / обновляет данные в таблице `box_tariffs`.
- **Историзация**
  - хранит тарифы по дням;
  - повторный сбор за тот же день обновляет строки, а не дублирует.
- **Синхронизация с Google Sheets**
  - выгружает последние тарифы в N таблиц;
  - сортирует строки по выбранному коэффициенту.

### Стек

- **Node.js** (CommonJS, JSDoc-типы)
- **PostgreSQL**
- **Knex.js** (миграции и доступ к БД)
- **Google Sheets API** (`googleapis`)
- **Docker + docker-compose**

### Быстрый старт

1. **Склонировать репозиторий**

```bash
git clone <your-repo-url> wb-tariffs
cd wb-tariffs
```

2. **Создать `.env` на основе шаблона**

```bash
cp .env.example .env
# заполнить токен WB и настройки Google
```

3. **Подготовить Google-таблицы**

- создать N таблиц в Google Sheets;
- на каждой создать лист **`stocks_coefs`**;
- выдать сервисному аккаунту Google права `Редактор` на эти таблицы;
- прописать их ID в `GOOGLE_SHEETS_IDS`.

4. **Запустить в Docker**

```bash
docker compose up --build
```

После запуска:

- поднимается PostgreSQL;
- поднимается приложение;
- выполняются миграции и первый цикл обновления;
- далее сервис **раз в час** опрашивает WB API и обновляет БД и Google-таблицы по cron.

### Конфигурация (`.env`)

В репозитории есть шаблон **`.env.example`** без секретов — его можно коммитить.

- **WB API**
  - `WB_API_BASE_URL` — базовый URL WB API (по умолчанию `https://common-api.wildberries.ru`);
  - `WB_TARIFFS_BOX_PATH` — путь к методу тарифов коробов (`/api/v1/tariffs/box`);
  - `WB_API_TOKEN` — токен WB (не коммитить).
- **PostgreSQL** (фиксировано по условию задачи):
  - `DB_HOST=db`
  - `DB_PORT=5432`
  - `DB_USER=postgres`
  - `DB_PASSWORD=postgres`
  - `DB_NAME=postgres`
- **Google Sheets**
  - `GOOGLE_SHEETS_IDS` — список ID таблиц через запятую: `id1,id2,...`;
  - `GOOGLE_SHEETS_TAB` — имя листа для тарифов, по ТЗ — `stocks_coefs`.
- **Учётные данные Google Service Account**
  - Вариант 1 — путь к JSON-файлу:
    - `GOOGLE_APPLICATION_CREDENTIALS=/app/credentials/service-account.json`
  - Вариант 2 — inline:
    - `GOOGLE_SERVICE_ACCOUNT_EMAIL=...`
    - `GOOGLE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n`
- **Cron**
  - `SYNC_CRON` — cron-выражение для запуска синхронизации (по умолчанию `0 * * * *` — каждый час).

> **Важно:** в Git попадает только `.env.example`, файл `.env` остаётся локально.

### Модель данных

Используется таблица `box_tariffs`, в которой хранятся тарифы:

- **tariff_date** — дата, за которую запрошены тарифы (параметр `date` WB);
- **dt_next_box / dt_till_max** — диапазон действия тарифа из ответа WB;
- **geo_name, warehouse_name** — регион и склад;
- **box_delivery_base, box_delivery_coef_expr, box_delivery_liter**
- **box_delivery_marketplace_base, box_delivery_marketplace_coef_expr, box_delivery_marketplace_liter**
- **box_storage_base, box_storage_coef_expr, box_storage_liter**

На `(tariff_date, geo_name, warehouse_name)` стоит уникальный ключ, поэтому повторный сбор за один и тот же день делает **upsert**, а не создаёт дубликаты.

Для сортировки в Google-таблицах в качестве «коэффициента» используется поле **`box_delivery_marketplace_coef_expr`** (при желании можно заменить на другой коэффициент).

### Как это работает

1. **Старт контейнера**
   - читается конфигурация из `.env`;
   - запускаются миграции Knex (`migrations/*`) и создаётся `box_tariffs`, если её ещё нет;
   - выполняется один полный цикл: запрос тарифов за сегодня → сохранение/обновление в БД → выгрузка последних тарифов в Google-таблицы.
2. **Дальше по cron** (по умолчанию раз в час на нулевой минуте) выполняется тот же сценарий:
   - запрос тарифов за сегодня в WB;
   - upsert в `box_tariffs`;
   - выборка последних тарифов и выгрузка в лист `stocks_coefs` во все указанные таблицы.

### Структура проекта

- `src/index.js` — точка входа, миграции и cron-планировщик;
- `src/config.js` — чтение конфигурации из окружения;
- `src/db/knex.js` — инициализация Knex;
- `src/db/migrate.js` — запуск миграций;
- `src/utils/number.js` — парсер числовых значений WB (`11,2`, `1 039` и т.п.);
- `src/wbClient.js` — HTTP-клиент для `/api/v1/tariffs/box`;
- `src/services/tariffService.js` — логика получения тарифов и записи в БД (ежечасное обновление);
- `src/services/googleSheetsService.js` — выгрузка данных из БД в Google-таблицы.

### Проверка работы

1. **Проверить БД**

```bash
docker exec -it wb-tariffs-db psql -U postgres -d postgres
```

```sql
SELECT *
FROM box_tariffs
ORDER BY tariff_date DESC, box_delivery_marketplace_coef_expr ASC
LIMIT 20;
```

2. **Проверить Google-таблицы**

- открыть одну из таблиц по ID;
- перейти на лист `stocks_coefs`;
- убедиться, что первая строка — заголовки, а строки отсортированы по возрастанию `box_delivery_marketplace_coef_expr`.

### Допущения и настройки

- **Аутентификация WB API** — токен передаётся в заголовке `Authorization: Bearer <token>`. Если для вашего токена нужен другой заголовок (например, `X-Authorization`), это меняется в `src/wbClient.js`.
- **Коэффициент сортировки** — по умолчанию используется `box_delivery_marketplace_coef_expr`. При необходимости сортировку можно изменить в методе `getLatestTariffsSortedByCoefficient` в `src/services/tariffService.js`.

### Что должно быть в репозитории

- код приложения (`src`, `migrations`, `knexfile.js`, `package.json`, `Dockerfile`, `docker-compose.yml`);
- `.env.example` без секретов;
- актуальный `README.md` (этот файл).

Ссылку на репозиторий можно указывать в откликах на вакансию / в ТЗ, этого достаточно для проверки решения.