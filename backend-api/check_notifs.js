import { prisma } from './src/lib/prisma.js';

async function check() {
  const notifs = await prisma.notification.findMany({
    where: { resolvedAt: null },
    include: { machine: true }
  });
  console.log("Unresolved notifications:", JSON.stringify(notifs, null, 2));
}

check().catch(console.error).finally(() => process.exit(0));
