import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// ─── Real Unsplash cake images ────────────────────────────────────────────────
const PRODUCTS = [
  {
    name: 'ช็อกโกแลตฟัดจ์เค้ก',
    price: 89.00,
    description: 'เค้กช็อกโกแลตเข้มข้น 3 ชั้น เคลือบด้วยกานาซช็อกโกแลตเบลเยียม หอมละมุน',
    imageUrl: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&q=80',
  },
  {
    name: 'สตรอว์เบอร์รีชีสเค้ก',
    price: 95.00,
    description: 'ชีสเค้กนิวยอร์กสไตล์ทอปปิ้งสตรอว์เบอร์รีสดจากดอยคำ เนื้อเนียน',
    imageUrl: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=400&q=80',
  },
  {
    name: 'มะพร้าวเค้กไทย',
    price: 75.00,
    description: 'เค้กกะทิมะพร้าวอ่อนสูตรไทย ฟูนุ่ม หอมกลิ่นมะพร้าวแท้',
    imageUrl: 'https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=400&q=80',
  },
  {
    name: 'เรดเวลเวตเค้ก',
    price: 99.00,
    description: 'เค้กสีแดงสด ไส้ครีมชีสฟรอสติ้ง ตกแต่งด้วยเมล็ดโกโก้กรอบ',
    imageUrl: 'https://images.unsplash.com/photo-1562777717-dc6984f65a63?w=400&q=80',
  },
  {
    name: 'มัทฉะโรลเค้ก',
    price: 85.00,
    description: 'โรลเค้กมัทฉะญี่ปุ่นแท้ ไส้วิปครีมสดชื่น นุ่มหอมชาเขียว',
    imageUrl: 'https://images.unsplash.com/photo-1586985289688-ca3cf47d3e6e?w=400&q=80',
  },
  {
    name: 'เลมอนบัตเตอร์เค้ก',
    price: 79.00,
    description: 'เค้กเนยมะนาวสดชื่น เคลือบไอซิ่งมะนาว หอมฟุ้งทุกคำ',
    imageUrl: 'https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=400&q=80',
  },
  {
    name: 'ทิรามิสุเค้ก',
    price: 110.00,
    description: 'ทิรามิสุสไตล์อิตาลีแท้ ชุ่มกาแฟเอสเปรสโซ่ โรยโกโก้แท้',
    imageUrl: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400&q=80',
  },
  {
    name: 'แครอทเค้กครีมชีส',
    price: 85.00,
    description: 'เค้กแครอทหอมเครื่องเทศ ฟรอสติ้งครีมชีสเข้มข้น โรยวอลนัท',
    imageUrl: 'https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=400&q=80',
  },
  {
    name: 'บลูเบอร์รีเค้ก',
    price: 92.00,
    description: 'เค้กบลูเบอร์รีสด ไส้แยมบลูเบอร์รีเข้มข้น ทอปปิ้งบลูเบอร์รีสดอีกชั้น',
    imageUrl: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400&q=80',
  },
  {
    name: 'วานิลลาสปันจ์เค้ก',
    price: 69.00,
    description: 'สปันจ์เค้กวานิลลาคลาสสิก ฟูเบาเนียน ทอปปิ้งวิปครีมสด',
    imageUrl: 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=400&q=80',
  },
  {
    name: 'ออเรนจ์ชิฟฟ่อนเค้ก',
    price: 72.00,
    description: 'ชิฟฟ่อนเค้กส้มสด เนื้อฟูเบา หอมกลิ่นส้มธรรมชาติ',
    imageUrl: 'https://images.unsplash.com/photo-1519915028121-7d3463d5b1ff?w=400&q=80',
  },
  {
    name: 'ดาร์กช็อกโกแลตเบนโตะเค้ก',
    price: 120.00,
    description: 'เบนโตะเค้กช็อกโกแลตดาร์ก 70% เนื้อชุ่ม ขนาดมินิกำลังดี',
    imageUrl: 'https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=400&q=80',
  },
]

// ─── Machines ─────────────────────────────────────────────────────────────────
const MACHINES_DATA = [
  { name: 'VM-BKK-001', location: 'เซ็นทรัลเวิลด์ ชั้น 1',                province: 'กรุงเทพมหานคร', lat: 13.7463, lng: 100.5391, status: 'ACTIVE',      connStatus: 'ONLINE',  opState: 'IDLE'            },
  { name: 'VM-BKK-002', location: 'สยามพารากอน ชั้น G',                    province: 'กรุงเทพมหานคร', lat: 13.7462, lng: 100.5340, status: 'ACTIVE',      connStatus: 'ONLINE',  opState: 'IDLE'            },
  { name: 'VM-BKK-003', location: 'ไอคอนสยาม ชั้น 2',                     province: 'กรุงเทพมหานคร', lat: 13.7270, lng: 100.5096, status: 'ACTIVE',      connStatus: 'ONLINE',  opState: 'PAYMENT_PENDING' },
  { name: 'VM-BKK-004', location: 'เมกา บางนา ชั้น 1',                    province: 'กรุงเทพมหานคร', lat: 13.6496, lng: 100.6694, status: 'ACTIVE',      connStatus: 'STALE',   opState: 'IDLE'            },
  { name: 'VM-CMI-001', location: 'เซ็นทรัล เชียงใหม่ แอร์พอร์ต ชั้น 1', province: 'เชียงใหม่',     lat: 18.7684, lng: 98.9760,  status: 'ACTIVE',      connStatus: 'ONLINE',  opState: 'IDLE'            },
  { name: 'VM-CMI-002', location: 'เมญ่า ไลฟ์สไตล์ ชั้น G',               province: 'เชียงใหม่',     lat: 18.8028, lng: 98.9684,  status: 'ACTIVE',      connStatus: 'ONLINE',  opState: 'IDLE'            },
  { name: 'VM-PKT-001', location: 'จังซีลอน ป่าตอง ชั้น 1',               province: 'ภูเก็ต',        lat: 7.8934,  lng: 98.2980,  status: 'ACTIVE',      connStatus: 'ONLINE',  opState: 'IDLE'            },
  { name: 'VM-PKT-002', location: 'เซ็นทรัล ภูเก็ต ชั้น 1',               province: 'ภูเก็ต',        lat: 7.9100,  lng: 98.3392,  status: 'MAINTENANCE', connStatus: 'OFFLINE', opState: 'ERROR'           },
  { name: 'VM-KKN-001', location: 'เซ็นทรัล ขอนแก่น ชั้น 1',              province: 'ขอนแก่น',       lat: 16.4419, lng: 102.8360, status: 'ACTIVE',      connStatus: 'ONLINE',  opState: 'IDLE'            },
  { name: 'VM-HDY-001', location: 'เซ็นทรัล หาดใหญ่ ชั้น G',              province: 'สงขลา',          lat: 7.0086,  lng: 100.4742, status: 'ACTIVE',      connStatus: 'ONLINE',  opState: 'IDLE'            },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────
function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function daysAgo(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d
}

function hoursAgo(hours) {
  const d = new Date()
  d.setHours(d.getHours() - hours)
  return d
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log('🌱 Starting seed...')

  // Clean up
  await prisma.notificationItem.deleteMany()
  await prisma.notification.deleteMany()
  await prisma.adminLog.deleteMany()
  await prisma.transaction.deleteMany()
  await prisma.slot.deleteMany()
  await prisma.machine.deleteMany()
  await prisma.product.deleteMany()
  await prisma.user.deleteMany()
  console.log('✅ Cleaned existing data')

  // ── Users ──────────────────────────────────────────────────────────────────
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@cakevm.co.th',
      password: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQyCgGMqriKHsREtFBpzBFVKW', // admin1234
      role: 'ADMIN',
    },
  })

  const staffUser = await prisma.user.create({
    data: {
      email: 'staff@cakevm.co.th',
      password: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQyCgGMqriKHsREtFBpzBFVKW', // admin1234
      role: 'ADMIN',
    },
  })
  console.log('✅ Created users')

  // ── Products ───────────────────────────────────────────────────────────────
  const products = await Promise.all(
    PRODUCTS.map(p =>
      prisma.product.create({
        data: {
          name: p.name,
          price: p.price,
          description: p.description,
          imageUrl: p.imageUrl,
          salesCount: randomBetween(50, 800),
          totalRevenue: randomBetween(5000, 80000),
        },
      })
    )
  )
  console.log(`✅ Created ${products.length} products`)

  // ── Machines + Slots + Transactions ───────────────────────────────────────
  for (const m of MACHINES_DATA) {
    const salesCount = randomBetween(200, 2000)
    const totalRevenue = salesCount * randomBetween(75, 100)

    const machine = await prisma.machine.create({
      data: {
        name: m.name,
        location: m.location,
        province: m.province,
        status: m.status,
        connectionStatus: m.connStatus,
        operationalState: m.opState,
        lastSeenAt: m.connStatus === 'OFFLINE' ? daysAgo(3) : hoursAgo(randomBetween(1, 30)),
        salesCount,
        totalRevenue,
        lastTransactionAt: hoursAgo(randomBetween(1, 48)),
        firmwareVersion: `2.4.${randomBetween(1, 9)}`,
        hardwareVersion: 'HW-3.1',
        restartCount: randomBetween(0, 15),
        rssi: m.connStatus === 'OFFLINE' ? null : -randomBetween(55, 85),
        freeHeap: randomBetween(80000, 200000),
        uptimeSeconds: randomBetween(3600, 864000),
        carrier: ['AIS', 'DTAC', 'TRUE'][randomBetween(0, 2)],
        signalType: '4G',
        latitude: m.lat,
        longitude: m.lng,
      },
    })

    // ── Slots (12 slots per machine) ──
    const slotProducts = [...products].sort(() => Math.random() - 0.5).slice(0, 12)
    const slots = await Promise.all(
      slotProducts.map((product, i) =>
        prisma.slot.create({
          data: {
            machineId: machine.id,
            slotNumber: i + 1,
            productId: product.id,
            stockQuantity: randomBetween(0, 10),
          },
        })
      )
    )

    // ── Transactions (last 30 days) ──
    const txCount = randomBetween(80, 300)
    for (let t = 0; t < txCount; t++) {
      const slot = slots[randomBetween(0, slots.length - 1)]
      const product = products.find(p => p.id === slot.productId)

      let paymentStatus
      if (t < txCount * 0.93)      paymentStatus = 'SUCCEEDED'
      else if (t < txCount * 0.97) paymentStatus = 'FAILED'
      else                         paymentStatus = 'CANCELLED'

      const createdAt = new Date(
        Date.now() - randomBetween(0, 30) * 86400000 - randomBetween(0, 86400000)
      )

      await prisma.transaction.create({
        data: {
          machineId: machine.id,
          slotNumber: slot.slotNumber,
          productId: product.id,
          productName: product.name,
          productImageUrl: product.imageUrl,
          unitPrice: product.price,
          amount: product.price,
          quantity: 1,
          paymentStatus,
          stripePaymentIntentId: `pi_${Math.random().toString(36).substring(2, 18)}`,
          createdAt,
          updatedAt: createdAt,
        },
      })
    }

    // ── Notifications ──────────────────────────────────────────────────────
    const outOfStockSlots = slots.filter(s => s.stockQuantity === 0)
    if (outOfStockSlots.length > 0) {
      const notif = await prisma.notification.create({
        data: {
          type: 'OUT_OF_STOCK',
          machineId: machine.id,
          title: `สินค้าหมด ${outOfStockSlots.length} ช่อง — ${machine.name}`,
          message: `ตู้ ${machine.name} มีสินค้าหมดจำนวน ${outOfStockSlots.length} ช่อง กรุณาเติมสินค้า`,
          isRead: Math.random() > 0.5,
          createdAt: hoursAgo(randomBetween(1, 72)),
        },
      })

      await Promise.all(
        outOfStockSlots.map(slot => {
          const product = products.find(p => p.id === slot.productId)
          return prisma.notificationItem.create({
            data: {
              notificationId: notif.id,
              slotNumber: slot.slotNumber,
              productId: product ? product.id : null,
              productName: product ? product.name : null,
              detail: 'สต็อกเหลือ 0 ชิ้น',
            },
          })
        })
      )
    }

    if (Math.random() > 0.6) {
      await prisma.notification.create({
        data: {
          type: 'DOOR_OPEN',
          machineId: machine.id,
          title: `แจ้งเตือน: เปิดประตูตู้ — ${machine.name}`,
          message: `ตรวจพบการเปิดประตูตู้ ${machine.name} ที่ตำแหน่ง ${machine.location}`,
          isRead: Math.random() > 0.3,
          createdAt: hoursAgo(randomBetween(2, 168)),
        },
      })
    }

    if (m.status === 'MAINTENANCE') {
      await prisma.notification.create({
        data: {
          type: 'ERROR',
          machineId: machine.id,
          title: `ข้อผิดพลาด: ตู้ออฟไลน์ — ${machine.name}`,
          message: `ตู้ ${machine.name} ไม่ตอบสนองนานกว่า 24 ชั่วโมง กรุณาตรวจสอบ`,
          isRead: false,
          createdAt: daysAgo(1),
        },
      })
    }

    // ── Admin Logs ─────────────────────────────────────────────────────────
    const logActions = ['MACHINE_STATUS_UPDATED', 'SLOT_UPDATED']
    for (let l = 0; l < randomBetween(3, 10); l++) {
      const action = logActions[randomBetween(0, logActions.length - 1)]
      await prisma.adminLog.create({
        data: {
          userId: Math.random() > 0.5 ? adminUser.id : staffUser.id,
          machineId: machine.id,
          action,
          details: action === 'MACHINE_STATUS_UPDATED'
            ? { from: 'INACTIVE', to: 'ACTIVE' }
            : { slotNumber: randomBetween(1, 12), oldStock: randomBetween(0, 5), newStock: 10 },
          targetType: 'Machine',
          targetId: machine.id,
          ipAddress: `192.168.1.${randomBetween(1, 254)}`,
          userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
          createdAt: hoursAgo(randomBetween(1, 720)),
        },
      })
    }

    console.log(`  ✅ ${machine.name} — ${txCount} transactions, ${slots.length} slots`)
  }

  // ── Product admin logs ─────────────────────────────────────────────────────
  for (const product of products.slice(0, 5)) {
    await prisma.adminLog.create({
      data: {
        userId: adminUser.id,
        action: 'PRODUCT_CREATED',
        details: { name: product.name, price: String(product.price) },
        targetType: 'Product',
        targetId: product.id,
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
        createdAt: daysAgo(randomBetween(7, 30)),
      },
    })
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  const txTotal    = await prisma.transaction.count()
  const notifTotal = await prisma.notification.count()
  const logTotal   = await prisma.adminLog.count()

  console.log('\n🎂 Seed completed!')
  console.log(`   👤 Users:         2`)
  console.log(`   🧁 Products:      ${products.length}`)
  console.log(`   🏧 Machines:      ${MACHINES_DATA.length}`)
  console.log(`   💳 Transactions:  ${txTotal}`)
  console.log(`   🔔 Notifications: ${notifTotal}`)
  console.log(`   📋 Admin Logs:    ${logTotal}`)
  console.log('\n   🔑 Admin: admin@cakevm.co.th / admin1234')
  console.log('   🔑 Staff: staff@cakevm.co.th / admin1234')
}

main()
  .catch(e => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
<<<<<<< HEAD
  })
=======
  })
>>>>>>> 6ccd1a8 (juju)
