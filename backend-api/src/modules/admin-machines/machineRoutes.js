import { Router } from 'express';
import {
  createMachine,
  deleteMachine,
  getMachine,
  listMachines,
  restoreMachine,
  searchProducts,
  updateMachine,
  updateMachineSlot,
} from './machineController.js';

const router = Router();

router.get('/products', searchProducts);

router.get('/machines', listMachines);
router.post('/machines', createMachine);
router.get('/machines/:uuid', getMachine);
router.patch('/machines/:uuid', updateMachine);
router.delete('/machines/:uuid', deleteMachine);
router.post('/machines/:uuid/restore', restoreMachine);
router.patch('/machines/:uuid/slots/:slotNumber', updateMachineSlot);
router.put('/machines/:uuid/slots/:slotNumber', updateMachineSlot);

export default router;
