import mongoose from 'mongoose';
import { config, checkConfig } from './config.js';

// Стартувањето на серверот, внесувањето почетни податоци и проверката на врската ја користат истата база.
export async function connectDatabase() {
  checkConfig();
  await mongoose.connect(config.mongoUri, {
    dbName: config.mongoDbName,
    serverSelectionTimeoutMS: 10000,
  });
  return mongoose.connection;
}
