// productController.js
import productService from '../services/productService.js'; 
// หมายเหตุ: ใน Node.js (ESM) ส่วนใหญ่จำเป็นต้องเติม นามสกุลไฟล์ .js ที่ตอนท้ายของ path ด้วยครับ

const productController = {
  getAll: async (req, res) => {
    try {
      // รับค่าจาก Query String (?page=1&limit=9&search=น้ำ)
      const { page, limit, search } = req.query;
      const result = await productService.getAllProducts(page, limit, search);
      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  getById: async (req, res) => {
    try {
      const product = await productService.getProductById(req.params.id);
      if (!product) return res.status(404).json({ message: 'Product not found' });
      res.status(200).json(product);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  create: async (req, res) => {
    try {
      const newProduct = await productService.createProduct(req.body);
      res.status(201).json(newProduct);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  update: async (req, res) => {
    try {
      const updatedProduct = await productService.updateProduct(req.params.id, req.body);
      res.status(200).json(updatedProduct);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      await productService.deleteProduct(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};

export default productController;