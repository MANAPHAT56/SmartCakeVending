vending-system/
├── backend-api/             # ศูนย์กลางประมวลผล (ใช้ Node.js หรือ Laravel)
│       ├── controllers/     # จัดการ API endpoints
│       ├── services/        # จัดการ Stripe, MQTT, AWS S3
│       └── models/          # ฐานข้อมูล (แนะนำให้ใช้ Prisma ORM)
│
├── admin-dashboard/         # หน้าเว็บแอดมิน (ใช้ React หรือ Laravel Blade)
│   ├── pages/               # หน้าจัดการตู้, จัดการสินค้า, อัปโหลดรูปภาพ
│   └── components/          # กราฟสถิติ, ตารางแสดง Logs
│
├── kiosk-ui/                # หน้าจอสัมผัสหน้าตู้ (ใช้ React SPA)
│    ├── components/         # Grid 12 ช่อง, Modal แสดง QR Code ชำระเงิน
│    └── hooks/              # เรียก API ดึงสินค้า และ WebSockets รอรับสถานะ
├── mobile-app/              # แอปพลิเคชันลูกค้า (React Native / Expo)
│   ├── screens/             # หน้า Home (รายการตู้), หน้า Vending (แสดง 12 ช่อง)
│   └── api/                 # ฟังก์ชันสำหรับยิง Request ไปที่ Backend
└── esp32-controller/        # Firmware ESP32 (PlatformIO) — MQTT relay 12 ช่อง
    ├── src/main.cpp
    └── include/config.example.h, pins.h