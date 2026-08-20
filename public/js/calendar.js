// ============================================================
// public/js/calendar.js
// A tiny helper for the calendar page.
// The calendar table itself is built with EJS on the server,
// so here we only handle the month/year dropdown change.
// ============================================================

// When the month or year dropdown changes, reload the page
// with the new month and year in the URL.
function changeMonth(basePath) {
  const month = document.getElementById("monthSelect").value;
  const year = document.getElementById("yearSelect").value;
  window.location.href = basePath + "?month=" + month + "&year=" + year;
}
