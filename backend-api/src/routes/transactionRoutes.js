import { Router } from 'express';
import { getTransactionById, getAllTransactions } from '../controllers/transactionController.js';

const router = Router();

// เพิ่ม Route สำหรับดึงข้อมูลทั้งหมดพร้อม Pagination & Filter
router.get('/', getAllTransactions);
router.get('/:transactionId', getTransactionById);

export default router;