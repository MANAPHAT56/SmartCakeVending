import { prisma } from '../lib/prisma.js';
import { formatProductPublic, normalizeProductImageKey, resolveProductOrderBy } from '../utils/productDto.js';

const productService = {
  getAllProducts: async (
    page = 1,
    limit = 9,
    search = '',
    includeDeleted = false,
    sortBy = 'created_at',
    sortOrder = 'desc',
  ) => {
    const skip = (page - 1) * limit;

    const whereCondition = {
      ...(includeDeleted ? {} : { isDeleted: false }),
      ...(search ? { name: { contains: search } } : {}),
    };

    const orderBy =
      sortBy === 'created_at' && includeDeleted
        ? [{ isDeleted: 'desc' }, { deletedAt: 'desc' }, resolveProductOrderBy(sortBy, sortOrder)]
        : [resolveProductOrderBy(sortBy, sortOrder)];

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: whereCondition,
        skip,
        take: parseInt(limit, 10),
        orderBy,
      }),
      prisma.product.count({ where: whereCondition }),
    ]);

    return {
      data: products.map(formatProductPublic),
      meta: {
        total,
        currentPage: parseInt(page, 10),
        totalPages: Math.ceil(total / limit),
        limit: parseInt(limit, 10),
      },
    };
  },

  getBestSellerProducts: async (limit = 4) => {
    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 4, 1), 20);

    const products = await prisma.product.findMany({
      where: {
        isDeleted: false,
        salesCount: { gt: 0 },
      },
      take: safeLimit,
      orderBy: [
        { salesCount: 'desc' },
        { totalRevenue: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    return {
      data: products.map(formatProductPublic),
      meta: {
        total: products.length,
        currentPage: 1,
        totalPages: 1,
        limit: safeLimit,
      },
    };
  },

  getProductById: async (id) => {
    const product = await prisma.product.findFirst({
      where: {
        id: parseInt(id, 10),
        isDeleted: false,
      },
    });
    if (!product) return null;
    return formatProductPublic(product);
  },

  createProduct: async (data) => {
    const product = await prisma.product.create({
      data: {
        name: data.name,
        price: data.price,
        imageUrl: normalizeProductImageKey(data.imageUrl || data.image_url),
        description: data.description,
      },
    });
    return formatProductPublic(product);
  },

  updateProduct: async (id, data) => {
    const product = await prisma.product.findFirst({
      where: { id: parseInt(id, 10), isDeleted: false },
    });

    if (!product) {
      const err = new Error('ไม่พบสินค้า หรือสินค้าถูกลบไปแล้ว');
      err.code = 'PRODUCT_NOT_FOUND';
      throw err;
    }

    const updated = await prisma.product.update({
      where: { id: parseInt(id, 10) },
      data: {
        name: data.name,
        price: data.price,
        imageUrl: normalizeProductImageKey(data.imageUrl || data.image_url),
        description: data.description,
      },
    });
    return formatProductPublic(updated);
  },

  deleteProduct: async (id) => {
    const productId = parseInt(id, 10);

    const product = await prisma.product.findFirst({
      where: { id: productId, isDeleted: false },
    });

    if (!product) {
      const err = new Error('ไม่พบสินค้า หรือสินค้าถูกลบไปแล้ว');
      err.code = 'PRODUCT_NOT_FOUND';
      throw err;
    }

    return await prisma.$transaction(async (tx) => {
      await tx.slot.updateMany({
        where: { productId },
        data: { productId: null },
      });

      const deleted = await tx.product.update({
        where: { id: productId },
        data: { isDeleted: true, deletedAt: new Date() },
      });
      return formatProductPublic(deleted);
    });
  },

  restoreProduct: async (id) => {
    const productId = parseInt(id, 10);

    const product = await prisma.product.findFirst({
      where: { id: productId, isDeleted: true },
    });

    if (!product) {
      const err = new Error('ไม่พบสินค้าที่ถูกลบ');
      err.code = 'PRODUCT_NOT_FOUND';
      throw err;
    }

    const restored = await prisma.product.update({
      where: { id: productId },
      data: { isDeleted: false, deletedAt: null },
    });
    return formatProductPublic(restored);
  },
};

export default productService;

