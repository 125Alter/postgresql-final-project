// Собирает SQL/main.sql из пронумерованных файлов: npm run sql:build
// Источник правды — файлы 01…04 в корне проекта (их требует ТЗ), main.sql — готовая сборка.
// 05_indexes.sql не включён: он добавляет 22 000+ строк и запускается только в тестовой копии.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parts = ['01_schema.sql', '02_seed.sql', '03_queries.sql', '04_checks.sql'];

let out = `-- =====================================================================
-- SQL/main.sql — главный файл: создание БД, данные, запросы и проверки
-- Собран автоматически из ${parts.join(', ')}
-- (не редактируйте вручную — правьте исходные файлы и запустите: npm run sql:build)
-- Запуск: psql -d grocery_store -f SQL/main.sql
-- 05_indexes.sql сюда не входит: его запускают отдельно в тестовой копии базы.
-- =====================================================================
`;
for (const file of parts) {
  out += `\n\\echo '>>> ${file}'\n` + readFileSync(path.join(root, file), 'utf8') + '\n';
}

mkdirSync(path.join(root, 'SQL'), { recursive: true });
writeFileSync(path.join(root, 'SQL', 'main.sql'), out);
console.log('Собрано: SQL/main.sql');
