const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      minlength: [3, "Name must be at least 3 characters long"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/,
        "Please provide a valid email address",
      ],
    },
    age: {
      type: Number,
      min: [0, "Age cannot be negative"],
      max: [120, "Age cannot exceed 120"],
    },
    hobbies: {
      type: [String],
      default: [],
    },
    bio: {
      type: String,
      default: "",
    },
    userId: {
      type: String,
      unique: true,
      default: () => uuidv4(),
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

// ─── INDEX DEFINITIONS ───────────────────────────────────────────────────────

// 1. Single Field Index on name
userSchema.index({ name: 1 }, { name: "idx_name_single" });

// 2. Compound Index on email and age
userSchema.index({ email: 1, age: 1 }, { name: "idx_email_age_compound" });

// 3. Multikey Index on hobbies (array field — Mongo auto-creates multikey)
userSchema.index({ hobbies: 1 }, { name: "idx_hobbies_multikey" });

// 4. Text Index on bio
userSchema.index({ bio: "text" }, { name: "idx_bio_text" });

// 5. Hashed Index on userId
userSchema.index({ userId: "hashed" }, { name: "idx_userId_hashed" });

// 6. TTL Index on createdAt (expires after 1 year = 31,536,000 seconds)
userSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 31536000, name: "idx_createdAt_ttl" }
);

// ─── MODEL ───────────────────────────────────────────────────────────────────
const User = mongoose.model("User", userSchema);

module.exports = User;
