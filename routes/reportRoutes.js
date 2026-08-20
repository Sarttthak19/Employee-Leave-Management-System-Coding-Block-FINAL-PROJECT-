// ============================================================
// routes/reportRoutes.js
// Routes for reports. All start with /reports.
// Managers and Admins can view reports.
// ============================================================

const express = require("express");
const router = express.Router();
const reportController = require("../controllers/reportController");
const { isLoggedIn, isManagerOrAdmin } = require("../middleware/auth");

router.use(isLoggedIn, isManagerOrAdmin);

router.get("/", reportController.reportsHome);
router.get("/monthly", reportController.monthly);
router.get("/department-wise", reportController.departmentWise);
router.get("/employee-wise", reportController.employeeWise);
router.get("/utilization", reportController.utilization);
router.get("/absenteeism", reportController.absenteeism);
router.get("/status/:status", reportController.byStatus);

module.exports = router;
