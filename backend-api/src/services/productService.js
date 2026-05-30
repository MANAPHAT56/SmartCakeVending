import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const productService = {
  // includeDeleted = false → หน้าปกติ
  // includeDeleted = true  → หน้าจัดการสินค้า (ดูสินค้าที่ลบแล้วเพื่อ restore)
  getAllProducts: async (page = 1, limit = 9, search = '', includeDeleted = false) => {
    const skip = (page - 1) * limit;

    const whereCondition = {
      ...(includeDeleted ? {} : { isDeleted: false }),
      ...(search ? { name: { contains: search } } : {}),
    };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: whereCondition,
        skip,
        take: parseInt(limit),
        // เมื่อ includeDeleted → เอาสินค้าที่ลบแล้วขึ้นก่อน (isDeleted desc = true ก่อน)
        // แล้วเรียง deletedAt ล่าสุดก่อน ตามด้วย createdAt ล่าสุด
        orderBy: includeDeleted
          ? [{ isDeleted: 'desc' }, { deletedAt: 'desc' }, { createdAt: 'desc' }]
          : [{ createdAt: 'desc' }],
      }),
      prisma.product.count({ where: whereCondition }),
    ]);

    return {
      data: products.map((p) => ({
        id:          p.id,
        name:        p.name,
        price:       Number(p.price),
        image_url:   p.imageUrl,
        description: p.description,
        is_deleted:  p.isDeleted,
        deleted_at:  p.deletedAt,
      })),
      meta: {
        total,
        currentPage:  parseInt(page),
        totalPages:   Math.ceil(total / limit),
        limit:        parseInt(limit),
      },
    };
  },

  getProductById: async (id) => {
    return await prisma.product.findFirst({
      where: {
        id:        parseInt(id),
        isDeleted: false,
      },
    });
  },

  createProduct: async (data) => {
    return await prisma.product.create({
      data: {
        name:        data.name,
        price:       data.price,
        imageUrl:    data.imageUrl || data.image_url,
        description: data.description,
      },
    });
  },

  updateProduct: async (id, data) => {
    const product = await prisma.product.findFirst({
      where: { id: parseInt(id), isDeleted: false },
    });

    if (!product) {
      const err = new Error('ไม่พบสินค้า หรือสินค้าถูกลบไปแล้ว');
      err.code = 'PRODUCT_NOT_FOUND';
      throw err;
    }

    return await prisma.product.update({
      where: { id: parseInt(id) },
      data: {
        name:        data.name,
        price:       data.price,
        imageUrl:    data.imageUrl || data.image_url,
        description: data.description,
      },
    });
  },

  deleteProduct: async (id) => {
    const productId = parseInt(id);

    const product = await prisma.product.findFirst({
      where: { id: productId, isDeleted: false },
    });

    if (!product) {
      const err = new Error('ไม่พบสินค้า หรือสินค้าถูกลบไปแล้ว');
      err.code = 'PRODUCT_NOT_FOUND';
      throw err;
    }

    return await prisma.$transaction(async (tx) => {
      // 1. ถอด product ออกจาก slot ทั้งหมด
      await tx.slot.updateMany({
        where: { productId },
        data:  { productId: null },
      });

      // 2. Soft delete
      return await tx.product.update({
        where: { id: productId },
        data:  { isDeleted: true, deletedAt: new Date() },
      });
    });
  },

  restoreProduct: async (id) => {
    const productId = parseInt(id);

    const product = await prisma.product.findFirst({
      where: { id: productId, isDeleted: true },
    });

    if (!product) {
      const err = new Error('ไม่พบสินค้าที่ถูกลบ');
      err.code = 'PRODUCT_NOT_FOUND';
      throw err;
    }

    return await prisma.product.update({
      where: { id: productId },
      data:  { isDeleted: false, deletedAt: null },
    });
  },
};

export default productService;