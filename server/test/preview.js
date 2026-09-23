// Temporary database for browser tests and local review; never uses the user's database.
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
process.env.JWT_SECRET = 'browser-test-secret-at-least-thirty-two-characters';
process.env.ADMIN_EMAIL = 'admin@pateka.test';
process.env.ADMIN_PASSWORD = 'PreviewAdmin123!';
process.env.SMTP_ENABLED = 'false';
process.env.ENABLE_DB_TOOLS = 'false';
const { app } = await import('../src/app.js');
const { seedDatabase } = await import('../src/seed-data.js');
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
await seedDatabase();
const server = app.listen(5000, '127.0.0.1', () =>
  console.log('Pateka test preview: http://127.0.0.1:5000 (temporary data)'),
);
async function stop() {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
  process.exit(0);
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
