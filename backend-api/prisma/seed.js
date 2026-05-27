import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  // ==========================================
  // 0. สร้าง Admin User (พร้อม Hash Password)
  // ==========================================
  const plainPassword = 'adminpassword123'; // 👈 ตั้งรหัสผ่านที่ต้องการตรงนี้
  const hashedPassword = "$2a$10$a.b.QRsEgC0.buMu.tyP/eERchZi8diSgPb7wdjGpfQPjf0WQ5G4e"

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@vending.com' },
    update: {}, 
    create: {
      email: 'admin@vending.com',
      password: hashedPassword, // ใส่ Hash ที่ได้จาก bcrypt
      role: 'ADMIN', 
    },
  });
  console.log(`✅ Created/Updated Admin User: ${adminUser.email}`);

  // ==========================================
  // 1. สร้าง Products ไว้ก่อน (ใช้ร่วมกันทุกเครื่อง)
  // ==========================================
  const products = await Promise.all([
    prisma.product.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        name: 'Mineral Water 600ml',
        price: 15.00,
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
        price: 35.00,
        imageUrl: 'https://example.com/coffee.png',
        description: 'Ready-to-drink espresso',
      },
    }),
  ]);
  console.log(`✅ Created/Updated Products`);

  // ==========================================
  // 2. กำหนดข้อมูลจำลองสำหรับ Machine หลายๆ ตัว
  // ==========================================
  const machinesConfig = [
    { id: 1, name: 'Lobby Vending #1', location: 'Building A - Floor 1' },
    { id: 2, name: 'Cafeteria Vending', location: 'Building A - Floor 3' },
    { id: 3, name: 'Gym Vending', location: 'Building B - Fitness' },
    { id: 4, name: 'Library Vending', location: 'Library - Floor 2' },
  ];

  // ==========================================
  // 3. วนลูปสร้าง Machine และ Slot
  // ==========================================
  for (const config of machinesConfig) {
    const machine = await prisma.machine.upsert({
      where: { id: config.id },
      update: {}, 
      create: {
        id: config.id,
        name: config.name,
        location: config.location,
        status: 'ACTIVE',
        isOnline: true,
      },
    });

    console.log(`✅ Created/Updated Machine: ${machine.name}`);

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
  
  console.log('🎉 Seeding completed successfully!');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error('❌ Seeding failed:', e);
    await prisma.$disconnect();
    process.exit(1);
  });