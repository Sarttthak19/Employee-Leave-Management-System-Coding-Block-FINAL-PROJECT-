// ============================================================
// models/User.js
// This is the User model. It stores employees, managers and admins.
// ============================================================

const mongoose = require("mongoose");

// Create the shape (schema) of a user
const userSchema = new mongoose.Schema({
  // Full name of the person
  name: { type: String, required: true },

  // Email is used to login (must be unique)
  email: { type: String, required: true, unique: true },

  // Password is stored as plain text.
  // NOTE: This is ONLY for a college project. Never do this in a real app.
  password: { type: String, required: true },

  // Role can be: "employee", "manager" or "admin"
  role: { type: String, default: "employee" },

  // The department this user belongs to (link to Department model)
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },

  // The manager of this employee (link to another User)
  manager: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

  // Some extra profile fields
  designation: { type: String, default: "" },
  phone: { type: String, default: "" },
  joiningDate: { type: Date, default: Date.now },
});

// Create the model and export it
module.exports = mongoose.model("User", userSchema);
