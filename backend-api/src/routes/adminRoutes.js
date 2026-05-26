import { Router } from 'express';
import {
  createUploadPresign,
  getMachineSlots,
  listProducts,
  updateSlot,
  updateMachineStatus, // ← เพิ่ม
  listMachines
} from '../controllers/adminController.js';


const router = Router();
router.get('/machines', listMachines);
router.put('/machines/:machineId/status', updateMachineStatus); // ← เพิ่ม
router.get('/products', listProducts);
router.get('/machines/:machineId/slots', getMachineSlots);
router.put('/machines/:machineId/slots/:slotNumber', updateSlot);
router.post('/uploads/presign', createUploadPresign);


export default router;
