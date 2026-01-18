import express from 'express';
import {
  createUser,
  deleteUser,
  editUser,
  getAllUsers,
  changePassword,
} from '../controllers/adminController';
import { sldcAdminRoute } from '../middlewares/auth';

const router = express.Router();

router.use('/', sldcAdminRoute);

router.post('/createUser', createUser);
router.post('/deleteUser', deleteUser);
router.post('/editUser/:id', editUser);
router.post('/allUser', getAllUsers);
router.post('/changePassword', changePassword);

export { router as admin };
