// ============================================================
// middleware/auth.js
// These are helper functions that protect our pages.
// They check if the user is logged in and has the right role.
// ============================================================

// Check if the user is logged in at all.
// If not, send them to the login page.
function isLoggedIn(req, res, next) {
  if (req.session.user) {
    return next(); // user is logged in, continue
  }
  res.redirect("/login");
}

// Check if the logged in user is an EMPLOYEE.
function isEmployee(req, res, next) {
  if (req.session.user && req.session.user.role === "employee") {
    return next();
  }
  res.status(403).send("Access denied. Employees only.");
}

// Check if the logged in user is a MANAGER.
function isManager(req, res, next) {
  if (req.session.user && req.session.user.role === "manager") {
    return next();
  }
  res.status(403).send("Access denied. Managers only.");
}

// Check if the logged in user is an ADMIN (HR).
function isAdmin(req, res, next) {
  if (req.session.user && req.session.user.role === "admin") {
    return next();
  }
  res.status(403).send("Access denied. Admins only.");
}

// Managers OR Admins can see reports.
function isManagerOrAdmin(req, res, next) {
  if (
    req.session.user &&
    (req.session.user.role === "manager" || req.session.user.role === "admin")
  ) {
    return next();
  }
  res.status(403).send("Access denied.");
}

// Export all the functions so routes can use them
module.exports = {
  isLoggedIn,
  isEmployee,
  isManager,
  isAdmin,
  isManagerOrAdmin,
};
