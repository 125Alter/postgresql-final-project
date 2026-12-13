// Создаёт базу (если её нет) и выполняет SQL/main.sql: npm run db:setup
// Нужен установленный psql (входит в PostgreSQL). ВНИМАНИЕ: таблицы пересоздаются заново.
import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('В .env не задан DATABASE_URL');
  process.exit(1);
}

const url = new URL(databaseUrl);
const dbName = decodeURIComponent(url.pathname.slice(1));
const adminUrl = new URL(databaseUrl);
adminUrl.pathname = '/postgres';

// 1. Создать базу, если её ещё нет
const admin = new pg.Client({ connectionString: adminUrl.toString() });
await admin.connect();
const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
if (exists.rowCount === 0) {
  await admin.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
  console.log(`База ${dbName} создана`);
}
await admin.end();

// 2. Выполнить главный SQL-файл (вывод запросов скрыт, ошибки показываются)
const result = spawnSync(
  'psql',
  [databaseUrl, '-v', 'ON_ERROR_STOP=1', '-q', '-f', path.join(root, 'SQL', 'main.sql')],
  {
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, PGOPTIONS: '-c client_min_messages=warning' }, // без служебных NOTICE
  },
);
if (result.error) {
  console.error('Не найден psql. Добавьте папку bin от PostgreSQL в PATH или запустите вручную:');
  console.error(`  psql -d ${dbName} -f SQL/main.sql`);
  process.exit(1);
}
if (result.status !== 0) process.exit(result.status ?? 1);
console.log('Готово: схема, данные, запросы и проверки выполнены (SQL/main.sql)');
