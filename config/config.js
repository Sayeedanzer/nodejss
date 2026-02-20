import dotenv from 'dotenv';
dotenv.config();

const isProduction = true;

export const dbConfig = {
  username: isProduction ? process.env.DB_USER_PROD : process.env.DB_USER,
  password: isProduction ? process.env.DB_PASS_PROD : process.env.DB_PASS,
  database: isProduction ? process.env.DB_NAME_PROD : process.env.DB_NAME,
  host: isProduction ? process.env.DB_HOST_PROD : process.env.DB_HOST,
  dialect: 'mysql',
  timezone: '+05:30',
};


export default {
  development: {
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    dialect: 'mysql',
    timezone: '+05:30',
  },
  production: {
    username: process.env.DB_USER_PROD,
    password: process.env.DB_PASS_PROD,
    database: process.env.DB_NAME_PROD,
    host: process.env.DB_HOST_PROD,
    dialect: 'mysql',
    timezone: '+05:30',
  },
};
