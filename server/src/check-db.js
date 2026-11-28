import mongoose from 'mongoose';
import { connectDatabase } from './database.js';
import { config } from './config.js';

// Проверката ја чита состојбата на базата без да внесува почетни податоци, да регистрира корисници или да иницијализира модели.
try {
  const connection = await connectDatabase();
  await connection.db.command({ ping: 1 });
  console.log(`Connection successful: ${config.production ? 'production URI' : 'local URI'}`);
  console.log(`Database: ${connection.name}`);
  const collections = await connection.db.listCollections({}, { nameOnly: true }).toArray();
  console.log(`Collections: ${collections.map(item => item.name).join(', ') || '(empty)'}`);
} catch (error) {
  if (/bad auth|authentication failed/i.test(error.message)) {
    console.error('Atlas authentication failed. Check the Database Access username/password in MONGODB_URI_PRODUCTION. This is not your Atlas website login.');
  } else {
    console.error(`Database connection failed (${error.codeName || error.code || error.name}). Check the URI, database credentials and Atlas Network Access.`);
  }
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
