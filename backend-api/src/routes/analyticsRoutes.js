import { Router } from 'express';
import {
  getTopProducts,
  getProductSales,
  getRevenue,
} from '../controllers/analyticsController.js';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateToken, requireAdmin);

router.get('/top-products', getTopProducts);
router.get('/product-sales', getProductSales);
router.get('/revenue', getRevenue);

export default router;
