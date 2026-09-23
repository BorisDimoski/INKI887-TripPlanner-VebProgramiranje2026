import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mailOptions, sendWelcome } from '../src/services/mail.js';
import nodemailer from 'nodemailer';
test('Optional welcome email uses plain text and contains no password or token', async () => {
  const mail = mailOptions({ name: 'Ана', email: 'ana@example.com', password: 'secret123' });
  assert.equal(mail.to, 'ana@example.com');
  assert.match(mail.text, /Ана/);
  assert.ok(!mail.text.includes('secret123'));
  process.env.SMTP_ENABLED = 'false';
  await sendWelcome({ email: 'nobody@example.com' });
});
test('Welcome email is composed by Nodemailer without sending to a real recipient', async () => {
  const transport = nodemailer.createTransport({ streamTransport: true, buffer: true });
  const result = await transport.sendMail({
    ...mailOptions({ name: 'Ана', email: 'ana@example.com' }),
    from: 'pateka@example.com',
  });
  assert.ok(result.message.length > 0);
  assert.match(result.message.toString(), /To: ana@example.com/);
});
