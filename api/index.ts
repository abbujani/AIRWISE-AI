import { createApp } from '../server/src/app';
import { loadConfig } from '../server/src/config';

/**
 * Vercel serverless entry point. The same Express app runs locally via
 * `npm run dev:api` and as a serverless function in production.
 */
const app = createApp(loadConfig());

export default app;
