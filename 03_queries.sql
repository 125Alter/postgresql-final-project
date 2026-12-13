-- =====================================================================
-- 03_queries.sql — 10 аналитических запросов (PostgreSQL 16)
-- Деньги считаются как quantity * unit_price по order_items.
-- Чтобы не было двойного подсчёта при JOIN, сумма заказа сначала
-- считается отдельно (подзапрос / CTE), а уже потом агрегируется.
-- =====================================================================

-- 1. Цель: 5 самых дорогих товаров в ценовом диапазоне 500–3000 тенге.
--    Конструкции: WHERE, BETWEEN, ORDER BY, LIMIT
SELECT product_id,
       name   AS product_name,
       price  AS product_price
FROM products
WHERE price BETWEEN 500 AND 3000
ORDER BY price DESC
LIMIT 5;

-- 2. Цель: уникальные названия товаров, содержащих «к» (без учёта регистра),
--    из категорий 1 (молочные), 2 (выпечка) и 5 (напитки).
--    Конструкции: ILIKE, IN, DISTINCT
SELECT DISTINCT name AS product_name
FROM products
WHERE name ILIKE '%к%'
  AND category_id IN (1, 2, 5)
ORDER BY product_name;

-- 3. Цель: показать, у каких товаров заполнено описание, а у каких нет.
--    Конструкции: IS NULL / IS NOT NULL, CASE
SELECT product_id,
       name AS product_name,
       CASE
           WHEN description IS NULL THEN 'описание не заполнено'
           ELSE 'описание есть'
       END AS description_status
FROM products
ORDER BY description_status, product_id;

-- 4. Цель: заказы с именем клиента, названием товара и суммой по позиции.
--    Конструкции: INNER JOIN (4 таблицы: orders, customers, order_items, products)
SELECT o.order_id,
       o.order_date::date           AS order_date,
       c.full_name                  AS customer_name,
       p.name                       AS product_name,
       oi.quantity                  AS quantity,
       oi.quantity * oi.unit_price  AS line_total
FROM orders o
INNER JOIN customers   c  ON c.customer_id = o.customer_id
INNER JOIN order_items oi ON oi.order_id   = o.order_id
INNER JOIN products    p  ON p.product_id  = oi.product_id
ORDER BY o.order_id, p.name
LIMIT 20;

-- 5. Цель: найти клиентов, у которых нет ни одного заказа.
--    Конструкции: LEFT JOIN + IS NULL
SELECT c.customer_id,
       c.full_name AS customer_name,
       c.email     AS customer_email
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL
ORDER BY c.customer_id;

-- 6. Цель: по каждому клиенту — число заказов, общая сумма и средний чек.
--    Сумма заказа считается в подзапросе (order_totals), поэтому JOIN
--    с order_items не умножает строки.
--    Конструкции: GROUP BY, COUNT, SUM, AVG
SELECT c.full_name                       AS customer_name,
       COUNT(t.order_id)                 AS orders_count,
       SUM(t.order_total)                AS total_spent,
       ROUND(AVG(t.order_total), 2)      AS avg_order_total
FROM customers c
JOIN (
    SELECT o.order_id, o.customer_id, SUM(oi.quantity * oi.unit_price) AS order_total
    FROM orders o
    JOIN order_items oi ON oi.order_id = o.order_id
    GROUP BY o.order_id, o.customer_id
) AS t ON t.customer_id = c.customer_id
GROUP BY c.customer_id, c.full_name
ORDER BY total_spent DESC;

-- 7. Цель: клиенты с двумя и более заказами (клиент с одним заказом отсеивается).
--    Конструкции: GROUP BY, HAVING
SELECT c.full_name        AS customer_name,
       COUNT(o.order_id)  AS orders_count
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
GROUP BY c.customer_id, c.full_name
HAVING COUNT(o.order_id) >= 2
ORDER BY orders_count DESC, customer_name;

-- 8. Цель: товары, цена которых выше средней цены по всем товарам.
--    Конструкции: подзапрос
SELECT product_id,
       name  AS product_name,
       price AS product_price
FROM products
WHERE price > (SELECT AVG(price) FROM products)
ORDER BY price DESC;

-- 9. Цель: выручка по категориям (без отменённых заказов) и выбор
--    категорий-лидеров — тех, у кого выручка выше средней по категориям.
--    Конструкции: CTE (WITH)
WITH category_revenue AS (
    SELECT cat.name                        AS category_name,
           SUM(oi.quantity * oi.unit_price) AS revenue
    FROM categories cat
    JOIN products    p  ON p.category_id = cat.category_id
    JOIN order_items oi ON oi.product_id = p.product_id
    JOIN orders      o  ON o.order_id    = oi.order_id
    WHERE o.status <> 'cancelled'
    GROUP BY cat.category_id, cat.name
)
SELECT category_name,
       revenue
FROM category_revenue
WHERE revenue > (SELECT AVG(revenue) FROM category_revenue)
ORDER BY revenue DESC;

-- 10. Цель: пронумеровать товары по цене внутри каждой категории
--     (1 — самый дорогой товар категории).
--     Конструкции: оконная функция ROW_NUMBER, OVER, PARTITION BY
SELECT cat.name AS category_name,
       p.name   AS product_name,
       p.price  AS product_price,
       ROW_NUMBER() OVER (PARTITION BY cat.category_id ORDER BY p.price DESC) AS price_rank
FROM products p
JOIN categories cat ON cat.category_id = p.category_id
ORDER BY cat.name, price_rank;
