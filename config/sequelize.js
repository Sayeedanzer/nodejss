// import { Sequelize } from 'sequelize';
// import dotenv from 'dotenv';
// dotenv.config();

// const sequelize = new Sequelize({
//   database: process.env.DB_NAME,       // "lms_db_2"
//   username: process.env.DB_USER,       // "root"
//   password: process.env.DB_PASS,       // "Anvesh@5289"
//   host: process.env.DB_HOST,           // "localhost"
//   dialect: 'mysql',
//   timezone: '+05:30',                  // IST
//   logging: false                       // disable SQL logs
// });

// export default sequelize;
import { Sequelize } from 'sequelize';
import { dbConfig } from './config.js';

const sequelize = new Sequelize({
  database: dbConfig.database,
  username: dbConfig.username,
  password: dbConfig.password,
  host: dbConfig.host,
  dialect: dbConfig.dialect,
  timezone: dbConfig.timezone,
  logging: false,
});

export default sequelize;
