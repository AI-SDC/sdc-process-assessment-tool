"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { loadPage, fire, setValue, click } = require("./helpers");

const openWizard = () => loadPage("wizard_template.html", "wizard_app.js");

const chooseYes = (window) => {
  const yes = window.document.querySelector("input[name=applies][value=yes]");
  yes.checked = true;
  fire(window, yes, "change");
};

// Answers "Leak/Review" for Alpha, then moves on to Beta and says it handles outputs too.
const answerAlphaThenOpenBeta = async (window) => {
  const doc = window.document;
  click(window, "[data-next]");
  chooseYes(window);
  setValue(window, doc.querySelector("[data-check-key]"), "covered", "change");
  setValue(window, doc.querySelector("[data-note-key]"), "Checked by two reviewers", "input");
  click(window, "[data-next]");
  chooseYes(window);
};

test("the 'gap' response is not offered", async () => {
  const window = await openWizard();
  click(window, "[data-next]");
  chooseYes(window);
  const values = [...window.document.querySelectorAll("[data-check-key] option")].map((o) => o.value);
  assert.deepEqual(values, ["", "covered", "not_applicable"]);
});

test("answers for a risk are pre-populated in later categories, with a notice", async () => {
  const window = await openWizard();
  await answerAlphaThenOpenBeta(window);
  const doc = window.document;
  const leak = doc.querySelector(`[data-check-key="Leak::Review"]`);
  const other = doc.querySelector(`[data-check-key="Other::Inspect"]`);
  assert.equal(leak.value, "covered");
  assert.equal(doc.querySelector(`[data-note-key="Leak::Review"]`).value, "Checked by two reviewers");
  assert.equal(other.value, "", "unrelated risks are not pre-populated");
  const notices = doc.querySelectorAll(".prefill-notice");
  assert.equal(notices.length, 1);
  assert.match(notices[0].textContent, /pre-populated/i);
  assert.match(notices[0].textContent, /Alpha/);
});

test("changing a pre-populated answer requires a justification", async () => {
  const window = await openWizard();
  await answerAlphaThenOpenBeta(window);
  const doc = window.document;
  const block = doc.querySelector("[data-justification-block]");
  const error = doc.querySelector("[data-justification-error]");
  assert.equal(block.hidden, true, "no justification needed while unchanged");

  setValue(window, doc.querySelector(`[data-check-key="Leak::Review"]`), "not_applicable", "change");
  assert.equal(block.hidden, false);
  assert.equal(error.hidden, false);

  setValue(window, doc.querySelector("[data-justification-key]"), "Different local policy", "input");
  assert.equal(error.hidden, true);

  setValue(window, doc.querySelector(`[data-check-key="Leak::Review"]`), "covered", "change");
  assert.equal(block.hidden, true, "reverting removes the requirement");
});

test("an edited pre-populated answer is kept when revisiting the category", async () => {
  const window = await openWizard();
  await answerAlphaThenOpenBeta(window);
  const doc = window.document;
  setValue(window, doc.querySelector(`[data-check-key="Leak::Review"]`), "not_applicable", "change");
  click(window, "[data-back]");
  click(window, "[data-next]");
  assert.equal(doc.querySelector(`[data-check-key="Leak::Review"]`).value, "not_applicable");
  assert.match(doc.querySelector(".prefill-notice").textContent, /Alpha/);
});

test("the summary can be printed as PDF while keeping the JSON download", async () => {
  const window = await openWizard();
  let printCalls = 0;
  window.print = () => { printCalls += 1; };
  click(window, "[data-next]");
  click(window, "[data-summary]");

  assert.ok(window.document.querySelector("[data-print]"));
  assert.ok(window.document.querySelector("[data-download]"));
  click(window, "[data-print]");
  assert.equal(printCalls, 1);
});
