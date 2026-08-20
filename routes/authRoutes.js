// ============================================================
// routes/authRoutes.js
// Routes for login, register and logout.
// ============================================================

const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");

// Login
router.get("/login", authController.showLogin);
router.post("/login", authController.login);

// Register (create a new employee)
router.get("/register", authController.showRegister);
router.post("/register", authController.register);

// Logout
router.get("/logout", authController.logout);

module.exports = router;
