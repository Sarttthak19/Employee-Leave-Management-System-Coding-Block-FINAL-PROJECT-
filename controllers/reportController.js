// ============================================================
// controllers/reportController.js
// Reports that Managers and Admins can view.
// These use simple queries and simple loops.
// ============================================================

const User = require("../models/User");
const Department = require("../models/Department");
const LeaveType = require("../models/LeaveType");
const LeaveRequest = require("../models/LeaveRequest");

// ---- Reports home page (list of report links) ----
function reportsHome(req, res) {
  res.render("reports/index");
}

// ---- Monthly leave report ----
// Shows approved leaves for a chosen month.
async function monthly(req, res) {
  const today = new Date();
  const month = req.query.month ? parseInt(req.query.month) : today.getMonth();
  const year = req.query.year ? parseInt(req.query.year) : today.getFullYear();

  // First and last day of the month
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0);

  const leaves = await LeaveRequest.find({
    status: "approved",
    fromDate: { $gte: start, $lte: end },
  })
    .populate("employee")
    .populate("leaveType");

  res.render("reports/monthly", {
    leaves: leaves,
    month: month,
    year: year,
  });
}

// ---- Department wise report ----
// Total approved leave days for each department.
async function departmentWise(req, res) {
  const departments = await Department.find();
  const rows = [];

  for (const dep of departments) {
    // Find users in this department
    const users = await User.find({ department: dep._id });
    const userIds = users.map(function (u) {
      return u._id;
    });

    // Add up approved leave days for those users
    const leaves = await LeaveRequest.find({
      employee: { $in: userIds },
      status: "approved",
    });
    let totalDays = 0;
    for (const leave of leaves) {
      totalDays = totalDays + leave.days;
    }

    rows.push({
      department: dep.name,
      employees: users.length,
      totalDays: totalDays,
    });
  }

  res.render("reports/departmentWise", { rows: rows });
}

// ---- Employee wise report ----
// Total approved leave days for each employee.
async function employeeWise(req, res) {
  const users = await User.find({ role: { $in: ["employee", "manager"] } }).populate("department");
  const rows = [];

  for (const user of users) {
    const leaves = await LeaveRequest.find({ employee: user._id, status: "approved" });
    let totalDays = 0;
    for (const leave of leaves) {
      totalDays = totalDays + leave.days;
    }
    rows.push({
      name: user.name,
      department: user.department ? user.department.name : "-",
      totalDays: totalDays,
    });
  }

  res.render("reports/employeeWise", { rows: rows });
}

// ---- Leave utilization report ----
// For each leave type: how many approved days were used.
async function utilization(req, res) {
  const leaveTypes = await LeaveType.find();
  const rows = [];

  for (const type of leaveTypes) {
    const leaves = await LeaveRequest.find({ leaveType: type._id, status: "approved" });
    let totalDays = 0;
    for (const leave of leaves) {
      totalDays = totalDays + leave.days;
    }
    rows.push({
      leaveType: type.name,
      totalDays: totalDays,
    });
  }

  res.render("reports/utilization", { rows: rows });
}

// ---- Absenteeism report ----
// Simple list of employees ordered by most approved leave days.
async function absenteeism(req, res) {
  const users = await User.find({ role: { $in: ["employee", "manager"] } });
  const rows = [];

  for (const user of users) {
    const leaves = await LeaveRequest.find({ employee: user._id, status: "approved" });
    let totalDays = 0;
    for (const leave of leaves) {
      totalDays = totalDays + leave.days;
    }
    rows.push({ name: user.name, totalDays: totalDays });
  }

  // Sort so the highest is on top
  rows.sort(function (a, b) {
    return b.totalDays - a.totalDays;
  });

  res.render("reports/absenteeism", { rows: rows });
}

// ---- Requests by status (pending / approved / rejected) ----
async function byStatus(req, res) {
  // The status comes from the URL, example: /reports/status/pending
  const status = req.params.status;

  const leaves = await LeaveRequest.find({ status: status })
    .populate("employee")
    .populate("leaveType")
    .sort({ appliedAt: -1 });

  res.render("reports/byStatus", { leaves: leaves, status: status });
}

module.exports = {
  reportsHome,
  monthly,
  departmentWise,
  employeeWise,
  utilization,
  absenteeism,
  byStatus,
};
