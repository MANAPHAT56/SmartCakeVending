import { Router } from 'express';
import {
  createRegistrationRequest,
  kioskLogin,
} from '../controllers/machineRegistrationController.js';

const router = Router();

router.post('/registration-requests', createRegistrationRequest);
router.post('/kiosk-login', kioskLogin);

export default router;
