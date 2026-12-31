import assert from "node:assert/strict";
import { PAIRS, loadCalculator, comparison, weekPair } from "./bluesky.mjs";
const c = loadCalculator(), seen = new Set();
for (const p of PAIRS) { const x = comparison(p, c); assert.ok([...x.text].length <= 300, `${p}: zu lang`); assert.ok(x.text.includes("Tokens/s"), `${p}: läuft auf keinem Gerät`); seen.add(x.url); }
assert.equal(seen.size, PAIRS.length);
const tue = Date.parse("2027-01-05T15:41:00Z");
assert.equal(new Set(PAIRS.map((_, i) => weekPair(tue + i * 7 * 864e5).join())).size, PAIRS.length, "jede Woche ein anderes Paar");
console.log("Bluesky: alle Vergleiche gültig, Texte unter 300 Zeichen, Wochenwechsel geprüft.");
