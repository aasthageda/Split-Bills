# Split Bills 
 
**Database Chosen:** MongoDB with Mongoose ODM (local or MongoDB Atlas)

Friends share expenses on a trip. Anyone can pay for something, and the app calculates who owes whom using **exact integer arithmetic in paise** (`90000` paise = `₹900.00`).

---

## Features

### Mandatory Features
- **Seeded Users & JWT Login:** 3 demo users seeded in one command; login returns a signed JWT (`bcrypt` password hashing; no registration endpoint).
- **Create & List Groups:**
  - `POST /groups` auto-includes the logged-in creator and requires at least 2 unique existing members.
  - `GET /groups` lists only the groups the logged-in user belongs to.
- **Add Expenses (`POST /groups/:id/expenses`):**
  - Equal split among all group members.
  - Integer-paise bounds enforced: `100` (`₹1.00`) to `10000000` (`₹1,00,000.00`).
  - `paidBy` must be a member of the group.
  - Remainder paise distributed deterministically so shares **always sum exactly** to the expense total.
- **Group Details & Balances (`GET /groups/:id`):**
  - Expenses ordered **newest first**.
  - Member balances calculated dynamically (positive = others owe them, negative = they owe).
- **Authorization & Validation:** Non-members receive `403`; invalid input returns `400` with clear messages; missing/invalid tokens return `401`.
- **React Frontend:** Login page, Groups page (list + create group), Group Detail page (balances + add expense + expense list), loading/success/error states, and buttons disabled while requests are in progress.

### Bonus Features Included
- **Settle Up (`POST /groups/:id/settlements`):** Record a payment from one member to another, updating balances immediately.
- **Who Pays Whom Suggestions:** Deterministic greedy algorithm showing simple settlement transfers (with one-click prefill into Settle Up).
- **Unit Tests:** Automated `node:test` suite for equal split, remainder distribution, zero-sum balance invariants, settlements, and suggestions (`server/tests/splitService.test.js`).
- **Mobile Responsive UI:** Clean single-column layout on mobile viewports.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express.js (JavaScript) |
| Frontend | React 18, Vite, React Router (JavaScript, HTML5, CSS3) |
| Database | MongoDB, Mongoose ODM |
| Authentication | JWT (`jsonwebtoken`), `bcryptjs` |
| API Style | REST, JSON (all monetary values in integer paise) |
| Testing | Node.js built-in test runner (`node:test`) |

---

## Project Structure

```text
.
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Navbar, Alert, ProtectedRoute
│   │   ├── context/            # AuthContext (JWT & user state)
│   │   ├── pages/              # LoginPage, GroupsPage, GroupDetailPage
│   │   ├── services/           # API client wrapper (fetch + Bearer token)
│   │   ├── utils/              # Exact paise <-> rupee conversion helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
├── server/                     # Express + Mongoose backend
│   ├── src/
│   │   ├── config/             # env.js, db.js
│   │   ├── controllers/        # authController, userController, groupController
│   │   ├── middleware/         # authMiddleware, errorMiddleware
│   │   ├── models/             # User, Group, Expense, Settlement
│   │   ├── routes/             # authRoutes, userRoutes, groupRoutes
│   │   ├── services/           # splitService.js (pure integer paise math)
│   │   ├── utils/              # AppError, asyncHandler, seed.js
│   │   ├── validators/         # Input validation helpers
│   │   └── app.js
│   ├── tests/
│   │   └── splitService.test.js
│   ├── server.js
│   └── package.json
├── REQUIREMENTS.md
├── .env.example
├── .gitignore
└── README.md
```

---

## Database Design (MongoDB + Mongoose)

1. **User** — `name`, `email` (unique, lowercase), `passwordHash` (`select: false`), `timestamps`.
2. **Group** — `name`, `members` (`[ObjectId]` ref `User`, validated ≥ 2 unique), `createdBy` (`ObjectId` ref `User`), `timestamps`. Indexed on `{ members: 1 }`.
3. **Expense** — `group` (`ObjectId` ref `Group`), `description`, `amount` (integer paise `100..10000000`), `paidBy` (`ObjectId` ref `User`), `splits` (`[{ user, amount }]`, validated `sum === amount`), `timestamps`. Compound index `{ group: 1, createdAt: -1 }`.
4. **Settlement** *(bonus)* — `group`, `fromUser`, `toUser`, `amount` (integer paise `>= 1`), `note`, `timestamps`. Compound index `{ group: 1, createdAt: -1 }`.

Balances are **not stored** on `Group` or `User`; they are calculated from `Expense` and `Settlement` records on every read.

---

## Installation & Setup

### Prerequisites
- Node.js (v18+ recommended; v20+ for `node --watch`)
- MongoDB (local instance or free MongoDB Atlas cluster)

### 1. Environment Variables

Copy `.env.example` to `server/.env` and `client/.env` (never commit `.env` files):

**`server/.env`**
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/split-bills
JWT_SECRET=replace-with-a-strong-random-secret-key
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
```

**`client/.env`**
```env
VITE_API_URL=http://localhost:5000
```

### 2. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 3. Seed Demo Users (One Command)

```bash
cd server
npm run seed
```

This creates/updates the 3 demo users (password for all three: `password123`):

| Name | Email | Password |
|---|---|---|
| Amit Sharma | `amit@demo.local` | `password123` |
| Riya Patel | `riya@demo.local` | `password123` |
| Kabir Verma | `kabir@demo.local` | `password123` |

### 4. Run Backend & Frontend

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd server
npm run dev   # or npm start

# Terminal 2 — Frontend (http://localhost:5173)
cd client
npm run dev
```

---

## API Documentation

All monetary amounts in requests and responses are **integers in paise** (`90000` = ₹900.00).  
Protected endpoints require header: `Authorization: Bearer <jwt>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | No | Health check |
| `POST` | `/auth/login` | No | Login with `{ email, password }`, returns `{ token, user }` |
| `GET` | `/auth/me` | Yes | Returns current authenticated user |
| `GET` | `/users` | Yes | Returns all users (safe fields only: `_id`, `name`, `email`) for member picker |
| `POST` | `/groups` | Yes | Creates a group; creator is auto-added; requires ≥ 2 unique members |
| `GET` | `/groups` | Yes | Lists groups the logged-in user belongs to |
| `GET` | `/groups/:id` | Yes (member) | Returns group, expenses (newest first), settlements, balances, and suggestions |
| `POST` | `/groups/:id/expenses` | Yes (member) | Adds an equally split expense (`100`–`10000000` paise) |
| `POST` | `/groups/:id/settlements` | Yes (member) | *(Bonus)* Records a payment from one member to another |

### Example Requests

**Login**
```json
POST /auth/login
{ "email": "amit@demo.local", "password": "password123" }
```

**Create Group**
```json
POST /groups
{ "name": "Goa Trip", "memberIds": ["<riyaId>", "<kabirId>"] }
```

**Add Expense (₹900.00 = 90000 paise)**
```json
POST /groups/:id/expenses
{ "description": "Dinner", "amount": 90000, "paidBy": "<amitId>" }
```

---

## Running Unit Tests

```bash
cd server
npm test
```

Tests cover:
- Even division (`90000` paise among 3)
- Uneven division remainder distribution (`10000` paise among 3 = `3334 + 3333 + 3333`)
- Minimum amount (`100` paise = ₹1.00) among 3 (`34 + 33 + 33`)
- Validation errors (zero, negative, float, duplicate members)
- Positive/negative balances and zero-sum invariant across multiple uneven expenses
- Settlement balance updates
- Greedy "who pays whom" suggestions

---

## Answers to Questions

### 1. How do you split an amount that doesn't divide equally, and why must the shares add up exactly?
We store and calculate everything as integers in paise. For an amount `A` split among `N` members, each member starts with `baseShare = Math.floor(A / N)`, and the leftover `remainder = A % N` paise is distributed as `+1` paisa to the first `remainder` members in deterministic ascending `userId` order. For example, ₹100.00 (`10000` paise) among 3 becomes `3334 + 3333 + 3333 = 10000` paise. Shares must add up exactly so money is never silently created or lost (preserving the zero-sum accounting invariant where the sum of all member balances in a group is always `0`).

### 2. Do you store balances or calculate them from expenses each time? What is the trade-off?
We **calculate balances dynamically** from the group's expense (and settlement) records each time `GET /groups/:id` is called, rather than storing running balances.
- **Why / Pros:** A single source of truth means balances can never drift out of sync with expenses due to failed partial updates, race conditions, or future edit/delete features.
- **Trade-off / Cons:** Every read scans the group's expenses (O(number of expenses)). For small/medium trip groups this is negligible; at massive scale (tens of thousands of transactions per group), you would introduce periodic balance snapshots or materialized views updated inside database transactions.

---

## Assumptions

1. Routes are mounted at root (`/auth/login`, `/users`, `/groups`) to match the PDF specification paths literally.
2. A protected `GET /users` endpoint is included so the frontend "Create group" form can load the seeded users.
3. In `POST /groups`, the logged-in creator is automatically included and deduplicated even if omitted from `memberIds`, and total unique members must be at least 2.
4. For unequal splits, the extra `+1` paisa goes to the first `remainder` members in deterministic sorted `userId` order.
5. Each `Expense` document persists its exact integer-paise `splits` snapshot at creation time for auditability, while net member balances are always recomputed from scratch.

---


## Output

### 1. Login Page
![alt text](image-4.png)

### 2. Groups Page (My Groups & Create Group)
![alt text](image-5.png)

### 3. Group Details Page (Member Balances, Who Pays Whom & Expenses)
![alt text](image-6.png)

### 4. Settle Up & Settlements History
![alt text](image-7.png)
