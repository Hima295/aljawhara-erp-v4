/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  status?: number;
  code?: string;
  details?: any;
}

export const errorHandlerMiddleware = (
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error('[SERVER-ERROR]', err);

  const status = err.status || 500;
  
  res.status(status).json({
    success: false,
    error: {
      message: err.message || 'An unexpected error occurred inside the ERPNext Integration Backend',
      code: err.code || 'INTERNAL_SERVER_ERROR',
      details: err.details || null,
      timestamp: new Date().toISOString()
    }
  });
};
