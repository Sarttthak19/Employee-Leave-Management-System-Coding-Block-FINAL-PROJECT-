// ============================================================
// models/Policy.js
// This stores simple leave policies (rules) set by HR Admin.
// The "policy engine" reads these values with simple if-else.
// ============================================================

const mongoose = require("mongoose");

const policySchema = new mongoose.Schema({
  name: { type: String, required: true },        // Policy name

  // A "key" tells the code which rule this is.
  // Examples: "maxConsecutiveDays", "minNoticeDays"
  key: { type: String, default: "" },

  // The number value for the rule
  value: { type: Number, default: 0 },

  description: { type: String, default: "" },    // What the policy means
});

module.exports = mongoose.model("Policy", policySchema);
