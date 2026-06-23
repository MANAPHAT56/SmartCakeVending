import { Router } from 'express';
import {
  createUploadPresign,
  getAdminLogs,
  getMachineSlots,
  openSlot,
  openSlots,
  updateMachineStatus,
} from '../controllers/adminController.js';
import adminMachineRoutes from '../modules/admin-machines/machineRoutes.js';

const router = Router();

// ── machineController ทำแล้ว (CRUD + slots PATCH/PUT) ──────────────────────
router.use('/', adminMachineRoutes);

// ── เหลือเฉพาะอันที่ machineController ไม่มี ───────────────────────────────
router.put('/machines/:machineId/status', updateMachineStatus);
router.post('/machines/:machineId/open-slot', openSlot);
router.post('/machines/:machineId/open-slots', openSlots);
router.get('/machines/:machineId/slots', getMachineSlots);
router.post('/uploads/presign', createUploadPresign);
router.get('/logs', getAdminLogs);

export default router;