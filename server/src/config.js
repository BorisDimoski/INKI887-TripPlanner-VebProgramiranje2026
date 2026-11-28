import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

// NODE_ENV одредува која адреса за MongoDB се користи при стартување.
export const config = {
  port: Number(process.env.PORT || 5000),
  production: process.env.NODE_ENV === 'production',
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  resetLifetimeMinutes: 30,
  secret: process.env.JWT_SECRET,
  dbTools: process.env.ENABLE_DB_TOOLS === 'true',
  mongoDbName: process.env.MONGODB_DB_NAME || 'pateka',
  mongoUri:
    process.env.NODE_ENV === 'production'
      ? process.env.MONGODB_URI_PRODUCTION
      : process.env.MONGODB_URI_LOCAL,
};
// Пред поврзување се проверуваат адресата на базата и клучот за потпишување токени.
export function checkConfig() {
  if (!config.mongoUri)
    throw new Error('Пополнете го MongoDB URI во server/.env за избраната околина.');
  if (!config.secret || config.secret.length < 32 || config.secret.startsWith('replace-'))
    throw new Error('Поставете уникатен JWT_SECRET со најмалку 32 знаци.');
}
