"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const SRC = path.join(__dirname, "..", "src");
const read = (name) => fs.readFileSync(path.join(SRC, name), "utf8");

// Two categories share the risk "Leak" (and its check "Review"); "Beta" has an extra risk.
const lookups = {
  analyses: {},
  statbarns: {
    Alpha: { definition: "Alpha def", risks: ["Leak"], uri: "urn:alpha" },
    Beta: { definition: "Beta def", risks: ["Leak", "Other"], uri: "urn:beta" },
  },
  risks: {
    Leak: { definition: "Leak def", checks: ["Review"], uri: "urn:leak" },
    Other: { definition: "Other def", checks: ["Inspect"], uri: "urn:other" },
  },
  checks: {
    Review: { definition: "Review def", criteria: [], uri: "urn:review" },
    Inspect: { definition: "Inspect def", criteria: [], uri: "urn:inspect" },
  },
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// Loads a template without its inlined scripts, then runs the page script against stub ontology data.
const loadPage = async (template, script, data = lookups) => {
  const html = read(template).replace("/*ONTOLOGY*/", "").replace("/*SCRIPT*/", "");
  const dom = new JSDOM(html, { runScripts: "outside-only" });
  const { window } = dom;
  window.scrollTo = () => {};
  window.eval(`window.SDCOntology = {
    ONTOLOGY_URL: "urn:test",
    loadOntology: () => Promise.resolve(${JSON.stringify(data)}),
  };`);
  window.eval(read(script));
  await settle();
  return window;
};

const fire = (window, element, type) =>
  element.dispatchEvent(new window.Event(type, { bubbles: true }));

const setValue = (window, element, value, type) => {
  element.value = value;
  fire(window, element, type);
};

const click = (window, selector) => window.document.querySelector(selector).click();

module.exports = { read, lookups, loadPage, fire, setValue, click, settle };
