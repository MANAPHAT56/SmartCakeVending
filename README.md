# Banklongcake Smart Vending System

A multi-part smart vending platform for a cake business. Customers can discover cakes and vending-machine locations, order from a kiosk or mobile device, and pay digitally. Staff manage machines, products, and transactions through an admin dashboard.

> **Project status:** The application folders and root Git history are currently being reorganized. The Docker Compose files still refer to older folder names, so the complete stack has not been verified from a clean checkout. See [Repository status and release checklist](#repository-status-and-release-checklist) before publishing or deploying.

## Applications

| Application | Directory | Purpose |
| --- | --- | --- |
| Public website | `Banklongcake-UI/` | Cake catalog, product details, machine locations, and availability |
| Machine kiosk | `Banklongcake-Kiosk-UI/` | On-device product selection, machine registration, and checkout |
| Mobile ordering | `Banklongcake-cDevice-UI/` | Mobile checkout opened from a kiosk order |
| Admin dashboard | `Banklongcake-admin/` | Protected tools for managing machines, products, transactions, notifications, and registration |
| Backend API | `backend-api/` | REST API, authentication, payment flows, machine integrations, and background services |

## How the system fits together

```mermaid
flowchart LR
    Website[Public website]
    Kiosk[Machine kiosk]
    Mobile[Mobile checkout]
    Admin[Admin dashboard]
    API[Express API]
    DB[(MySQL / Prisma)]
    Redis[(Redis)]
    Stripe[Stripe]
    Machine[Machine / MQTT]
    Storage[ S3-compatible storage ]

    Website --> API
    Kiosk --> API
    Mobile --> API
    Admin --> API
    Kiosk <-->|payment and machine updates| API
    Mobile <-->|checkout updates| API
    API --> DB
    API --> Redis
    API --> Stripe
    API --> Machine
    API --> Storage
```

The backend also includes WebSocket-based payment updates and integrations for email and operational logging. External services such as Stripe, MQTT, S3-compatible storage, Google authentication, and email require their own credentials and configuration; they are not included in this repository.

## Technology

- **Backend:** Node.js, Express, Prisma, MySQL
- **Web applications:** React, TypeScript/JavaScript, Vite, TanStack Router
- **Realtime and infrastructure integrations:** WebSockets, Redis, MQTT, Stripe, S3-compatible storage
- **Deployment assets:** Docker Compose and Nginx

## Local development

Use Node.js and npm versions supported by the individual application dependencies. Each application has its own `package.json`; there is no root workspace package.

### 1. Configure the backend

Create `backend-api/.env` with the required local database and service configuration. At minimum, configure the database connection, JWT secrets, CORS origins, and any integrations you plan to use. Never put production credentials in a committed file.

```powershell
cd backend-api
npm install
npx prisma generate
npm run db:migrate:dev
npm run dev
```

The API listens on port `3000` by default. Database migrations require a reachable MySQL database. Redis, MQTT, Stripe, Google, email, and object storage features may need additional setup depending on what you are testing.

### 2. Run a web application

In a separate terminal, install dependencies and start the application you want to work on:

```powershell
cd Banklongcake-UI
npm install
npm run dev
```

Use the same commands from `Banklongcake-Kiosk-UI`, `Banklongcake-cDevice-UI`, or `Banklongcake-admin` to run the other applications. Configure each app's local Vite environment variables (for example, `VITE_API_BASE_URL`; the admin also uses `VITE_WS_URL`) to point to your local backend. Do not commit local `.env` files.

### Build an application

From the relevant application directory:

```powershell
npm run build
```

The kiosk, public website, mobile checkout, and admin each build independently.

## Docker status

The root `docker-compose.development.yml` and `docker-compose.production.yml` are not currently documented as a verified one-command setup. The development Compose file still mounts older paths such as `sweet-moment-kiosk`, `cakebin-sweet-responsive`, `mobile-kiosk-app`, and `admin-dashboard`, while the current application folders use `Banklongcake-*` names. Reconcile those paths and validate the stack before relying on these Compose files.

## Repository status and release checklist

Before presenting this repository as a clean, reproducible portfolio project:

- Reconcile the current folder migration with the root Git history. The `Banklongcake-*` application directories currently contain their own `.git` metadata; decide whether they should become ordinary folders in this repository or remain separate repositories/submodules.
- Review the pending root Git changes carefully. Do not stage or publish the current mass folder deletions and additions without confirming that the migration is intentional.
- Replace and revoke the Nginx origin certificate/private key that was committed in Git history, and remove the exposed key from repository history before making the repository public. Ignoring the file now is not sufficient to remove it from past commits.
- Update the deployment workflow to use a restricted deployment account and key-based authentication. Review the current deployment script before enabling it on a public repository.
- Reconcile the Docker Compose paths with the current directories, then validate both development and production configurations from a clean checkout.
- Review environment templates for secrets and ensure only sanitized examples are tracked. Keep real `.env` files, API keys, passwords, and certificates out of Git.
- Add verified screenshots and a short demo only after checking that they contain no customer data, credentials, or private operational information.

## License

No license is currently specified. Add a license only after deciding how this project may be used and redistributed.
