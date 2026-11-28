import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Скриптите dev и build од package.json ја користат оваа конфигурација. Додатокот за React овозможува работа со JSX.
export default defineConfig({
  plugins: [react()],
  // Во развој Vite ги препраќа /api и /wireframes до Express на порта 5000, па клиентот може да користи релативни адреси.
  server: { proxy: { '/api': 'http://127.0.0.1:5000', '/wireframes': 'http://127.0.0.1:5000' } },
});
