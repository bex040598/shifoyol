const test = require("node:test");
const assert = require("node:assert/strict");
const { report } = require("./vignettes-lib.js");

test("klinik vinyetkalar: xavfsizlik chegaralari", () => {
  const r = report();
  assert.equal(r.emergencySensitivity, 1, "barcha 103 holatlari aniqlanishi shart");
  assert.equal(r.under.length, 0, "past baholash (xavfli xato) boʻlmasligi kerak: " + r.under.map(x => "#" + x.v.id).join(", "));
  assert.ok(r.exact / r.total >= 0.9, "aniq moslik kamida 90%");
  assert.ok(r.parser.ok / r.parser.total >= 0.9, "matndan alomatni topish kamida 90%");
});
