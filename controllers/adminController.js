// ============================================================
// controllers/adminController.js
// All the things an HR ADMIN can do.
// ============================================================

const fs = require("fs");
const path = require("path");

const User = require("../models/User");
const Department = require("../models/Department");
const LeaveType = require("../models/LeaveType");
const LeaveRequest = require("../models/LeaveRequest");
const LeaveBalance = require("../models/LeaveBalance");
const Holiday = require("../models/Holiday");
const Policy = require("../models/Policy");
const ExpenseClaim = require("../models/ExpenseClaim");

// We reuse the balance-creating helper from the auth controller
const authController = require("./authController");

// ---- Admin dashboard ----
async function dashboard(req, res) {
  // Simple counts for the dashboard cards
  const employeeCount = await User.countDocuments({ role: "employee" });
  const managerCount = await User.countDocuments({ role: "manager" });
  const departmentCount = await Department.countDocuments();
  const pendingLeaves = await LeaveRequest.countDocuments({ status: "pending" });

  res.render("admin/dashboard", {
    employeeCount: employeeCount,
    managerCount: managerCount,
    departmentCount: departmentCount,
    pendingLeaves: pendingLeaves,
  });
}

// ============================================================
// EMPLOYEES (and managers) - Add / Edit / Delete
// ============================================================

// Show the list of all users (employees + managers)
async function employees(req, res) {
  const users = await User.find({ role: { $in: ["employee", "manager"] } })
    .populate("department")
    .populate("manager");
  res.render("admin/employees", { users: users });
}

// Show the "add employee" form
async function showAddEmployee(req, res) {
  const departments = await Department.find();
  const managers = await User.find({ role: "manager" });
  res.render("admin/employeeForm", {
    departments: departments,
    managers: managers,
    editUser: null, // null means we are adding, not editing
  });
}

// Handle the "add employee" form
async function addEmployee(req, res) {
  const newUser = new User({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
    role: req.body.role, // "employee" or "manager"
    department: req.body.department || null,
    manager: req.body.manager || null,
    designation: req.body.designation,
    phone: req.body.phone,
  });
  await newUser.save();

  // Give the new user leave balances for every leave type
  await authController.createBalancesForUser(newUser._id);

  res.redirect("/admin/employees");
}

// Show the "edit employee" form (same form, but filled in)
async function showEditEmployee(req, res) {
  const user = await User.findById(req.params.id);
  const departments = await Department.find();
  const managers = await User.find({ role: "manager" });
  res.render("admin/employeeForm", {
    departments: departments,
    managers: managers,
    editUser: user,
  });
}

// Handle the "edit employee" form
async function editEmployee(req, res) {
  const user = await User.findById(req.params.id);
  if (user) {
    user.name = req.body.name;
    user.email = req.body.email;
    user.role = req.body.role;
    user.department = req.body.department || null;
    user.manager = req.body.manager || null;
    user.designation = req.body.designation;
    user.phone = req.body.phone;
    // Only change the password if a new one was typed
    if (req.body.password) {
      user.password = req.body.password;
    }
    await user.save();
  }
  res.redirect("/admin/employees");
}

// Delete an employee
async function deleteEmployee(req, res) {
  await User.findByIdAndDelete(req.params.id);
  res.redirect("/admin/employees");
}

// ============================================================
// DEPARTMENTS - CRUD
// ============================================================
async function departments(req, res) {
  const list = await Department.find();
  res.render("admin/departments", { departments: list });
}

async function addDepartment(req, res) {
  const dep = new Department({
    name: req.body.name,
    code: req.body.code,
    description: req.body.description,
  });
  await dep.save();
  res.redirect("/admin/departments");
}

async function deleteDepartment(req, res) {
  await Department.findByIdAndDelete(req.params.id);
  res.redirect("/admin/departments");
}

// ============================================================
// HOLIDAYS - CRUD
// ============================================================
async function holidays(req, res) {
  const list = await Holiday.find().sort({ date: 1 });
  res.render("admin/holidays", { holidays: list });
}

async function addHoliday(req, res) {
  const holiday = new Holiday({
    name: req.body.name,
    date: req.body.date,
    description: req.body.description,
  });
  await holiday.save();
  res.redirect("/admin/holidays");
}

async function deleteHoliday(req, res) {
  await Holiday.findByIdAndDelete(req.params.id);
  res.redirect("/admin/holidays");
}

// ============================================================
// LEAVE TYPES - CRUD
// ============================================================
async function leaveTypes(req, res) {
  const list = await LeaveType.find();
  res.render("admin/leaveTypes", { leaveTypes: list });
}

async function addLeaveType(req, res) {
  const type = new LeaveType({
    name: req.body.name,
    code: req.body.code,
    defaultDays: req.body.defaultDays,
    // checkboxes send "on" when checked, otherwise nothing
    carryForward: req.body.carryForward === "on",
    maxCarryForward: req.body.maxCarryForward || 0,
    paid: req.body.paid === "on",
  });
  await type.save();
  res.redirect("/admin/leave-types");
}

async function deleteLeaveType(req, res) {
  await LeaveType.findByIdAndDelete(req.params.id);
  res.redirect("/admin/leave-types");
}

// ============================================================
// POLICIES - CRUD (used by the simple policy engine)
// ============================================================
async function policies(req, res) {
  const list = await Policy.find();
  res.render("admin/policies", { policies: list });
}

async function addPolicy(req, res) {
  const policy = new Policy({
    name: req.body.name,
    key: req.body.key,
    value: req.body.value,
    description: req.body.description,
  });
  await policy.save();
  res.redirect("/admin/policies");
}

async function deletePolicy(req, res) {
  await Policy.findByIdAndDelete(req.params.id);
  res.redirect("/admin/policies");
}

// ============================================================
// RESET LEAVE BALANCES + CARRY FORWARD
// ============================================================

// This resets everyone's balances for the current year.
// It also does a simple "carry forward" of unused leaves.
async function resetBalances(req, res) {
  const year = new Date().getFullYear();
  const leaveTypes = await LeaveType.find();
  const users = await User.find({ role: { $in: ["employee", "manager"] } });

  for (const user of users) {
    for (const type of leaveTypes) {
      // Find the old balance (if any)
      let balance = await LeaveBalance.findOne({
        employee: user._id,
        leaveType: type._id,
        year: year,
      });

      // ---- Simple carry forward rule ----
      // If this leave type allows carry forward, keep some of the
      // remaining days (but not more than maxCarryForward).
      let carried = 0;
      if (balance && type.carryForward) {
        carried = balance.remaining;
        if (carried > type.maxCarryForward) {
          carried = type.maxCarryForward;
        }
      }

      const newTotal = type.defaultDays + carried;

      if (balance) {
        balance.total = newTotal;
        balance.used = 0;
        balance.remaining = newTotal;
        await balance.save();
      } else {
        balance = new LeaveBalance({
          employee: user._id,
          leaveType: type._id,
          year: year,
          total: newTotal,
          used: 0,
          remaining: newTotal,
        });
        await balance.save();
      }
    }
  }

  res.redirect("/admin/dashboard");
}

// ============================================================
// ANALYTICS DASHBOARD (data for Chart.js)
// ============================================================
async function analytics(req, res) {
  // Count leaves grouped by status
  const pending = await LeaveRequest.countDocuments({ status: "pending" });
  const approved = await LeaveRequest.countDocuments({ status: "approved" });
  const rejected = await LeaveRequest.countDocuments({ status: "rejected" });
  const cancelled = await LeaveRequest.countDocuments({ status: "cancelled" });

  // Count approved leaves grouped by leave type (for a bar chart)
  const leaveTypes = await LeaveType.find();
  const typeLabels = [];
  const typeCounts = [];
  for (const type of leaveTypes) {
    const count = await LeaveRequest.countDocuments({ leaveType: type._id, status: "approved" });
    typeLabels.push(type.name);
    typeCounts.push(count);
  }

  res.render("admin/analytics", {
    statusData: { pending: pending, approved: approved, rejected: rejected, cancelled: cancelled },
    typeLabels: typeLabels,
    typeCounts: typeCounts,
  });
}

// ============================================================
// PAYROLL SYNC - create a JSON file of Leave Without Pay days
// ============================================================
async function payrollSync(req, res) {
  // Find the "Leave Without Pay" type
  const lwp = await LeaveType.findOne({ name: /without pay/i });

  const result = [];
  if (lwp) {
    const users = await User.find({ role: { $in: ["employee", "manager"] } });
    for (const user of users) {
      // Add up approved LWP days for this user
      const leaves = await LeaveRequest.find({
        employee: user._id,
        leaveType: lwp._id,
        status: "approved",
      });
      let totalDays = 0;
      for (const leave of leaves) {
        totalDays = totalDays + leave.days;
      }
      // A simple deduction: 500 money per unpaid day (just an example)
      result.push({
        employee: user.name,
        email: user.email,
        unpaidDays: totalDays,
        deduction: totalDays * 500,
      });
    }
  }

  // Save the file into a "generated" folder and send it as a download
  const filePath = saveGeneratedFile("payroll.json", result);
  res.download(filePath);
}

// ============================================================
// ATTENDANCE SYNC - read a fake attendance JSON file
// ============================================================
async function attendanceSync(req, res) {
  // Read the fake attendance file from the seed folder
  const filePath = path.join(__dirname, "..", "seed", "attendance.json");
  let attendance = [];
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    attendance = JSON.parse(raw);
  } catch (e) {
    attendance = [];
  }
  res.render("admin/attendance", { attendance: attendance });
}

// ---- small helper to save a generated JSON file ----
function saveGeneratedFile(fileName, data) {
  const folder = path.join(__dirname, "..", "generated");
  if (!fs.existsSync(folder)) {
    fs.mkdirSync(folder);
  }
  const filePath = path.join(folder, fileName);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  return filePath;
}

// ============================================================
// EXPENSES (admin can see all + approve/reject)
// ============================================================
async function expenses(req, res) {
  const list = await ExpenseClaim.find().populate("employee").sort({ submittedAt: -1 });
  res.render("admin/expenses", { expenses: list });
}

async function updateExpenseStatus(req, res) {
  const expense = await ExpenseClaim.findById(req.params.id);
  if (expense) {
    expense.status = req.body.status; // "approved" or "rejected"
    await expense.save();
  }
  res.redirect("/admin/expenses");
}

// ============================================================
// STRIPE BILLING (checkout button only - not a real payment)
// ============================================================
// This is only a placeholder. In a real project you would use the
// Stripe library and secret keys. Here we just show a simple message.
async function stripeCheckout(req, res) {
  res.render("admin/billing", {
    message: "This is a demo checkout. In a real app, Stripe would open here.",
  });
}

module.exports = {
  dashboard,
  employees,
  showAddEmployee,
  addEmployee,
  showEditEmployee,
  editEmployee,
  deleteEmployee,
  departments,
  addDepartment,
  deleteDepartment,
  holidays,
  addHoliday,
  deleteHoliday,
  leaveTypes,
  addLeaveType,
  deleteLeaveType,
  policies,
  addPolicy,
  deletePolicy,
  resetBalances,
  analytics,
  payrollSync,
  attendanceSync,
  expenses,
  updateExpenseStatus,
  stripeCheckout,
};
