import { existsSync } from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { app } from './app.ts';
import { config } from './config.ts';
import { startWorker } from './pipeline.ts';
import { voiceReady } from './voice/kokoro.ts';

startWorker();
serve({ fetch: app.fetch, port: config.port }, i => {
  console.log(`KAVi Skit Studio is running at http://localhost:${i.port}`);
  if (!voiceReady()) console.log('Free voices are not installed yet. Run: npm run setup');
  if (!existsSync(path.join(config.root, 'web/dist/index.html'))) console.log('The interface is not built yet. Run: npm run build');
});
