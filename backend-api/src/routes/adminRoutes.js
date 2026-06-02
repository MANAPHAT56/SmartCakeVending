import { Router } from 'express';
import {
  createUploadPresign,
  getMachineSlots,
  listProducts,
  updateSlot,
  updateMachine,
  updateMachineStatus, // ← เพิ่ม
  listMachines,
  openSlot,
  getAdminLogs,
} from '../controllers/adminController.js';


const router = Router();
router.post('/machines/:machineId/open-slot', openSlot);
router.get('/machines', listMachines);
router.put('/machines/:machineId', updateMachine);
router.put('/machines/:machineId/status', updateMachineStatus); // ← เพิ่ม
router.get('/products', listProducts);
router.get('/machines/:machineId/slots', getMachineSlots);
router.put('/machines/:machineId/slots/:slotNumber', updateSlot);
router.post('/uploads/presign', createUploadPresign);
router.get('/logs', getAdminLogs);
export default router;
