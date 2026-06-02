import productService from '../services/productService.js';
import {
  logProductCreated,
  logProductUpdated,
  logProductDeleted,
  logProductRestored,
} from '../utils/audit-log.js';
import { success } from '../utils/apiResponse.js';  // ← เพิ่มบรรทัดนี้
const productController = {
getAll: async (req, res, next) => {
  try {
    const { page, limit, search, sort_by: sortBy, sort_order: sortOrder } = req.query;
    const includeDeleted = req.query.include_deleted === 'true';
    const result = await productService.getAllProducts(
      page,
      limit,
      search,
      includeDeleted,
      sortBy,
      sortOrder,
    );
    return success(res, result);  // ← แก้จาก res.status(200).json(result)
  } catch (err) {
    next(err);
  }
},

  getBestSellers: async (req, res, next) => {
    try {
      const result = await productService.getBestSellerProducts(req.query.limit);
      return success(res, result);
    } catch (err) {
      next(err);
    }
  },

  getById: async (req, res, next) => {
    try {
      const product = await productService.getProductById(req.params.id);
      if (!product) return res.status(404).json({ message: 'ไม่พบสินค้า' });
      res.status(200).json(product);
    } catch (err) {
      next(err);
    }
  },

  create: async (req, res, next) => {
    try {
      const newProduct = await productService.createProduct(req.body);

      await logProductCreated({
        userId:    req.user.id,
        productId: newProduct.id,
        name:      newProduct.name,
        price:     Number(newProduct.price),
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });

      res.status(201).json(newProduct);
    } catch (err) {
      next(err);
    }
  },

 update: async (req, res, next) => {
  try {
    const before = await productService.getProductById(req.params.id);
    const updatedProduct = await productService.updateProduct(req.params.id, req.body);

    await logProductUpdated({
      userId:    req.user.id,
      productId: updatedProduct.id,
      before: {
        name:        before.name,
        price:       Number(before.price),
        description: before.description      ?? null,
        imageUrl:    before.image_url ?? null,
      },
      after: {
        name:        updatedProduct.name,
        price:       Number(updatedProduct.price),
        description: updatedProduct.description ?? null,
        imageUrl:    updatedProduct.image_url ?? null,
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.status(200).json(updatedProduct);
  } catch (err) {
    next(err);
  }
},

 

  delete: async (req, res, next) => {
    try {
      const before = await productService.getProductById(req.params.id);
      await productService.deleteProduct(req.params.id);

      await logProductDeleted({
        userId:    req.user.id,
        productId: before.id,
        name:      before.name,
        price:     Number(before.price),
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });

      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },

  // PATCH /products/:id/restore
  restore: async (req, res, next) => {
    try {
      const restoredProduct = await productService.restoreProduct(req.params.id);

      await logProductRestored({
        userId:    req.user.id,
        productId: restoredProduct.id,
        name:      restoredProduct.name,
        price:     Number(restoredProduct.price),
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });

      res.status(200).json(restoredProduct);
    } catch (err) {
      next(err);
    }
  },
};

export default productController;
