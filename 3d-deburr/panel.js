const $ = (id) => document.getElementById(id);
const width = $("width"), passes = $("passes"), tool = $("tool"), angle = $("angle");
const skipModeled = $("skipModeled"), skipHoles = $("skipHoles"), holeMin = $("holeMin"), holeMax = $("holeMax");
const status = $("status"), excludedNote = $("excludedNote");

// Tool list: Auto, then the library's chamfer mills, spot drills and ball end mills (this setup's first).
let savedTool = "";
function pickSavedTool() {
  if (!savedTool) return;
  const opts = [...tool.options];
  const o = opts.find((x) => x.value === savedTool) || opts.find((x) => x.dataset.number === savedTool);
  if (o) tool.value = o.value;   // an older saved setting may be a tool number
}
async function loadTools() {
  let list = [];
  try { list = (await physcad.commands.run("toolChoices", {})).tools || []; } catch (_) { /* keep Auto only */ }
  const keep = tool.value || savedTool;
  tool.length = 1;
  for (const t of list) {
    const o = new Option(t.label + (t.inSetup ? " (in this setup)" : ""), t.id);
    o.dataset.number = String(t.number);
    o.title = o.text;
    tool.add(o);
  }
  savedTool = keep;
  if (keep) {
    pickSavedTool();
    if (tool.value !== keep && ![...tool.options].some((x) => x.dataset.number === keep)) {
      const o = new Option(`${keep} (not in the library)`, keep);   // keep it visible rather than silently switch tools
      tool.add(o); tool.value = keep;
    }
  }
  tool.title = tool.options[tool.selectedIndex].text;
}
tool.addEventListener("change", () => { savedTool = tool.value; tool.title = tool.options[tool.selectedIndex].text; });

// Remember the panel's settings between sessions.
const SAVED = ["width", "passes", "angle", "holeMin", "holeMax", "wallClear", "tolerance", "rampAngle", "leadRadius"];
const entry = $("entry"), rampAngle = $("rampAngle");
const showRamp = () => { rampAngle.disabled = entry.value !== "ramp"; };
entry.addEventListener("change", showRamp);
showRamp();
physcad.storage.get("panel").then((v) => {
  if (!v) return;
  for (const k of SAVED) if (typeof v[k] === "number") $(k).value = v[k];
  if (v.width === 0.25) width.value = 0.254;   // the old default (0.25 mm) becomes 0.010"
  if (!v.clearV2) { if (v.wallClear === 0) $("wallClear").value = 0.1016; }   // the old default (0) becomes 0.004"
  if (!v.leadV2) { if (!v.leadRadius) $("leadRadius").value = 0.762; }   // a lead radius saved before the 0.030" default becomes 0.030"
  if (typeof v.tool === "string") { savedTool = v.tool; pickSavedTool(); }
  if (v.entry === "plunge" || v.entry === "ramp") { entry.value = v.entry; showRamp(); }
  if (typeof v.skipModeled === "boolean") skipModeled.checked = v.skipModeled;
  if (typeof v.skipHoles === "boolean") skipHoles.checked = v.skipHoles;
});
function save() {
  const v = { tool: tool.value, entry: entry.value, skipModeled: skipModeled.checked, skipHoles: skipHoles.checked, clearV2: true, leadV2: true };
  for (const k of SAVED) v[k] = Number($(k).value);
  return physcad.storage.set("panel", v);
}

function toolArg() {
  const t = tool.value.trim();   // a library tool id (or, from an older saved setting, a tool number)
  return t ? { tool: t } : {};
}
const toolOpts = () => ({ width: Number(width.value), tolerance: Number($("tolerance").value), ...toolArg() });
const common = () => ({ ...toolOpts(), passes: Math.round(Number(passes.value)), entry: entry.value, rampAngle: Number(rampAngle.value), leadRadius: Number($("leadRadius").value) });
const findOpts = () => ({
  minAngle: Number(angle.value),
  skipModeled: skipModeled.checked,
  skipHoles: skipHoles.checked,
  holeMin: Number(holeMin.value),
  holeMax: Number(holeMax.value),
  wallClear: Number($("wallClear").value),
});

// A length in the document's units (the plugin works in mm).
const fmt = (mm, units) => (units === "in" ? `${(mm / 25.4).toFixed(4)} in` : `${mm.toFixed(3)} mm`);
// A tool problem (no usable tool, width too big for it): shown in the orange box above the
// message, and as a pop-up, so it can't be missed. Cleared when the next action starts.
const toolWarn = $("toolWarn");
function showWarn(text) { toolWarn.textContent = text ? "⚠ " + text : ""; toolWarn.hidden = !text; }
const checkOff = (r) => !!(r.check && r.check !== "on");
function checkWarn(r) {
  const why = r.check.replace(/^off:\s*/, "").replace(/\.$/, "");
  return `${why}. The wavy edges were not checked and can't be deburred. Pick another tool, or a smaller Width.`;
}
// The break the 3D edges get.
function widthText(r) {
  const w = (r.edges || []).filter((e) => e.kind === "3d").map((e) => e.cutWidth).filter(Boolean);
  if (!w.length) return "";
  const plan = ` Wavy edges: break ${fmt(Math.min(...w.map((x) => x[0])), r.units)} to ${fmt(Math.max(...w.map((x) => x[1])), r.units)} wide.`;
  return plan + (r.standIn ? " Some picked edges are cut at one depth, so their break is uneven." : "");
}
// The message starts with the tool: "Tool chosen: ..." when Auto picked it, "Tool: ..." when you did.
function toolText(r) {
  if (!r.tool) return "";
  return r.toolWhy ? `Tool chosen: ${r.tool}, because ${r.toolWhy}. ` : `Tool: ${r.tool}. `;
}
// Edges with a problem: left out when the plugin found the edges, cut anyway when you picked them.
function leftOutText(r) {
  const flagged = r.flagged || [], n = flagged.length + (r.partial || []).length;
  if (!n) return "";
  if (r.mode === "picked") return ` ${n} picked edges have a problem (cut anyway): ${[...new Set(flagged.map((f) => f.reason))].join("; ")}. Press Show problem edges to see them.`;
  return ` ${n} left out or only partly sharp: press Show problem edges to see them.`;
}
function skippedText(s) {
  const parts = Object.entries(s || {}).map(([k, n]) => `${n} ${k}`);
  return parts.length ? ` Skipped: ${parts.join("; ")}.` : "";
}

async function showExcluded() {
  try {
    const r = await physcad.commands.run("excludedCount", {});
    excludedNote.textContent = r.excluded ? `${r.excluded} edges excluded in this document.` : "";
  } catch (_) { excludedNote.textContent = ""; }
}

// The progress bar: sliding while nothing is known, then filled as main.js reports each edge.
const bar = $("bar"), barFill = $("barFill");
let working = false;
function showProgress(p) {
  if (!working || !p) return;
  const known = typeof p.fraction === "number";
  bar.classList.toggle("unknown", !known);
  barFill.style.width = known ? `${Math.round(Math.max(0, Math.min(1, p.fraction)) * 100)}%` : "";
  if (p.text) status.textContent = `${p.text}…`;
}
if (physcad.onMessage) physcad.onMessage((data) => showProgress(data && data.progress));   // sent by main.js

async function busy(btn, fn) {
  btn.disabled = true;
  working = true;
  if (btn !== problemBtn) resetProblems();   // a new run, or anything else: the list may be stale
  bar.hidden = false; bar.classList.add("unknown"); barFill.style.width = "";
  status.textContent = "Working…";
  showWarn("");
  try { await queue; await save(); await fn(); }   // let a background question finish first
  catch (e) { status.textContent = ""; showWarn(e.message); await physcad.ui.toast(e.message, "error"); }
  finally {
    working = false; bar.hidden = true;
    if (btn !== removeBtn) btn.disabled = false;   // Remove last deburr: showRemove decides
    await showPicks();
    await showRemove();
  }
}

// One button does the deburring: all edges when none are picked, the picked ones when some are.
// Its label says which. Preview shows the automatic set, so it is off while edges are picked.
const makeBtn = $("make"), findBtn = $("find");
// Background questions to the plugin go one at a time (larger, parallel requests stopped
// PhysCAD's modeling engine once).
let queue = Promise.resolve();
function ask(id, args = {}) {
  const next = queue.then(() => physcad.commands.run(id, args));
  queue = next.catch(() => {});
  return next;
}
async function showPicks() {
  if (working) return;
  let n = 0;
  try { n = (await ask("selectedCount")).count || 0; } catch (_) { /* treat as none */ }
  if (working) return;
  makeBtn.textContent = n ? `Deburr ${n} picked edge${n === 1 ? "" : "s"}` : "Deburr all edges";
  findBtn.disabled = n > 0;
  await showProblems(false);
}
// The problem-edges button is only on while the last Preview or Deburr's problem edges still
// apply, and says how many. The plugin keeps that record and forgets it when the document, setup,
// part or picks change; deep also checks the part's shape.
const problemBtn = $("leftOut");
// Once shown, the button steps through them: each press zooms to the next, then back to all.
let probs = null, probAt = -1;   // the problem edges listed (from showLeftOut), and the one zoomed to
const probNav = $("probNav"), probAtText = $("probAt"), probWhy = $("probWhy");
function resetProblems() {
  probs = null; probAt = -1;
  probNav.hidden = true;
  probWhy.hidden = true; probWhy.textContent = "";
}
async function showProblems(deep) {
  if (working) return;
  let n = 0;
  try { n = (await ask("problemCount", { deep })).count || 0; } catch (_) { /* treat as none */ }
  if (working) return;
  problemBtn.disabled = !n;
  if (probs && probs.length === n) return;   // still showing the same ones
  resetProblems();
  problemBtn.textContent = n ? `Show ${n} problem edge${n === 1 ? "" : "s"}` : "Show problem edges";
}
// One short line about the edge zoomed to: where it is, what it is, and why it's a problem.
function problemLine(e, units) {
  const len = e.length ? ` ${fmt(e.length, units)} long` : "";
  return `${e.where ? e.where[0].toUpperCase() + e.where.slice(1) + ": " : ""}${e.what}${len}.${e.reason ? " " + e.reason[0].toUpperCase() + e.reason.slice(1) + "." : ""}`;
}
async function zoomProblem(i) {
  const r = await physcad.commands.run("showLeftOut", i === null ? {} : { index: i });
  if (!r.count) {
    resetProblems();
    status.textContent = "Something changed since the last run (the part, setup or picks). Run Preview or Deburr again.";
    return;
  }
  probs = r.edges;
  probAt = r.index === null ? -1 : r.index;
  probNav.hidden = false;
  probAtText.textContent = probAt < 0 ? `All ${r.count} shown` : `${probAt + 1} of ${r.count}`;
  status.textContent = `${r.count} problem edge${r.count === 1 ? "" : "s"}, drawn red on the part. Use the arrows to zoom to each one.`;
  // The edge zoomed to: where it is and why, just below the arrows.
  probWhy.hidden = probAt < 0;
  probWhy.textContent = probAt < 0 ? "" : problemLine(probs[probAt], r.units);
}
// The arrows: forward and back through the problem edges, round and round.
function stepProblem(by) {
  if (!probs) return;
  const n = probs.length;
  const i = probAt < 0 ? (by > 0 ? 0 : n - 1) : (probAt + by + n) % n;
  busy(problemBtn, () => zoomProblem(i));
}
$("probNext").addEventListener("click", () => stepProblem(1));
$("probPrev").addEventListener("click", () => stepProblem(-1));
// Remove last deburr is only on while the last Deburr's toolpaths are still in their setup.
const removeBtn = $("removeLast");
async function showRemove() {
  if (working) return;
  let ops = [];
  try { ops = (await ask("lastDeburr")).ops || []; } catch (_) { /* treat as none */ }
  if (working) return;
  removeBtn.disabled = !ops.length;
}
// Any setting changed: the last run's problem edges may no longer be right.
function settingChanged(e) {
  if (!e.target.closest || !e.target.closest(".prop, .checks")) return;
  ask("forgetProblems").catch(() => {});
  resetProblems();
  problemBtn.disabled = true;
  problemBtn.textContent = "Show problem edges";
}
document.addEventListener("input", settingChanged);
document.addEventListener("change", settingChanged);
physcad.events.on("selectionChanged", showPicks);
showPicks();

$("find").addEventListener("click", () => busy($("find"), async () => {
  const r = await physcad.commands.run("findEdges", { ...findOpts(), ...toolOpts() });
  showCam(r.inCam);
  const wavy = r.edges.filter((e) => e.kind === "3d").length, drawn = r.edges.filter((e) => e.kind === "chamfer").length;
  const off = checkOff(r) && wavy > 0;
  status.textContent = (off ? "" : toolText(r)) + `${r.edges.length} edges to deburr (${r.edges.length - wavy - drawn} level, ${wavy} wavy${off ? ", not checked" : ""}${drawn ? `, ${drawn} drawn chamfers cut to their drawn size` : ""})` + (r.inCam ? " (highlighted)." : ". Switch to CAM to see them highlighted.") + widthText(r) + skippedText(r.skipped) + leftOutText(r);
  if (off) { showWarn(checkWarn(r)); await physcad.ui.toast(checkWarn(r), "error"); }
}));

$("make").addEventListener("click", () => busy($("make"), async () => {
  const r = await physcad.commands.run("createDeburr", { ...findOpts(), ...common() });
  status.textContent = toolText(r) + `Made ${r.ops.map((o) => `${o.name} on ${o.edgeCount} edges`).join(" and ")}.` + widthText(r) + skippedText(r.skipped) + leftOutText(r);
  removeBtn.disabled = false;
}));

removeBtn.addEventListener("click", () => busy(removeBtn, async () => {
  const r = await physcad.commands.run("removeLastDeburr", {});
  removeBtn.disabled = true;
  status.textContent = `Removed ${r.removed.join(" and ")}. Picks cleared: pick edges again, or press Deburr all edges.`;
}));

$("leftOut").addEventListener("click", () => busy($("leftOut"), async () => {
  return zoomProblem(null);   // all of them, red, the whole part in view, and the list
}));

$("exclude").addEventListener("click", () => busy($("exclude"), async () => {
  await physcad.commands.run("excludeSelected", {});
  await showExcluded();
  await showPicks();
  status.textContent = "Those edges will be left out whenever the plugin finds the edges itself.";
}));

$("clear").addEventListener("click", () => busy($("clear"), async () => {
  await physcad.commands.run("clearExcluded", {});
  await showExcluded();
  status.textContent = "Exclusions cleared.";
}));

const pickBtn = $("pickMode");
function showPick(r) {
  pickBtn.textContent = `Pick mode: ${r.on ? "ON" : "off"}`;
  pickBtn.classList.toggle("primary", r.on);
}
pickBtn.addEventListener("click", () => busy(pickBtn, async () => {
  const on = !pickBtn.textContent.includes("ON");
  const r = await physcad.commands.run("pickMode", { on });
  showPick(r);
  status.textContent = r.on ? "Pick mode on. Click edges to add or remove them." : "Pick mode off.";
}));
$("pickClear").addEventListener("click", () => busy($("pickClear"), async () => {
  showPick(await physcad.commands.run("pickMode", { clear: true }));   // also forgets the problem edges
  status.textContent = "Picks cleared.";
}));
physcad.commands.run("panelReady", {}).catch(() => {});
physcad.commands.run("pickMode", {}).then(showPick).catch(() => {});

physcad.events.on("documentOpened", () => { showExcluded(); showPicks(); showRemove(); loadTools(); });
loadTools();
showRemove();
showExcluded();

// Tooltips: our own, so the delay is ours (the system one waits about 1 s).
const TIP_DELAY = 700;
const tip = $("tip");
let tipTimer = 0;
for (const el of document.querySelectorAll("[title]")) {
  el.dataset.tip = el.title;
  el.removeAttribute("title");
}
function hideTip() { clearTimeout(tipTimer); tip.classList.remove("show"); }
document.addEventListener("mouseover", (e) => {
  const el = e.target.closest && e.target.closest("[data-tip]");
  hideTip();
  if (!el) return;
  tipTimer = setTimeout(() => {
    tip.textContent = el.dataset.tip;
    const r = el.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
    const below = r.bottom + 26;   // clear of the mouse pointer
    tip.style.left = left + "px";
    tip.style.top = (below + h > window.innerHeight - 4 ? Math.max(4, r.top - h - 6) : below) + "px";
    tip.classList.add("show");
  }, TIP_DELAY);
});
document.addEventListener("mousedown", hideTip);
document.addEventListener("mouseleave", hideTip);

// Exit CAM closes the panel: main.js does that on PhysCAD's workspaceChanged event. The note
// stays as a fallback in case the panel is ever open outside CAM.
const camWarn = $("camWarn");
function showCam(on) {
  if (on === null || on === undefined) return;   // PhysCAD didn't answer: leave things as they are
  camWarn.hidden = !!on;
}
// A part edit or a setup change greys out the problem-edges button, and toolpaths deleted by
// hand grey out Remove last deburr. PhysCAD sends no event for those, so check when the mouse
// comes into the panel (just before any click) instead of on a timer. Each button checks again
// when pressed.
let checking = false;
async function checkState() {
  if (working || checking) return;
  checking = true;
  if (!problemBtn.disabled) await showProblems(true);
  if (!removeBtn.disabled) await showRemove();
  checking = false;
}
ask("workspace").then((r) => showCam(r.inCam)).catch(() => {});
document.addEventListener("mouseenter", checkState);
window.addEventListener("focus", checkState);
