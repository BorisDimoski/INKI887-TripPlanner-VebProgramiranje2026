import mongoose from 'mongoose';
import { app } from './app.js';
import { config } from './config.js';
import { connectDatabase } from './database.js';
import { User } from './models.js';
import { seedDatabase } from './seed-data.js';
// await го одложува отворањето на портата додека Mongoose не воспостави врска со избраната база.
try {
  await connectDatabase();
  console.log(`MongoDB connected: ${mongoose.connection.name} (${config.production ? 'production URI' : 'local URI'})`);
  // Почетните податоци се внесуваат кога опцијата е вклучена и во базата нема корисници.
  if (process.env.SEED_ON_START === 'true' && !(await User.exists({}))) await seedDatabase();
  const server = app.listen(config.port, () =>
    console.log(`Pateka: http://localhost:${config.port}`),
  );
  // При запирање, серверот ги довршува тековните барања и потоа ја затвора врската со MongoDB.
  const stop = () =>
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
