import { Router } from 'express';
import {
  approveRegistrationRequest,
  createRegistrationCode,
  deleteRegistrationCode,
  getRegistrationRequest,
  listRegistrationCodes,
  listRegistrationRequests,
  rejectRegistrationRequest,
} from '../controllers/machineRegistrationController.js';

const router = Router();

router.get('/registration-codes', listRegistrationCodes);
router.post('/registration-codes', createRegistrationCode);
router.delete('/registration-codes/:id', deleteRegistrationCode);

router.get('/registration-requests', listRegistrationRequests);
router.get('/registration-requests/:id', getRegistrationRequest);
router.post('/registration-requests/:id/approve', approveRegistrationRequest);
router.post('/registration-requests/:id/reject', rejectRegistrationRequest);

export default router;
