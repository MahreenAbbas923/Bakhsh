import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createApiRouter } from './presentation/routes/api.js';
import { notFound,errorHandler } from './presentation/middleware/errorHandler.js';
import type { RegisterUser } from './application/use-cases/RegisterUser.js';
export function createApp(config:{FRONTEND_URL:string},deps?:{registerUser:RegisterUser}) {
  const app=express();
  app.disable('x-powered-by');
  app.use(helmet());app.use(cors({origin:config.FRONTEND_URL}));
  app.use(express.json({limit:'100kb'}));
  app.use(morgan('combined',{skip:()=>process.env.NODE_ENV==='test'}));
  app.use('/api',createApiRouter(deps));
  app.use(notFound);app.use(errorHandler);
  return app;
}