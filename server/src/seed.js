import mongoose from 'mongoose';
import { connectDatabase } from './database.js';
import { seedDatabase } from './seed-data.js';
// Командата ја користи истата конфигурација за поврзување како серверот.
try {
  await connectDatabase();
  console.log((await seedDatabase()).message);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
