import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const machine = await prisma.machine.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: 'Lobby Vending #1',
      location: 'Building A - Floor 1',
      status: 'ACTIVE',
      isOnline: true,
    },
  });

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

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
