// ============================================================
// config/db.js
// This file connects our app to the MongoDB database.
// ============================================================

const mongoose = require("mongoose");

// This is a simple function that connects to MongoDB.
// We use async/await so the code is easy to read.
async function connectDB() {
  try {
    // Read the database address from the .env file.
    const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/leave_management";

    // Connect to the database
    await mongoose.connect(uri);

    console.log("MongoDB connected successfully");
  } catch (error) {
    // If it fails, show the error and stop the app
    console.log("MongoDB connection failed:");
    console.log(error.message);
    process.exit(1);
  }
}

// Export the function so server.js can use it
module.exports = connectDB;
