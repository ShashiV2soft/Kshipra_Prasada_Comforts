# Kshipra Prasada comforts — Online Hotel Booking System

A full-stack hotel booking application built with ASP.NET Core 10 + React 19.

## Room Types

| Type | Units | Price/Night | Max Guests |
|------|-------|-------------|------------|
| Double Bed Room | 21 | ₹1,800 | 2 |
| Single Bed Room | 12 | ₹1,000 | 1 |
| Family Room (4 Adults) | 5 | ₹3,500 | 4 |
| Dormitory Room (8 Adults) | 1 | ₹5,500 | 8 |

## Default Admin Credentials

- Email: `admin@kshipraprasada.com`
- Password: `Admin@2026!`

## Quick Start

### 1. Copy environment file

```
cp .env.example .env
```
Edit `.env` with your database connection, JWT secret, Razorpay keys, and SMTP credentials.

### 2. Backend (requires .NET 10 SDK + PostgreSQL 16)

```bash
cd backend
dotnet restore
# Set DATABASE_URL in environment or .env at backend/src/KshipraPrasada.API/
dotnet run --project src/KshipraPrasada.API
```

The API starts at `http://localhost:5000`. It auto-migrates and seeds the database on first run.

### 3. Frontend (requires Node 20+)

```bash
cd frontend
npm install
cp ../.env.example .env.local  # set VITE_API_URL and VITE_RAZORPAY_KEY_ID
npm run dev
```

Frontend starts at `http://localhost:5173`.

### 4. Docker Compose (full stack)

```bash
cp .env.example .env   # fill in all values
docker-compose up --build
```

- Frontend: http://localhost:3000
- API: http://localhost:5000
- PostgreSQL: localhost:5432

## API Endpoints

| Module | Base Route |
|--------|-----------|
| Auth | `POST /api/v1/auth/register`, `/login`, `/refresh`, `/logout` |
| Profile | `GET/PUT /api/v1/profile` |
| Room Types | `GET /api/v1/room-types`, `/room-types/{slug}` |
| Cart | `GET/POST/DELETE /api/v1/cart` |
| Bookings | `POST /api/v1/bookings`, `GET /bookings/{id}` |
| Payments | `POST /api/v1/payments/create-order`, `/verify` |
| Reviews | `POST/GET /api/v1/reviews` |
| Wishlist | `GET/POST/DELETE /api/v1/wishlist` |
| Coupons | `POST /api/v1/coupons/validate` |
| Admin | `GET/PUT /api/v1/admin/roomtypes`, `POST /admin/roomtypes/{id}/rooms` |

## Admin Features

- **Update prices** — change price/night for any room type
- **Update images** — set image URLs for room types and individual rooms
- **Add room units** — add new rooms to any room type (POST `/admin/roomtypes/{id}/rooms`)
- **Manage bookings** — update status (Confirmed → CheckedIn → CheckedOut)
- **Daily reports** — occupancy rate and revenue breakdown

## Tech Stack

- **Backend**: ASP.NET Core 10, EF Core 9, PostgreSQL 16, Npgsql
- **Auth**: JWT Bearer + BCrypt (work factor 12)
- **Payments**: Razorpay with HMAC-SHA256 webhook verification
- **Email**: MailKit (SMTP, fire-and-forget)
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS 4
- **State**: Zustand + TanStack React Query
- **Forms**: React Hook Form + Zod
- **Architecture**: Clean Architecture (Domain → Application → Infrastructure → API)

# 1. Copy and fill env vars
cp .env.example .env

# 2. Backend (needs PostgreSQL running + .env loaded)
cd backend
dotnet run --project src/KshipraPrasada.API

# 3. Frontend (separate terminal)
cd frontend
npm install && npm run dev
Admin login: admin@kshipraprasada.com / Admin@2026!