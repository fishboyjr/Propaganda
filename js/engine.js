/*
 * Game logic: technique names, practice-set drills, BOLD / CAUTIOUS scoring, and
 * building 9-example tournament-style rounds from AGLOA material.
 */
(function () {
  var SECTIONS = window.SECTIONS, SETS = window.SETS, GUIDE = window.GUIDE;
  /* Levels of play (AGLOA rules PT11, PT16). "js" adds the Junior/Senior-only material. */
  var LEVELS = {
    em: { id: "em", name: "Elementary & Middle", short: "Elem. & Middle" },
    js: { id: "js", name: "Junior & Senior", short: "Jr. & Sr." }
  };
  function level() { var l = Store.settings().level; return LEVELS[l] ? l : "em"; }
  var bySec = {}; SECTIONS.forEach(function (s) { bySec[s.id] = s; });
  var setById = {}; SETS.forEach(function (s) { setById[s.id] = s; });

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* Technique n of a section. 0 is "No Technique". */
  function tech(sec, n) {
    if (n === 0) return { n: 0, name: "No Technique", tile: "No Technique", short: "None of the techniques in this section is being used.", long: "", ex: "" };
    return bySec[sec].techs[n - 1];
  }
  function label(sec, n) { return (n === 0 ? "0 " : n + " ") + tech(sec, n).name; }

  /* ---------- every example, with a stable id for saving progress ---------- */
  var ITEMS = [];
  SETS.forEach(function (s) {
    s.items.forEach(function (it, i) {
      var js = s.level === "js";
      ITEMS.push({ id: s.id + ":" + i, sec: s.sec, set: s.id, js: js, forms: js && s.id === "EJ",
        src: (js ? "Junior/Senior · " : "") + (s.id === "EJ" ? "Forms of Reasoning" : "Practice " + s.title.replace("Practice ", "")), text: it[0], ans: it[1], why: it[2] });
    });
  });
  Object.keys(GUIDE).forEach(function (sec) {
    GUIDE[sec].forEach(function (it, i) {
      ITEMS.push({ id: "G" + sec + ":" + i, sec: sec, set: "G" + sec, js: !!it[3], src: (it[3] ? "Junior/Senior · " : "") + "From the Definitive Guide", guide: true, text: it[0], ans: it[1], why: it[2] });
    });
  });
  var byId = {}; ITEMS.forEach(function (it) { byId[it.id] = it; });

  /* Examples for the current level (Junior/Senior-only ones only at that level). */
  function itemsOf(opts) {
    var lv = level();
    return ITEMS.filter(function (it) {
      if (it.js && lv !== "js") return false;
      if (opts.sec && it.sec !== opts.sec) return false;
      if (opts.set && it.set !== opts.set) return false;
      if (opts.tech != null && it.ans !== opts.tech) return false;
      return true;
    });
  }
  function missedItems(sec) {
    var facts = Store.allFacts();
    return itemsOf({ sec: sec }).filter(function (it) { return Store.isMiss(facts[it.id]); });
  }

  /* ---------- scoring (rule PT9) ----------
     conf: "bold", "cautious" or null (neither circled). pick: technique number, or null if no answer in time. */
  function points(pick, conf, ans) {
    if (pick == null) return -2;                 // no answer within the time limit (rule PT7)
    var ok = pick === ans;
    if (conf === "bold") return ok ? 4 : -2;
    if (conf === "cautious") return ok ? 2 : 0;
    return ok ? 2 : -2;
  }

  /* ---------- tournament-style rounds ----------
     Nine examples from one section (rule PT4), mixing practice-set and Guide examples,
     with one or two "No Technique" examples, and no technique used more than twice. */
  function buildRound(sec, count) {
    count = count || 9;
    var pool = shuffle(itemsOf({ sec: sec }));
    // Junior/Senior Section E: one or two examples use forms of reasoning (Guide, Section E).
    var forms = pool.filter(function (it) { return it.forms; });
    pool = pool.filter(function (it) { return !it.forms; });
    var out = forms.slice(0, forms.length ? (Math.random() < 0.5 ? 1 : 2) : 0), used = {}, uses = {};
    out.forEach(function (it) { used[it.id] = 1; uses[it.ans] = (uses[it.ans] || 0) + 1; });
    var zeros = pool.filter(function (it) { return it.ans === 0; });
    var nz = (Math.random() < 0.5 ? 1 : 2) - (uses[0] || 0);
    zeros.slice(0, Math.max(0, nz)).forEach(function (it) { used[it.id] = 1; out.push(it); });
    // First pass: one of each technique, as far as it goes; then fill, at most two per technique.
    [1, 2].forEach(function (cap) {
      pool.forEach(function (it) {
        if (out.length >= count || used[it.id] || it.ans === 0) return;
        if ((uses[it.ans] || 0) >= cap) return;
        if (cap === 1 && Math.random() < 0.15) return;   // keep rounds from always covering every technique
        used[it.id] = 1; uses[it.ans] = (uses[it.ans] || 0) + 1; out.push(it);
      });
    });
    return shuffle(out).slice(0, count);
  }

  window.Engine = {
    SECTIONS: SECTIONS, SETS: SETS, LEVELS: LEVELS, level: level, FORMS: window.FORMS, bySec: bySec, setById: setById, byId: byId,
    shuffle: shuffle, tech: tech, label: label, items: ITEMS, itemsOf: itemsOf, missedItems: missedItems,
    points: points, buildRound: buildRound
  };
})();
