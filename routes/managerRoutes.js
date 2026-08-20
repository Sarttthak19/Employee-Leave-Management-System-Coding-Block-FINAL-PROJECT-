// ============================================================
// routes/managerRoutes.js
// Routes for the manager area. All start with /manager.
// ============================================================

const express = require("express");
const router = express.Router();
const managerController = require("../controllers/managerController");
const { isLoggedIn, isManager } = require("../middleware/auth");

// Every route here needs a logged in manager
router.use(isLoggedIn, isManager);

router.get("/dashboard", managerController.dashboard);

// Approve / reject a leave
router.post("/approve/:id", managerController.approveLeave);
router.post("/reject/:id", managerController.rejectLeave);

// Team pages
router.get("/team", managerController.team);
router.get("/calendar", managerController.teamCalendar);
router.get("/absences", managerController.upcomingAbsences);

module.exports = router;
