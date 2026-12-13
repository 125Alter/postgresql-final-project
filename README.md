# Продуктовый магазин — итоговый проект по PostgreSQL

**Автор:** _Карабцов Глеб Алексеевич_  **Группа:** _9 ТИС_  **СУБД:** PostgreSQL 16 (проверено на 16.16)

Тема — база данных онлайн-магазина продуктов. Все данные вымышленные.

## Описание предметной области

База данных нужна небольшому продуктовому магазину для учёта каталога, клиентов и заказов.
Ею пользуются администратор магазина (ведёт каталог и остатки), менеджер (смотрит заказы и
отчёты по продажам) и сам магазин при оформлении заказов. Система хранит категории товаров,
товары с ценой и остатком на складе, клиентов, заказы и позиции заказа. Основные операции:
добавление и изменение товаров, регистрация клиентов, оформление заказа с несколькими
товарами, смена статуса заказа, подсчёт выручки по категориям и клиентам.

### Бизнес-правила

1. Заказ принадлежит ровно одному клиенту (`orders.customer_id NOT NULL`, внешний ключ).
2. Товар принадлежит ровно одной категории (`products.category_id NOT NULL`, внешний ключ).
3. Цена и остаток неотрицательны (`CHECK (price >= 0)`, `CHECK (stock_quantity >= 0)`).
4. Количество товара в позиции заказа положительное (`CHECK (quantity > 0)`).
5. Статус заказа — один из `new`, `paid`, `delivered`, `cancelled` (`CHECK`).
6. Email клиента уникален; название категории уникально.
7. Один товар встречается в заказе один раз (`UNIQUE (order_id, product_id)`), количество хранится в `quantity`.
8. Цена в позиции (`order_items.unit_price`) фиксируется на момент покупки: изменение цены товара не меняет старые заказы.
9. При удалении заказа его позиции удаляются каскадно (`ON DELETE CASCADE`).

## ER-диаграмма

Файл [`er_diagram.png`](er_diagram.png). Таблицы: `categories`, `customers`, `products`, `orders`, `order_items`.

- `categories` 1 : N `products` — в категории много товаров.
- `customers` 1 : N `orders` — у клиента много заказов.
- `orders` 1 : N `order_items` и `products` 1 : N `order_items` — вместе дают связь M:N
  «заказ ↔ товар» через промежуточную таблицу `order_items`.

Структура соответствует 3НФ: цена и название товара лежат только в `products`,
данные клиента — только в `customers`; в одном поле нет списков значений.

## Структура репозитория

```
postgresql-final-project/
├── app.js                 — точка входа: подключает модули и отвечает на запросы (404, ошибки)
├── config/db.js           — подключение Prisma к PostgreSQL
├── routes/                — адреса (какой URL → какой обработчик)
├── controllers/           — обработчики: принимают запрос, отдают ответ
├── services/              — работа с базой через Prisma
├── middleware/            — проверка id и полей, обёртка для ошибок
├── prisma/schema.prisma   — описание таблиц для Prisma
├── scripts/               — build-sql.js (сборка main.sql), setup-db.js (создание БД)
├── SQL/main.sql           — главный SQL-файл (01–04 одним файлом, собирается скриптом)
├── 01_schema.sql … 05_indexes.sql — SQL по заданию (ТЗ требует отдельные файлы)
├── backup.dump, er_diagram.png, evidence/
└── README.md
```

| Файл | Содержание |
| --- | --- |
| `01_schema.sql` | таблицы, ключи, ограничения |
| `02_seed.sql` | тестовые данные (106 строк, 24 заказа) |
| `03_queries.sql` | 10 пронумерованных запросов |
| `04_checks.sql` | транзакции `ROLLBACK`/`COMMIT`, проверка ограничений |
| `05_indexes.sql` | генерация данных, два индекса, планы до/после |
| `SQL/main.sql` | сборка 01–04 в один файл (05 не входит — он только для тестовой копии) |
| `backup.dump` | резервная копия основной базы (формат custom) |
| `evidence/` | результаты запросов, ошибки ограничений, планы, замеры, восстановление |

REST API (Express + Prisma) в задание не входит и сделан дополнительно.

## Запуск (PostgreSQL 16, Node 22.18+)

**Вариант 1. Через psql (как требует задание):**

```bash
createdb grocery_store
psql -d grocery_store -f 01_schema.sql
psql -d grocery_store -f 02_seed.sql
psql -d grocery_store -f 03_queries.sql
psql -d grocery_store -f 04_checks.sql
```

Или одной командой: `psql -d grocery_store -f SQL/main.sql`.

**Вариант 2. Через приложение:**

```bash
npm install
cp .env.example .env              # впишите свой DATABASE_URL
npm run db:setup                  # создаст БД (если нет) и выполнит SQL/main.sql
npx prisma generate --config prisma7.config.ts
node test-prisma.js               # проверка подключения
node app.js                       # http://localhost:3000
```

Эндпоинты: `/api/categories`, `/api/products` (фильтры `?categoryId=&minPrice=&maxPrice=&search=`),
`/api/customers`, `/api/orders`.

Индексы — только в **тестовой копии** (скрипт добавляет 22 000+ строк):

```bash
createdb grocery_store_test --template=grocery_store
psql -d grocery_store_test -f 05_indexes.sql
```

Восстановление из резервной копии в пустую базу:

```bash
createdb grocery_store_restored
pg_restore -d grocery_store_restored backup.dump
```

Резервная копия создана командой `pg_dump -Fc -f backup.dump grocery_store`.
Инструкция проверена на новой пустой базе: все файлы выполняются без ошибок.
Пароли в репозитории не хранятся.

## Индексы и вывод

Созданы два B-tree индекса (индексы под PK и UNIQUE PostgreSQL создаёт сам, их не дублируем):

- `idx_orders_customer_id` на `orders(customer_id)` — внешний ключ; PostgreSQL не индексирует FK
  автоматически, а поле используется в JOIN и в фильтре «заказы клиента»;
- `idx_order_items_product_id` на `order_items(product_id)` — индекс `UNIQUE (order_id, product_id)`
  начинается с `order_id`, поэтому поиск только по `product_id` он не ускоряет.

Эксперимент: в тестовой копии таблица `orders` увеличена до 20 024 строк, запрос — заказы
одного клиента (`WHERE customer_id = …`, ~15 строк из 20 024).

| | До индексов | После индексов |
| --- | --- | --- |
| Тип сканирования | Seq Scan (отброшено 20 009 строк) | Bitmap Index Scan + Bitmap Heap Scan |
| Buffers (shared) | 138 | 15 |
| Execution Time, 3 замера | 1.060 / 1.824 / 2.475 ms | 0.286 / 0.142 / 0.128 ms |
| **Медиана** | **1.824 ms** | **0.142 ms** (≈ в 13 раз быстрее) |

**Вывод.** Условие `customer_id = …` очень избирательное (около 0,07 % строк), поэтому вместо
полного чтения таблицы PostgreSQL читает несколько страниц по индексу. Bitmap-сканирование выбрано,
а не простой Index Scan, потому что искомые строки разбросаны по таблице: планировщик сначала
собирает карту нужных страниц и читает каждую один раз. Абсолютное время мало, так как вся таблица
помещается в кэш (`shared hit`). На реальных объёмах разница была бы заметнее. Для второго индекса
запрос `WHERE product_id = 7` возвращает ~10 % таблицы (≈ 2000 строк) — выигрыш там меньше, потому что
условие менее избирательное. Планы — в `evidence/05_plan_before.txt` и `evidence/05_plan_after.txt`.

## Evidence

| Файл | Что внутри |
| --- | --- |
| `03_queries_result.txt` | тексты и результаты всех 10 запросов с номерами |
| `04_checks_result.txt` | транзакция с `ROLLBACK` (до/после) и с `COMMIT` |
| `04_constraint_errors.txt` | сообщения PostgreSQL: CHECK, FOREIGN KEY, UNIQUE |
| `05_indexes_run.txt` | полный вывод `05_indexes.sql` |
| `05_plan_before.txt`, `05_plan_after.txt` | планы `EXPLAIN (ANALYZE, BUFFERS)` |
| `05_timings.txt` | три замера до/после и медианы |
| `06_backup_restore.txt` | таблицы и число строк в исходной и восстановленной базе |
