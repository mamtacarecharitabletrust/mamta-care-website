import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {cancerIncidence,cancerCare,registrySource,averageDailyIncidence} from "../src/data/india-cancer-context.mjs";

test("published annual cancer estimate uses the actual number of days including leap years",()=>{
 assert.equal(cancerIncidence.year,2024);
 assert.equal(cancerIncidence.annualNewCases,1562581);
 assert.equal(averageDailyIncidence(cancerIncidence),4269);
 assert.equal(averageDailyIncidence({year:2025,annualNewCases:365}),1);
 assert.throws(()=>averageDailyIncidence({year:2024,annualNewCases:-1}));
 assert.match(cancerIncidence.sourceUrl,/^https:\/\/gco\.iarc\.who\.int\//);
});

test("government care access measures are documented separately from diagnoses or cures",()=>{
 assert.equal(cancerCare.functionalDayCareCentres,525);
 assert.equal(cancerCare.breastCancerScreeningsCrore,18.03);
 assert.equal(cancerCare.screeningAsOf,"30 November 2026");
 assert.match(cancerCare.sourceUrl,/^https:\/\/static\.pib\.gov\.in\//);
 assert.match(registrySource.sourceUrl,/^https:\/\/samiksha\.ncdirindia\.org\//);
 const component=readFileSync("src/IndiaCancerContext.jsx","utf8");
 assert.match(component,/Estimated new cancer cases per day/);
 assert.match(component,/not a live registration count/);
 assert.match(component,/not cures or recovery rates/);
 assert.match(component,/Published sources/);
 assert.doesNotMatch(component,/setInterval|setTimeout|Math\.random|fetch\(/);
});

test("national data is separate from the trust live impact board, retaining hero, tools and work order",()=>{
 const home=readFileSync("src/HomeExperience.jsx","utf8");
 assert.ok(home.indexOf('id="mcct-public-impact-feature"')<home.indexOf('id="plan-donation"'));
 assert.ok(home.indexOf("<OurWorkShowcase/>")<home.indexOf("<IndiaCancerContext/>"));
 assert.ok(home.indexOf("<IndiaCancerContext/>")<home.indexOf('id="mcct-weekly-website-anchor"'));
 const live=readFileSync("src/WebsiteUpdates.jsx","utf8");
 assert.doesNotMatch(live,/cancerIncidence|cancerCare|IndiaCancerContext/);
});
