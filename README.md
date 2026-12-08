# MediSlot — Clinic Appointment Booking System

MediSlot is a Clinic Appointment Booking System built with Node.js, Express.js, MongoDB (Mongoose), and JWT + bcrypt authentication.

## Project Structure

```text
MediSlot/
├── frontend/             # React + Vite frontend (to be implemented)
├── backend/              # Express + Mongoose REST API
│   ├── config/           # Database connection configuration
│   ├── models/           # Mongoose schemas (User, Doctor, Appointment)
│   ├── controllers/      # Route handlers
│   ├── routes/           # Express route definitions
│   ├── middleware/       # Logger, auth, RBAC, validation, error handling
│   ├── events/           # Reserved for event emitters
│   ├── listeners/        # Reserved for event listeners
│   ├── utils/            # Shared helpers, constants, and seed script
│   ├── server.js         # Express application entry point
│   └── package.json
├── .env.example
├── .gitignore
└── README.md
```

## Setup & Configuration

1. Copy `.env.example` to `.env` (in the root or `backend/` directory) and update the values:
   - `PORT` (default `5000`)
   - `MONGO_URI` (MongoDB connection string)
   - `JWT_SECRET` (secret key for signing JWT tokens)

2. Install backend dependencies:
   ```bash
   cd backend
   npm install
   ```

3. Seed doctor data:
   ```bash
   npm run seed
   ```

4. Run the server:
   - Production: `npm start`
   - Development (with nodemon): `npm run dev`

## API Endpoints (`/api/v1`)

### Auth
- `POST /api/v1/auth/register` — Register a patient (`name`, `email`, `password`, `phone`)
- `POST /api/v1/auth/login` — Authenticate and receive a 1-hour JWT

### Doctors
- `GET /api/v1/doctors` — List all doctors with consultation fees (public)
- `PATCH /api/v1/doctors/:id` — Toggle `isAvailable` (`doctor` role required)

### Appointments
- `POST /api/v1/appointments` — Book an appointment (`patient` role required)
- `GET /api/v1/appointments/my` — Get authenticated patient's appointments (`patient` role required)
- `PATCH /api/v1/appointments/:id/cancel` — Cancel own `booked` appointment (`patient` role required)
- `PATCH /api/v1/appointments/:id/status` — Advance status sequentially (`doctor` role required)
