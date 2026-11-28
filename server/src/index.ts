import { config as loadDotenv } from 'dotenv';
import { createApp } from './app.js';
import { loadConfig } from './config.js';

loadDotenv();

const config = loadConfig();
const app = createApp(config);
const server = app.listen(config.PORT, () => {
  console.log(`[airwise-api] listening on http://localhost:${config.PORT} (AI configured: ${config.GEMINI_API_KEY.length > 0})`);
});

const shutdown = (signal: string) => {
  console.log(`[airwise-api] ${signal} received, closing server`);
  server.close(() => process.exit(0));
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
