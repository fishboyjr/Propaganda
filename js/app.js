(function () {
  var E = window.Engine;
  var app = document.getElementById("app");
  var timerHandle = null;

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function section() { var s = Store.settings().section; return E.bySec[s] ? s : "A"; }
  var SHORT = { A: "Self-Deception", C: "Irrelevance", D: "Exploitation", E: "Form" };
  function stopTimer() { if (timerHandle) { clearInterval(timerHandle); timerHandle = null; } }
  function render(html, keepScroll) {
    stopTimer();
    Array.prototype.forEach.call(document.querySelectorAll(".confetti"), function (c) { c.remove(); });
    app.innerHTML = '<div class="wrap">' + html + "</div>";
    if (!keepScroll) window.scrollTo(0, 0);
  }
  function on(sel, ev, fn) { Array.prototype.forEach.call(app.querySelectorAll(sel), function (el) { el.addEventListener(ev, fn); }); }
  function bestFor(sec) { var lv = E.level(); return Store.rounds().filter(function (x) { return x.sec === sec && (x.level || "em") === lv; }).reduce(function (m, x) { return Math.max(m, x.score); }, null); }
  function signed(n) { return (n > 0 ? "+" : n < 0 ? "&minus;" : "") + Math.abs(n); }
  function canSpeak() { return Store.settings().speak && Speak.supported(); }

  /* Iris the Owl, the detective */
  var IRIS = {
    hello: ["Ready, detective?", "Let's spot some tricks!", "Listen closely. Every word is a clue!", "I believe in you!", "Hoo's ready to play?"],
    bold: ["BOLD and right! Hoo-ray!", "Four points! Sharp eyes!", "Case closed!", "You were sure, and you were right!"],
    right: ["Nice sleuthing!", "You cracked it!", "Great detective work!", "Correct! Hoo-hoo!"],
    cautious: ["Right! Next time, if you're sure, go BOLD.", "Correct! Cautious kept it safe."],
    wrong: ["So close! Now you know this trick.", "Good try! Every case teaches us something.", "Shake it off, detective!"],
    safe: ["Cautious kept you safe: no points lost!"],
    late: ["Time's up! Next time, take a guess."]
  };
  /* mood: "happy" (default), "cheer" (right answer) or "oops" (miss). Drawings live in index.html. */
  function iris(text, mood) {
    return '<div class="iris"><svg class="bird ' + (mood || "happy") + '" aria-hidden="true" focusable="false"><use href="#iris-' + (mood || "happy") + '"/></svg>' +
      '<span class="say"><span class="sr-only">Iris says: </span>' + text + "</span></div>";
  }

  /* Ranks for a 9-example round (best possible 36) */
  var RANKS = [["Rookie", 0, "🔎"], ["Spotter", 10, "👀"], ["Sleuth", 18, "🧩"], ["Detective", 26, "🕵️"], ["Master Detective", 32, "🏅"]];
  function rankIndex(score) { var k = 0; RANKS.forEach(function (r, i) { if (score >= r[1]) k = i; }); return k; }

  function confetti(n) {
    var colors = ["#5b2a86", "#ff7a1a", "#ffc93c", "#ffffff", "#2a9d8f", "#b98cff"];
    var box = document.createElement("div"); box.className = "confetti"; box.setAttribute("aria-hidden", "true");
    for (var i = 0; i < (n || 60); i++) {
      var c = document.createElement("i");
      c.style.left = Math.random() * 100 + "vw";
      c.style.background = pick(colors);
      c.style.animationDuration = 1.4 + Math.random() * 1.4 + "s";
      c.style.animationDelay = Math.random() * 0.4 + "s";
      c.style.setProperty("--spin", (Math.random() * 720 - 360) + "deg");
      box.appendChild(c);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 3500);
  }
  function shake(sel) { var el = app.querySelector(sel); if (el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); } }

  /* ---------- "Quit for now?" ----------
     While a round or drill is in progress, leaving (a link, the back button, refresh or
     closing the tab) asks first. The question is shown inside the page, so any running
     timer keeps going and nothing is lost unless the player chooses Quit. */
  var task = null, ignoreHash = false;
  function startTask(opts) { task = { hash: location.hash || "#/", ask: opts.ask, label: opts.label || "round" }; }
  function endTask() { task = null; }
  function taskNeedsAsk() { return task && (typeof task.ask === "function" ? task.ask() : task.ask); }
  function askQuit(target) {
    if (document.getElementById("quitBox")) return;
    var box = document.createElement("div");
    box.id = "quitBox"; box.className = "modal-back";
    box.innerHTML = '<div class="modal card" role="alertdialog" aria-modal="true" aria-labelledby="quitTitle">' +
      '<h2 id="quitTitle">Quit for now?</h2>' + iris("If you quit, this " + task.label + " ends and you'll start over next time.", "oops") +
      '<div class="row"><button class="btn" id="keepGoing">Keep playing</button><button class="btn secondary" id="quitNow">Quit</button></div></div>';
    document.body.appendChild(box);
    function close() { box.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    box.querySelector("#keepGoing").addEventListener("click", close);
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    box.querySelector("#quitNow").addEventListener("click", function () {
      close(); endTask(); Speak.stop();
      if (location.hash === target || (target === "#/" && !location.hash)) route(); else location.hash = target;
    });
    box.querySelector("#keepGoing").focus();
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || !taskNeedsAsk() || a.closest("#quitBox")) return;
    e.preventDefault();
    askQuit(a.getAttribute("href"));
  }, true);
  window.addEventListener("beforeunload", function (e) {
    if (taskNeedsAsk()) { e.preventDefault(); e.returnValue = ""; }   // browser asks "Leave site?" on refresh/close
  });

  /* ---------- section picker ---------- */
  function sectionPicker() {
    var cur = section();
    return '<div class="seg" role="group" aria-label="Section">' +
      E.SECTIONS.map(function (S) {
        return '<button type="button" data-sec="' + S.id + '" aria-pressed="' + (S.id === cur) + '" aria-label="Section ' + S.id + ": " + esc(S.name) + '">' + S.id +
          "<small>" + SHORT[S.id] + "</small></button>";
      }).join("") + "</div>";
  }
  function bindSectionPicker(rerender) {
    on("[data-sec]", "click", function (e) { Sound.tap(); Store.set("section", e.currentTarget.getAttribute("data-sec")); rerender(); });
  }

  /* Answer tiles 0..N for a section. */
  function tiles(sec, opts) {
    opts = opts || {};
    var S = E.bySec[sec], list = [E.tech(sec, 0)].concat(S.techs);
    return '<div class="grid" id="tiles" role="group" aria-label="Choose a technique">' + list.map(function (t) {
      var cls = "tile" + (t.n === 0 ? " zero" : "");
      if (opts.right != null && opts.right === t.n) cls += " right";
      else if (opts.wrong != null && opts.wrong === t.n) cls += " wrong";
      else if (opts.dimOthers) cls += " dim";
      if (opts.wait) cls += " wait";
      return '<button type="button" class="' + cls + '" data-n="' + t.n + '" aria-pressed="' + (opts.selected === t.n) + '"' + (opts.disabled ? " disabled" : "") +
        ' aria-label="' + t.n + ": " + esc(t.name) + '"><span class="num">' + t.n + '</span><span class="nm">' + esc(t.tile) + "</span></button>";
    }).join("") + "</div>";
  }

  function progress(items) {
    var facts = Store.allFacts(), known = 0;
    items.forEach(function (it) { var f = facts[it.id]; if (f && f.last === 1) known++; });
    return { total: items.length, known: known };
  }

  /* Read an example aloud (if turned on) and show who is reading. */
  function listenBar(id) {
    if (!Speak.supported() || !Store.settings().speak) return "";
    return '<div class="listen"><span class="status" id="' + id + '" role="status"></span></div>';
  }

  /* ---------- Home ---------- */
  function home() {
    var sec = section(), S = E.bySec[sec], missed = E.missedItems(sec).length, best = bestFor(sec);
    render(
      '<div class="hello"><h1>Hi, detective!</h1>' +
        '<p class="muted" style="margin:0">Propaganda &middot; 2026-27 sections <b>A, C, D and E</b></p>' +
        '<p class="small" style="margin:4px 0 0">Level: <a href="#/settings">' + E.LEVELS[E.level()].name + "</a></p></div>" +
      iris(pick(IRIS.hello)) +
      (best != null ? '<p><span class="chip">🔥 Best round in Section ' + sec + ": " + best + "</span></p>" : "") +
      sectionPicker() +
      '<p class="small muted" style="margin:6px 0 0">Section ' + sec + ": <b>" + esc(S.name) + "</b>. Each tournament round uses one section.</p>" +
      '<div class="menu">' +
        '<a class="mi main" href="#/round"><span class="ic">🏆</span><span><strong>Tournament Round</strong><span class="d">9 examples &middot; BOLD or Cautious</span></span></a>' +
        '<a class="mi orange" href="#/drills"><span class="ic">📚</span><span><strong>Practice Sets</strong><span class="d">AGLOA examples with explanations</span></span></a>' +
        '<a class="mi gold" href="#/drill/mix"><span class="ic">🎲</span><span><strong>Quick Mix</strong><span class="d">10 random examples</span></span></a>' +
        '<a class="mi" href="#/review"><span class="ic">🔁</span><span><strong>Review My Misses</strong><span class="d">' + (missed ? missed + " to practice in Section " + sec : "Nothing missed yet. Nice!") + "</span></span></a>" +
        '<a class="mi orange" href="#/study"><span class="ic">🔍</span><span><strong>Study the Techniques</strong><span class="d">What each trick means, with examples</span></span></a>' +
      "</div>"
    );
    bindSectionPicker(home);
  }

  /* ---------- Practice sets ---------- */
  function setsOf(sec) { var lv = E.level(); return E.SETS.filter(function (s) { return s.sec === sec && (s.level !== "js" || lv === "js"); }); }
  function drillsMenu() {
    var sec = section();
    function row(href, id, title, sub, items) {
      var pr = progress(items), pct = pr.total ? Math.round(100 * pr.known / pr.total) : 0;
      return '<a href="' + href + '"><span><span class="id">' + id + "</span>" + esc(title) + '<br><span class="small muted">' + sub + " &middot; " + pr.known + " / " + pr.total + " known</span></span>" +
        '<span class="meter" aria-hidden="true"><i style="width:' + pct + '%"></i></span></a>';
    }
    render(
      '<h1>Practice Sets</h1>' + sectionPicker() + '<div style="height:14px"></div>' +
      '<div class="sheetlist">' +
        setsOf(sec).map(function (s) {
          var its = E.itemsOf({ set: s.id });
          return row("#/drill/" + s.id, s.level === "js" ? "J/S" : s.id, s.title, its.length + " examples", its);
        }).join("") +
        row("#/drill/G" + sec, "📖", "Definitive Guide examples", E.itemsOf({ set: "G" + sec }).length + " examples", E.itemsOf({ set: "G" + sec })) +
      "</div>" +
      '<h2 style="margin-top:20px">Practice one technique</h2><div class="tlist">' +
        [E.tech(sec, 0)].concat(E.bySec[sec].techs).map(function (t) {
          var n = E.itemsOf({ sec: sec, tech: t.n }).length;
          return '<a href="#/drill/t-' + sec + "-" + t.n + '"><b>' + t.n + "</b><span>" + esc(t.name) + "<small>" + n + " examples</small></span></a>";
        }).join("") + "</div>" +
      '<p class="small muted" style="margin-top:14px">"Known" means you got it right the last time.</p>'
    );
    bindSectionPicker(drillsMenu);
  }

  /* which: a set id ("A1"), "GA" (Guide examples), "mix", "t-A-3" (one technique), "review" or "review-A-3" */
  function drill(which) {
    var sec = section(), items, title, isReview = which.indexOf("review") === 0, m;
    if (which === "mix") { items = E.shuffle(E.itemsOf({ sec: sec })).slice(0, 10); title = "Quick Mix: Section " + sec; }
    else if (which === "review") { items = E.shuffle(E.missedItems(sec)); title = "My Misses: Section " + sec; }
    else if ((m = /^review-([A-F])-(\d+)$/.exec(which))) {
      if (!E.bySec[m[1]] || +m[2] > E.bySec[m[1]].techs.length) return notFound();
      sec = m[1]; items = E.shuffle(E.missedItems(sec).filter(function (it) { return it.ans === +m[2]; }));
      title = "Misses: " + E.tech(sec, +m[2]).name;
    } else if ((m = /^t-([A-F])-(\d+)$/.exec(which))) {
      if (!E.bySec[m[1]] || +m[2] > E.bySec[m[1]].techs.length) return notFound();
      sec = m[1]; items = E.shuffle(E.itemsOf({ sec: sec, tech: +m[2] })).slice(0, 12);
      title = m[2] + ": " + E.tech(sec, +m[2]).name;
    } else if ((m = /^G([A-F])$/.exec(which))) {
      if (!E.bySec[m[1]]) return notFound();
      sec = m[1]; items = E.shuffle(E.itemsOf({ set: which })).slice(0, 15); title = "Section " + sec + ": Guide examples";
    } else {
      var s = E.setById[which];
      if (!s) return notFound();
      sec = s.sec; items = E.shuffle(E.itemsOf({ set: s.id })).slice(0, 20); title = "Section " + sec + ": " + s.title;
    }
    if (!items.length) {
      render('<h1>' + esc(title) + "</h1>" + iris(isReview ? "No misses here. Nice work!" : "Nothing here yet. Pick another one!", isReview ? "cheer" : "oops") +
        '<p style="margin-top:14px"><a class="btn" href="' + (isReview ? "#/review" : "#/") + '">' + (isReview ? "Back to my misses" : "Home") + "</a></p>");
      return;
    }
    var st = { i: 0, right: 0, selected: null, checked: false };
    startTask({ ask: function () { return st.i > 0 || st.checked || st.selected != null; }, label: "practice" });

    function show(fresh) {
      var it = items[st.i];
      var head = '<div class="qhead"><h2>' + esc(title) + '</h2><span class="score">' + (st.i + 1) + " / " + items.length + "</span></div>";
      var body = '<div class="card"><div class="exnum"><span>Example ' + (st.i + 1) + '</span><span class="src">' + esc(it.src) + "</span></div>" +
        '<p class="example">' + esc(it.text) + "</p>" +
        (Speak.supported() ? '<div class="listen"><button class="btn secondary small" id="readIt" type="button">🔊 Read it to me</button><span class="status" id="say" role="status"></span></div>' : "") +
        "</div>";
      if (!st.checked) {
        body += '<p class="prompt">Which technique is it? Pick <b>0</b> if none of them fits.</p>' + tiles(sec, { selected: st.selected }) +
          '<div class="sticky-actions"><button class="btn" id="check"' + (st.selected != null ? "" : " disabled") + ">Check ✓</button></div>";
      } else {
        var ok = st.selected === it.ans;
        body += '<div class="feedback plain ' + (ok ? "ok" : "no") + '"><div class="head">' + (ok ? "Correct! ✓" : "Not quite.") + "</div>" +
          '<span class="ans">The answer is <b>' + esc(E.label(sec, it.ans)) + "</b>." + (ok ? "" : " You picked " + esc(E.label(sec, st.selected)) + ".") + "</span>" +
          (it.why ? '<span class="note">' + esc(it.why) + "</span>" : "") + "</div>" +
          tiles(sec, { right: it.ans, wrong: ok ? null : st.selected, disabled: true, dimOthers: true }) +
          iris(pick(ok ? IRIS.right : IRIS.wrong), ok ? "cheer" : "oops") +
          '<div class="sticky-actions"><button class="btn" id="next">' + (st.i + 1 < items.length ? "Next &rarr;" : "Finish") + "</button></div>";
      }
      render(head + body, !fresh);
      on(".tile", "click", function (e) {
        Sound.tap();
        var n = +e.currentTarget.getAttribute("data-n");
        st.selected = st.selected === n ? null : n;
        show();
      });
      on("#readIt", "click", function () { readOnce(it.text); });
      on("#check", "click", function () {
        var ok = st.selected === it.ans;
        Store.record(it.id, ok); if (ok) st.right++;
        st.checked = true; show();
        if (ok) Sound.correct(4); else { Sound.wrong(); shake("#tiles"); }
      });
      on("#next", "click", function () {
        Speak.stop();
        st.i++; st.selected = null; st.checked = false;
        if (st.i < items.length) { show(true); if (canSpeak()) readOnce(items[st.i].text); } else done();
      });
    }
    function readOnce(text) {
      Speak.read(text, 1, function () { var s = app.querySelector("#say"); if (s) s.innerHTML = '<span class="wave">🔊</span> Reading&hellip;'; },
        function () { var s = app.querySelector("#say"); if (s) s.textContent = ""; });
    }
    function done() {
      endTask();
      var perfect = st.right === items.length;
      render('<h1>' + esc(title) + '</h1><div class="card scorecard"><div class="big">' + st.right + '</div><div class="of">out of ' + items.length + " correct</div></div>" +
        iris(perfect ? "Perfect! You're a <b>master detective</b>!" : st.right >= items.length * .7 ? "Great job, detective!" : "Keep practicing. You're getting sharper!", st.right >= items.length * .7 ? "cheer" : "happy") +
        '<div class="row"><button class="btn" id="again">' + (isReview ? "Practice misses again" : "Try again") + "</button>" +
        (isReview ? '<a class="btn secondary" href="#/review">My misses</a>' : '<a class="btn secondary" href="#/drills">All practice sets</a>') +
        '<a class="btn ghost" href="#/">Home</a></div>');
      on("#again", "click", function () { drill(which); });
      Sound.fanfare(perfect);
      if (perfect) confetti(70);
    }
    show(true);
    if (canSpeak()) readOnce(items[0].text);
  }

  /* ---------- Review my misses ---------- */
  function reviewMenu() {
    var sec = section(), all = E.missedItems(sec), counts = {};
    all.forEach(function (it) { counts[it.ans] = (counts[it.ans] || 0) + 1; });
    var nums = Object.keys(counts).map(Number).sort(function (a, b) { return a - b; });
    render(
      '<h1>Review My Misses</h1>' + sectionPicker() + '<div style="height:14px"></div>' +
      (all.length
        ? '<a class="btn block" href="#/review/all" style="margin-bottom:16px">Review all misses in Section ' + sec + " (" + all.length + ")</a>" +
          '<p class="prompt">Or practice one technique:</p><div class="tlist">' + nums.map(function (n) {
            return '<a href="#/review/' + sec + "-" + n + '"><b>' + n + "</b><span>" + esc(E.tech(sec, n).name) + "<small>" + counts[n] + " to practice</small></span></a>";
          }).join("") + "</div>" +
          '<p class="small muted" style="margin-top:14px">An example leaves this list once your latest answer is right and you have gotten it right at least as many times as you have missed it.</p>'
        : iris("No misses in Section " + sec + ". Try a practice set or a tournament round!", "cheer") + '<a class="btn" href="#/drills">Practice sets</a>')
    );
    bindSectionPicker(reviewMenu);
  }

  /* ---------- Tournament round ---------- */
  function roundIntro() {
    var s = Store.settings(), sec = section(), best = bestFor(sec);
    render(
      '<h1>Tournament Round</h1>' + sectionPicker() +
      '<div class="card" style="margin-top:14px"><span class="tape"></span>' +
        '<p>You get <b>9 examples</b> from Section ' + sec + " (" + esc(E.bySec[sec].name) + "). Each one is read twice. Then you have <b>30 seconds</b> to pick the technique, or <b>0</b> for No Technique.</p>" +
        '<p style="margin:0">Then choose how sure you are:</p>' +
        '<ul style="margin:4px 0 0;padding-left:20px"><li><b style="color:var(--accent-2-text)">BOLD</b>: +4 if right, &minus;2 if wrong.</li>' +
        '<li><b style="color:var(--right-text)">Cautious</b>: +2 if right, 0 if wrong.</li>' +
        "<li>Skip both: +2 if right, &minus;2 if wrong.</li><li>No answer in time: &minus;2.</li></ul></div>" +
      iris(best != null ? "Your best in Section " + sec + " is <b>" + best + "</b>. Can you beat it?" : "Go BOLD when you're sure. Go Cautious when you're not!") +
      '<p class="small muted">Read it to me: <b>' + (canSpeak() ? "on" : "off") + "</b> &middot; Timer: <b>" + (s.timer ? "on" : "off") + "</b> &middot; Sound: <b>" + (s.sound ? "on" : "off") + '</b> &middot; <a href="#/settings">change in Settings</a></p>' +
      '<button class="btn block" id="start">Start round &rarr;</button>'
    );
    bindSectionPicker(roundIntro);
    on("#start", "click", function () { Sound.flip(); playRound(); });
  }

  function playRound() {
    var sec = section(), s = Store.settings();
    var qs = E.buildRound(sec, 9);
    if (!qs.length) return render("<p>Could not build a round.</p>");
    var prevBest = bestFor(sec), speak = canSpeak();
    // phase: "reading" (example is being read; answers wait), "answer", "done" (answer shown)
    var st = { qi: 0, phase: "reading", part: 1, pick: null, conf: null, total: 0, log: [], left: 30, fresh: true };
    startTask({ ask: true, label: "round" });

    function dots() {
      return '<div class="dots" aria-hidden="true">' + qs.map(function (q, i) {
        var cls = i < st.log.length ? (st.log[i].pts > 0 ? "ok" : "miss") : i === st.qi ? "now" : "";
        return '<i class="' + cls + '"></i>';
      }).join("") + "</div>";
    }
    function show() {
      var q = qs[st.qi];
      var head = '<div class="qhead"><h2>Example ' + (st.qi + 1) + " of " + qs.length + '</h2><span class="score">⭐ ' + signed(st.total) + " pts</span></div>" + dots();
      var card = '<div class="card"><div class="exnum"><span class="stamp" style="margin:0">SECTION ' + sec + "</span>" + (st.phase === "done" ? '<span class="src">' + esc(q.src) + "</span>" : "") + "</div>" +
        '<p class="example' + (st.fresh ? " now" : "") + '">' + esc(q.text) + "</p>";
      var body;
      if (st.phase === "reading") {
        card += '<div class="listen"><span class="status" role="status"><span class="wave">🔊</span> Reading ' + (st.part === 1 ? "once&hellip;" : "a second time&hellip;") + "</span>" +
          '<button class="btn secondary small" id="skip" type="button">Skip &rarr;</button></div></div>';
        body = card + '<p class="prompt">Listen first! You can answer after the second reading.</p>' + tiles(sec, { disabled: true, wait: true });
      } else if (st.phase === "answer") {
        if (speak) card += '<div class="listen"><button class="btn secondary small" id="again" type="button">🔊 Read it again</button><span class="status" id="say" role="status"></span></div>';
        card += "</div>";
        var timer = s.timer ? '<div class="timerrow" aria-hidden="true"><div class="timer' + (st.left <= 10 ? " warn" : "") + '"><i id="bar" style="width:' + (st.left / 30 * 100) + '%"></i></div>' +
          '<span class="secs' + (st.left <= 10 ? " warn" : "") + '" id="secs">' + st.left + "s</span></div>" : "";
        var t = st.pick != null ? E.tech(sec, st.pick) : null;
        body = card + timer + '<div class="prompt">' + (st.pick == null ? "Pick the technique. Pick <b>0</b> if none of them fits."
            : "You picked <b>" + st.pick + " " + esc(t.name) + "</b>. " + (st.conf ? "Ready? Lock it in!" : "How sure are you?")) + "</div>" +
          tiles(sec, { selected: st.pick }) +
          '<div class="wager" role="group" aria-label="How sure are you?">' +
            '<button type="button" class="wg bold" data-conf="bold" aria-pressed="' + (st.conf === "bold") + '"><b>BOLD</b><small>+4 or &minus;2</small></button>' +
            '<button type="button" class="wg cautious" data-conf="cautious" aria-pressed="' + (st.conf === "cautious") + '"><b>Cautious</b><small>+2 or 0</small></button></div>' +
          '<div class="sticky-actions"><button class="btn" id="lock"' + (st.pick != null && st.conf ? "" : " disabled") + ">" +
            (st.pick != null ? "Lock in #" + st.pick + " ✓" : "Lock in ✓") + "</button></div>";
      } else {
        var x = st.log[st.log.length - 1], ok = x.pick === q.ans;
        var stamp = x.pts > 0 ? '<div class="bigstamp">' + signed(x.pts) + "<small>" + (ok ? "CORRECT" : "") + "</small></div>"
          : '<div class="bigstamp no">' + (x.pts === 0 ? "0" : signed(x.pts)) + "<small>" + (x.pick == null ? "TIME'S UP" : "NOT THIS TIME") + "</small></div>";
        var headline = x.pick == null ? "No answer in time: &minus;2"
          : ok ? (x.conf === "bold" ? "BOLD and right! +4" : x.conf === "cautious" ? "Cautious and right: +2" : "Right: +2 (no BOLD or Cautious)")
          : (x.conf === "bold" ? "BOLD but wrong: &minus;2" : x.conf === "cautious" ? "Cautious and wrong: 0" : "Wrong: &minus;2 (no BOLD or Cautious)");
        var feedback = '<div class="feedback plain ' + (ok ? "ok" : "no") + '"><div class="head">' + headline + "</div>" +
          '<span class="ans">The answer is <b>' + esc(E.label(sec, q.ans)) + "</b>." + (x.pick != null && !ok ? " You picked " + esc(E.label(sec, x.pick)) + "." : "") + "</span>" +
          (q.why ? '<span class="note">' + esc(q.why) + "</span>" : "") + "</div>";
        var say = ok ? (x.conf === "bold" ? IRIS.bold : x.conf === "cautious" ? IRIS.cautious : IRIS.right)
          : x.pick == null ? IRIS.late : x.conf === "cautious" ? IRIS.safe : IRIS.wrong;
        body = card + stamp + "</div>" + feedback + iris(pick(say), ok ? "cheer" : "oops") +
          tiles(sec, { right: q.ans, wrong: x.pick != null && !ok ? x.pick : null, disabled: true, dimOthers: true }) +
          '<div class="sticky-actions"><button class="btn" id="nextq">' + (st.qi + 1 < qs.length ? "Next example &rarr;" : "See my score!") + "</button></div>";
      }
      render(head + body, !st.fresh && st.phase === "answer");
      st.fresh = false;
      if (st.phase === "answer" && s.timer) startTimer();
      on(".tile", "click", function (e) {
        if (st.phase !== "answer") return;
        Sound.tap();
        var n = +e.currentTarget.getAttribute("data-n");
        st.pick = st.pick === n ? null : n;
        show();
      });
      on("[data-conf]", "click", function (e) {
        Sound.tap();
        var c = e.currentTarget.getAttribute("data-conf");
        st.conf = st.conf === c ? null : c;
        show();
      });
      on("#lock", "click", function () { finish(); });
      on("#skip", "click", function () { Speak.stop(); startAnswer(); });
      on("#again", "click", function () {
        Speak.read(q.text, 1, function () { var el = app.querySelector("#say"); if (el) el.innerHTML = '<span class="wave">🔊</span> Reading&hellip;'; },
          function () { var el = app.querySelector("#say"); if (el) el.textContent = ""; });
      });
      on("#nextq", "click", nextExample);
    }
    function startReading() {
      st.phase = "reading"; st.part = 1; show();
      if (!speak) return startAnswer();
      var q = qs[st.qi];
      Speak.read(q.text, 2, function (k) {
        st.part = k;
        var el = app.querySelector(".listen .status");
        if (el && st.phase === "reading") el.innerHTML = '<span class="wave">🔊</span> Reading ' + (k === 1 ? "once&hellip;" : "a second time&hellip;");
      }, function () { if (st.phase === "reading" && qs[st.qi] === q) startAnswer(); });
    }
    function startAnswer() { st.phase = "answer"; st.left = 30; show(); }
    /* The 30-second timer keeps its time when the screen redraws (e.g. changing a pick). */
    function startTimer() {
      timerHandle = setInterval(function () {
        st.left--;
        var bar = document.getElementById("bar"), secs = document.getElementById("secs");
        if (bar) bar.style.width = Math.max(0, st.left / 30 * 100) + "%";
        if (secs) secs.textContent = Math.max(0, st.left) + "s";
        if (st.left === 10) {         // ten-second warning, like the reader gives
          Sound.tap();
          if (bar) bar.parentNode.classList.add("warn");
          if (secs) secs.classList.add("warn");
        }
        if (st.left <= 0) { stopTimer(); finish(true); }
      }, 1000);
    }
    /* Score this example. When time runs out, a picked technique still counts (without BOLD/Cautious unless chosen). */
    function finish() {
      stopTimer(); Speak.stop();
      var q = qs[st.qi], conf = st.pick != null ? st.conf : null;
      var pts = E.points(st.pick, conf, q.ans), ok = st.pick === q.ans;
      st.total += pts;
      st.log.push({ q: q, pick: st.pick, conf: conf, pts: pts });
      Store.record(q.id, ok);
      st.phase = "done"; show();
      if (ok) { Sound.correct(pts >= 4 ? 6 : 4); confetti(pts >= 4 ? 80 : 45); }
      else { Sound.wrong(); shake("#tiles"); }
    }
    function nextExample() {
      st.qi++; st.pick = null; st.conf = null; st.left = 30; st.fresh = true;
      if (st.qi < qs.length) { Sound.flip(); startReading(); } else results();
    }
    function results() {
      endTask();
      var max = qs.length * 4;
      var by = { bold: 0, cautious: 0, plain: 0, wrong: 0, late: 0 };
      st.log.forEach(function (x) {
        if (x.pick == null) by.late++;
        else if (x.pick !== x.q.ans) by.wrong++;
        else by[x.conf || "plain"]++;
      });
      Store.addRound({ t: Date.now(), sec: sec, level: E.level(), score: st.total, max: max, by: by });
      var record = prevBest != null && st.total > prevBest;
      var k = rankIndex(st.total), next = RANKS[k + 1];
      var missed = st.log.filter(function (x) { return x.pick !== x.q.ans; });
      // "What if?": the same answers, but BOLD on every right one.
      var ifBold = st.log.reduce(function (sum, x) { return sum + (x.pick === x.q.ans ? 4 : x.pts); }, 0);
      var msg = next ? "<b>" + (next[1] - st.total) + " more point" + (next[1] - st.total === 1 ? "" : "s") + "</b> to " + next[0] + "!" : "You're a <b>Master Detective</b>! Case closed!";
      render(
        '<h1>Round complete!</h1>' +
        '<div class="card scorecard">' + (record ? '<div class="record">New record!</div>' : "") +
          '<div class="big">' + signed(st.total) + '</div><div class="of">out of ' + max + " &middot; Section " + sec + (prevBest != null ? " &middot; best was " + prevBest : "") + "</div>" +
          '<div class="rank">Rank: ' + RANKS[k][0] + " " + RANKS[k][2] + "</div>" +
          '<div class="ladder">' + RANKS.map(function (x, i) { return '<span class="' + (i < k ? "done" : i === k ? "cur" : "") + '">' + x[0] + "</span>"; }).join("") + "</div></div>" +
        '<div class="tally">' +
          '<div><b style="color:var(--accent-2-text)">' + by.bold + "</b><span>BOLD &amp; right</span></div>" +
          '<div><b style="color:var(--right-text)">' + by.cautious + "</b><span>Cautious &amp; right</span></div>" +
          "<div><b>" + by.plain + "</b><span>right, no choice</span></div>" +
          "<div><b>" + (by.wrong + by.late) + "</b><span>missed</span></div></div>" +
        (ifBold > st.total ? '<div class="whatif">💡 <b>What if?</b> With BOLD on every right answer, you would have scored <b>' + signed(ifBold) + "</b>.</div>" : "") +
        iris(msg, record || !next || k >= 3 ? "cheer" : "happy") +
        '<div class="row" style="margin-bottom:14px"><button class="btn" id="again">Play again</button>' +
          (missed.length ? '<button class="btn secondary" id="missed">Review the ' + (missed.length === 1 ? "one" : missed.length) + " I missed</button>" : "") +
          '<a class="btn ghost" href="#/">Home</a></div>' +
        '<details class="card"><summary>See all 9 answers</summary><table class="results"><thead><tr><th>#</th><th>Answer</th><th>You</th><th>Pts</th></tr></thead><tbody>' +
          st.log.map(function (x, i) {
            return "<tr><td>" + (i + 1) + '</td><td><a href="#/study/' + sec + "/" + x.q.ans + '">' + esc(E.label(sec, x.q.ans)) + "</a></td><td>" +
              (x.pick == null ? "&mdash;" : x.pick + (x.conf === "bold" ? " BOLD" : x.conf === "cautious" ? " Caut." : "")) + '</td><td class="pts">' + signed(x.pts) + "</td></tr>";
          }).join("") + "</tbody></table></details>"
      );
      on("#again", "click", function () { Sound.flip(); playRound(); });
      on("#missed", "click", function () { missedList(missed); });
      Sound.fanfare(record);
      if (record || k >= 3) confetti(record ? 120 : 70);
    }
    function missedList(missed) {
      render('<h1>Examples I missed</h1>' + iris("Read each one again. Next time you'll spot the trick!") +
        missed.map(function (x) {
          return '<div class="card"><h3><a href="#/study/' + sec + "/" + x.q.ans + '">' + esc(E.label(sec, x.q.ans)) + "</a></h3>" +
            '<p class="example">' + esc(x.q.text) + "</p>" +
            (x.pick != null ? '<p class="small muted">You answered ' + esc(E.label(sec, x.pick)) + ".</p>" : '<p class="small muted">You didn\'t answer in time.</p>') +
            (x.q.why ? '<p class="small" style="margin:0">' + esc(x.q.why) + "</p>" : "") + "</div>";
        }).join("") +
        '<div class="row"><button class="btn" id="again">Play another round</button><a class="btn ghost" href="#/">Home</a></div>');
      on("#again", "click", function () { Sound.flip(); playRound(); });
    }
    startReading();
  }

  /* ---------- Study ---------- */
  function studyList() {
    var sec = section(), S = E.bySec[sec];
    render('<h1>Study the Techniques</h1>' + sectionPicker() +
      '<p class="small muted" style="margin:6px 0 14px">Section ' + sec + ": <b>" + esc(S.name) + "</b></p>" +
      '<div class="tlist">' + S.techs.concat([E.tech(sec, 0)]).map(function (t) {
        return '<a href="#/study/' + sec + "/" + t.n + '"><b>' + t.n + "</b><span>" + esc(t.name) + "<small>" + esc(t.short) + "</small></span></a>";
      }).join("") + "</div>");
    bindSectionPicker(studyList);
  }

  function study(sec, n) {
    var S = E.bySec[sec];
    if (!S || isNaN(n) || n < 0 || n > S.techs.length) return notFound();
    if (sec !== section()) Store.set("section", sec);
    var t = E.tech(sec, n), last = S.techs.length;
    var prev = n > 0 ? n - 1 : null, next = n < last ? n + 1 : null;
    var exs = E.itemsOf({ sec: sec, tech: n });
    var guide = exs.filter(function (x) { return x.guide; }), practice = exs.filter(function (x) { return !x.guide; });
    var tapes = ["40%", "18%", "64%"], ti = 0;
    function tape() { return '<span class="tape" style="left:' + tapes[ti++ % 3] + '"></span>'; }
    function list(xs) {
      return '<ul class="facts">' + xs.map(function (x) { return "<li>" + (x.js ? '<span class="badge">J/S</span> ' : "") + esc(x.text) + (x.why ? '<span class="why">' + esc(x.why) + "</span>" : "") + "</li>"; }).join("") + "</ul>";
    }
    function more(xs, label) {
      if (!xs.length) return "";
      var first = xs.slice(0, 4), rest = xs.slice(4);
      return '<div class="card">' + tape() + "<h3>" + label + "</h3>" + list(first) +
        (rest.length ? '<details style="margin-top:6px"><summary>' + rest.length + " more</summary>" + list(rest) + "</details>" : "") + "</div>";
    }
    render(
      '<div class="study-head">' +
        (prev != null ? '<a class="btn ghost" href="#/study/' + sec + "/" + prev + '" aria-label="Previous: ' + prev + '">&larr; ' + prev + "</a>" : '<span class="navpad"></span>') +
        '<h1><span class="pnum">' + sec + n + "</span> " + esc(t.name) + "</h1>" +
        (next != null ? '<a class="btn ghost" href="#/study/' + sec + "/" + next + '" aria-label="Next: ' + next + '">' + next + " &rarr;</a>" : '<span class="navpad"></span>') +
      "</div>" +
      '<div class="card">' + tape() + "<h3>In short</h3><p class=\"big-def\">" + esc(t.short) + "</p>" +
        (t.long ? '<h3 style="margin-top:12px">What it means</h3><p>' + esc(t.long) + "</p>" : "") +
        (t.ex ? '<h3>Example</h3><blockquote>' + esc(t.ex) + "</blockquote>" : "") +
        (n === 0 ? "<p style=\"margin:0\">At a tournament, some examples use none of the section's techniques. Then the answer is <b>0</b>. These examples often sound a lot like a technique, so listen carefully!</p>" : "") +
      "</div>" +
      (E.level() === "js" && sec === "E" && n === 8 ? '<div class="card">' + tape() + '<h3>Forms of reasoning <span class="stamp">JUNIOR/SENIOR</span></h3>' +
        "<p>In Junior and Senior Divisions, some Section E examples are short arguments. If the argument follows one of these four correct forms, the answer is <b>0 No Technique</b>. If it doesn't follow from the reasons, the answer is <b>8 Non Sequitur</b>.</p>" +
        '<ul class="facts">' + E.FORMS.map(function (f) { return "<li><b>" + esc(f.name) + "</b>: " + esc(f.form) + '<span class="why">' + esc(f.ex) + "</span></li>"; }).join("") + "</ul></div>" : "") +
      more(guide, "From the Definitive Guide") +
      more(practice, "From the practice sets") +
      (exs.length ? '<a class="btn block" href="#/drill/t-' + sec + "-" + n + '">Practice this technique &rarr;</a>' : "")
    );
  }

  /* ---------- Settings ---------- */
  /* Voice choice for "Read it to me". The voices come from the device, so the list differs
     from phone to phone; the most natural-sounding ones are listed first. */
  function voiceCard(s) {
    if (!Speak.supported()) return "";
    var list = Speak.voices(), cur = Speak.current();
    var rates = [[0.8, "Slow"], [0.92, "Normal"], [1.05, "Fast"]];
    return '<div class="card" id="voiceCard"><h3>Reading voice</h3>' +
      (list.length
        ? '<label class="small muted" for="voice">Voice</label><select id="voice" class="pick">' +
            '<option value=""' + (s.voice ? "" : " selected") + ">Best available" + (cur && !s.voice ? " (" + esc(cur.name) + ")" : "") + "</option>" +
            '<option value="device"' + (s.voice === "device" ? " selected" : "") + ">Device default (let the device choose)</option>" +
            list.map(function (v) {
              return '<option value="' + esc(v.voiceURI) + '"' + (s.voice === v.voiceURI ? " selected" : "") + ">" + (Speak.natural(v) ? "✨ " : "") + esc(v.name) + " (" + esc(v.lang) + ")</option>";
            }).join("") + "</select>" +
            '<p class="small muted" style="margin:4px 0 10px">✨ marks voices that usually sound more natural.</p>'
        : '<p class="small muted">Looking for voices on this device&hellip;</p>') +
      '<div class="small muted">Speed</div><div class="seg three" role="group" aria-label="Reading speed">' + rates.map(function (r) {
        return '<button type="button" data-rate="' + r[0] + '" aria-pressed="' + (Math.abs((+s.rate || 0.92) - r[0]) < 0.01) + '">' + r[1] + "</button>";
      }).join("") + "</div>" +
      '<div class="row" style="padding-top:10px"><button class="btn secondary small" id="testVoice">Test the voice</button>' +
        '<button class="btn secondary small" id="refreshVoices">Refresh voice list</button></div>' +
      '<p class="small muted" style="margin:6px 0 0">This device is sharing ' + list.length + " English voice" + (list.length === 1 ? "" : "s") + " with the app. Just downloaded one? Close the app fully and reopen it (or restart the device) so it shows up.</p>" +
      '<p class="small" id="voiceNote" role="status" style="color:var(--accent-2-text);margin:8px 0 0"></p>' +
      '<details style="margin-top:6px"><summary>Want a less robotic voice?</summary><div class="small">' +
        "<p>The voice comes from your device, and most devices can download much better ones for free. After downloading, close and reopen this app, then pick the new voice above.</p>" +
        "<p><b>Siri voices</b> (like Siri Voice 4) can't be used here: Apple lets only its own features use them, not web pages. The <i>Premium</i> voices below sound almost as good.</p>" +
        '<ul class="facts">' +
          "<li><b>iPhone or iPad:</b> Settings &rarr; Accessibility &rarr; Read &amp; Speak &rarr; Voices &rarr; English. Tap a voice, such as Ava, Zoe or Evan, then tap the download (cloud) button next to its <i>Enhanced</i> or <i>Premium</i> version. These are big downloads (100&nbsp;MB or more), so use Wi-Fi. On iOS/iPadOS 18 or earlier, <i>Read &amp; Speak</i> is called <i>Spoken Content</i>.</li>" +
          "<li><b>Mac:</b> System Settings &rarr; Accessibility &rarr; Read &amp; Speak. Click the &#9432; button next to <i>System voice</i>, choose English, and click an <i>Enhanced</i> or <i>Premium</i> voice to download it. Safari uses it. (On macOS 15 or earlier, this is under <i>Spoken Content</i>.)</li>" +
          "<li><b>Android:</b> Settings &rarr; search for <i>Text-to-speech</i>. Choose <i>Speech Services by Google</i>, then install English voice data and pick a voice.</li>" +
          "<li><b>Windows:</b> open this app in <b>Microsoft Edge</b>. It has natural voices, like <i>Microsoft Ava Online (Natural)</i>, while you're online.</li>" +
          "<li><b>Chrome on a computer or Chromebook:</b> try the <i>Google US English</i> or <i>Google UK English</i> voices (they need internet).</li>" +
        "</ul></div></details></div>";
  }
  function settings(notice) {
    var s = Store.settings();
    var rounds = Store.rounds().length, facts = Object.keys(Store.allFacts()).length;
    var misses = E.missedItems().length;
    function sw(id, on, title, help) {
      return '<label class="switch"><input type="checkbox" id="' + id + '"' + (on ? " checked" : "") + "><span><b>" + title + "</b><small>" + help + "</small></span></label>";
    }
    render(
      '<h1>Settings</h1>' +
      '<div class="card"><h3>Level</h3><div class="seg two" role="group" aria-label="Level">' +
        ["em", "js"].map(function (k) {
          return '<button type="button" data-level="' + k + '" aria-pressed="' + (E.level() === k) + '">' + E.LEVELS[k].name + "<small>" + (k === "em" ? "Divisions" : "Divisions: harder") + "</small></button>";
        }).join("") + "</div>" +
        '<p class="small muted" style="margin:8px 0 0">AGLOA plays Propaganda at two levels. <b>Elementary &amp; Middle</b> is for younger players. <b>Junior &amp; Senior</b> adds the Guide examples marked "Junior/Senior Only" and, in Section E, arguments to check with the four forms of reasoning.</p></div>' +
      '<div class="card">' +
        sw("speak", s.speak, "🗣️ Read it to me", Speak.supported() ? "Each example is read aloud twice, like at a tournament. The 30 seconds start after the second reading."
          : "This device can't read aloud, so examples are shown on screen only.") +
        sw("timer", s.timer, "⏱️ 30-second timer", "Each example in a tournament round gets 30 seconds, like a real round. Turn off to take as long as you like.") +
        sw("sound", s.sound, "🔊 Sound effects", "Stamps, cheers and page flips.") +
        '<div class="row" style="padding-top:10px"><button class="btn secondary small" id="test">Test the sound</button></div><p class="small" id="soundNote" role="status" style="color:var(--accent-2-text);margin:8px 0 0"></p>' +
      "</div>" + voiceCard(s) +
      '<div class="card"><span class="tape" style="left:64%"></span><h3>Your progress</h3><p>' + facts + " examples practiced, " + rounds + ' rounds played. Progress is saved only on this device.</p>' +
        '<div id="resetArea"><div class="row"><button class="btn secondary" id="resetMisses"' + (misses ? "" : " disabled") + ">Reset my misses" + (misses ? " (" + misses + ")" : "") + "</button>" +
        '<button class="btn secondary" id="reset">Reset my progress</button></div></div>' +
        (notice ? '<p class="small" role="status" style="color:var(--right-text);font-weight:800;margin:10px 0 0">' + notice + "</p>" : "") +
        '<p class="small muted" style="margin:10px 0 0">Reset my misses empties the Review My Misses list but keeps everything else. Reset my progress erases all progress and round scores (these settings stay).</p></div>',
      notice !== undefined   // stay in place after a reset or Cancel
    );
    on("#speak", "change", function (e) { Store.set("speak", e.target.checked); Sound.tap(); if (!e.target.checked) Speak.stop(); });
    on("#timer", "change", function (e) { Store.set("timer", e.target.checked); Sound.tap(); });
    on("#sound", "change", function (e) { Store.set("sound", e.target.checked); if (e.target.checked) Sound.correct(6); });
    on("#test", "click", function () {
      // Say on the page what happened (no pop-up dialogs: some app previews and home-screen apps block them).
      var n = app.querySelector("#soundNote");
      var msg = !Store.settings().sound ? "Sound is off. Turn on Sound effects first."
        : !Sound.available() ? "Sorry, this browser can't play sound effects."
        : "🔊 Playing a test sound. Can't hear it? Turn the volume up. On an iPhone or iPad, also check that the silent switch is off.";
      if (Store.settings().sound) Sound.correct(6);
      if (n) n.textContent = msg;
    });
    on("[data-level]", "click", function (e) { Sound.tap(); Store.set("level", e.currentTarget.getAttribute("data-level")); settings(""); });
    on("#voice", "change", function (e) { Store.set("voice", e.target.value); testVoice(); });
    on("[data-rate]", "click", function (e) { Store.set("rate", +e.currentTarget.getAttribute("data-rate")); settings(""); testVoice(); });
    on("#testVoice", "click", testVoice);
    on("#refreshVoices", "click", function () {
      Sound.tap();
      try { window.speechSynthesis.getVoices(); } catch (e) {}
      setTimeout(function () { settings(""); var n = app.querySelector("#voiceNote"); if (n) n.textContent = "Voice list refreshed."; }, 400);
    });
    function testVoice() {
      var n = app.querySelector("#voiceNote");
      if (n) n.textContent = "If you can't hear me, check that the volume is up and the phone isn't on silent.";
      Speak.read("Hi, detective! This is how I will read each example. Listen closely!", 1);
    }
    /* Ask "Are you sure?" inside the page instead of a browser pop-up, which some
       app previews and home-screen apps block (they silently answer "no"). */
    function ask(question, yesLabel, action, done) {
      var area = app.querySelector("#resetArea");
      area.innerHTML = '<div class="feedback no plain" role="alertdialog" aria-label="Are you sure?"><div class="head">Are you sure?</div>' + question +
        '<div class="row" style="margin-top:10px"><button class="btn" id="confirmYes">' + yesLabel + '</button>' +
        '<button class="btn secondary" id="confirmNo">Cancel</button></div></div>';
      area.querySelector("#confirmNo").addEventListener("click", function () { settings(""); });
      area.querySelector("#confirmYes").addEventListener("click", function () { action(); Sound.tap(); settings(done); });
      area.querySelector("#confirmNo").focus();
    }
    on("#resetMisses", "click", function () {
      ask("This clears your Review My Misses list. Everything else stays.", "Yes, reset my misses",
        function () { Store.clearMisses(); }, "Done! Your misses list is empty.");
    });
    on("#reset", "click", function () {
      ask("This erases all your progress and round scores on this device. It can't be undone.", "Yes, erase everything",
        function () { Store.reset(); }, "Done! All progress was erased.");
    });
  }

  /* ---------- About ---------- */
  function about() {
    render(
      '<h1>About</h1>' +
      '<div class="card"><span class="tape"></span><h3>How PROPAGANDA is played</h3>' +
        "<p>Propaganda is about spotting the tricks people use to persuade us: in ads, speeches and everyday talk. A reader reads an example twice. Then you have 30 seconds to mark which technique it uses, or 0 for No Technique.</p>" +
        "<p>You also mark how sure you are. <b>BOLD</b> scores +4 if right and &minus;2 if wrong. <b>Cautious</b> scores +2 if right and 0 if wrong. Marking neither scores +2 or &minus;2, and no answer in time is &minus;2.</p>" +
        '<p style="margin:0">A round has 9 examples, all from one section, so the best score is 36. In 2026-27 the sections are <b>A</b> (Self-Deception), <b>C</b> (Irrelevance), <b>D</b> (Exploitation) and <b>E</b> (Form).</p>' +
        '<p style="margin:.8em 0 0">There are two levels. <b>Elementary &amp; Middle</b> Divisions hear one-answer examples. <b>Junior &amp; Senior</b> Divisions also get harder examples, arguments to check with the forms of reasoning, pictures, videos and examples with two answers. This app has the first two Junior/Senior parts; choose your level in <a href="#/settings">Settings</a>.</p></div>' +
      '<div class="card"><span class="tape" style="left:20%"></span><h3>Where the examples come from</h3><p>All content comes from the Academic Games Leagues of America (AGLOA):</p><ul class="facts">' +
        '<li><a href="https://agloa.org/prop-docs/" target="_blank" rel="noopener">Propaganda Rules and Documents</a>: the 2026-27 rules and <i>Propaganda: The Definitive Guide</i>.</li>' +
        "<li>AGLOA's Propaganda learning guides: the technique explanations and the practice sessions for each section.</li></ul>" +
        '<p class="small muted" style="margin:8px 0 0">Tournament rounds here mix AGLOA examples, so they are practice, not official rounds. Some explanations are shortened. This app is not made by AGLOA.</p></div>' +
      '<p class="small muted">Read-aloud, timer, sound and reset options are in <a href="#/settings">Settings</a>.</p>' +
      iris("Hi! I'm <b>Iris</b>, the detective owl. Happy sleuthing!")
    );
  }

  function notFound() { render('<h1>Page not found</h1>' + iris("Oops! Let's head home.", "oops") + '<a class="btn" href="#/">Home</a>'); }

  /* ---------- router ---------- */
  function route() {
    if (ignoreHash) { ignoreHash = false; return; }
    if (taskNeedsAsk() && location.hash !== task.hash) {
      var target = location.hash || "#/";
      ignoreHash = true; location.hash = task.hash;     // stay on the task...
      askQuit(target);                                  // ...and ask before leaving
      return;
    }
    if (task && location.hash !== task.hash) endTask();
    Speak.stop();
    var h = location.hash.replace(/^#\/?/, "").split("/");
    Array.prototype.forEach.call(document.querySelectorAll(".topnav a"), function (a) {
      a.classList.toggle("active", a.getAttribute("href") === "#/" + (h[0] || ""));
    });
    switch (h[0]) {
      case "": return home();
      case "round": return roundIntro();
      case "drills": return drillsMenu();
      case "drill": return drill(h[1] || "mix");
      case "review": return !h[1] ? reviewMenu() : drill(h[1] === "all" ? "review" : "review-" + h[1]);
      case "study": return h[1] ? study(h[1], h[2] == null ? NaN : +h[2]) : studyList();
      case "settings": return settings();
      case "about": return about();
      default: return notFound();
    }
  }
  /* Let pinned headers sit right under the top bar, whatever its height. */
  function measureTopbar() {
    var bar = document.querySelector(".topbar");
    if (bar) document.documentElement.style.setProperty("--topbar-h", bar.offsetHeight + "px");
  }
  window.addEventListener("resize", measureTopbar);
  measureTopbar();

  Speak.onVoices(function () { if (/^#\/settings/.test(location.hash) && !document.querySelector("#resetArea .feedback")) settings(""); });

  window.addEventListener("hashchange", route);
  route();
})();
