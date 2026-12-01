"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { read } = require("./helpers");

const rdf = `<?xml version="1.0"?>
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"
         xmlns:rdfs="http://www.w3.org/2000/01/rdf-schema#"
         xmlns:owl="http://www.w3.org/2002/07/owl#"
         xmlns:skos="http://www.w3.org/2004/02/skos/core#">
  <owl:Class rdf:about="https://w3id.org/statbarnsdc#Statbarn"/>
  <owl:Class rdf:about="https://w3id.org/statbarnsdc#Frequencies">
    <rdfs:subClassOf rdf:resource="https://w3id.org/statbarnsdc#Statbarn"/>
    <skos:definition>Counts</skos:definition>
    <rdfs:subClassOf>
      <owl:Restriction>
        <owl:onProperty rdf:resource="https://w3id.org/dpv/owl#hasRisk"/>
        <owl:someValuesFrom rdf:resource="https://w3id.org/statbarnsdc#SmallCounts"/>
      </owl:Restriction>
    </rdfs:subClassOf>
  </owl:Class>
  <owl:Class rdf:about="https://w3id.org/statbarnsdc#Tabulation">
    <rdfs:subClassOf rdf:resource="https://w3id.org/statbarnsdc#Frequencies"/>
  </owl:Class>
  <owl:Class rdf:about="https://w3id.org/statbarnsdc#SmallCounts">
    <rdfs:subClassOf rdf:resource="https://w3id.org/dpv/owl#Risk"/>
    <rdfs:subClassOf>
      <owl:Restriction>
        <owl:onProperty rdf:resource="https://w3id.org/dpv/risk/owl#hasRiskEvaluation"/>
        <owl:allValuesFrom rdf:resource="https://w3id.org/statbarnsdc#ThresholdCheck"/>
      </owl:Restriction>
    </rdfs:subClassOf>
  </owl:Class>
  <owl:Class rdf:about="https://w3id.org/statbarnsdc#ThresholdCheck">
    <rdfs:subClassOf rdf:resource="https://w3id.org/dpv/risk/owl#RiskEvaluation"/>
  </owl:Class>
</rdf:RDF>`;

const load = () => {
  const { window } = new JSDOM("", { runScripts: "outside-only" });
  window.eval(read("ontology.js"));
  return window;
};

test("parseOntology links statbarns, risks and checks", () => {
  const { SDCOntology } = load();
  const result = SDCOntology.parseOntology(rdf);
  assert.deepEqual(Object.keys(result.statbarns), ["Frequencies"]);
  assert.equal(result.statbarns.Frequencies.definition, "Counts");
  assert.deepEqual([...result.statbarns.Frequencies.risks], ["SmallCounts"]);
  assert.deepEqual([...result.risks.SmallCounts.checks], ["ThresholdCheck"]);
  assert.ok(result.checks.ThresholdCheck);
});

test("parseOntology maps analyses to their statbarn", () => {
  const { SDCOntology } = load();
  assert.equal(SDCOntology.parseOntology(rdf).analyses.Tabulation.statbarn, "Frequencies");
});

test("parseOntology rejects invalid or empty input", () => {
  const { SDCOntology } = load();
  assert.throws(() => SDCOntology.parseOntology("<not xml"), /not valid RDF\/XML/);
  assert.throws(
    () => SDCOntology.parseOntology('<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"/>'),
    /No statbarns or risks/,
  );
});
