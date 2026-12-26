"use strict";

(() => {
  const get = id => document.getElementById(id);
  const form = document.querySelector("form");
  const steps = [...document.querySelectorAll(".step")];
  const labels = [...document.querySelectorAll(".steps li")];
  const fields = [...form.querySelectorAll("textarea, select")];
  const title = document.title;
  const checks = new Map([
    ["Square payment or order match", "Ask us to check the Square payment against your order. Don’t make a second payment."],
    ["Scope or delivery date", "Agree on the files, acceptance check and a realistic review date in writing."],
    ["File access or quality", "Confirm the right version opens through the approved private handoff. Never send a password."],
    ["Rights or privacy", "Pause sharing. Confirm permission for every source and remove sensitive material before review."],
    ["All items checked", ""],
  ]);

  function show(step, focus = true) {
    steps.forEach((section, i) => {
      section.hidden = i !== step;
      if (i === step) labels[i].setAttribute("aria-current", "step");
      else labels[i].removeAttribute("aria-current");
    });
    document.title = step ? labels[step].textContent + " · " + getService() : title;
    if (focus) {
      steps[step].querySelector("h1, .heading").focus({preventScroll: true});
      document.querySelector(".context").scrollIntoView({block: "start"});
    }
  }

  function getService() {
    return document.querySelector(".context strong").textContent + " · Foxy AI";
  }

  function clearReview() {
    get("error").textContent = "";
    get("recap").open = false;
    get("recap").hidden = true;
    get("recap").querySelector("dl").replaceChildren();
    get("result").textContent = "";
    get("decision").textContent = "";
    form.querySelectorAll("[aria-invalid]").forEach(el => {
      el.removeAttribute("aria-invalid");
      el.removeAttribute("aria-errormessage");
    });
  }

  function invalid(el, reason) {
    el.setAttribute("aria-invalid", "true");
    el.setAttribute("aria-errormessage", "error");
    get("error").textContent = reason;
    el.focus();
  }

  function review() {
    clearReview();
    for (const field of fields) {
      const value = field.value.trim();
      const label = field.labels[0].textContent;
      if (!value || value.length > 240) {
        return invalid(field, "Enter a response of 1 to 240 characters for “" + label + "”.");
      }
      // Catch common accidental pastes. This check cannot identify all private data.
      if (/@|https?:|www\.|(?:\d[ ().+-]*){7}|password|passcode|api[ _-]?key/i.test(value)) {
        return invalid(field, "Use short descriptions without links, long numbers, credentials or contact details in “" + label + "”.");
      }
    }
    if (!get("privacy").checked) return invalid(get("privacy"), "Check the privacy reminder before continuing.");

    const issues = [];
    const prerequisite = checks.get(get("readiness").value);
    if (prerequisite === undefined) return invalid(get("readiness"), "Choose one of the listed checks.");
    if (prerequisite) issues.push(prerequisite);
    if (get("reviewer").value === "Still deciding") issues.push("Choose one role to approve the proof.");
    get("result").textContent = issues.length ? "Items to confirm" : "Ready for your review";
    get("decision").textContent = issues.join(" ") || "Check the summary against your order. We’ll verify the details and confirm timing in writing.";

    const list = get("recap").querySelector("dl");
    for (const field of fields) {
      const term = document.createElement("dt");
      const value = document.createElement("dd");
      term.textContent = field.labels[0].textContent;
      value.textContent = field.value.trim();
      list.append(term, value);
    }
    get("recap").hidden = false;
    get("recap").open = true;
    show(2);
  }

  form.addEventListener("submit", event => event.preventDefault());
  form.addEventListener("reset", clearReview);
  form.addEventListener("input", clearReview);
  get("begin").onclick = () => show(1);
  get("back").onclick = () => show(0);
  get("edit").onclick = () => show(1);
  get("review").onclick = review;
  get("example").onclick = () => {
    clearReview();
    fields.forEach(field => {
      if (field.value.trim()) return;
      if (field.tagName === "TEXTAREA") {
        field.value = get(field.getAttribute("aria-describedby")).textContent.replace(/^Example · /, "");
      } else field.value = field.id === "reviewer" ? "Project lead" : "All items checked";
    });
    get("privacy").focus();
  };
  function restart(focus) {
    form.reset();
    document.querySelectorAll("details").forEach(el => { el.open = false; });
    show(0, focus);
  }
  get("restart").onclick = () => restart(true);
  window.addEventListener("pagehide", () => restart(false));
  window.addEventListener("pageshow", event => { if (event.persisted) restart(false); });
  get("begin").hidden = false;
  document.querySelector("#plan .actions").hidden = false;
  form.querySelector("fieldset").disabled = false;
  restart(false);
})();
