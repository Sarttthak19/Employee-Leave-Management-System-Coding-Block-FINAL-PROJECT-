// ============================================================
// controllers/authController.js
// Handles login, logout and simple employee registration.
// ============================================================

const User = require("../models/User");
const Department = require("../models/Department");
const LeaveType = require("../models/LeaveType");
const LeaveBalance = require("../models/LeaveBalance");

// Show the login page
function showLogin(req, res) {
  // If already logged in, send to the correct dashboard
  if (req.session.user) {
    return redirectByRole(req.session.user.role, res);
  }
  res.render("auth/login", { error: null });
}

// Handle the login form
async function login(req, res) {
  const email = req.body.email;
  const password = req.body.password;

  // Simple validation: both fields are required
  if (!email || !password) {
    return res.render("auth/login", { error: "Please fill all fields." });
  }

  // Find the user by email
  const user = await User.findOne({ email: email });

  // If no user, or password does not match, show an error.
  // (Password is plain text because this is a college project.)
  if (!user || user.password !== password) {
    return res.render("auth/login", { error: "Wrong email or password." });
  }

  // Save the important user info in the session
  req.session.user = {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  // Send the user to the right dashboard
  redirectByRole(user.role, res);
}

// Show the register page (register a new employee)
async function showRegister(req, res) {
  const departments = await Department.find();
  res.render("auth/register", { error: null, departments: departments });
}

// Handle the register form
async function register(req, res) {
  const name = req.body.name;
  const email = req.body.email;
  const password = req.body.password;
  const department = req.body.department;

  // Simple validation
  if (!name || !email || !password) {
    const departments = await Department.find();
    return res.render("auth/register", {
      error: "Please fill all required fields.",
      departments: departments,
    });
  }

  // Check if the email is already used
  const existing = await User.findOne({ email: email });
  if (existing) {
    const departments = await Department.find();
    return res.render("auth/register", {
      error: "This email is already registered.",
      departments: departments,
    });
  }

  // Create the new employee
  const newUser = new User({
    name: name,
    email: email,
    password: password,
    role: "employee",
    department: department || null,
  });
  await newUser.save();

  // Give the new employee a leave balance for every leave type
  await createBalancesForUser(newUser._id);

  // After registering, send them to the login page
  res.redirect("/login");
}

// Logout: destroy the session
function logout(req, res) {
  req.session.destroy(function () {
    res.redirect("/login");
  });
}

// ---- Small helper functions ----

// Send the user to the correct dashboard based on their role
function redirectByRole(role, res) {
  if (role === "admin") {
    return res.redirect("/admin/dashboard");
  }
  if (role === "manager") {
    return res.redirect("/manager/dashboard");
  }
  return res.redirect("/employee/dashboard");
}

// Create a leave balance row for the user for every leave type.
// This is also used by the seed file and the admin controller.
async function createBalancesForUser(userId) {
  const year = new Date().getFullYear();
  const leaveTypes = await LeaveType.find();

  for (const type of leaveTypes) {
    // Only create if it does not exist yet
    const exists = await LeaveBalance.findOne({
      employee: userId,
      leaveType: type._id,
      year: year,
    });

    if (!exists) {
      const balance = new LeaveBalance({
        employee: userId,
        leaveType: type._id,
        year: year,
        total: type.defaultDays,
        used: 0,
        remaining: type.defaultDays,
      });
      await balance.save();
    }
  }
}

module.exports = {
  showLogin,
  login,
  showRegister,
  register,
  logout,
  createBalancesForUser,
};
