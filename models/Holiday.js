// ============================================================
// models/Holiday.js
// This stores the company holidays (like Diwali, New Year).
// ============================================================

const mongoose = require("mongoose");

const holidaySchema = new mongoose.Schema({
  name: { type: String, required: true },      // Holiday name
  date: { type: Date, required: true },        // Holiday date
  description: { type: String, default: "" },  // Small note
});

module.exports = mongoose.model("Holiday", holidaySchema);
