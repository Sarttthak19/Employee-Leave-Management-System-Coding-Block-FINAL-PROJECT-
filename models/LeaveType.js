// ============================================================
// models/LeaveType.js
// A leave type is like "Casual Leave", "Sick Leave", etc.
// ============================================================

const mongoose = require("mongoose");

const leaveTypeSchema = new mongoose.Schema({
  name: { type: String, required: true },       // Name of the leave
  code: { type: String, default: "" },          // Short code like "CL"

  // How many days an employee gets per year by default
  defaultDays: { type: Number, default: 0 },

  // Can the unused leave move to next year?
  carryForward: { type: Boolean, default: false },

  // The maximum number of days that can carry forward
  maxCarryForward: { type: Number, default: 0 },

  // Is this a paid leave? (Leave Without Pay would be false)
  paid: { type: Boolean, default: true },
});

module.exports = mongoose.model("LeaveType", leaveTypeSchema);
