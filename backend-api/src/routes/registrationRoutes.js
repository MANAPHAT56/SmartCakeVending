import { Router } from 'express';
import {
  createRegistrationRequest,
  getPublicRegistrationRequestStatus,
  kioskLogin,
} from '../controllers/machineRegistrationController.js';

const router = Router();

router.post('/registration-requests', createRegistrationRequest);
router.get('/registration-requests/:id/status', getPublicRegistrationRequestStatus);
router.post('/kiosk-login', kioskLogin);

export default router;
