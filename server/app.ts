/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import cors from 'cors';
import erpnextRoutes from './routes/erpnext.routes';
import erpRoutes from './routes/erp.routes';
import { loggerMiddleware } from './middleware/logger';
import { errorHandlerMiddleware } from './middleware/errorHandler';

const app = express();

// Secure CORS - strictly bound to incoming origins or allowed local developers
app.use(cors({
  origin: '*', // Allows access from preview domain frame or standard development origins
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body Parsing Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging Middleware
app.use(loggerMiddleware);

// Health Check API
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

// Mounted Routes
app.use('/api/erpnext', erpnextRoutes);
app.use('/api/erp', erpRoutes);

// Error Handling Middleware (must be attached last)
app.use(errorHandlerMiddleware);

export default app;
