# Docker — Smart Vending System

แยก **Development** กับ **Production** ชัดเจน

| | Development | Production |
|---|-------------|------------|
| Compose file | `docker-compose.development.yml` | `docker-compose.production.yml` |
| Nginx config | `docker/nginx/development/default.conf` | `docker/nginx/production/default.conf` |
| Backend | `docker/backend/Dockerfile.dev` + volume mount | `docker/backend/Dockerfile` multi-stage |
| Frontends | Vite dev server + HMR | Static build + nginx per app |
| Env file | `.env.development` | `.env.production` |

## Development (ซอฟต์แวร์เท่านั้น — ยังไม่มี ESP32 ก็รันได้)

```powershell
cd c:\Github\vending-system
copy .env.development.example .env.development
# แก้ STRIPE_* ถ้าจะทด PromptPay

docker compose -f docker-compose.development.yml --env-file .env.development up --build
```

### URL

| บริการ | URL |
|--------|-----|
| **Gateway (แนะนำ)** | http://localhost:8080 |
| Kiosk (ตรง) | http://localhost:5173 |
| Admin (ตรง) | http://localhost:5174/admin/ |
| API | http://localhost:3000/api/health |
| MySQL | localhost:3306 |
| MQTT | localhost:1883 |

### Seed ข้อมูลครั้งแรก

```powershell
docker compose -f docker-compose.development.yml --env-file .env.development exec backend npm run db:seed
```

### Stripe webhook บนเครื่อง host

```powershell
stripe listen --forward-to localhost:3000/api/webhook
```

หรือผ่าน gateway: `localhost:8080/api/webhook` (ต้อง map port 3000 อยู่แล้ว)

---

## Production

```powershell
copy .env.production.example .env.production
# ตั้งรหัส MySQL + Stripe ให้ครบ

docker compose -f docker-compose.production.yml --env-file .env.production up --build -d
```

### URL

| บริการ | URL |
|--------|-----|
| Kiosk | http://localhost/ |
| Admin | http://localhost/admin/ |
| API | http://localhost/api/health |

TLS: ใส่ reverse proxy ด้านหน้า (Cloudflare, ALB) หรือ mount certificate ใน nginx แยก — ไฟล์ `production/default.conf` เป็น HTTP :80

---

## โครงสร้างไฟล์

```
docker/
├── backend/
│   ├── Dockerfile          # production
│   ├── Dockerfile.dev
│   └── entrypoint.sh       # migrate + start
├── kiosk-ui/
│   ├── Dockerfile
│   └── Dockerfile.dev
├── admin-dashboard/
│   ├── Dockerfile
│   └── Dockerfile.dev
├── nginx/
│   ├── development/default.conf
│   ├── production/default.conf
│   └── snippets/           # SPA fallback ใน container frontend
└── mosquitto/mosquitto.conf
```

## Mobile app

`mobile-app` ไม่ใส่ใน compose — รันบน Expo ชี้ `EXPO_PUBLIC_API_BASE_URL` ไปที่ `http://<host>:3000` หรือ `http://<host>:8080/api` ไม่ได้ (ต้องเป็น origin API) ใช้ `http://<host>:3000` หรือผ่าน nginx แล้วตั้ง base เป็น gateway โดยไม่มี prefix `/api` บน host — ใช้ port **3000** หรือ proxy แยก

---

## คำสั่งที่ใช้บ่อย

```powershell
# หยุด
docker compose -f docker-compose.development.yml --env-file .env.development down

# ดู log backend
docker compose -f docker-compose.development.yml logs -f backend

# Rebuild เฉพาะ backend
docker compose -f docker-compose.development.yml --env-file .env.development up -d --build backend
```
