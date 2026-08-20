// ============================================================
// public/js/validation.js
// Very simple front-end validation using basic JavaScript.
// It shows an alert if a required field is empty.
// ============================================================

// This function is called by forms that have onsubmit="return checkForm(this)"
function checkForm(form) {
  // Go through every input and textarea inside the form
  const fields = form.querySelectorAll("input, select, textarea");

  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];

    // Only check fields marked as required
    if (field.hasAttribute("required")) {
      // If the value is empty (after removing spaces), stop and warn
      if (field.value.trim() === "") {
        alert("Please fill the '" + (field.name || "required") + "' field.");
        field.focus();
        return false; // stop the form from submitting
      }
    }
  }

  return true; // everything is fine, allow submit
}

// Extra check for leave forms: end date must not be before start date
function checkLeaveDates(form) {
  if (!checkForm(form)) {
    return false;
  }
  const from = form.fromDate.value;
  const to = form.toDate.value;
  if (from && to && to < from) {
    alert("End date cannot be before start date.");
    return false;
  }
  return true;
}
