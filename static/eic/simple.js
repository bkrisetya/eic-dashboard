"use strict";
/* Simplified view of the existing dashboard (team consensus, Nov-Dec 2026):
 * Nolan coverage is recorded per code as all / some / none, not principle by
 * principle, so every per-principle widget is replaced by one level per code.
 * Loaded after script.js; the function declarations below replace the
 * originals of the same name. ?links=0 hides every link to a code document. */

/* Release builds fix the switches on <html>: data-links="0|1", data-summary="1"
 * (no body-level detail) and data-lock="1" (URL parameters ignored). */
const BUILD = document.documentElement.dataset;
const SHOW_LINKS = BUILD.lock === "1" ? BUILD.links !== "0"
  : (new URLSearchParams(location.search).get("links") ?? BUILD.links) !== "0";
const SUMMARY_ONLY = BUILD.summary === "1";
if (SUMMARY_ONLY) document.addEventListener("DOMContentLoaded", () => {
  /* Hidden rather than removed: script.js still wires its controls at boot. */
  const reg = document.querySelector("section.register");
  if (!reg) return;
  reg.hidden = true;
  reg.after(el("section", { class: "register-note", "aria-label": "The register" },
    [el("h2", { text: "The register" }), el("p", { class: "intro", text: "Body-level detail is held internally by the Commission." })]));
});
const LEVELS = [
  { id: "all", label: "All seven principles", short: "All seven", colour: "#0E7E87" },
  { id: "some", label: "Some principles", short: "Some", colour: "#7FBFC4" },
  { id: "none", label: "No principles", short: "None", colour: "#E41E7C" },
  { id: "unassessed", label: "Not yet assessed", short: "Not assessed", colour: "#C3CAD5" },
];
const LEVEL = Object.fromEntries(LEVELS.map((l) => [l.id, l]));
const normLevel = (v) => (v === "all" || v === "some" || v === "none") ? v : "unassessed";
let _ownLevel = null;
function ownLevel(id) {
  if (!_ownLevel) _ownLevel = new Map((S.coded || []).map((o) => [o.id, normLevel(o.nolanLevel)]));
  return _ownLevel.get(id);
}
function sharedLevel(uid) { const u = uid && S.umbrellas[uid]; return u ? normLevel(u.nolanLevel) : null; }
/* The level that applies to a body: its own code if it has one, otherwise the shared code. */
function bodyLevel(o) {
  if (o.coded) return ownLevel(o.id) || "unassessed";
  const uid = o.umbrella_id || o.umbrella;
  return uid ? sharedLevel(uid) : null;
}
function codeType(o) {
  if (o.coded) return "own";
  if (o.umbrella_id || o.umbrella) return "shared";
  return o.checkedNone ? "none" : "unchecked";
}
const levelBadge = (lv) => el("span", { class: `lvl lvl-${lv}`, text: LEVEL[lv].short, title: `Nolan principles: ${LEVEL[lv].label.toLowerCase()}` });
const sharedName = (uid) => UMBRELLA_SHORT[uid] || (S.umbrellas[uid] && (S.umbrellas[uid].short || S.umbrellas[uid].name)) || uid;
const pct = (n, d) => { const p = d ? (n / d) * 100 : 0; return p > 0 && p < 1 ? "<1%" : `${Math.round(p)}%`; };
const safeHref = (u) => (SHOW_LINKS && u && /^https?:\/\//i.test(u)) ? u : null;

/* ---------- hero ---------- */
function renderHero() {
  const total = S.meta.total || 0;
  const shared = S.sharedRows.length ? sharedBodies() : (S.meta.coverage && S.meta.coverage.shared) || 0;
  const stats = [
    [fmt(total), "bodies on the register"],
    [pct(shared, total), `under one of ${Object.keys(S.umbrellas).length} shared codes`],
    [fmt(S.coded.length), "bodies with their own code"],
    [fmt(checkedNone()), "no code found"],
    [fmt(notChecked()), "not yet checked"],
  ];
  $("hero-stats").replaceChildren(...stats.map(([n, label]) =>
    el("div", { class: "stat", role: "listitem" }, [el("b", { text: n }), el("span", { text: label })])));
}

/* ---------- safety net: one level per shared code ---------- */
function renderSafetyNet(rows) {
  const netRow = (r) => {
    const href = safeHref(r.source && r.source.url) || safeHref(S.umbrellas[r.id] && S.umbrellas[r.id].coc && S.umbrellas[r.id].coc.url);
    return el("div", { class: "net-row" }, [
      el("div", { class: "net-name" }, [r.name,
        href ? el("a", { class: "net-source", href, target: "_blank", rel: "noopener", text: "Read the code" }) : null].filter(Boolean)),
      el("div", { class: "net-bodies" }, [el("b", { text: fmt(r.bodies) }), " bodies covered"]),
      el("div", {}, [levelBadge(sharedLevel(r.id) || "unassessed")]),
    ]);
  };
  const groups = Aggregates.safetyNetGroups(rows);
  const nodes = [];
  rows.filter((r) => !r.group).forEach((r) => nodes.push(netRow(r)));
  groups.forEach((g) => {
    if (g.name === "Other") { g.rows.forEach((r) => nodes.push(netRow(r))); return; }
    const byLv = {};
    g.rows.forEach((r) => { const lv = sharedLevel(r.id) || "unassessed"; byLv[lv] = (byLv[lv] || 0) + r.bodies; });
    nodes.push(el("details", { class: "net-sect" }, [
      el("summary", {}, [
        el("span", { class: "net-group-title", text: g.name }),
        el("span", { class: "net-group-bodies", text: `${fmt(g.bodies)} bodies` }),
        stackBar(LEVELS.map((l) => ({ ...l, n: byLv[l.id] || 0 })), g.bodies, "mini"),
      ]),
      ...g.rows.map(netRow),
    ]));
  });
  nodes.push(levelKey());
  $("net-rows").replaceChildren(...nodes);
}

/* ---------- a plain stacked bar ---------- */
function stackBar(parts, total, size, scale = 1) {
  const bar = el("div", { class: `sbar ${size || ""}`, role: "img",
    "aria-label": parts.filter((p) => p.n).map((p) => `${p.label}: ${fmt(p.n)}`).join("; ") });
  parts.forEach((p) => {
    if (!p.n) return;
    const w = (p.n / (total || 1)) * 100;
    bar.appendChild(el("span", { style: `width:${Math.max(w, 0.6)}%;background:${p.colour}`, title: `${p.label}: ${fmt(p.n)} (${pct(p.n, total)})`,
      text: size !== "mini" && w * scale >= 3.5 ? fmt(p.n) : "" }));
  });
  return bar;
}
const levelKey = () => el("div", { class: "lvl-key" }, LEVELS.map((l) => el("span", {}, [el("i", { style: `background:${l.colour}` }), l.label])));

/* ---------- patchwork: own codes, by sector and level ---------- */
function renderPatchwork() {
  const own = S.coded;
  const lv = {}; own.forEach((o) => { const k = normLevel(o.nolanLevel); lv[k] = (lv[k] || 0) + 1; });
  $("patchwork-intro").textContent =
    `${fmt(own.length)} bodies have written their own code. ${fmt(lv.all || 0)} of those codes cover all seven Nolan principles, ${fmt(lv.some || 0)} cover some and ${fmt(lv.none || 0)} cover none.`;
  renderOwnBySector();
  renderBodiesByLevel();
  renderOwnLevels(lv, own.length);
}

function renderOwnBySector() {
  const by = {};
  S.coded.forEach((o) => {
    const c = o.category || "Other";
    if (!by[c]) by[c] = { all: 0, some: 0, none: 0, unassessed: 0, n: 0 };
    by[c][normLevel(o.nolanLevel)]++; by[c].n++;
  });
  const cats = Object.entries(by).sort((a, b) => b[1].n - a[1].n);
  const max = cats.length ? cats[0][1].n : 1;
  const rows = cats.map(([cat, v]) => {
    const row = el(SUMMARY_ONLY ? "div" : "button", { class: "sector-row", type: SUMMARY_ONLY ? null : "button", title: `Show the ${fmt(v.n)} bodies in ${cat} with their own code`,
      onclick: SUMMARY_ONLY ? null : () => { S.ownCat = S.ownCat === cat ? null : cat; S.typeFilter = S.ownCat ? "own" : null; syncTypeChips(); S.page = 0; refresh();
        document.querySelector(".register").scrollIntoView({ behavior: "smooth", block: "start" }); } }, [
      el("span", { class: "sr-name", text: cat }),
      el("span", { class: "sr-bar", style: `width:${(v.n / max) * 100}%` }, [stackBar(LEVELS.map((l) => ({ ...l, n: v[l.id] })), v.n, "", v.n / max)]),
      el("span", { class: "sr-n", text: fmt(v.n) }),
    ]);
    return row;
  });
  $("own-sector").replaceChildren(...rows, levelKey());
}

function renderBodiesByLevel() {
  const total = S.meta.total || 0;
  const counts = { all: 0, some: 0, none: 0, unassessed: 0 };
  S.sharedRows.forEach((r) => { counts[sharedLevel(r.id) || "unassessed"] += r.bodies; });
  S.coded.forEach((o) => { counts[normLevel(o.nolanLevel)]++; });
  const bands = LEVELS.map((l) => ({ label: `${l.label}`, hover: `${fmt(counts[l.id])} bodies sit under a code covering ${l.label.toLowerCase()}`, count: counts[l.id], colour: l.colour }));
  bands.push({ label: "No code found", hover: `${fmt(checkedNone())} bodies: no code found`, count: checkedNone(), colour: "#8E97A6" });
  if (notChecked()) bands.push({ label: "Not checked", hover: `${fmt(notChecked())} bodies not checked`, count: notChecked(), colour: "#E6E9EF" });
  Charts.renderScoreWaffle($("dist-chart"), bands);
  $("dist-hint").textContent = `Each square is one percent of the ${fmt(total)} bodies, coloured by the code that applies to them.`;
}

function renderOwnLevels(lv, n) {
  $("own-levels").replaceChildren(...LEVELS.map((l) => el("div", { class: "lv-row" }, [
    el("span", { class: "lv-name", text: l.label }),
    el("span", { class: "lv-track" }, [el("span", { style: `width:${((lv[l.id] || 0) / (n || 1)) * 100}%;background:${l.colour}` })]),
    el("span", { class: "lv-n", text: `${fmt(lv[l.id] || 0)}` }),
  ])));
}

function renderLadderNote() { const b = $("ladder-note"); if (b) b.replaceChildren(); }
function renderLegend() { $("nolan-legend").replaceChildren(levelKey()); }

/* ---------- table ---------- */
function codeCell(o) {
  const t = codeType(o);
  if (t === "none") return el("span", { class: "muted-cell", text: "No code found" });
  if (t === "unchecked") return el("span", { class: "muted-cell", text: "Not checked" });
  if (t === "own") return el("span", { class: "code-cell" }, [el("span", { class: "code-name", text: (o.coc && o.coc.doc_type) || "Own code" }), el("span", { class: "code-badge own", text: "Own code" })]);
  return el("span", { class: "code-cell" }, [el("span", { class: "code-name", text: `Covered by ${sharedName(o.umbrella_id || o.umbrella)}` }), el("span", { class: "code-badge shared", text: "Shared code" })]);
}
function nolanCell(o) { const lv = bodyLevel(o); return lv ? levelBadge(lv) : el("span", { class: "muted-cell", text: "-" }); }
function renderTable(orgs) {
  const head = $("orgtable-head"), body = $("orgtable-body");
  const cols = ["Organisation", "Their code", "Nolan principles"];
  head.replaceChildren(el("tr", {}, cols.map((h) => el("th", { scope: "col", text: h }))));
  if (!orgs.length) { body.replaceChildren(el("tr", {}, [el("td", { colspan: cols.length, text: "Nothing matches that search." })])); return; }
  body.replaceChildren(...orgs.map((o) => {
    const row = el("tr", { class: o.id === S.selectedId ? "active" : "", tabindex: "0", role: "button", "aria-label": `See details for ${o.name}`,
      onclick: () => selectOrg(o.id, orgs),
      onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectOrg(o.id, orgs); } } });
    row.append(el("td", {}, [el("span", { class: "org-name", text: o.name })]), el("td", {}, [codeCell(o)]), el("td", {}, [nolanCell(o)]));
    return row;
  }));
}

/* ---------- detail ---------- */
function renderDetail(o) {
  const box = $("detail");
  if (!o) { box.replaceChildren(el("p", { class: "d-empty", text: "Pick an organisation to see which code applies to it and whether that code covers the seven Nolan principles." })); return; }
  const parts = [el("h3", { text: o.name }), el("p", { class: "d-sub", text: o.category || "-" })];
  const t = codeType(o);
  const lv = bodyLevel(o);
  if (t === "own") {
    const p = el("p", { class: "d-coc" }, [el("b", { text: `Has its own code: ${(o.coc && o.coc.doc_type) || "Own code"}` })]);
    const href = safeHref(o.coc && o.coc.url);
    if (href) p.append(" ", el("a", { href, target: "_blank", rel: "noopener", text: "read it" }));
    parts.push(p);
  } else if (t === "shared") {
    const uid = o.umbrella_id || o.umbrella;
    const p = el("p", { class: "d-coc" }, [el("b", { text: `Covered by ${sharedName(uid)}.` })]);
    const href = safeHref(S.umbrellas[uid] && S.umbrellas[uid].coc && S.umbrellas[uid].coc.url);
    if (href) p.append(" ", el("a", { href, target: "_blank", rel: "noopener", text: "read the shared code" }));
    parts.push(p);
  } else {
    parts.push(el("div", { class: "d-pending", text: t === "none" ? "No published code of conduct was found for this body, and no shared code applies to it so far." : "This body has not been checked yet." }));
  }
  if (lv) parts.push(el("p", { class: "d-nolan-head" }, ["Nolan principles: ", levelBadge(lv), ` ${lv === "unassessed" ? "This code has not been assessed yet." : `The code covers ${LEVEL[lv].label.toLowerCase()}.`}`]));
  box.replaceChildren(...parts);
}

/* ---------- filters: code type and Nolan level ---------- */
function chipGroup(boxId, items, key) {
  const box = $(boxId); if (!box) return;
  box.replaceChildren(...items.map(([v, label]) => {
    const cb = el("input", { type: "checkbox", value: v });
    const lab = el("label", { class: "fchip" }, [cb, label]);
    cb.addEventListener("change", () => {
      if (cb.checked) box.querySelectorAll("input").forEach((i) => { if (i !== cb) { i.checked = false; i.closest(".fchip").classList.remove("on"); } });
      lab.classList.toggle("on", cb.checked);
      S[key] = cb.checked ? v : null;
      if (key === "typeFilter") S.ownCat = null;
      S.page = 0; refresh();
    });
    return lab;
  }));
}
function fillPrincipleChecks() {
  chipGroup("f-principle", LEVELS.map((l) => [l.id, l.short]), "levelFilter");
  chipGroup("f-type", [["shared", "Shared code"], ["own", "Own code"], ["none", "No code found"], ["unchecked", "Not checked"]], "typeFilter");
}
function syncTypeChips() {
  const box = $("f-type"); if (!box) return;
  box.querySelectorAll("input").forEach((i) => { i.checked = i.value === S.typeFilter; i.closest(".fchip").classList.toggle("on", i.checked); });
}
function syncFilterChips() {}
function markActiveHeatmapCell() {}

async function refresh() {
  try {
    const cats = [...new Set([...checkedVals("f-cat"), ...(S.ownCat ? [S.ownCat] : [])])];
    const res = await DataSource.query({ search: $("search").value, category: cats, page: 0, pageSize: Number.MAX_SAFE_INTEGER });
    let all = res.orgs.filter((o) => !o.is_umbrella);
    if (S.typeFilter) all = all.filter((o) => codeType(o) === S.typeFilter);
    if (S.levelFilter) all = all.filter((o) => bodyLevel(o) === S.levelFilter);
    const total = all.length;
    const pageOrgs = all.slice(S.page * PAGE_SIZE, (S.page + 1) * PAGE_SIZE);
    if (S.selectedId && !all.some((o) => o.id === S.selectedId)) S.selectedId = null;
    renderTable(pageOrgs);
    renderPager(total, S.page < Math.ceil(total / PAGE_SIZE) - 1);
    renderDetail(S.selectedId ? all.find((o) => o.id === S.selectedId) : null);
  } catch (err) {
    $("orgtable-body").replaceChildren(el("tr", {}, [el("td", { colspan: 3, class: "load-error", text: `Could not load the organisations (${err.message}).` })]));
  }
}
