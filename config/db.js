// import mysql from 'mysql2/promise';
// import dotenv from 'dotenv';
// dotenv.config();

// const db = mysql.createPool({
//   host: process.env.DB_HOST,
//   user: process.env.DB_USER,
//   password: process.env.DB_PASS,
//   database: process.env.DB_NAME,
//   timezone: '+05:30',
// });


// export default db;
import mysql from 'mysql2/promise';
import { dbConfig } from './config.js';

const db = mysql.createPool({
  host: dbConfig.host,
  user: dbConfig.username,
  password: dbConfig.password,
  database: dbConfig.database,
  timezone: dbConfig.timezone,
});

export default db;
