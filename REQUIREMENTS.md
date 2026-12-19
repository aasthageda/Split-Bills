# Requirements Checklist — INT-03: Split Bills

**Source of Truth:** `INT-03-split-bills.pdf` (jStack Technical Assessment · Round 1 — Full Stack Intern Assignment)  
**Assessment ID:** `INT-03`  
**Status Legend:** `[ ]` Not Started | `[~]` Implemented (live MongoDB test pending) | `[x]` Completed & Verified

---

## 1. Technology & Constraints (Mandatory)

- [~] **Backend:** Node.js with Express.js (JavaScript — no TypeScript)
- [~] **Frontend:** React (JavaScript, HTML5, CSS3)
- [~] **Database:** MongoDB with Mongoose ODM (local or Atlas)
- [~] **Authentication:** Simple login that returns a JWT (**no user registration**)
- [~] **API Style:** REST, JSON
- [x] **Security:**
  - [x] Seeded user passwords hashed with `bcrypt` (`bcryptjs`, salt rounds 10)
  - [x] Secrets stored in environment variables (never hardcoded or committed)
  - [x] Never expose passwords or password hashes in API responses (`select: false`)
  - [x] No real personal data, card numbers, API keys, or secrets in repo
- [x] **Monetary Rule (Critical):**
  - [x] All amounts in API requests and responses are **integers in paise** (e.g., `90000` = ₹900)
  - [x] Frontend displays all amounts formatted as **rupees** (e.g., `₹900.00`)
  - [x] No floating-point arithmetic for financial calculations (`server/src/services/splitService.js`, `client/src/utils/currency.js`)

---

## 2. Backend Functional Requirements (Mandatory)

- [~] **Seed 3 demo users:** One-command seed script (`server/src/utils/seed.js`, `npm run seed`)
- [~] **Authentication (`POST /auth/login` & `GET /auth/me`):**
  - [~] Validates email & password against seeded users
  - [~] Returns signed JWT token and safe user info (no password hash)
  - [~] Invalid input returns `400`; invalid credentials return `401`
  - [x] No registration endpoint
- [~] **Create Group (`POST /groups`):**
  - [~] Protected by JWT auth middleware
  - [~] Accepts `{ "name": "Goa Trip", "memberIds": ["...", "..."] }`
  - [~] Creator (authenticated user) is **always** included as a member
  - [~] Must have **at least 2 unique members**
  - [~] Validates that all `memberIds` are valid existing users
  - [~] Returns `400` with a clear message on invalid input
- [~] **List My Groups (`GET /groups`):**
  - [~] Protected by JWT auth middleware
  - [~] Returns only groups the logged-in user belongs to
- [~] **Add Expense (`POST /groups/:id/expenses`):**
  - [~] Protected by JWT auth middleware
  - [~] Only members of the group can add an expense (**return `403` otherwise**)
  - [~] Accepts `{ "description": "Dinner", "amount": 90000, "paidBy": "<userId>" }`
  - [~] `amount` must be an integer between `100` (₹1) and `10000000` (₹1,00,000), inclusive
  - [~] `paidBy` must be a member of the group
  - [~] Expense is split **equally** among all group members
  - [~] Remainder handling: shares **sum to exact total** (`3334 + 3333 + 3333` paise for ₹100 among 3)
  - [~] Invalid input returns `400` with a clear message
- [~] **Get Group Details (`GET /groups/:id`):**
  - [~] Protected by JWT auth middleware
  - [~] Only members of the group can view it (**return `403` otherwise**)
  - [~] Returns group metadata and member list
  - [~] Returns expenses ordered **newest first**
  - [~] Returns each member's **balance** (positive = others owe them, negative = they owe)
- [~] **Supporting Endpoint (`GET /users`):**
  - [~] Protected by JWT auth middleware
  - [~] Returns safe fields only (`_id`, `name`, `email`) for member picker
- [~] **Error Handling & HTTP Status Codes:**
  - [~] `400`, `401`, `403`, `404`, and `409` handled in centralized `errorMiddleware.js`

---

## 3. Frontend Functional Requirements (Mandatory)

- [~] **Login Page:** Connected to `POST /auth/login`, stores JWT, loading/error states, button disabled while submitting, quick-fill buttons for 3 seeded demo accounts
- [~] **Groups Page:** Lists user's groups, "Create group" form with seeded user checkboxes, loading/empty/success/error states, buttons disabled while submitting, logout button
- [~] **Group Detail Page:** Member balances in rupees, "Add expense" form (safe string-to-paise parsing), expense list (newest first with split chips), loading/empty/success/error states, buttons disabled while submitting

---

## 4. Bonus Features (Optional)

- [~] **"Settle up":** `POST /groups/:id/settlements` + UI form & history list
- [~] **"Who pays whom" suggestions:** Greedy deterministic suggestions + one-click prefill into Settle Up
- [x] **Unit tests:** `server/tests/splitService.test.js` using `node:test` (**9/9 passing**)
- [x] **Mobile responsiveness:** Responsive CSS layout (`@media (max-width: 768px)`)

---

## 5. Documentation & Submission Requirements (Mandatory)

- [x] **`.env.example`** with all required variables and **no real passwords/secrets**
- [x] **`.gitignore`** excluding `node_modules`, `.env`, build artifacts, etc.
- [x] **One-command seed script** (`npm run seed` in `server/`)
- [x] **`README.md`** with assessment ID `INT-03`, DB choice, install/run instructions, env vars, seed command, API docs, assumptions, answers to Q1 & Q2, future improvements, and testing instructions
- [ ] Push final repo to GitHub before deadline (manual step)

---

## 6. Evaluation Criteria Alignment

| Area | Target |
|---|---|
| Functionality | All mandatory backend & frontend features work as specified |
| Correctness | All business rules enforced on backend; all money stored/calculated as integer paise |
| Code Quality | Clean, readable, modular JS with meaningful names |
| Frontend | Loading, success, and error states; buttons disabled while requests are in flight |
| Documentation | Reviewers can run the full project from `README.md` in minutes |
| Understanding | Every line is clean, explained, and interview-ready |

---

## 7. Ambiguities & Assumptions to Confirm Before Coding

1. **API Route Prefix:** The PDF writes `POST /groups`, `GET /groups`, `POST /groups/:id/expenses`, `GET /groups/:id` without `/api`.  
   *Proposed decision:* Mount routes at root (`/auth/login`, `/users`, `/groups`) to match the PDF literally.
2. **Users Listing Endpoint:** The PDF states the frontend "Create group" form should "pick members from the seeded users" but doesn't name an endpoint.  
   *Proposed decision:* Add a protected `GET /users` endpoint returning only `_id`, `name`, `email`.
3. **Remainder Distribution Order:** The PDF says `₹100.00 among 3 = 3334 + 3333 + 3333 paise` without specifying *which* member gets the extra paisa.  
   *Proposed decision:* Give `+1` paisa to the first `remainder` members in deterministic sorted `userId` order (or group member order). Always guarantees `sum(shares) === amount`.
4. **Creator Omitted from `memberIds`:** The PDF says "The creator is always a member; at least 2 members."  
   *Proposed decision:* Always deduplicate `memberIds` and auto-include the authenticated creator, then require `uniqueMembers.length >= 2`.
5. **Group Expense Split Persistence:** Should we store each expense's calculated `splits` array in the Expense document, or compute splits on read?  
   *Proposed decision:* Store the exact integer-paise `splits: [{ user, amount }]` snapshot on each `Expense` document at creation time (preserves auditability), while **always calculating member balances dynamically** from expense records (and settlements, if bonus is enabled).
6. **Bonus Features Scope:** Should we include any/all of the 4 optional bonus features (*Settle up*, *Who pays whom*, *Unit tests*, *Mobile responsiveness*) after completing the mandatory core?
