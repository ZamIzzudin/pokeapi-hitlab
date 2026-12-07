require('dotenv').config();

const app = require('./src/app');
const config = require('./src/config');

// require database: tabel dibuat + seed data dijalankan saat startup
require('./src/lib/database');

app.listen(config.app.port, () => {
  console.log('=====================================');
  console.log('  Pokemon API');
  console.log('=====================================');
  console.log(`ENV      : ${config.app.env}`);
  console.log(`Database : ${config.db.file}`);
  console.log(`Base URL : http://localhost:${config.app.port}${config.app.apiPrefix}`);
  console.log('=====================================');
});
