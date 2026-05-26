# ESP32 Vending Controller

รับคำสั่งจาก backend ผ่าน MQTT แล้วสั่ง relay เปิดช่องสินค้า (1–12)

## Protocol (ตรงกับ backend)

| รายการ | ค่า |
|--------|-----|
| Topic (subscribe) | `vending/{machine_id}/command` |
| Payload | `{"action":"open_door","slot":5}` |
| QoS | 1 |

อ้างอิง: `backend-api/src/services/mqttService.js`

## ฮาร์ดแวร์ (ตัวอย่าง)

- ESP32 DevKit
- โมดูล relay 12 ช่อง (หรือ 12 ชุด relay แยก)
- แม็ก/โซลินอยด์ล็อกประตูช่องละ 1 ตัว

GPIO เริ่มต้น (แก้ใน `include/pins.h`):

| ช่อง | GPIO |
|------|------|
| 1 | 13 |
| 2 | 12 |
| 3 | 14 |
| 4 | 27 |
| 5 | 26 |
| 6 | 25 |
| 7 | 33 |
| 8 | 32 |
| 9 | 23 |
| 10 | 22 |
| 11 | 21 |
| 12 | 19 |

```
ESP32 GPIO ──► Relay IN ──► Lock / Solenoid (+ แหล่งจ่ายแยก 12V/24V)
```

## ตั้งค่า

```bash
cd esp32-controller
cp include/config.example.h include/config.h
# แก้ WIFI_*, MQTT_BROKER (IP PC ที่รัน Mosquitto), MACHINE_ID
```

`MQTT_BROKER` ต้องเป็น IP ใน LAN (เช่น `192.168.1.100`) ไม่ใช่ `localhost`

## Build & flash (PlatformIO)

```bash
pio run -t upload
pio device monitor
```

หรือใช้ Arduino IDE: คัดลอก `src/main.cpp` + headers ไปใน sketch เดียว

## ทดสอบไม่มีตู้จริง

1. รัน stack Docker (มี Mosquitto port 1883)
2. Flash ESP32 แล้วดู Serial Monitor
3. ส่งคำสั่งทดสอบ:

```bash
mosquitto_pub -h localhost -t "vending/1/command" \
  -m '{"action":"open_door","slot":3}' -q 1
```

4. หรือชำระเงินผ่าน kiosk แล้วให้ backend publish หลัง Stripe webhook

## Status topic (optional)

ESP32 publish ไป `vending/{id}/status` (online, door_opening, door_opened) — backend ยังไม่ consume แต่ใช้ debug ใน MQTT Explorer ได้
