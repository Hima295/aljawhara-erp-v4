/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response, NextFunction } from 'express';

export const loggerMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const start = performance.now();
  
  res.on('finish', () => {
    const elapsed = Math.round(performance.now() - start);
    console.log(`[ERP-BACKEND] ${req.method} ${req.originalUrl} | Status: ${res.statusCode} | Latency: ${elapsed}ms | IP: ${req.ip}`);
  });

  next();
};
