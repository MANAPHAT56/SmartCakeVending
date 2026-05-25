import cors from 'cors';
import express from 'express';
import routes from './routes/index.js';
import webhookRoutes from './routes/webhookRoutes.js';
import { accessLogMiddleware } from './middleware/accessLogMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.set('trust proxy', true);
app.use(cors());
app.use(accessLogMiddleware);

// Stripe requires the raw body for webhook signature verification.
app.use(
  '/api/webhook',
  express.raw({ type: 'application/json' }),
  webhookRoutes,
);

app.use(express.json());
app.use('/api', routes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
