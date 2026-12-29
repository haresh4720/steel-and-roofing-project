const fs = require('fs');
const path = require('path');
const { getDb, closeDb } = require('./connection');

function initDatabase() {
  const db = getDb();
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);
  return db;
}

if (require.main === module) {
  initDatabase();
  console.log('Database schema initialized successfully.');
  closeDb();
}

module.exports = { initDatabase };
