import cors from 'cors';
import express from 'express';
import cookieParser from 'cookie-parser'; // 1. เพิ่มการ Import cookie-parser
import routes from './routes/index.js';
import webhookRoutes from './routes/webhookRoutes.js';
import { accessLogMiddleware } from './middleware/accessLogMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.set('trust proxy', true);
const allowedOrigins = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : [];
// 2. แก้ไข CORS ให้รองรับการรับ-ส่ง Cookie (Credentials)
const allowedOrigins = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : [];
// 2. แก้ไข CORS ให้รองรับการรับ-ส่ง Cookie (Credentials)
app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: [
    'GET',
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
    'OPTIONS'
  ],
  credentials: true
}));

app.use(accessLogMiddleware);

// 3. เรียกใช้งาน cookie-parser (ต้องอยู่ก่อนตัวจัดการ Route ต่างๆ)
app.use(cookieParser());

// Stripe requires the raw body for webhook signature verification.
app.use(
  '/webhooks',
  express.raw({ type: 'application/json' }),
  webhookRoutes,
);

app.use(express.json());
app.use('/api', routes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
