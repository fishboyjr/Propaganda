/*
 * Game logic: technique names, practice-set drills, BOLD / CAUTIOUS scoring, and
 * building 9-example tournament-style rounds from AGLOA material.
 */
(function () {
  var SECTIONS = window.SECTIONS, SETS = window.SETS, GUIDE = window.GUIDE;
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
      ITEMS.push({ id: s.id + ":" + i, sec: s.sec, set: s.id, src: "Practice " + s.title.replace("Practice ", ""), text: it[0], ans: it[1], why: it[2] });
    });
  });
  Object.keys(GUIDE).forEach(function (sec) {
    GUIDE[sec].forEach(function (it, i) {
      ITEMS.push({ id: "G" + sec + ":" + i, sec: sec, set: "G" + sec, src: "From the Definitive Guide", guide: true, text: it[0], ans: it[1], why: it[2] });
    });
  });
  var byId = {}; ITEMS.forEach(function (it) { byId[it.id] = it; });

  function itemsOf(opts) {
    return ITEMS.filter(function (it) {
      if (opts.sec && it.sec !== opts.sec) return false;
      if (opts.set && it.set !== opts.set) return false;
      if (opts.tech != null && it.ans !== opts.tech) return false;
      return true;
    });
  }
  function missedItems(sec) {
    var facts = Store.allFacts();
    return ITEMS.filter(function (it) { return (!sec || it.sec === sec) && Store.isMiss(facts[it.id]); });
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
    var zeros = pool.filter(function (it) { return it.ans === 0; });
    var nz = Math.random() < 0.5 ? 1 : 2;
    var out = zeros.slice(0, nz), used = {}, uses = {};
    out.forEach(function (it) { used[it.id] = 1; });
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
    SECTIONS: SECTIONS, SETS: SETS, bySec: bySec, setById: setById, byId: byId,
    shuffle: shuffle, tech: tech, label: label, items: ITEMS, itemsOf: itemsOf, missedItems: missedItems,
    points: points, buildRound: buildRound
  };
})();
