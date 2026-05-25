# Smart Vending — Mobile App (Expo)

React Native client: browse machines, pick a slot, pay with Stripe PromptPay, and wait for the door unlock after webhook + MQTT.

## Setup

```bash
cd mobile-app
cp .env.example .env
# Set EXPO_PUBLIC_API_BASE_URL to your backend (use LAN IP on a physical device)
npm install
npm start
```

## Screens

| Screen | API | Description |
|--------|-----|-------------|
| **HomeScreen** | `GET /api/machines` | List of active vending machines |
| **MachineDetailScreen** | `GET /api/machines/:id/slots` | Scrollable 3×4 slot grid; out-of-stock slots are grayed out and not tappable |

## Checkout flow (MachineDetailScreen)

1. Tap an available slot → bottom sheet confirms item and price.
2. **Pay with PromptPay** → `POST /api/checkout` → full-screen QR.
3. Subscribes to `ws://…/api/payments/ws` — backend pushes `payment.updated` when Stripe webhooks fire (no polling).
4. Shows **Success! Door is opening** animation, then returns to the grid.
