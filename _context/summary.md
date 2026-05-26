# Smart Vending Machine Project Context

## 1. Project Overview
This project is an IoT-based Smart Vending Machine system. It allows users to view available products via a Kiosk UI or Mobile App, pay using Stripe PromptPay, and automatically unlocks the physical cabinet door via MQTT commands sent to an ESP32 microcontroller.

## 2. Tech Stack (Strictly JavaScript/TypeScript)
- **Hardware Controller:** ESP32 (Firmware in C++)
- **Communication Protocol:** MQTT (Hardware to Cloud)
- **Backend API:** Node.js (Express.js or NestJS)
- **Database ORM:** Prisma (connecting to MySQL/PostgreSQL)
- **Frontend Kiosk & Admin CMS:** React (Vite) with TailwindCSS
- **Mobile App:** React Native (Expo)
- Customer Web App: React (Vite) or Next.js with Mobile-First Design (TailwindCSS)
- **Payment Gateway:** Stripe API (PromptPay integration)
- **Monitoring & Logging:** Grafana, Loki, Promtail 

## 3. Core Workflow
1. Client (Kiosk/App) requests the product list from Backend API.
2. Client selects a product and requests checkout.
3. Backend calls Stripe API to generate PromptPay QR/PaymentIntent and returns it to Client.
4. Client displays the QR code. Customer scans and pays.
5. Stripe sends `payment_intent.succeeded` Webhook to Backend.
6. Backend updates DB stock and publishes JSON command `{"action":"open_door","slot":X}` to MQTT topic `vending/{machine_id}/cmd`.
7. ESP32 receives MQTT message and triggers the corresponding relay to open the door.

## 4. Database Schema (Core Tables via Prisma)
- `Machine`: id, name, location, status, isOnline
- `Product`: id, name, price, imageUrl
- `Slot`: id, machineId, slotNumber, productId, stockQuantity
- `Transaction`: id, machineId, slotNumber, amount, paymentStatus, stripePaymentIntentId

## 5. Coding Rules & Guidelines
- Strictly use Node.js for backend logic. No PHP or Laravel.
- Use Modern React (Functional Components, Hooks) for all frontends.
- Implement strict error handling for Webhooks and MQTT connections.
- Ensure all API endpoints return standard JSON responses.
- Centralize logging so all critical events (Payment success/fail, MQTT publish) can be forwarded to Loki/Promtail.