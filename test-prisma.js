// Проверка подключения к БД: node test-prisma.js
import { prisma } from './config/db.js';

const [categories, customers, products, orders, items] = await Promise.all([
  prisma.categories.count(),
  prisma.customers.count(),
  prisma.products.count(),
  prisma.orders.count(),
  prisma.order_items.count(),
]);

console.log({ categories, customers, products, orders, order_items: items });
await prisma.$disconnect();
