import 'dotenv/config';
import express from 'express';

import categoriesRoutes from './routes/categories.routes.js';
import productsRoutes from './routes/products.routes.js';
import customersRoutes from './routes/customers.routes.js';
import ordersRoutes from './routes/orders.routes.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Проверка, что сервер жив
app.get('/', (req, res) => {
  res.json({ name: 'Alternate Store API', status: 'ok' });
});

// Подключение маршрутов
app.use('/api/categories', categoriesRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/orders', ordersRoutes);

// 404 — маршрут не найден
app.use((req, res) => {
  res.status(404).json({ error: `Маршрут ${req.method} ${req.originalUrl} не найден` });
});

// Единый обработчик ошибок: HttpError и коды Prisma -> понятный ответ
app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ error: err.message });

  if (err.code === 'P2025') return res.status(404).json({ error: 'Запись не найдена' });
  if (err.code === 'P2002') return res.status(409).json({ error: 'Такое значение уже существует' });
  if (err.code === 'P2003') {
    return res.status(409).json({ error: 'Нарушена связь с другой таблицей (внешний ключ)' });
  }
  if (err.name === 'PrismaClientValidationError') {
    return res.status(400).json({ error: 'Неверный формат данных' });
  }
  // Нарушение CHECK (цена < 0 и т.п.) приходит из PostgreSQL с кодом 23514
  const pgCode = err.cause?.originalCode ?? err.meta?.driverAdapterError?.cause?.originalCode;
  if (pgCode === '23514') {
    return res.status(400).json({ error: 'Данные нарушают ограничение базы (CHECK)' });
  }

  console.error(err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

app.listen(PORT, () => console.log(`API запущен: http://localhost:${PORT}`));
