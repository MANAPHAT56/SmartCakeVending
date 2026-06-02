// productRoutes.js
import express from 'express';
import productController from '../controllers/productController.js';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', productController.getAll);
router.get('/best-sellers', productController.getBestSellers);
router.get('/:id', productController.getById);
router.post('/', authenticateToken, requireAdmin, productController.create);
router.put('/:id', authenticateToken, requireAdmin, productController.update);
router.delete('/:id', authenticateToken, requireAdmin, productController.delete);
router.patch('/:id/restore', authenticateToken, requireAdmin, productController.restore);
export default router;
