// ============================================================
// controllers/managerController.js
// All the things a MANAGER can do.
// ============================================================

const User = require("../models/User");
const LeaveRequest = require("../models/LeaveRequest");
const LeaveBalance = require("../models/LeaveBalance");

// ---- Manager dashboard ----
async function dashboard(req, res) {
  const managerId = req.session.user.id;

  // Find all employees that report to this manager
  const teamMembers = await User.find({ manager: managerId });
  const teamIds = teamMembers.map(function (m) {
    return m._id;
  });

  // Count leave requests from the team by status
  const pendingCount = await LeaveRequest.countDocuments({ employee: { $in: teamIds }, status: "pending" });
  const approvedCount = await LeaveRequest.countDocuments({ employee: { $in: teamIds }, status: "approved" });
  const rejectedCount = await LeaveRequest.countDocuments({ employee: { $in: teamIds }, status: "rejected" });

  // Get the pending requests so the manager can act on them
  const pendingRequests = await LeaveRequest.find({ employee: { $in: teamIds }, status: "pending" })
    .populate("employee")
    .populate("leaveType")
    .sort({ appliedAt: -1 });

  res.render("manager/dashboard", {
    teamCount: teamMembers.length,
    pendingCount: pendingCount,
    approvedCount: approvedCount,
    rejectedCount: rejectedCount,
    pendingRequests: pendingRequests,
  });
}

// ---- Approve a leave ----
async function approveLeave(req, res) {
  const managerId = req.session.user.id;
  const leaveId = req.params.id;
  const comment = req.body.comment;

  const leave = await LeaveRequest.findById(leaveId);
  if (leave && leave.status === "pending") {
    leave.status = "approved";
    leave.managerComment = comment || "";
    leave.actionBy = managerId;
    leave.actionAt = new Date();
    await leave.save();

    // Reduce the employee's leave balance
    const year = new Date().getFullYear();
    const balance = await LeaveBalance.findOne({
      employee: leave.employee,
      leaveType: leave.leaveType,
      year: year,
    });
    if (balance) {
      balance.used = balance.used + leave.days;
      balance.remaining = balance.total - balance.used;
      await balance.save();
    }
  }
  res.redirect("/manager/dashboard");
}

// ---- Reject a leave ----
async function rejectLeave(req, res) {
  const managerId = req.session.user.id;
  const leaveId = req.params.id;
  const comment = req.body.comment;

  const leave = await LeaveRequest.findById(leaveId);
  if (leave && leave.status === "pending") {
    leave.status = "rejected";
    leave.managerComment = comment || "";
    leave.actionBy = managerId;
    leave.actionAt = new Date();
    await leave.save();
    // No balance change because the leave was not taken
  }
  res.redirect("/manager/dashboard");
}

// ---- See team members ----
async function team(req, res) {
  const managerId = req.session.user.id;
  const teamMembers = await User.find({ manager: managerId }).populate("department");
  res.render("manager/team", { teamMembers: teamMembers });
}

// ---- Team calendar (approved leaves of the whole team) ----
async function teamCalendar(req, res) {
  const managerId = req.session.user.id;

  const teamMembers = await User.find({ manager: managerId });
  const teamIds = teamMembers.map(function (m) {
    return m._id;
  });

  const leaves = await LeaveRequest.find({ employee: { $in: teamIds }, status: "approved" })
    .populate("employee")
    .populate("leaveType");

  // Which month to show (default = current)
  const today = new Date();
  const month = req.query.month ? parseInt(req.query.month) : today.getMonth();
  const year = req.query.year ? parseInt(req.query.year) : today.getFullYear();

  res.render("manager/calendar", {
    leaves: leaves,
    month: month,
    year: year,
  });
}

// ---- Upcoming absences (approved leaves in the future) ----
async function upcomingAbsences(req, res) {
  const managerId = req.session.user.id;

  const teamMembers = await User.find({ manager: managerId });
  const teamIds = teamMembers.map(function (m) {
    return m._id;
  });

  // Leaves that end today or later
  const leaves = await LeaveRequest.find({
    employee: { $in: teamIds },
    status: "approved",
    toDate: { $gte: new Date() },
  })
    .populate("employee")
    .populate("leaveType")
    .sort({ fromDate: 1 });

  res.render("manager/absences", { leaves: leaves });
}

module.exports = {
  dashboard,
  approveLeave,
  rejectLeave,
  team,
  teamCalendar,
  upcomingAbsences,
};
