-- =====================================================================
-- 04_checks.sql — CRUD, транзакции (COMMIT / ROLLBACK), проверка ограничений
-- Основной сценарий выполняется без ошибок. Команды, которые должны
-- завершиться ошибкой, оставлены в конце файла в комментариях.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Часть 1. INSERT / UPDATE / DELETE внутри транзакции с ROLLBACK
-- ---------------------------------------------------------------------
\echo '=== Состояние ДО транзакции ==='
SELECT COUNT(*) AS customers_before FROM customers;

BEGIN;

INSERT INTO customers (full_name, email, phone)
VALUES ('Тест Тестов', 'test@example.com', '+77019999999');          -- INSERT

\echo '--- внутри транзакции после INSERT ---'
SELECT customer_id, full_name, phone FROM customers WHERE email = 'test@example.com';

UPDATE customers SET phone = '+77018888888'
WHERE email = 'test@example.com';                                     -- UPDATE

\echo '--- внутри транзакции после UPDATE ---'
SELECT customer_id, full_name, phone FROM customers WHERE email = 'test@example.com';

DELETE FROM customers WHERE email = 'test@example.com';              -- DELETE

\echo '--- внутри транзакции после DELETE ---'
SELECT COUNT(*) AS customers_in_transaction FROM customers;

ROLLBACK;   -- все три изменения отменены

\echo '=== Состояние ПОСЛЕ ROLLBACK (должно совпасть с состоянием ДО) ==='
SELECT COUNT(*) AS customers_after_rollback FROM customers;

-- ---------------------------------------------------------------------
-- Часть 2. Отдельная транзакция с COMMIT (допустимое изменение тестовых данных)
-- ---------------------------------------------------------------------
\echo '=== Транзакция с COMMIT ==='
BEGIN;

INSERT INTO products (category_id, name, price, stock_quantity)
VALUES (5, 'Тестовый товар', 100.00, 10);

UPDATE products SET price = 150.00, stock_quantity = stock_quantity + 5
WHERE name = 'Тестовый товар';

COMMIT;     -- изменения сохранены навсегда

\echo '--- после COMMIT запись осталась ---'
SELECT product_id, name, price, stock_quantity FROM products WHERE name = 'Тестовый товар';

-- Уборка: удаляем тестовый товар, чтобы данные для запросов остались прежними
BEGIN;
DELETE FROM products WHERE name = 'Тестовый товар';
COMMIT;

\echo '--- после уборки ---'
SELECT COUNT(*) AS products_total FROM products;

-- ---------------------------------------------------------------------
-- Часть 3. Проверка ограничений (запускать ОТДЕЛЬНО, каждая команда даёт ошибку)
-- ---------------------------------------------------------------------
-- 3.1 CHECK: отрицательная цена
-- INSERT INTO products (category_id, name, price) VALUES (1, 'Ошибочный товар', -10);

-- 3.2 FOREIGN KEY: несуществующая категория
-- INSERT INTO products (category_id, name, price) VALUES (999, 'Товар без категории', 100);

-- 3.3 (дополнительно) CHECK: недопустимый статус заказа
-- UPDATE orders SET status = 'unknown' WHERE order_id = 1;

-- 3.4 (дополнительно) UNIQUE: повторный email клиента
-- INSERT INTO customers (full_name, email) VALUES ('Дубль', 'ivan@example.com');

-- Разница между COMMIT и ROLLBACK:
--   COMMIT   — фиксирует все изменения транзакции, они становятся видны другим
--              сессиям и сохраняются даже после перезапуска сервера.
--   ROLLBACK — отменяет все изменения с момента BEGIN, база возвращается
--              в состояние до транзакции.
