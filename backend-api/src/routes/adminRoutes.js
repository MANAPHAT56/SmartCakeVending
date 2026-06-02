import { Router } from 'express';
import {
  createMachine,
  createUploadPresign,
  deleteMachine,
  getAdminLogs,
  getMachineDetail,
  getMachineSlots,
  listMachines,
  listProducts,
  openSlot,
  restoreMachine,
  updateMachine,
  updateMachineStatus,
  updateSlot,
} from '../controllers/adminController.js';
import adminMachineRoutes from '../modules/admin-machines/machineRoutes.js';

const router = Router();

router.use('/', adminMachineRoutes);

router.get('/machines', listMachines);
router.post('/machines', createMachine);
router.get('/machines/:machineId', getMachineDetail);
router.patch('/machines/:machineId', updateMachine);
router.put('/machines/:machineId', updateMachine);
router.delete('/machines/:machineId', deleteMachine);
router.post('/machines/:machineId/restore', restoreMachine);
router.put('/machines/:machineId/status', updateMachineStatus);
router.post('/machines/:machineId/open-slot', openSlot);
router.get('/machines/:machineId/slots', getMachineSlots);
router.put('/machines/:machineId/slots/:slotNumber', updateSlot);

router.get('/products', listProducts);
router.post('/uploads/presign', createUploadPresign);
router.get('/logs', getAdminLogs);

export default router;
