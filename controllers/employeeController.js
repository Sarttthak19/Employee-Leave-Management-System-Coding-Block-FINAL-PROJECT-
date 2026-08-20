// ============================================================
// controllers/employeeController.js
// All the things an EMPLOYEE can do.
// ============================================================

const User = require("../models/User");
const LeaveType = require("../models/LeaveType");
const LeaveRequest = require("../models/LeaveRequest");
const LeaveBalance = require("../models/LeaveBalance");
const Holiday = require("../models/Holiday");
const Policy = require("../models/Policy");
const ExpenseClaim = require("../models/ExpenseClaim");

// Small helper: count the number of days between two dates (both included)
function countDays(fromDate, toDate) {
  const from = new Date(fromDate);
  const to = new Date(toDate);
  // Difference in milliseconds
  const diff = to.getTime() - from.getTime();
  // Convert to days and add 1 (so a single day = 1)
  const days = Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
  return days;
}

// ---- Dashboard ----
async function dashboard(req, res) {
  const userId = req.session.user.id;

  // Count leaves by status for the dashboard cards
  const pendingCount = await LeaveRequest.countDocuments({ employee: userId, status: "pending" });
  const approvedCount = await LeaveRequest.countDocuments({ employee: userId, status: "approved" });
  const rejectedCount = await LeaveRequest.countDocuments({ employee: userId, status: "rejected" });

  // Get the leave balances to show total remaining leaves
  const balances = await LeaveBalance.find({ employee: userId }).populate("leaveType");

  // Get upcoming holidays (today or later)
  const holidays = await Holiday.find({ date: { $gte: new Date() } }).sort({ date: 1 }).limit(5);

  res.render("employee/dashboard", {
    pendingCount: pendingCount,
    approvedCount: approvedCount,
    rejectedCount: rejectedCount,
    balances: balances,
    holidays: holidays,
  });
}

// ---- Show apply leave form ----
async function showApply(req, res) {
  const leaveTypes = await LeaveType.find();
  res.render("employee/apply", { leaveTypes: leaveTypes, error: null });
}

// ---- Handle apply leave form ----
async function applyLeave(req, res) {
  const userId = req.session.user.id;
  const leaveTypeId = req.body.leaveType;
  const fromDate = req.body.fromDate;
  const toDate = req.body.toDate;
  const reason = req.body.reason;

  const leaveTypes = await LeaveType.find();

  // Simple validation
  if (!leaveTypeId || !fromDate || !toDate) {
    return res.render("employee/apply", {
      leaveTypes: leaveTypes,
      error: "Please fill all required fields.",
    });
  }

  // Work out how many days
  const days = countDays(fromDate, toDate);
  if (days <= 0) {
    return res.render("employee/apply", {
      leaveTypes: leaveTypes,
      error: "The end date must be after the start date.",
    });
  }

  // ---- POLICY ENGINE (simple if-else rules) ----
  // Rule 1: cannot take more consecutive days than the policy allows.
  const maxPolicy = await Policy.findOne({ key: "maxConsecutiveDays" });
  if (maxPolicy && maxPolicy.value > 0 && days > maxPolicy.value) {
    return res.render("employee/apply", {
      leaveTypes: leaveTypes,
      error: "You cannot apply for more than " + maxPolicy.value + " days in a row.",
    });
  }

  // Rule 2: check the employee actually has enough balance
  const year = new Date().getFullYear();
  const balance = await LeaveBalance.findOne({
    employee: userId,
    leaveType: leaveTypeId,
    year: year,
  });
  if (balance && days > balance.remaining) {
    return res.render("employee/apply", {
      leaveTypes: leaveTypes,
      error: "You do not have enough leave balance. Remaining: " + balance.remaining,
    });
  }

  // Save the leave request as "pending"
  const leave = new LeaveRequest({
    employee: userId,
    leaveType: leaveTypeId,
    fromDate: fromDate,
    toDate: toDate,
    days: days,
    reason: reason,
    status: "pending",
  });
  await leave.save();

  // Go to the history page after applying
  res.redirect("/employee/history");
}

// ---- Leave history (all requests) ----
async function history(req, res) {
  const userId = req.session.user.id;
  const leaves = await LeaveRequest.find({ employee: userId })
    .populate("leaveType")
    .sort({ appliedAt: -1 });

  res.render("employee/history", { leaves: leaves });
}

// ---- Leave balance page ----
async function balance(req, res) {
  const userId = req.session.user.id;
  const balances = await LeaveBalance.find({ employee: userId }).populate("leaveType");
  res.render("employee/balance", { balances: balances });
}

// ---- Cancel a pending leave ----
async function cancelLeave(req, res) {
  const userId = req.session.user.id;
  const leaveId = req.params.id;

  // Find the leave and make sure it belongs to this user and is pending
  const leave = await LeaveRequest.findOne({ _id: leaveId, employee: userId });
  if (leave && leave.status === "pending") {
    leave.status = "cancelled";
    await leave.save();
  }
  res.redirect("/employee/history");
}

// ---- Simple calendar page ----
async function calendar(req, res) {
  const userId = req.session.user.id;

  // Get this user's approved leaves and all holidays for the calendar
  const leaves = await LeaveRequest.find({ employee: userId, status: "approved" }).populate("leaveType");
  const holidays = await Holiday.find();

  // Which month to show (default = current month)
  const today = new Date();
  const month = req.query.month ? parseInt(req.query.month) : today.getMonth();
  const year = req.query.year ? parseInt(req.query.year) : today.getFullYear();

  res.render("employee/calendar", {
    leaves: leaves,
    holidays: holidays,
    month: month,
    year: year,
  });
}

// ---- Profile page ----
async function profile(req, res) {
  const userId = req.session.user.id;
  const user = await User.findById(userId).populate("department").populate("manager");
  res.render("employee/profile", { profile: user, message: null });
}

// ---- Change password ----
async function changePassword(req, res) {
  const userId = req.session.user.id;
  const oldPassword = req.body.oldPassword;
  const newPassword = req.body.newPassword;

  const user = await User.findById(userId);

  // Check the old password is correct
  if (user.password !== oldPassword) {
    return res.render("employee/profile", {
      profile: user,
      message: "Old password is wrong.",
    });
  }

  // Save the new password
  user.password = newPassword;
  await user.save();

  res.render("employee/profile", {
    profile: user,
    message: "Password changed successfully.",
  });
}

// ---- Download an approved leave as a .ics calendar file ----
// This is the "Google Calendar Integration" done in a simple way.
async function downloadIcs(req, res) {
  const userId = req.session.user.id;
  const leaveId = req.params.id;

  const leave = await LeaveRequest.findOne({ _id: leaveId, employee: userId }).populate("leaveType");
  if (!leave) {
    return res.status(404).send("Leave not found");
  }

  // Format a date as YYYYMMDD (the format .ics files need)
  function toIcsDate(d) {
    const date = new Date(d);
    const year = date.getFullYear();
    let month = date.getMonth() + 1;
    let day = date.getDate();
    if (month < 10) month = "0" + month;
    if (day < 10) day = "0" + day;
    return "" + year + month + day;
  }

  // Build the text of the .ics file
  const icsText =
    "BEGIN:VCALENDAR\r\n" +
    "VERSION:2.0\r\n" +
    "PRODID:-//Leave Management//EN\r\n" +
    "BEGIN:VEVENT\r\n" +
    "UID:" + leave._id + "@leavemgmt\r\n" +
    "SUMMARY:" + leave.leaveType.name + " Leave\r\n" +
    "DTSTART;VALUE=DATE:" + toIcsDate(leave.fromDate) + "\r\n" +
    "DTEND;VALUE=DATE:" + toIcsDate(leave.toDate) + "\r\n" +
    "DESCRIPTION:" + (leave.reason || "Approved leave") + "\r\n" +
    "END:VEVENT\r\n" +
    "END:VCALENDAR\r\n";

  // Tell the browser this is a downloadable file
  res.setHeader("Content-Type", "text/calendar");
  res.setHeader("Content-Disposition", "attachment; filename=leave.ics");
  res.send(icsText);
}

// ---- Expense claims (Expense Reimbursement CRUD) ----
async function showExpenses(req, res) {
  const userId = req.session.user.id;
  const expenses = await ExpenseClaim.find({ employee: userId }).sort({ submittedAt: -1 });
  res.render("employee/expenses", { expenses: expenses });
}

async function addExpense(req, res) {
  const userId = req.session.user.id;
  const title = req.body.title;
  const category = req.body.category;
  const amount = req.body.amount;
  const description = req.body.description;

  // Simple validation
  if (!title || !amount) {
    return res.redirect("/employee/expenses");
  }

  const expense = new ExpenseClaim({
    employee: userId,
    title: title,
    category: category,
    amount: amount,
    description: description,
  });
  await expense.save();

  res.redirect("/employee/expenses");
}

async function deleteExpense(req, res) {
  const userId = req.session.user.id;
  const expenseId = req.params.id;
  // Only delete if it belongs to this user
  await ExpenseClaim.deleteOne({ _id: expenseId, employee: userId });
  res.redirect("/employee/expenses");
}

module.exports = {
  dashboard,
  showApply,
  applyLeave,
  history,
  balance,
  cancelLeave,
  calendar,
  profile,
  changePassword,
  downloadIcs,
  showExpenses,
  addExpense,
  deleteExpense,
};
