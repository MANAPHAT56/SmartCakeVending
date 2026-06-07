import { Router } from 'express';
import { listMachines } from '../controllers/adminController.js';
import { getMachineById } from '../controllers/machineController.js';
import { getSlotsByMachineId } from '../controllers/slotController.js';

const router = Router();

// Public customer-facing machine discovery routes for cakebin-sweet-responsive.
router.get('/machines', listMachines);
router.get('/machines/:machineId', getMachineById);
router.get('/machines/:machineId/slots', getSlotsByMachineId);

export default router;
