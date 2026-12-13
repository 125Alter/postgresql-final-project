-- =====================================================================
-- 05_indexes.sql — индексы и анализ планов (PostgreSQL 16)
--
-- ЗАПУСКАТЬ В ТЕСТОВОЙ КОПИИ БАЗЫ, а не в основной:
--   createdb grocery_store_test --template=grocery_store
--   psql -d grocery_store_test -f 05_indexes.sql
--
-- Выбор индексов (два часто используемых поля):
--   1) orders.customer_id      — внешний ключ; PostgreSQL НЕ создаёт индекс
--                                под FK автоматически. Используется в JOIN
--                                клиентов с заказами и в фильтре «заказы клиента».
--   2) order_items.product_id  — внешний ключ на products. Индекс UNIQUE
--                                (order_id, product_id) начинается с order_id,
--                                поэтому поиск по одному product_id он не ускоряет.
-- Индексы по PRIMARY KEY и UNIQUE уже создаются автоматически — их не дублируем.
-- =====================================================================

-- Если скрипт запускается повторно — возвращаемся к состоянию «без индексов»
DROP INDEX IF EXISTS idx_orders_customer_id;
DROP INDEX IF EXISTS idx_order_items_product_id;

-- ---------------------------------------------------------------------
-- Шаг 1. Увеличиваем объём данных (только в тестовой копии!)
--   +2000 клиентов, +20000 заказов, +40000 позиций заказа
-- setseed делает «случайные» данные воспроизводимыми.
-- ---------------------------------------------------------------------
SELECT setseed(0.42);

INSERT INTO customers (full_name, email)
SELECT 'Клиент ' || g, 'client' || g || '@example.com'
FROM generate_series(1, 2000) AS g;

-- клиент для каждого заказа выбирается случайно из только что добавленных 2000
INSERT INTO orders (customer_id, order_date, status)
SELECT c.ids[1 + floor(random() * 2000)::int],
       timestamp '2026-01-01' + random() * interval '300 days',
       (ARRAY['new', 'paid', 'delivered', 'cancelled'])[1 + floor(random() * 4)::int]
FROM generate_series(1, 20000) AS g,
     (SELECT array_agg(customer_id ORDER BY customer_id) AS ids
      FROM customers WHERE email LIKE 'client%@example.com') AS c;

INSERT INTO order_items (order_id, product_id, quantity, unit_price)
SELECT o.order_id, p.product_id, 1 + (o.order_id % 5), p.price
FROM orders o
JOIN products p
  ON p.product_id IN ((o.order_id % 20) + 1, ((o.order_id + 7) % 20) + 1)
WHERE o.order_id > 24;                                           -- исходные 24 заказа уже имеют позиции

\echo '=== Размер таблиц после генерации ==='
SELECT 'orders' AS table_name, COUNT(*) AS rows FROM orders
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL SELECT 'customers', COUNT(*) FROM customers;

-- ---------------------------------------------------------------------
-- Шаг 2. План ДО создания индексов
--   Запрос: все заказы одного клиента (фильтр по orders.customer_id)
-- ---------------------------------------------------------------------
ANALYZE;

-- id клиента для эксперимента кладём в переменную psql :target_customer
SELECT customer_id AS target_customer FROM customers WHERE email = 'client1000@example.com' \gset

\echo '=== ПЛАН ДО индексов ==='
EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, order_date, status
FROM orders
WHERE customer_id = :target_customer;

-- ---------------------------------------------------------------------
-- Шаг 3. Создаём индексы (B-tree — тип по умолчанию)
-- ---------------------------------------------------------------------
CREATE INDEX idx_orders_customer_id     ON orders (customer_id);
CREATE INDEX idx_order_items_product_id ON order_items (product_id);

ANALYZE;

-- ---------------------------------------------------------------------
-- Шаг 4. План ПОСЛЕ создания индексов (данные не менялись)
-- Для замеров выполните каждый EXPLAIN 3 раза и сравните медианы Execution Time.
-- ---------------------------------------------------------------------
\echo '=== ПЛАН ПОСЛЕ индексов ==='
EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, order_date, status
FROM orders
WHERE customer_id = :target_customer;

-- Дополнительно: второй индекс — поиск позиций по товару
\echo '=== Доп. запрос по idx_order_items_product_id ==='
EXPLAIN (ANALYZE, BUFFERS)
SELECT SUM(quantity * unit_price) AS product_revenue
FROM order_items
WHERE product_id = 7;
