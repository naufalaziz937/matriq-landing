import assert from "node:assert/strict";
import { checkChoices } from "../utils/selection.mjs";
import { readFileSync } from "node:fs";
const rule = JSON.parse(
  readFileSync("../backend-rust/migrations/0010_planning.sql", "utf8").match(
    /'SNBT',2027,'(.*?)'/,
  )[1],
);
for (let a = 0; a <= 5; a++)
  for (let b = 0; b <= 5 - a; b++)
    for (let c = 0; c <= 5 - b - a; c++) {
      const n = a + b + c;
      const expected =
        n > 0 &&
        (n <= 2 ||
          (n === 3 && (a === 1 || a === 2 || (a === 0 && c > 0))) ||
          (n === 4 && (a === 1 || a === 2) && c > 0));
      const rows = Array.from({ length: n }, (_, code) => ({
        code, eligible: true,
        level: code < a ? "S1" : code < a + b ? "D4" : "D3",
      }));
      assert.equal(!checkChoices(rule, rows), expected, [a, b, c].join(","));
    }
assert(checkChoices(rule,[{code:"A",level:"S1"}]));
assert(checkChoices(null, []));
assert(
  checkChoices(rule, [
    { code: "X", level: "S1" },
    { code: "X", level: "D3" },
  ]),
);
console.log("PASS 2027 combinations and duplicates");
