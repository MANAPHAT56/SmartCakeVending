import { Router } from 'express';
import { listMachines,getMachineById } from '../controllers/machineController.js';
import { getSlotsByMachineId } from '../controllers/slotController.js';

const router = Router();

router.get('/', listMachines);
router.get('/:machineId', getMachineById);          
router.get('/:machineId/slots', getSlotsByMachineId);

export default router;
