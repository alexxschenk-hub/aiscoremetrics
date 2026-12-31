#!/usr/bin/env node
// Postet auf dem eigenen Bluesky-Konto: neue Blogartikel (täglich geprüft) und dienstags den „Vergleich der Woche“.
// Nur eigene Beiträge: keine Antworten, Erwähnungen, Likes oder Follows.
// Aufruf: node scripts/bluesky.mjs --dry-run   zeigt Texte, ohne sich anzumelden
//         node scripts/bluesky.mjs --dry-run --all   zeigt alle Vergleiche
// Braucht BLUESKY_HANDLE und BLUESKY_APP_PASSWORD. Fehlen beide, passiert nichts.
// Doppelte Beiträge: Das Script liest vorher die eigenen letzten 100 Beiträge und merkt sich nichts im Repo.
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const SITE = "https://aiscoremetrics.com";
const HOST = "https://bsky.social";
const DAY = 864e5;
const MAX_AGE_DAYS = 14;        // ältere Artikel werden nicht nachgepostet
const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const args = process.argv.slice(2), dry = args.includes("--dry-run");

// Vergleichspaare: Gerät A, Gerät B, Modell. Reihenfolge = Reihenfolge der Wochen, danach von vorne.
export const PAIRS = [
  ["4090", "5090", "q38_27"], ["rx7900xtx", "rtx-3090", "q38_27"], ["dgx-spark-128", "m5max", "moe120"], ["5070ti", "rx9070xt", "gemma4_12"],
  ["5090", "m5u96", "qwen36_35"], ["strix128", "dgx-spark-128", "moe120"], ["5060ti", "5070ti", "q35_9"], ["r9700", "5090", "gemma4_31"],
  ["m5promini48", "m5max48", "qwen36_35"], ["4090", "rtx-3090", "moe30"], ["5080", "4090", "q38_27"], ["m5max", "m5u256", "msmall4"],
  ["rx7900xtx", "4090", "moe30"], ["p6000", "dgx-spark-128", "moe120"], ["m6mini32", "m5promini48", "gptoss20"], ["5090", "p5000", "gemma4_31"]
];

// Rechnet mit dem Code der Website selbst, damit Beitrag und verlinkter Vergleich übereinstimmen
export function loadCalculator() {
  const { devices } = JSON.parse(read("public/data/devices.json"));
  const script = [...read("public/index.html").matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
  if (!script.includes("\n  load();")) throw new Error("Rechner-Script nicht gefunden (Aufruf load(); fehlt)");
  const node = { addEventListener() {} };
  const box = { devices, document: { documentElement: { lang: "de" }, querySelector: () => node, addEventListener() {} }, window: { addEventListener() {} },
    localStorage: { getItem: () => null, setItem() {} }, location: { hash: "", pathname: "/", search: "" }, navigator: {}, console, Intl, URL, setTimeout };
  box.globalThis = box;
  vm.runInNewContext(script.replace("\n  load();", "\n  DEVICES = globalThis.devices; globalThis.api = { state, MODELS, calc, devLabel };"), box);
  box.api.state.quant = "q4";
  return { devices, ...box.api };
}

export function comparison(pair, c) {
  const [a, b] = pair.slice(0, 2).map((id) => c.devices.find((d) => d.id === id)), m = c.MODELS.find((x) => x.id === pair[2]);
  if (!a || !b || !m) throw new Error(`Vergleich ${pair}: Gerät oder Modell unbekannt`);
  const kind = { mbp: "MacBook Pro ", studio: "Mac Studio ", mini: "Mac mini " };
  const line = (d) => { const r = c.calc(d, m, 32768); return `${(kind[d.kind] || "") + c.devLabel(d)}: ${r.fits ? `≈ ${Math.round(r.tg)} Tokens/s` : "passt nicht in den Speicher"}`; };
  return { url: `${SITE}/#vs=${pair.join(",")}`,
    text: `Vergleich der Woche: ${m.name} lokal\n\n${line(a)}\n${line(b)}\n\nGeschätzt mit 4 Bit und 32k Kontext. Mit deinem Modell und Kontext nachrechnen:`,
    title: "Hardware-Vergleich im Rechner", desc: "Tokens/s, Speicherbedarf und Stromkosten für lokale KI-Modelle vergleichen." };
}

export function articles(now) {
  return readdirSync(new URL("content/blog/de/", root)).filter((f) => f.endsWith(".html")).map((f) => JSON.parse(read(`content/blog/de/${f}`).match(/^\s*<!--([\s\S]*?)-->/)[1]))
    .filter((p) => { const age = now - Date.parse(p.date); return age >= 0 && age < MAX_AGE_DAYS * DAY; })
    .sort((x, y) => x.date.localeCompare(y.date) || (x.order ?? 0) - (y.order ?? 0))
    .map((p) => ({ url: `${SITE}/blog/${p.slug}/`, text: `Neu im Blog: ${p.title}`, title: p.title, desc: p.desc }));
}
export const weekPair = (now) => PAIRS[Math.floor((now / DAY + 3) / 7) % PAIRS.length];

async function api(method, { token, body, type = "application/json", query = "" } = {}) {
  const r = await fetch(`${HOST}/xrpc/${method}${query}`, { method: body ? "POST" : "GET", signal: AbortSignal.timeout(30000),
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": type } : {}) }, body: body && type === "application/json" ? JSON.stringify(body) : body });
  if (!r.ok) throw new Error(`${method}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

async function main() {
  const now = Date.now(), tuesday = new Date(now).getUTCDay() === 2, calc = loadCalculator();
  if (dry) {
    const list = [...articles(now), ...(args.includes("--all") ? PAIRS : [weekPair(now)]).map((p) => comparison(p, calc))];
    for (const p of list) { console.log(`--- ${[...p.text].length} Zeichen\n${p.text}\n[Karte] ${p.title}\n${p.url}\n`); if ([...p.text].length > 300) throw new Error("Text zu lang"); }
    return;
  }
  const { BLUESKY_HANDLE: identifier, BLUESKY_APP_PASSWORD: password } = process.env;
  if (!identifier && !password) return console.log("::notice::Bluesky ist noch nicht eingerichtet, es wird nichts gepostet.");
  if (!identifier || !password) throw new Error("BLUESKY_HANDLE und BLUESKY_APP_PASSWORD müssen beide gesetzt sein");
  const s = await api("com.atproto.server.createSession", { body: { identifier: identifier.replace(/^@/, "").trim(), password: password.trim() } });
  const token = s.accessJwt, repo = s.did;
  // Erst lesen, dann posten: Schlägt das Lesen fehl, bricht der Lauf ab und es entsteht kein Doppelpost
  const { records } = await api("com.atproto.repo.listRecords", { token, query: `?repo=${encodeURIComponent(repo)}&collection=app.bsky.feed.post&limit=100` });
  const posted = records.map((r) => ({ uri: r.value.embed?.external?.uri || "", at: Date.parse(r.value.createdAt) }));
  const next = articles(now).find((p) => !posted.some((x) => x.uri === p.url));   // höchstens ein Artikel pro Lauf
  const queue = next ? [next] : [];
  if (tuesday && !posted.some((x) => x.uri.includes("#vs=") && now - x.at < 5 * DAY)) queue.push(comparison(weekPair(now), calc));
  if (!queue.length) return console.log("Nichts Neues zu posten.");

  // Konto als Bot kennzeichnen, falls noch nicht geschehen (übrige Profildaten bleiben)
  const prof = await api("com.atproto.repo.listRecords", { token, query: `?repo=${encodeURIComponent(repo)}&collection=app.bsky.actor.profile&limit=1` });
  const cur = prof.records[0], labels = cur?.value.labels?.values || [];
  if (!labels.some((l) => l.val === "bot")) {
    await api("com.atproto.repo.putRecord", { token, body: { repo, collection: "app.bsky.actor.profile", rkey: "self", ...(cur ? { swapRecord: cur.cid } : {}),
      record: { ...(cur?.value || {}), $type: "app.bsky.actor.profile", labels: { $type: "com.atproto.label.defs#selfLabels", values: [...labels, { val: "bot" }] } } } });
    console.log("Konto als Bot gekennzeichnet.");
  }
  const { blob: thumb } = await api("com.atproto.repo.uploadBlob", { token, type: "image/png", body: readFileSync(new URL("public/og-image.png", root)) });
  for (const p of queue) {
    if ([...p.text].length > 300) throw new Error(`Text zu lang: ${p.url}`);
    await api("com.atproto.repo.createRecord", { token, body: { repo, collection: "app.bsky.feed.post", record: { $type: "app.bsky.feed.post", text: p.text, langs: ["de"], createdAt: new Date().toISOString(),
      embed: { $type: "app.bsky.embed.external", external: { uri: p.url, title: p.title, description: p.desc, thumb } } } } });
    console.log(`Gepostet: ${p.url}`);
  }
}
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) main().catch((e) => { console.error(`::error::${e.message}`); process.exit(1); });
