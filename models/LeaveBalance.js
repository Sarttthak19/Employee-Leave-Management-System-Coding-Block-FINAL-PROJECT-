// ============================================================
// models/LeaveBalance.js
// This stores how many leaves each employee has left.
// One row = one employee + one leave type + one year.
// ============================================================

const mongoose = require("mongoose");

const leaveBalanceSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  leaveType: { type: mongoose.Schema.Types.ObjectId, ref: "LeaveType", required: true },

  // The year this balance is for (example: 2025)
  year: { type: Number, required: true },

  // total = how many were given
  // used = how many are already taken
  // remaining = total - used
  total: { type: Number, default: 0 },
  used: { type: Number, default: 0 },
  remaining: { type: Number, default: 0 },
});

module.exports = mongoose.model("LeaveBalance", leaveBalanceSchema);
