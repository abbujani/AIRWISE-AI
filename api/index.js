import { createApp } from '../dist-server/server/src/app.js';
import { loadConfig } from '../dist-server/server/src/config.js';

/**
 * Vercel serverless entry point. `npm run build` compiles the shared Express
 * app into dist-server before Vercel packages this function.
 */
const app = createApp(loadConfig());

export default app;
