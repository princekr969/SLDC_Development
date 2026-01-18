import express from 'express';
import { getZones } from '../controllers/zoneController';

const router = express.Router();

router.get('/', getZones);

export { router as zone };
