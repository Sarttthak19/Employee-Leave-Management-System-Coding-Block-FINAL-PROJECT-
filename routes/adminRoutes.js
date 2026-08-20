// ============================================================
// routes/adminRoutes.js
// Routes for the HR admin area. All start with /admin.
// ============================================================

const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const { isLoggedIn, isAdmin } = require("../middleware/auth");

// Every route here needs a logged in admin
router.use(isLoggedIn, isAdmin);

// Dashboard
router.get("/dashboard", adminController.dashboard);

// Employees (and managers)
router.get("/employees", adminController.employees);
router.get("/employees/add", adminController.showAddEmployee);
router.post("/employees/add", adminController.addEmployee);
router.get("/employees/edit/:id", adminController.showEditEmployee);
router.post("/employees/edit/:id", adminController.editEmployee);
router.post("/employees/delete/:id", adminController.deleteEmployee);

// Departments
router.get("/departments", adminController.departments);
router.post("/departments/add", adminController.addDepartment);
router.post("/departments/delete/:id", adminController.deleteDepartment);

// Holidays
router.get("/holidays", adminController.holidays);
router.post("/holidays/add", adminController.addHoliday);
router.post("/holidays/delete/:id", adminController.deleteHoliday);

// Leave types
router.get("/leave-types", adminController.leaveTypes);
router.post("/leave-types/add", adminController.addLeaveType);
router.post("/leave-types/delete/:id", adminController.deleteLeaveType);

// Policies
router.get("/policies", adminController.policies);
router.post("/policies/add", adminController.addPolicy);
router.post("/policies/delete/:id", adminController.deletePolicy);

// Reset balances (with carry forward)
router.post("/reset-balances", adminController.resetBalances);

// Analytics
router.get("/analytics", adminController.analytics);

// Payroll sync + attendance sync
router.get("/payroll-sync", adminController.payrollSync);
router.get("/attendance-sync", adminController.attendanceSync);

// Expenses
router.get("/expenses", adminController.expenses);
router.post("/expenses/status/:id", adminController.updateExpenseStatus);

// Stripe billing (demo)
router.get("/billing", adminController.stripeCheckout);

module.exports = router;
