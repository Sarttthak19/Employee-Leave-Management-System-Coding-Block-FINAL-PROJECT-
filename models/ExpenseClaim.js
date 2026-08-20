// ============================================================
// models/ExpenseClaim.js
// This stores expense reimbursement claims made by employees.
// ============================================================

const mongoose = require("mongoose");

const expenseClaimSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

  title: { type: String, required: true },      // Short title
  category: { type: String, default: "Other" }, // Travel, Food, etc.
  amount: { type: Number, required: true },     // How much money
  description: { type: String, default: "" },   // Details

  // Status can be "pending", "approved" or "rejected"
  status: { type: String, default: "pending" },

  submittedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("ExpenseClaim", expenseClaimSchema);
