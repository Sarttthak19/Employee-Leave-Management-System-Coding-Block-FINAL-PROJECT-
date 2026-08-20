// ============================================================
// models/LeaveRequest.js
// This stores every leave application made by an employee.
// ============================================================

const mongoose = require("mongoose");

const leaveRequestSchema = new mongoose.Schema({
  // Who applied for the leave
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

  // Which type of leave (Casual, Sick, etc.)
  leaveType: { type: mongoose.Schema.Types.ObjectId, ref: "LeaveType", required: true },

  // The start and end dates of the leave
  fromDate: { type: Date, required: true },
  toDate: { type: Date, required: true },

  // How many days the leave is (calculated from the dates)
  days: { type: Number, required: true },

  // The reason the employee wrote
  reason: { type: String, default: "" },

  // The current status of the request
  // Can be: "pending", "approved", "rejected" or "cancelled"
  status: { type: String, default: "pending" },

  // Comment written by the manager when approving/rejecting
  managerComment: { type: String, default: "" },

  // When the leave was applied
  appliedAt: { type: Date, default: Date.now },

  // Who took the action (manager) and when
  actionBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  actionAt: { type: Date },
});

module.exports = mongoose.model("LeaveRequest", leaveRequestSchema);
