const User = require("../models/User");

// ─── HELPER ──────────────────────────────────────────────────────────────────
const sendResponse = (res, statusCode, success, message, data = null, meta = null) => {
  const payload = { success, message };
  if (data !== null) payload.data = data;
  if (meta !== null) payload.meta = meta;
  return res.status(statusCode).json(payload);
};

// ─── CREATE USER  (POST /api/users) ─────────────────────────────────────────
exports.createUser = async (req, res) => {
  try {
    const user = await User.create(req.body);
    return sendResponse(res, 201, true, "User created successfully", user);
  } catch (err) {
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      return sendResponse(res, 409, false, `Duplicate value for field: ${field}`);
    }
    if (err.name === "ValidationError") {
      const errors = Object.values(err.errors).map((e) => e.message);
      return sendResponse(res, 400, false, "Validation failed", null, { errors });
    }
    return sendResponse(res, 500, false, err.message);
  }
};

// ─── GET ALL USERS  (GET /api/users) ─────────────────────────────────────────
// Supports: ?page=1&limit=10&sortBy=name&order=asc
exports.getAllUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const sortField = req.query.sortBy || "createdAt";
    const sortOrder = req.query.order === "desc" ? -1 : 1;
    const sort = { [sortField]: sortOrder };

    const [users, total] = await Promise.all([
      User.find().sort(sort).skip(skip).limit(limit),
      User.countDocuments(),
    ]);

    return sendResponse(res, 200, true, "Users fetched successfully", users, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    return sendResponse(res, 500, false, err.message);
  }
};

// ─── GET USER BY ID  (GET /api/users/:id) ────────────────────────────────────
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendResponse(res, 404, false, "User not found");
    return sendResponse(res, 200, true, "User fetched successfully", user);
  } catch (err) {
    return sendResponse(res, 500, false, err.message);
  }
};

// ─── UPDATE USER  (PUT /api/users/:id) ───────────────────────────────────────
exports.updateUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!user) return sendResponse(res, 404, false, "User not found");
    return sendResponse(res, 200, true, "User updated successfully", user);
  } catch (err) {
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      return sendResponse(res, 409, false, `Duplicate value for field: ${field}`);
    }
    if (err.name === "ValidationError") {
      const errors = Object.values(err.errors).map((e) => e.message);
      return sendResponse(res, 400, false, "Validation failed", null, { errors });
    }
    return sendResponse(res, 500, false, err.message);
  }
};

// ─── DELETE USER  (DELETE /api/users/:id) ────────────────────────────────────
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return sendResponse(res, 404, false, "User not found");
    return sendResponse(res, 200, true, "User deleted successfully", user);
  } catch (err) {
    return sendResponse(res, 500, false, err.message);
  }
};

// ─── SEARCH BY NAME  (GET /api/users/search?name=alice) ──────────────────────
exports.searchByName = async (req, res) => {
  try {
    const { name } = req.query;
    if (!name) return sendResponse(res, 400, false, "Query param 'name' is required");

    // Uses the single-field index on name
    const users = await User.find({
      name: { $regex: name, $options: "i" },
    }).sort({ name: 1 });

    return sendResponse(res, 200, true, `Found ${users.length} user(s)`, users);
  } catch (err) {
    return sendResponse(res, 500, false, err.message);
  }
};

// ─── FILTER BY EMAIL & AGE  (GET /api/users/filter?email=...&minAge=...&maxAge=...) ──
exports.filterUsers = async (req, res) => {
  try {
    const { email, minAge, maxAge } = req.query;
    const query = {};

    if (email) query.email = { $regex: email, $options: "i" };
    if (minAge || maxAge) {
      query.age = {};
      if (minAge) query.age.$gte = Number(minAge);
      if (maxAge) query.age.$lte = Number(maxAge);
    }

    if (!Object.keys(query).length)
      return sendResponse(res, 400, false, "Provide at least one filter: email, minAge, maxAge");

    // Uses compound index on email + age
    const users = await User.find(query).sort({ age: 1 });
    return sendResponse(res, 200, true, `Found ${users.length} user(s)`, users);
  } catch (err) {
    return sendResponse(res, 500, false, err.message);
  }
};

// ─── FILTER BY HOBBIES  (GET /api/users/hobbies?hobbies=reading,coding) ──────
exports.filterByHobbies = async (req, res) => {
  try {
    const { hobbies } = req.query;
    if (!hobbies) return sendResponse(res, 400, false, "Query param 'hobbies' is required");

    const hobbiesArray = hobbies.split(",").map((h) => h.trim());

    // Uses multikey index on hobbies
    const users = await User.find({ hobbies: { $in: hobbiesArray } });
    return sendResponse(res, 200, true, `Found ${users.length} user(s)`, users);
  } catch (err) {
    return sendResponse(res, 500, false, err.message);
  }
};

// ─── TEXT SEARCH ON BIO  (GET /api/users/text-search?q=developer) ────────────
exports.textSearchBio = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return sendResponse(res, 400, false, "Query param 'q' is required");

    // Uses text index on bio
    const users = await User.find(
      { $text: { $search: q } },
      { score: { $meta: "textScore" } }
    ).sort({ score: { $meta: "textScore" } });

    return sendResponse(res, 200, true, `Found ${users.length} user(s)`, users);
  } catch (err) {
    return sendResponse(res, 500, false, err.message);
  }
};

// ─── BULK INSERT  (POST /api/users/bulk) ─────────────────────────────────────
exports.bulkInsert = async (req, res) => {
  try {
    const { users } = req.body;
    if (!Array.isArray(users) || users.length === 0)
      return sendResponse(res, 400, false, "Provide an array of users in 'users' field");

    const result = await User.insertMany(users, { ordered: false });
    return sendResponse(res, 201, true, `${result.length} users inserted`, result);
  } catch (err) {
    return sendResponse(res, 500, false, err.message);
  }
};

// ─── DELETE ALL  (DELETE /api/users/all) ─────────────────────────────────────
exports.deleteAllUsers = async (req, res) => {
  try {
    const result = await User.deleteMany({});
    return sendResponse(res, 200, true, `Deleted ${result.deletedCount} users`);
  } catch (err) {
    return sendResponse(res, 500, false, err.message);
  }
};
exports.explainQuery = async (req, res) => {
  try {
    const result = await User.find({ name: "Alice" }).explain("executionStats");

    return res.json({
      success: true,
      indexUsed: result.queryPlanner.winningPlan,
      keysExamined: result.executionStats.totalKeysExamined,
      docsExamined: result.executionStats.totalDocsExamined,
      executionTimeMs: result.executionStats.executionTimeMillis,
      nReturned: result.executionStats.nReturned,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};