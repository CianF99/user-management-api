# 🗂️ User Management System
### MongoDB + Node.js + Express + Mongoose

---

## 📁 Project Structure

```
user-management/
├── config/
│   └── db.js                    # MongoDB connection (Mongoose)
├── controllers/
│   └── userController.js        # All route logic
├── models/
│   └── User.js                  # Mongoose schema + all 6 indexes
├── routes/
│   └── userRoutes.js            # Express router
├── postman/
│   └── UserManagement.postman_collection.json
├── .env                         # Environment variables (gitignored)
├── .env.example                 # Template for env vars
├── index-test.js                # Index testing script (60 users + explain)
├── server.js                    # Express app entry point
└── package.json
```

---

## ⚙️ Setup & Installation

### Prerequisites
- Node.js ≥ 18
- MongoDB running locally on port `27017`

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env if needed
```
`.env` contents:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/userManagementDB
NODE_ENV=development
```

### 3. Start the server
```bash
npm start          # production
npm run dev        # development (nodemon)
```
Server runs at: **http://localhost:5000**

---

## 🧱 Mongoose Schema

```js
{
  name:      String  — required, minLength: 3
  email:     String  — required, unique, valid email regex
  age:       Number  — min: 0, max: 120
  hobbies:   [String]
  bio:       String  — for text search
  userId:    String  — unique, auto UUID, for hashed index
  createdAt: Date    — default: now, for TTL index
}
```

---

## 🗂️ MongoDB Indexes

| # | Type | Field(s) | Index Name |
|---|------|----------|------------|
| 1 | Single Field | `name` | `idx_name_single` |
| 2 | Compound | `email + age` | `idx_email_age_compound` |
| 3 | Multikey | `hobbies` (array) | `idx_hobbies_multikey` |
| 4 | Text | `bio` | `idx_bio_text` |
| 5 | Hashed | `userId` | `idx_userId_hashed` |
| 6 | TTL | `createdAt` | `idx_createdAt_ttl` (expires in 1 year) |

---

## 🔌 API Endpoints

### Base URL: `http://localhost:5000/api/users`

#### CRUD

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/` | Create a user |
| `GET` | `/` | Get all users (pagination + sort) |
| `GET` | `/:id` | Get user by MongoDB ID |
| `PUT` | `/:id` | Update user by ID |
| `DELETE` | `/:id` | Delete user by ID |

#### Bulk

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/bulk` | Insert multiple users |
| `DELETE` | `/all` | Delete all users |

#### Querying & Filtering

| Method | Endpoint | Query Params | Index Used |
|--------|----------|--------------|------------|
| `GET` | `/search` | `name=alice` | Single field on `name` |
| `GET` | `/filter` | `email=`, `minAge=`, `maxAge=` | Compound on `email+age` |
| `GET` | `/hobbies` | `hobbies=reading,coding` | Multikey on `hobbies` |
| `GET` | `/text-search` | `q=developer` | Text index on `bio` |

#### Pagination & Sorting for `GET /`

| Query Param | Default | Description |
|-------------|---------|-------------|
| `page` | `1` | Page number |
| `limit` | `10` | Items per page (max 100) |
| `sortBy` | `createdAt` | Field to sort by |
| `order` | `asc` | `asc` or `desc` |

---

## 📋 Request & Response Examples

### POST /api/users — Create User
```json
// Request body
{
  "name": "Alice Johnson",
  "email": "alice.johnson@example.com",
  "age": 28,
  "hobbies": ["reading", "coding"],
  "bio": "Passionate software developer who loves building scalable web applications."
}

// Response 201
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "_id": "665f1a2b3c4d5e6f7a8b9c0d",
    "name": "Alice Johnson",
    "email": "alice.johnson@example.com",
    "age": 28,
    "hobbies": ["reading", "coding"],
    "bio": "Passionate software developer...",
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "createdAt": "2025-01-15T10:30:00.000Z"
  }
}
```

### GET /api/users?page=1&limit=5 — Paginated Users
```json
{
  "success": true,
  "message": "Users fetched successfully",
  "data": [ ...users ],
  "meta": {
    "total": 60,
    "page": 1,
    "limit": 5,
    "totalPages": 12
  }
}
```

### GET /api/users/filter?minAge=25&maxAge=40
```json
{
  "success": true,
  "message": "Found 22 user(s)",
  "data": [ ...users with age 25–40 ]
}
```

---

## 🧪 Index Testing

Run the index test script (inserts 60 users + runs `.explain()`):

```bash
node index-test.js
```

### Sample Output
```
✅  Connected to MongoDB
🗑   Cleared 0 existing user(s).
🚀  Inserted 60 users into the 'users' collection.

📑  Indexes on 'users' collection:
   1. _id_               → {"_id":1}
   2. idx_name_single    → {"name":1}
   3. idx_email_age_compound → {"email":1,"age":1}
   4. idx_hobbies_multikey   → {"hobbies":1}
   5. idx_bio_text           → {"bio":"text"}
   6. idx_userId_hashed      → {"userId":"hashed"}
   7. idx_createdAt_ttl      → {"createdAt":1}

────────────────────────────────────────────────────────────
📊  Single Field Index  →  name = 'Alice'
────────────────────────────────────────────────────────────
  ✅  nReturned          : 1
  🔑  totalKeysExamined  : 1
  📄  totalDocsExamined  : 1
  ⏱   executionTimeMs   : 1 ms
  🗂   indexUsed         : idx_name_single

────────────────────────────────────────────────────────────
📊  Compound Index  →  email + age >= 25
────────────────────────────────────────────────────────────
  ✅  nReturned          : 48
  🔑  totalKeysExamined  : 60
  📄  totalDocsExamined  : 48
  ⏱   executionTimeMs   : 2 ms
  🗂   indexUsed         : idx_email_age_compound
```

---

## 🧪 Postman Testing

### Import Collection
1. Open Postman
2. Click **Import** → upload `postman/UserManagement.postman_collection.json`
3. Set collection variable `baseUrl` = `http://localhost:5000`
4. After creating a user, copy `_id` and set `userId` variable

### Recommended Test Order
1. **2.2** Delete All → clean slate
2. **2.1** Bulk Insert 5 users
3. **1.1** Create User → copy `_id` to `userId` variable
4. **1.4** Get All Users (verify pagination)
5. **1.5 / 1.6** Get sorted results
6. **1.8** Get by ID
7. **1.9** Update User
8. **3.1–3.10** All query/filter endpoints
9. **1.10** Delete User
10. Run `node index-test.js` to see explain output

---

## ⚠️ Validation Rules Summary

| Field | Rule |
|-------|------|
| `name` | Required, min 3 characters |
| `email` | Required, unique, valid email format |
| `age` | Optional, 0–120 |
| `hobbies` | Optional array of strings |
| `bio` | Optional string |
| `userId` | Auto-generated UUID, unique |
| `createdAt` | Auto-set to current date |

---

## 🔄 Data Flow

```
Client (Postman/Frontend)
        │
        ▼  HTTP Request
Express Server (server.js)
        │
        ▼  Route matched
userRoutes.js
        │
        ▼  Logic executed
userController.js
        │
        ▼  Mongoose query
User Model (User.js)  ←── Indexes applied here
        │
        ▼
MongoDB Database (userManagementDB)
        │
        ▼  JSON Response
Client
```
