// За тестовите во прелистувач и локалниот преглед се користи посебна привремена база.
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import express from 'express';
const preview = express();
const port = Number(process.env.PREVIEW_PORT || 5000);
process.env.CLIENT_ORIGIN = `http://127.0.0.1:${port}`;
process.env.JWT_SECRET = 'browser-test-secret-at-least-thirty-two-characters';
process.env.ADMIN_EMAIL = 'admin@pateka.test';
process.env.ADMIN_PASSWORD = 'PreviewAdmin123!';
process.env.SMTP_ENABLED = 'false';
process.env.ENABLE_DB_TOOLS = 'false';
// Само Playwright го вклучува локалното тест-сандаче пред вчитувањето на серверските поставки.
let inbox;
if (process.env.PREVIEW_CAPTURE_MAIL === 'true') {
  const { startPreviewInbox } = await import('../../tests/fixtures/preview-inbox.mjs');
  inbox = await startPreviewInbox(preview);
}
const { app } = await import('../src/app.js');
const { seedDatabase } = await import('../src/seed-data.js');
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
await seedDatabase();
preview.use(app);
const server = preview.listen(port, '127.0.0.1', () =>
  console.log(`Pateka test preview: http://127.0.0.1:${port} (temporary data)`),
);
async function stop() {
  server.close();
  if (inbox) await new Promise((resolve) => inbox.close(resolve));
  await mongoose.disconnect();
  await mongo.stop();
  process.exit(0);
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
