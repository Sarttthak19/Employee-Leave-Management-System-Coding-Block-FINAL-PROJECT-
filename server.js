// ============================================================
// server.js
// This is the main file that starts the whole application.
// It sets up Express, the session, EJS and all the routes.
// ============================================================

// Load the variables from the .env file (PORT, MONGO_URI, etc.)
require("dotenv").config();

// Bring in the packages we need
const express = require("express");
const session = require("express-session");
const methodOverride = require("method-override");
const path = require("path");

// Bring in our own database connection function
const connectDB = require("./config/db");

// Bring in all the route files
const authRoutes = require("./routes/authRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const managerRoutes = require("./routes/managerRoutes");
const adminRoutes = require("./routes/adminRoutes");
const reportRoutes = require("./routes/reportRoutes");

// Create the express app
const app = express();

// Connect to the MongoDB database
connectDB();

// ----- Basic settings -----

// Tell express we are using EJS for our HTML pages (views)
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Let express read form data (from POST forms)
app.use(express.urlencoded({ extended: true }));
// Let express read JSON data (for a few fetch calls)
app.use(express.json());

// method-override lets our HTML forms send PUT and DELETE
// by adding ?_method=DELETE to the form action
app.use(methodOverride("_method"));

// Serve the static files (css, js, images) from the public folder
app.use(express.static(path.join(__dirname, "public")));

// ----- Session setup (this is how login stays remembered) -----
app.use(
  session({
    secret: process.env.SESSION_SECRET || "my_simple_secret_key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 8, // 8 hours
    },
  })
);

// This middleware makes the logged in user available in every EJS page
// so we can write <%= user.name %> in the templates.
app.use(function (req, res, next) {
  res.locals.user = req.session.user || null;
  next();
});

// ----- Routes -----

// When someone opens the home page, send them to login
app.get("/", function (req, res) {
  res.redirect("/login");
});

// Use the route files
app.use("/", authRoutes);
app.use("/employee", employeeRoutes);
app.use("/manager", managerRoutes);
app.use("/admin", adminRoutes);
app.use("/reports", reportRoutes);

// ----- 404 page (when the page is not found) -----
app.use(function (req, res) {
  res.status(404).send("<h2>404 - Page not found</h2><a href='/'>Go home</a>");
});

// ----- Start the server -----
const PORT = process.env.PORT || 3000;
app.listen(PORT, function () {
  console.log("Server is running on http://localhost:" + PORT);
});
