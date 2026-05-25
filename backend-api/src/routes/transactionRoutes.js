import { Router } from 'express';
import { getTransactionById } from '../controllers/transactionController.js';

const router = Router();

router.get('/:transactionId', getTransactionById);

export default router;
