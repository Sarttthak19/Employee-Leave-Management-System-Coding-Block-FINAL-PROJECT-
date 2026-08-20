// ============================================================
// routes/employeeRoutes.js
// Routes for the employee area. All start with /employee.
// ============================================================

const express = require("express");
const router = express.Router();
const employeeController = require("../controllers/employeeController");
const { isLoggedIn, isEmployee } = require("../middleware/auth");

// Every route here needs the user to be a logged in employee
router.use(isLoggedIn, isEmployee);

// Dashboard
router.get("/dashboard", employeeController.dashboard);

// Apply leave
router.get("/apply", employeeController.showApply);
router.post("/apply", employeeController.applyLeave);

// History, balance, calendar
router.get("/history", employeeController.history);
router.get("/balance", employeeController.balance);
router.get("/calendar", employeeController.calendar);

// Cancel a pending leave
router.post("/cancel/:id", employeeController.cancelLeave);

// Download a leave as .ics file
router.get("/ics/:id", employeeController.downloadIcs);

// Profile and change password
router.get("/profile", employeeController.profile);
router.post("/change-password", employeeController.changePassword);

// Expense claims
router.get("/expenses", employeeController.showExpenses);
router.post("/expenses", employeeController.addExpense);
router.post("/expenses/delete/:id", employeeController.deleteExpense);

module.exports = router;
