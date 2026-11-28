import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

test('Во продукција се користат продукциската адреса за поврзување и базата зададена за апликацијата', async () => {
  const mongo = await MongoMemoryServer.create();
  process.env.NODE_ENV = 'production';
  process.env.MONGODB_URI_PRODUCTION = mongo.getUri('test');
  process.env.MONGODB_URI_LOCAL = 'mongodb://127.0.0.1:1/unused';
  process.env.MONGODB_DB_NAME = 'pateka';
  process.env.JWT_SECRET = 'database-selection-test-secret-over-32-characters';
  try {
    const { connectDatabase } = await import('../src/database.js');
    const connection = await connectDatabase();
    assert.equal(connection.name, 'pateka');
    assert.equal((await connection.db.command({ ping: 1 })).ok, 1);
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
});
