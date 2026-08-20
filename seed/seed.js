

require("dotenv").config();
const mongoose = require("mongoose");

// Bring in all the models
const User = require("../models/User");
const Department = require("../models/Department");
const LeaveType = require("../models/LeaveType");
const LeaveRequest = require("../models/LeaveRequest");
const LeaveBalance = require("../models/LeaveBalance");
const Holiday = require("../models/Holiday");
const Policy = require("../models/Policy");

async function seed() {
  // Connect to the database
  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/leave_management";
  await mongoose.connect(uri);
  console.log("Connected to database for seeding...");

  // ---- 1. Delete old data ----
  await User.deleteMany({});
  await Department.deleteMany({});
  await LeaveType.deleteMany({});
  await LeaveRequest.deleteMany({});
  await LeaveBalance.deleteMany({});
  await Holiday.deleteMany({});
  await Policy.deleteMany({});
  console.log("Old data cleared.");

  // ---- 2. Departments ----
  const engineering = await Department.create({ name: "Engineering", code: "ENG", description: "Software team" });
  const hr = await Department.create({ name: "Human Resources", code: "HR", description: "HR team" });
  const sales = await Department.create({ name: "Sales", code: "SAL", description: "Sales team" });
  console.log("Departments created.");

  // ---- 3. Leave Types (the 7 types from the requirements) ----
  const casual = await LeaveType.create({ name: "Casual Leave", code: "CL", defaultDays: 12, carryForward: true, maxCarryForward: 5, paid: true });
  const sick = await LeaveType.create({ name: "Sick Leave", code: "SL", defaultDays: 10, carryForward: false, maxCarryForward: 0, paid: true });
  const earned = await LeaveType.create({ name: "Earned Leave", code: "EL", defaultDays: 15, carryForward: true, maxCarryForward: 10, paid: true });
  await LeaveType.create({ name: "Maternity Leave", code: "ML", defaultDays: 180, carryForward: false, maxCarryForward: 0, paid: true });
  await LeaveType.create({ name: "Paternity Leave", code: "PL", defaultDays: 15, carryForward: false, maxCarryForward: 0, paid: true });
  await LeaveType.create({ name: "Comp Off", code: "CO", defaultDays: 5, carryForward: false, maxCarryForward: 0, paid: true });
  await LeaveType.create({ name: "Leave Without Pay", code: "LWP", defaultDays: 0, carryForward: false, maxCarryForward: 0, paid: false });
  console.log("Leave types created.");

  // Get all leave types (used later to make balances)
  const allLeaveTypes = await LeaveType.find();

  // ---- 4. Admin ----
  const admin = await User.create({
    name: "Admin HR",
    email: "admin@company.com",
    password: "admin123",
    role: "admin",
    department: hr._id,
  });

  // ---- 5. Manager ----
  const manager = await User.create({
    name: "Manager Mike",
    email: "manager@company.com",
    password: "manager123",
    role: "manager",
    department: engineering._id,
    designation: "Engineering Manager",
  });

  // ---- 6. Five Employees ----
  const employeeData = [
    { name: "Employee One", email: "emp1@company.com", dep: engineering._id },
    { name: "Employee Two", email: "emp2@company.com", dep: engineering._id },
    { name: "Employee Three", email: "emp3@company.com", dep: sales._id },
    { name: "Employee Four", email: "emp4@company.com", dep: sales._id },
    { name: "Employee Five", email: "emp5@company.com", dep: engineering._id },
  ];

  const employees = [];
  for (const data of employeeData) {
    const emp = await User.create({
      name: data.name,
      email: data.email,
      password: "emp123",
      role: "employee",
      department: data.dep,
      manager: manager._id, // all report to Manager Mike
      designation: "Software Engineer",
    });
    employees.push(emp);
  }
  console.log("Admin, manager and 5 employees created.");

  // ---- 7. Leave balances for everyone (except admin) ----
  const year = new Date().getFullYear();
  const peopleWithBalance = [manager].concat(employees);

  for (const person of peopleWithBalance) {
    for (const type of allLeaveTypes) {
      await LeaveBalance.create({
        employee: person._id,
        leaveType: type._id,
        year: year,
        total: type.defaultDays,
        used: 0,
        remaining: type.defaultDays,
      });
    }
  }
  console.log("Leave balances created.");

  // ---- 8. Some sample leave requests ----
  // One approved, one pending, one rejected.
  const emp1 = employees[0];
  const emp2 = employees[1];

  // Approved casual leave for emp1 (also reduce the balance)
  const approved = await LeaveRequest.create({
    employee: emp1._id,
    leaveType: casual._id,
    fromDate: new Date(year, new Date().getMonth(), 10),
    toDate: new Date(year, new Date().getMonth(), 12),
    days: 3,
    reason: "Family function",
    status: "approved",
    managerComment: "Approved. Enjoy!",
    actionBy: manager._id,
    actionAt: new Date(),
  });
  // Update emp1's casual balance to match
  const emp1Balance = await LeaveBalance.findOne({ employee: emp1._id, leaveType: casual._id, year: year });
  emp1Balance.used = 3;
  emp1Balance.remaining = emp1Balance.total - 3;
  await emp1Balance.save();

  // Pending sick leave for emp2
  await LeaveRequest.create({
    employee: emp2._id,
    leaveType: sick._id,
    fromDate: new Date(year, new Date().getMonth(), 20),
    toDate: new Date(year, new Date().getMonth(), 21),
    days: 2,
    reason: "Fever",
    status: "pending",
  });

  // Rejected earned leave for emp1
  await LeaveRequest.create({
    employee: emp1._id,
    leaveType: earned._id,
    fromDate: new Date(year, new Date().getMonth(), 25),
    toDate: new Date(year, new Date().getMonth(), 28),
    days: 4,
    reason: "Trip",
    status: "rejected",
    managerComment: "Too many people already on leave.",
    actionBy: manager._id,
    actionAt: new Date(),
  });
  console.log("Sample leave requests created.");

  // ---- 9. Holidays ----
  await Holiday.create({ name: "New Year", date: new Date(year, 0, 1), description: "Happy New Year" });
  await Holiday.create({ name: "Independence Day", date: new Date(year, 7, 15), description: "National holiday" });
  await Holiday.create({ name: "Diwali", date: new Date(year, 9, 20), description: "Festival of lights" });
  console.log("Holidays created.");

  // ---- 10. Policies (used by the policy engine) ----
  await Policy.create({
    name: "Max Consecutive Leave Days",
    key: "maxConsecutiveDays",
    value: 15,
    description: "An employee cannot take more than 15 days of leave in a row.",
  });
  console.log("Policies created.");

  console.log("\n==============================");
  console.log("SEED COMPLETE! Login details:");
  console.log("Admin:    admin@company.com / admin123");
  console.log("Manager:  manager@company.com / manager123");
  console.log("Employee: emp1@company.com / emp123 (emp1..emp5)");
  console.log("==============================\n");

  // Close the connection
  await mongoose.disconnect();
  process.exit(0);
}

// Run the seed function and catch any error
seed().catch(function (error) {
  console.log("Seeding failed:");
  console.log(error);
  process.exit(1);
});
