# Employee Leave Management System

A simple Employee Leave Management System built for a college project.

It is made with plain **HTML, CSS and Vanilla JavaScript** on the front end,
and **Node.js + Express + MongoDB (Mongoose)** on the back end, using **EJS**
as the template engine.

There are three roles: **Employee**, **Manager** and **HR Admin**.

---

## Features

**Employee**
- Login / Register
- Dashboard with cards
- Apply for leave (7 leave types)
- View leave balance
- Leave history (pending / approved / rejected)
- Cancel a pending leave
- Simple leave calendar (HTML table)
- Download an approved leave as a `.ics` calendar file
- Profile page + change password
- Expense claims (add / view / delete)

**Manager**
- Dashboard
- Approve / reject leave with a comment
- See team members
- Team calendar
- Upcoming absences
- Reports

**HR Admin**
- Dashboard
- Manage employees (add / edit / delete)
- Manage managers
- Manage departments
- Manage holidays
- Manage leave types
- Manage policies (simple policy engine)
- Reset leave balances (with carry forward)
- Analytics dashboard (Chart.js)
- Payroll sync (downloads a JSON file)
- Attendance sync (reads a fake JSON file)
- Expense approvals
- Stripe billing (demo button only)
- Reports (monthly, department wise, employee wise, utilization, absenteeism, by status)

---

## Requirements

- [Node.js](https://nodejs.org/) (version 16 or higher)
- [MongoDB](https://www.mongodb.com/) installed and running on your computer

---

## Installation

1. Open a terminal in the project folder.

2. Install the packages:

   ```
   npm install
   ```

3. Create a `.env` file. You can copy the example file:

   ```
   cp .env.example .env
   ```

   The default values work if MongoDB runs on your own computer.

---

## MongoDB Setup

Make sure MongoDB is running. On most systems you can start it with:

```
mongod
```

The app will automatically create a database called `leave_management`.

You do **not** need to create any tables (collections) yourself —
Mongoose creates them for you.

---

## Add Sample Data (Seed)

Run this once to fill the database with sample data
(1 admin, 1 manager, 5 employees, departments, holidays, sample leaves):

```
npm run seed
```

**WARNING:** This deletes any existing data first.

### Sample Login Details

| Role     | Email                | Password    |
|----------|----------------------|-------------|
| Admin    | admin@company.com    | admin123    |
| Manager  | manager@company.com  | manager123  |
| Employee | emp1@company.com     | emp123      |

(There are 5 employees: emp1 to emp5, all with password `emp123`.)

---

## Run the Server

```
npm start
```

Then open your browser at:

```
http://localhost:3000
```

You can also use `npm run dev` if you have `nodemon` installed
(it restarts the server automatically when you change a file).

---

## Folder Structure

```
EmployeeLeaveManagement/
├── server.js            (main file that starts the app)
├── package.json
├── .env.example
├── config/              (database connection)
├── models/              (Mongoose models / collections)
├── routes/              (URL routes)
├── controllers/         (the logic for each route)
├── middleware/          (login and role checks)
├── seed/                (sample data + fake attendance file)
├── public/              (css, js, images)
│   ├── css/
│   ├── js/
│   └── images/
├── views/               (EJS pages)
│   ├── partials/
│   ├── auth/
│   ├── employee/
│   ├── manager/
│   ├── admin/
│   └── reports/
└── README.md
```

---

## Screenshots

_Add your screenshots here after running the project._

- Login page: `(screenshot placeholder)`
- Employee dashboard: `(screenshot placeholder)`
- Apply leave: `(screenshot placeholder)`
- Manager dashboard: `(screenshot placeholder)`
- Admin dashboard: `(screenshot placeholder)`
- Analytics: `(screenshot placeholder)`

---

## Important Note

Passwords are stored as **plain text** on purpose, only because this is a
learning / college project. In a real application you must always hash
passwords (for example with `bcrypt`) and never store them in plain text.
