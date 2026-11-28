import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mailOptions, sendWelcome } from '../src/services/mail.js';
import nodemailer from 'nodemailer';
test('Изборната порака за добредојде содржи обичен текст без лозинка или токен', async () => {
  const mail = mailOptions({ name: 'Ана', email: 'ana@example.com', password: 'secret123' });
  assert.equal(mail.to, 'ana@example.com');
  assert.match(mail.text, /Ана/);
  assert.ok(!mail.text.includes('secret123'));
  process.env.SMTP_ENABLED = 'false';
  await sendWelcome({ email: 'nobody@example.com' });
});
test('Nodemailer ја составува пораката за добредојде без да ја испрати до вистински примач', async () => {
  const transport = nodemailer.createTransport({ streamTransport: true, buffer: true });
  const result = await transport.sendMail({
    ...mailOptions({ name: 'Ана', email: 'ana@example.com' }),
    from: 'pateka@example.com',
  });
  assert.ok(result.message.length > 0);
  assert.match(result.message.toString(), /To: ana@example.com/);
});
