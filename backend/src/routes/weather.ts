import express from 'express';
import {
  getData,
  latestData,
  latestDataAllZones,
  getDayAhead,
  fillMissingData,
  getForecast,
  getHourAhead,
  missingDataGet,
} from '../controllers/weatherController';
import { protectedRoute, sldcAdminRoute } from '../middlewares/auth';

const router = express.Router();

router.get('/loadLatest', latestData);

router.use(protectedRoute);

router.get('/load', getData);
router.get('/loadLatest/allZones', latestDataAllZones);
router.get('/forecast/', getForecast);
router.get('/forecast/dayAhead', getDayAhead);
router.get('/forecast/hourAhead', getHourAhead);
router.get('/missing', sldcAdminRoute, missingDataGet);
router.post('/missing/fill', sldcAdminRoute, fillMissingData);

export { router as weather };
