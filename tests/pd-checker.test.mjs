import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { assess } = require("../pd-checker.js");

const PD = "Likely permitted development";
const NEEDS = "Likely needs planning permission";
const CHECK = "Check with your council";
const base = {
  property: "house", listed: "no", position: "rear", designated: "no",
  dedham: "no", boundary: "no", roof: "dual", coverage: "no", sleeping: "no",
  height: "3.5", eaves: "2.4"
};

const cases = [
  ["default answers", null, CHECK],
  ["rear garden, dual pitch", {}, PD],
  ["side garden outside designated land", { position: "side" }, PD],
  ["flat or maisonette", { property: "flat" }, NEEDS, /flats or maisonettes/],
  ["unknown property", { property: "unsure" }, CHECK, /property is a house/],
  ["listed building", { listed: "yes" }, NEEDS, /listed building/],
  ["unknown listing", { listed: "unsure" }, CHECK, /listed/],
  ["forward of principal elevation", { position: "front" }, NEEDS, /principal elevation/],
  ["unknown position", { position: "unsure" }, CHECK, /principal elevation/],
  ["side in conservation area", { position: "side", designated: "conservation" }, NEEDS, /side of the house/],
  ["rear in conservation area", { designated: "conservation" }, CHECK, /Article 4/],
  ["unknown position in conservation area", { position: "unsure", designated: "conservation" }, CHECK, /side of the house/],
  ["unknown designation", { designated: "unsure" }, CHECK, /conservation area/],
  ["side in Dedham Vale", { position: "side", designated: "national" }, NEEDS, /side of the house/],
  ["Dedham Vale over area limit", { designated: "national", dedham: "yes" }, NEEDS, /10 square metres/],
  ["Dedham Vale within area limit", { designated: "national", dedham: "no" }, PD],
  ["Dedham Vale unknown area", { designated: "national", dedham: "na" }, CHECK, /20m/],
  ["irrelevant Dedham answer ignored", { designated: "no", dedham: "yes" }, PD],
  ["within 2m, height 2.5", { boundary: "yes", height: "2.5", eaves: "2.5" }, PD],
  ["within 2m, height 2.51", { boundary: "yes", height: "2.51", eaves: "2.3" }, NEEDS, /Within 2m/],
  ["within 2m, missing height", { boundary: "yes", height: "", eaves: "" }, CHECK, /Enter the overall height/],
  ["unknown boundary", { boundary: "unsure", height: "2.4", eaves: "2.4" }, CHECK, /nearest boundary/],
  ["unknown boundary, over 4m", { boundary: "unsure", height: "4.1" }, NEEDS, /maximum overall height/],
  ["dual pitch exactly 4m", { roof: "dual", height: "4" }, PD],
  ["dual pitch over 4m", { roof: "dual", height: "4.01" }, NEEDS, /dual-pitched roof/],
  ["other roof exactly 3m", { roof: "other", height: "3" }, PD],
  ["other roof over 3m", { roof: "other", height: "3.01" }, NEEDS, /flat, monopitch/],
  ["unknown roof at 3m", { roof: "unsure", height: "3" }, PD],
  ["unknown roof between 3m and 4m", { roof: "unsure", height: "3.5" }, CHECK, /roof type/],
  ["unknown roof over 4m", { roof: "unsure", height: "4.1" }, NEEDS, /4m/],
  ["missing height away from boundary", { height: "" }, CHECK, /Enter the overall height/],
  ["missing eaves away from boundary", { eaves: "" }, CHECK, /Enter the eaves height/],
  ["coverage over half", { coverage: "yes" }, NEEDS, /half the land/],
  ["unknown coverage", { coverage: "unsure" }, CHECK, /half the land/],
  ["sleeping accommodation", { sleeping: "yes" }, NEEDS, /sleeping accommodation/],
  ["unknown sleeping", { sleeping: "unsure" }, CHECK, /sleeping/],
  ["eaves over height near boundary", { boundary: "yes", height: "2.4", eaves: "3" }, NEEDS, /Eaves must be no higher than 2.5m/],
  ["eaves slightly over height within limits", { boundary: "yes", height: "2.3", eaves: "2.4" }, CHECK, /cannot be greater/],
  ["surrounding whitespace accepted", { height: " 3.5 ", eaves: " 2.4 " }, PD],
];

for (const boundary of ["yes", "no", "unsure"]) {
  cases.push(["eaves exactly 2.5, boundary " + boundary, { boundary, height: boundary === "yes" ? "2.5" : "3", eaves: "2.5" }, boundary === "unsure" ? CHECK : PD]);
  cases.push(["eaves over 2.5, boundary " + boundary, { boundary, height: boundary === "yes" ? "2.5" : "3.5", eaves: "2.51" }, NEEDS, /Eaves must be no higher than 2.5m/]);
}

for (const [name, change, answer, reason] of cases) {
  test(name, () => {
    const r = assess(change === null ? {} : { ...base, ...change });
    assert.equal(r.errors, undefined);
    assert.equal(r.answer, answer);
    if (reason) assert.match([...r.fails, ...r.checks].join(" "), reason);
  });
}

const invalid = ["0", "0.0", ".0", "-0", "-1", "-0.5", "abc", "2.4m", "2,4", "1e2", "Infinity", "NaN", ".", "9".repeat(400)];
for (const field of ["height", "eaves"]) {
  for (const value of invalid) {
    test("rejects " + field + " = " + (value.length > 20 ? "oversized number" : value), () => {
      for (const boundary of ["yes", "no", "unsure"]) {
        const r = assess({ ...base, boundary, [field]: value });
        assert.ok(r.errors && r.errors[field]);
        assert.equal(r.answer, "");
      }
    });
  }
  test("rejects browser bad input for " + field, () => {
    const r = assess({ ...base, [field]: "", [field + "Bad"]: true });
    assert.ok(r.errors && r.errors[field]);
    assert.equal(r.answer, "");
  });
}

test("reports both invalid dimensions together", () => {
  const r = assess({ ...base, height: "0", eaves: "-2" });
  assert.deepEqual(Object.keys(r.errors).sort(), ["eaves", "height"]);
  assert.equal(r.answer, "");
});

test("lists multiple failures together", () => {
  const r = assess({ ...base, property: "flat", listed: "yes", sleeping: "yes" });
  assert.equal(r.answer, NEEDS);
  assert.equal(r.fails.length, 3);
});
