// productService.js
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const productService = {
  getAllProducts: async (page = 1, limit = 9, search = '') => {
    const skip = (page - 1) * limit;
    
    // เงื่อนไขการค้นหา
    const whereCondition = search 
      ? { name: { contains: search } } // ค้นหาชื่อที่มีคำนี้อยู่
      : {};

    // ดึงข้อมูลพร้อมกับนับจำนวนทั้งหมดไปพร้อมกัน
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: whereCondition,
        skip: skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.product.count({
        where: whereCondition
      })
    ]);

    return {
      data: products,
      meta: {
        total,
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        limit: parseInt(limit)
      }
    };
  },

  getProductById: async (id) => {
    return await prisma.product.findUnique({
      where: { id: parseInt(id) }
    });
  },

  createProduct: async (data) => {
    return await prisma.product.create({
      data: {
        name: data.name,
        price: data.price,
        // รองรับทั้ง imageUrl และ image_url ที่ส่งมาจาก Frontend (SlotEditForm)
        imageUrl: data.imageUrl || data.image_url, 
        description: data.description,
      }
    });
  },

  updateProduct: async (id, data) => {
    return await prisma.product.update({
      where: { id: parseInt(id) },
      data: {
        name: data.name,
        price: data.price,
        // รองรับทั้ง imageUrl และ image_url เช่นเดียวกัน
        imageUrl: data.imageUrl || data.image_url,
        description: data.description,
      }
    });
  },

  deleteProduct: async (id) => {
    return await prisma.product.delete({
      where: { id: parseInt(id) }
    });
  }
};

export default productService;