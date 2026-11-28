import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { router } from './routes.js';
import { errorHandler } from './middleware.js';
import { config } from './config.js';
import { specification } from './swagger.js';
export const app = express();
app.disable('x-powered-by');
if (config.production) app.set('trust proxy', 1);
// Прелистувачот може да го повика API од конфигурираното потекло.
app.use(cors({ origin: config.origin }));
app.use(express.json({ limit: '32kb' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/swagger.json', (req, res) => res.json(specification));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(specification));
app.use('/api', router);
app.use('/api', (req, res) => res.status(404).json({ message: 'API адресата не постои.' }));
app.use('/wireframes', express.static(fileURLToPath(new URL('../../wireframes', import.meta.url))));
// По продукциската изградба Express ги испорачува и датотеките на React.
const client = fileURLToPath(new URL('../../client/dist', import.meta.url));
if (existsSync(client)) {
  app.use(express.static(client));
  app.get('/{*path}', (req, res) => res.sendFile(`${client}/index.html`));
}
app.use(errorHandler);
