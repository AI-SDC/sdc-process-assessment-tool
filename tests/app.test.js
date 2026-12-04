"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { loadPage, setValue, click } = require("./helpers");

const data = {
  analyses: {
    One: { definition: "", statbarn: "Alpha" },
    Two: { definition: "", statbarn: "Beta" },
  },
  statbarns: {
    Alpha: { definition: "", risks: ["Leak"] },
    Beta: { definition: "", risks: ["Leak"] },
  },
  risks: { Leak: { definition: "", checks: ["Review"] } },
  checks: { Review: { definition: "", criteria: [] } },
};

const openApp = async () => {
  const window = await loadPage("template.html", "app.js", data);
  return window;
};

const articles = (window) => [...window.document.querySelectorAll("[data-process-id]")];

// Answers the check in the first activity, then maps a second activity to the other category.
const answerFirstThenMapSecond = (window) => {
  setValue(window, articles(window)[0].querySelector("[data-analysis]"), "One", "change");
  setValue(window, articles(window)[0].querySelector("[data-check-id]"), "covered", "change");
  setValue(window, articles(window)[0].querySelector("[data-note-id]"), "Two reviewers", "input");
  click(window, "#add-process");
  setValue(window, articles(window)[1].querySelector("[data-analysis]"), "Two", "change");
  return articles(window)[1];
};

test("the 'gap' response is not offered", async () => {
  const window = await openApp();
  setValue(window, articles(window)[0].querySelector("[data-analysis]"), "One", "change");
  const values = [...window.document.querySelectorAll("[data-check-id] option")].map((o) => o.value);
  assert.deepEqual(values, ["", "covered", "not_applicable"]);
});

test("answers are pre-populated in another activity that shows the same check", async () => {
  const second = answerFirstThenMapSecond(await openApp());
  assert.equal(second.querySelector("[data-check-id]").value, "covered");
  assert.equal(second.querySelector("[data-note-id]").value, "Two reviewers");
  assert.match(second.querySelector(".prefill-notice").textContent, /pre-populated/i);
});

test("changing a pre-populated answer requires a justification", async () => {
  const window = await openApp();
  const second = answerFirstThenMapSecond(window);
  const block = second.querySelector("[data-justification-block]");
  const error = second.querySelector("[data-justification-error]");
  assert.equal(block.hidden, true);
  setValue(window, second.querySelector("[data-check-id]"), "not_applicable", "change");
  assert.equal(block.hidden, false);
  assert.equal(error.hidden, false);
  setValue(window, second.querySelector("[data-justification-id]"), "Local policy", "input");
  assert.equal(error.hidden, true);
});

test("the assessment can be printed as PDF while keeping the JSON download", async () => {
  const window = await openApp();
  let printCalls = 0;
  window.print = () => { printCalls += 1; };
  const printButton = window.document.querySelector("#print-assessment");
  assert.equal(printButton.disabled, false);
  assert.ok(window.document.querySelector("#download-assessment"));

  click(window, "[data-remove-process]");
  assert.equal(printButton.disabled, true);
  click(window, "#add-process");
  assert.equal(printButton.disabled, false);
  click(window, "#print-assessment");
  assert.equal(printCalls, 1);
});
