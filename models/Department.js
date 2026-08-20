// ============================================================
// models/Department.js
// A department is like "Engineering", "HR", "Sales", etc.
// ============================================================

const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true },      // Department name
  code: { type: String, default: "" },         // Short code like "ENG"
  description: { type: String, default: "" },  // A small description
});

module.exports = mongoose.model("Department", departmentSchema);
