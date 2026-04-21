const express = require("express");
const router = express.Router();
const {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  searchByName,
  filterUsers,
  filterByHobbies,
  textSearchBio,
  bulkInsert,
  deleteAllUsers,
  explainQuery,
} = require("../controllers/userController");

// ── Utility / Bulk ───────────────────────────────────────────────────────────
router.post("/bulk", bulkInsert);           // POST   /api/users/bulk
router.delete("/all", deleteAllUsers);      // DELETE /api/users/all

// ── Query & Filter ───────────────────────────────────────────────────────────
router.get("/search", searchByName);        // GET    /api/users/search?name=alice
router.get("/filter", filterUsers);         // GET    /api/users/filter?email=&minAge=&maxAge=
router.get("/hobbies", filterByHobbies);    // GET    /api/users/hobbies?hobbies=reading,coding
router.get("/text-search", textSearchBio);  // GET    /api/users/text-search?q=developer
router.get("/explain", explainQuery);

// ── CRUD ─────────────────────────────────────────────────────────────────────
router.get("/", getAllUsers);               // GET    /api/users?page=1&limit=10&sortBy=name&order=asc
router.post("/", createUser);              // POST   /api/users
router.get("/:id", getUserById);           // GET    /api/users/:id
router.put("/:id", updateUser);            // PUT    /api/users/:id
router.delete("/:id", deleteUser);         // DELETE /api/users/:id

module.exports = router;
