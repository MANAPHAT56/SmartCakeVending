import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // 1. สร้าง Products ไว้ก่อน (ใช้ร่วมกันทุกเครื่อง)
  const products = await Promise.all([
    prisma.product.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        name: 'Mineral Water 600ml',
        price: 15,
        imageUrl: 'https://example.com/water.png',
        description: 'Cold bottled water',
      },
    }),
    prisma.product.upsert({
      where: { id: 2 },
      update: {},
      create: {
        id: 2,
        name: 'Espresso Can',
        price: 35,
        imageUrl: 'https://example.com/coffee.png',
        description: 'Ready-to-drink espresso',
      },
    }),
  ]);

  // 2. กำหนดข้อมูลจำลองสำหรับ Machine หลายๆ ตัว
  const machinesConfig = [
    { id: 1, name: 'Lobby Vending #1', location: 'Building A - Floor 1' },
    { id: 2, name: 'Cafeteria Vending', location: 'Building A - Floor 3' },
    { id: 3, name: 'Gym Vending', location: 'Building B - Fitness' },
    { id: 4, name: 'Library Vending', location: 'Library - Floor 2' },
  ];

  // 3. วนลูปเพื่อสร้าง Machine และ Slot ให้แต่ละเครื่อง
  for (const config of machinesConfig) {
    const machine = await prisma.machine.upsert({
      where: { id: config.id },
      update: {}, // หากต้องการให้รันซ้ำแล้วอัปเดตข้อมูล ให้ใส่ field ที่นี่
      create: {
        id: config.id,
        name: config.name,
        location: config.location,
        status: 'ACTIVE',
        isOnline: true,
      },
    });

    console.log(`Created/Updated Machine: ${machine.name}`);

    // สร้าง Slot 1-12 สำหรับเครื่องนี้
    for (let slotNumber = 1; slotNumber <= 12; slotNumber += 1) {
      const productId = slotNumber <= 6 ? products[0].id : slotNumber <= 10 ? products[1].id : null;

      await prisma.slot.upsert({
        where: {
          machineId_slotNumber: {
            machineId: machine.id,
            slotNumber,
          },
        },
        update: {
          productId,
          stockQuantity: productId ? 5 : 0,
        },
        create: {
          machineId: machine.id,
          slotNumber,
          productId,
          stockQuantity: productId ? 5 : 0,
        },
      });
    }
  }
  
  console.log('Seeding completed successfully!');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });