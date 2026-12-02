import {readFile} from 'node:fs/promises';
import {database} from '../lib/database.js';

const db = database();
try {
  const sql = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
  await db.query('BEGIN;\n' + sql + '\nCOMMIT;');
  console.log('Tablas de Bishú listas.');
} finally {
  await db.end();
}
