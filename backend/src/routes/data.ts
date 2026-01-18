import express from 'express';
import {
  getData,
  latestData,
  latestDataAllZones,
  getDayAhead,
  fillMissingData,
  getForecast,
  getHourAhead,
  getMidTermData,
  missingDataGet,
} from '../controllers/dataController';
import { protectedRoute, sldcAdminRoute } from '../middlewares/auth';

const router = express.Router();

router.get('/loadLatest', latestData);

router.use(protectedRoute);

router.get('/load', getData);
router.get('/loadLatest/allZones', latestDataAllZones);
router.get('/forecast/', getForecast);
router.get('/forecast/dayAhead', getDayAhead);
router.get('/forecast/hourAhead', getHourAhead);
router.get('/forecast/mtlf', getMidTermData);
router.get('/missing', sldcAdminRoute, missingDataGet);
router.post('/missing/fill', sldcAdminRoute, fillMissingData);

export { router as data };
