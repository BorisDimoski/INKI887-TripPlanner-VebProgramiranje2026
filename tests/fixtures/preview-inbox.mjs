import { simpleParser } from 'mailparser';
import { SMTPServer } from 'smtp-server';

// Тестовите ја читаат пораката што Nodemailer навистина ја испратил преку SMTP.
// Сандачето слуша само на локалниот компјутер и ги чува пораките во меморија.
export async function startPreviewInbox(preview) {
  const inbox = new Map();
  const smtp = new SMTPServer({
    disabledCommands: ['STARTTLS', 'AUTH'],
    authOptional: true,
    disableReverseLookup: true,
    onData(stream, session, done) {
      simpleParser(stream).then(({ text }) => {
        for (const { address } of session.envelope.rcptTo) {
          const messages = inbox.get(address) ?? [];
          messages.push(text);
          inbox.set(address, messages);
        }
        done();
      }, done);
    },
  });
  await new Promise((resolve, reject) => {
    smtp.once('error', reject);
    smtp.listen(0, '127.0.0.1', resolve);
  });
  Object.assign(process.env, {
    SMTP_ENABLED: 'true',
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: String(smtp.server.address().port),
    SMTP_SECURE: 'false',
    SMTP_USER: '',
    SMTP_PASS: '',
    SMTP_FROM: 'preview@pateka.test',
  });
  preview.get('/__test/inbox/:email', (req, res) =>
    res.json(inbox.get(req.params.email) ?? []),
  );
  return smtp;
}
