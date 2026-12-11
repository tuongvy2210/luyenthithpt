import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import env from './config/env';
import ApiError from './utils/ApiError';
import routes from './routes';
import { notFound, errorHandler } from './middlewares/error.middleware';

const app = express();

// Khi chạy sau nginx: tin X-Forwarded-For để rate limit tính theo IP thật của người dùng
if (env.trustProxy) app.set('trust proxy', env.trustProxy);

if (env.nodeEnv !== 'test') {
  app.use(
    morgan('dev', {
      stream: {
        write: (message: string) => {
          process.stdout.write(message);
        },
      },
    })
  );
}

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, cb) => {
      // Cho phép Postman/curl (không có Origin) và các origin khai báo trong .env
      if (!origin || env.corsOrigins.includes(origin)) return cb(null, true);
      cb(new ApiError(403, 'CORS policy violation'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Static serving for public uploaded files (e.g. /uploads/avatars/...)
app.use('/uploads', express.static(path.resolve(__dirname, '../public/uploads')));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
