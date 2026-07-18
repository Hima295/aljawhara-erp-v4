/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import app from './server/app';

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    console.log('[ERP-SERVER] Initializing development mode with Vite middleware...');
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    console.log('[ERP-SERVER] Initializing production mode serving static dist files...');
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[ERP-SERVER] Core listening at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('[ERP-SERVER] Fatal initialization failure:', error);
  process.exit(1);
});
