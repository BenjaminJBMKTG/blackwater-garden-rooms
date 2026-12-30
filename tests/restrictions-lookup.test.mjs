import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const lookup = require("../restrictions-lookup.js");
const { assess } = require("../pd-checker.js");

test("accepts spaced and unspaced Essex postcodes", () => {
  assert.equal(lookup.isValidPostcode("cm9 5pt"), true);
  assert.equal(lookup.isValidPostcode("CO76DF"), true);
  assert.equal(lookup.formatPostcode("cm11nf"), "CM1 1NF");
});

test("rejects bad postcodes", () => {
  for (const value of ["", "CM1", "not a postcode", "12345", "CM1 1N"]) {
    assert.equal(lookup.isValidPostcode(value), false, value);
  }
});

test("treats Essex, Southend and Thurrock as Essex", () => {
  assert.equal(lookup.isEssex({ admin_county: "Essex", admin_district: "Chelmsford", country: "England" }), true);
  assert.equal(lookup.isEssex({ admin_county: null, admin_district: "Southend-on-Sea", country: "England" }), true);
  assert.equal(lookup.isEssex({ admin_county: null, admin_district: "Thurrock", country: "England" }), true);
});

test("rejects places outside Essex", () => {
  assert.equal(lookup.isEssex({ admin_county: "Hertfordshire", admin_district: "Broxbourne", country: "England" }), false);
  assert.equal(lookup.isEssex({ admin_county: "Essex", admin_district: "Chelmsford", country: "Scotland" }), false);
});

test("point query uses longitude, latitude and the verified datasets", () => {
  const url = lookup.pointUrl(0.47, 51.73);
  assert.match(url, /^https:\/\/www\.planning\.data\.gov\.uk\/entity\.json\?/);
  assert.match(url, /longitude=0\.47/);
  assert.match(url, /latitude=51\.73/);
  for (const dataset of ["conservation-area", "article-4-direction-area", "area-of-outstanding-natural-beauty", "green-belt", "flood-risk-zone"]) {
    assert.match(url, new RegExp("dataset=" + dataset));
  }
});

test("nearby query asks for listed buildings and intersects a box", () => {
  const url = lookup.nearbyUrl(0.47, 51.73, ["listed-building", "conservation-area"]);
  assert.match(url, /geometry_relation=intersects/);
  assert.match(url, /dataset=listed-building/);
  assert.match(lookup.nearbyBox(0.47, 51.73, 100), /^POLYGON/);
});

test("summarises conservation, Article 4, landscape, Green Belt and flood records", () => {
  const groups = lookup.summarise([
    { dataset: "conservation-area", name: "DEDHAM" },
    { dataset: "area-of-outstanding-natural-beauty", name: "Dedham Vale" },
    { dataset: "article-4-direction-area", name: "Hill House, Rettendon" },
    { dataset: "green-belt", name: "London Green Belt" },
    { dataset: "flood-risk-zone", name: "", "flood-risk-level": "3" }
  ], []);
  const by = Object.fromEntries(groups.map(g => [g.dataset, g]));
  assert.deepEqual(by["conservation-area"].atPoint, ["DEDHAM"]);
  assert.deepEqual(by["article-4-direction-area"].atPoint, ["Hill House, Rettendon"]);
  assert.deepEqual(by["flood-risk-zone"].atPoint, ["Flood Zone 3"]);
  const guide = lookup.guidance(groups);
  assert.equal(guide.flags.conservation, true);
  assert.equal(guide.flags.article4, true);
  assert.equal(guide.flags.national, true);
  assert.equal(guide.flags.greenBelt, true);
  assert.equal(guide.flags.flood, true);
});

test("nearby listed buildings are reported as nearby, not as the property", () => {
  const groups = lookup.summarise([], [{ dataset: "listed-building", name: "6, NEW STREET" }]);
  assert.equal(groups[0].dataset, "listed-building");
  assert.deepEqual(groups[0].nearby, ["6, NEW STREET"]);
  const guide = lookup.guidance(groups);
  assert.equal(guide.flags.listedNearby, true);
  assert.match(guide.notes.join(" "), /does not show whether your own building is listed/);
});

test("duplicate conservation names are collapsed", () => {
  const groups = lookup.summarise([
    { dataset: "conservation-area", name: "Maldon" },
    { dataset: "conservation-area", name: "Maldon" }
  ], [{ dataset: "conservation-area", name: "Maldon" }]);
  assert.deepEqual(groups[0].atPoint, ["Maldon"]);
  assert.deepEqual(groups[0].nearby, []);
});

test("empty results never say there are no restrictions", () => {
  const message = lookup.emptyMessage();
  assert.match(message, /No records were found in the national datasets/);
  assert.match(message, /incomplete/);
  assert.match(message, /check with your council/i);
  assert.doesNotMatch(message, /no restrictions/i);
  assert.equal(lookup.summarise([], []).length, 0);
});

const base = {
  property: "house", listed: "no", position: "rear", designated: "no",
  dedham: "no", boundary: "no", roof: "dual", coverage: "no", sleeping: "no",
  height: "3.5", eaves: "2.4"
};

test("Article 4 lookup changes a passing checker result to check with your council", () => {
  const r = assess({ ...base, lookupArticle4: "yes" });
  assert.equal(r.answer, "Check with your council");
  assert.match(r.checks.join(" "), /Article 4/);
});

test("conservation lookup changes a passing checker result to check with your council", () => {
  const r = assess({ ...base, lookupConservation: "yes" });
  assert.equal(r.answer, "Check with your council");
  assert.match(r.checks.join(" "), /conservation area/);
});

test("National Landscape lookup changes a passing checker result to check with your council", () => {
  const r = assess({ ...base, lookupNational: "yes" });
  assert.equal(r.answer, "Check with your council");
});

test("nearby listed buildings add a check without deciding the property is listed", () => {
  const r = assess({ ...base, lookupListed: "yes" });
  assert.equal(r.answer, "Check with your council");
  assert.match(r.checks.join(" "), /does not show whether your own building is listed/);
});

test("lookup flags do not hide a clear permitted development failure", () => {
  const r = assess({ ...base, property: "flat", lookupArticle4: "yes" });
  assert.equal(r.answer, "Likely needs planning permission");
});

test("mocked network responses can be classified without live calls", async () => {
  const calls = [];
  const fakeFetch = async (url) => {
    calls.push(url);
    if (url.includes("postcodes.io")) {
      return { ok: true, status: 200, json: async () => ({ result: { postcode: "CO7 6DF", longitude: 0.992197, latitude: 51.959004, admin_county: "Essex", admin_district: "Colchester", country: "England" } }) };
    }
    if (url.includes("longitude=")) {
      return { ok: true, status: 200, json: async () => ({ entities: [
        { dataset: "conservation-area", name: "DEDHAM" },
        { dataset: "area-of-outstanding-natural-beauty", name: "Dedham Vale" }
      ] }) };
    }
    return { ok: true, status: 200, json: async () => ({ entities: [{ dataset: "listed-building", name: "Example listed building" }] }) };
  };
  const pc = await fakeFetch("https://api.postcodes.io/postcodes/CO7%206DF");
  const place = (await pc.json()).result;
  assert.equal(lookup.isEssex(place), true);
  const point = await (await fakeFetch(lookup.pointUrl(place.longitude, place.latitude))).json();
  const near = await (await fakeFetch(lookup.nearbyUrl(place.longitude, place.latitude, ["listed-building"]))).json();
  const groups = lookup.summarise(point.entities, near.entities);
  assert.equal(calls.length, 3);
  assert.equal(lookup.guidance(groups).flags.conservation, true);
  assert.equal(lookup.guidance(groups).flags.national, true);
  assert.equal(lookup.guidance(groups).flags.listedNearby, true);
});
