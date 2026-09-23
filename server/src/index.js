import mongoose from 'mongoose';
import { app } from './app.js';
import { config } from './config.js';
import { connectDatabase } from './database.js';
import { User } from './models.js';
import { seedDatabase } from './seed-data.js';
try {
  await connectDatabase();
  console.log(`MongoDB connected: ${mongoose.connection.name} (${config.production ? 'production URI' : 'local URI'})`);
  // Initialize a new database only; existing records are never overwritten.
  if (process.env.SEED_ON_START === 'true' && !(await User.exists({}))) await seedDatabase();
  const server = app.listen(config.port, () =>
    console.log(`Pateka: http://localhost:${config.port}`),
  );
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
