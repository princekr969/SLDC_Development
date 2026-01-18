import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { Request, Response } from 'express';
import { admin } from './routes/admin';
import { auth } from './routes/auth';
import { data } from './routes/data';
import { zone } from './routes/zone';
import { weather } from './routes/weather';
import { initScadaService } from './service/scada';
import { initOpenMeteoService } from './service/openmeteo';
import { initForecastService } from './service/forecast';
import { jwtStrategy } from './middlewares/auth';

const PORT = Number(process.env.PORT) || 3000;

const corsOptions: cors.CorsOptions = {
  origin: 'http://localhost:5173',
  credentials: true,
};

const app = express();

app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cookieParser());
app.use(express.json({ limit: '50mb' }));
app.use(cors(corsOptions));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

initScadaService();
initOpenMeteoService();
initForecastService();

app.use(jwtStrategy);

app.use('/auth', auth);
app.use('/admin', admin);
app.use('/data', data);
app.use('/zone/', zone);
app.use('/weather/', weather);

app.get('/', (req: Request, res: Response) => {
  res.send('Hello world!');
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
