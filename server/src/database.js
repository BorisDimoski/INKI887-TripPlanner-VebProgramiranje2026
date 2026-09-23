import mongoose from 'mongoose';
import { config, checkConfig } from './config.js';

// Startup, seed and connection checks must all select the same database.
export async function connectDatabase() {
  checkConfig();
  await mongoose.connect(config.mongoUri, {
    dbName: config.mongoDbName,
    serverSelectionTimeoutMS: 10000,
  });
  return mongoose.connection;
}
