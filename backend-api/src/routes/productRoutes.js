// productRoutes.js
import express from 'express';
import productController from '../controllers/productController.js'; 
// อย่าลืมเติม .js ที่ท้ายชื่อไฟล์สำหรับ Local path นะครับ เพื่อป้องกัน Node.js ฟ้อง Error

const router = express.Router();

router.get('/', productController.getAll);
router.get('/:id', productController.getById);
router.post('/', productController.create);
router.put('/:id', productController.update);
router.delete('/:id', productController.delete);
router.patch('/:id/restore', productController.restore);
export default router;