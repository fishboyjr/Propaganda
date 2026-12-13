/*
 * "Read it to me": reads an example aloud twice with a short pause, like the reader at a
 * tournament, using the browser's built-in voices (Web Speech API). Works offline on most
 * phones and tablets. If the device has no voice, or reading gets stuck, it simply moves on.
 */
(function () {
  var synth = window.speechSynthesis || null;
  var run = 0;          // bumps on every new reading, so a stopped reading never calls back
  var guard = null;

  function supported() { return !!(synth && window.SpeechSynthesisUtterance); }

  /* Some browsers stop long utterances partway, so read one sentence at a time. */
  function chunks(text) {
    var parts = String(text).replace(/\s+/g, " ").match(/[^.!?]+[.!?]+["”’')]*\s*|[^.!?]+$/g) || [text];
    return parts.map(function (s) { return s.trim(); }).filter(Boolean);
  }
  /* Rank voices so the most natural-sounding ones come first. Phones and computers come with
     very different voices; the "natural", "enhanced" and "premium" ones sound far less robotic. */
  var ROBOTIC = /espeak|compact|eloquence|novelty|albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|\bfred\b|junior|ralph|kathy|princess|grandma|grandpa|rocko|shelley|\bflo\b|eddy|reed|sandy/i;
  function quality(v) {
    var n = v.name || "", q = 0;
    if (/siri/i.test(n)) q += 150;   // Apple keeps Siri voices out of web pages today, but use them if that changes
    if (/natural|neural|premium|enhanced|wavenet|studio|journey/i.test(n)) q += 100;
    if (/online/i.test(n)) q += 40;
    if (/^google/i.test(n)) q += 60;
    if (/\b(samantha|ava|allison|susan|zoe|evan|nathan|joelle|noelle|karen|daniel|moira|tessa|serena|aria|jenny|guy|libby|sonia|natasha|emma|andrew|brian|michelle)\b/i.test(n)) q += 30;
    if (/^en[-_]us/i.test(v.lang)) q += 8; else if (/^en[-_](gb|au|ca|ie|nz)/i.test(v.lang)) q += 5;
    if (ROBOTIC.test(n)) q -= 120;
    return q;
  }
  function natural(v) { return quality(v) >= 60; }
  function voices() {
    if (!supported()) return [];
    var vs = (synth.getVoices() || []).filter(function (v) { return /^en([-_]|$)/i.test(v.lang); });
    return vs.sort(function (a, b) { return quality(b) - quality(a) || a.name.localeCompare(b.name); });
  }
  /* The voice chosen in Settings, or the best one available. */
  function pickVoice() {
    var want = (window.Store && Store.settings().voice) || "", list = voices();
    if (want === "device") return null;   // let the device choose its own default voice
    for (var i = 0; i < list.length; i++) if (list[i].voiceURI === want || list[i].name === want) return list[i];
    return list[0] || null;
  }

  function stop() {
    run++;
    if (guard) { clearTimeout(guard); guard = null; }
    if (supported()) { try { synth.cancel(); } catch (e) {} }
  }

  /* Read text `times` times. onPart(k) is called as reading k (1-based) starts; onDone when finished. */
  function readAloud(text, times, onPart, onDone) {
    stop();
    var me = run;
    if (!supported()) { if (onDone) onDone(); return; }
    var list = chunks(text), voice = pickVoice(), k = 0, i = 0;
    // Safety net: if the voice never reports that it finished, carry on anyway.
    var words = String(text).split(/\s+/).length;
    var budget = (words / 2.2 + 2.5) * times * 1000 + 3000;
    guard = setTimeout(function () { if (me === run) finish(); }, budget);

    function finish() {
      if (me !== run) return;
      if (guard) { clearTimeout(guard); guard = null; }
      run++;
      if (onDone) onDone();
    }
    function next() {
      if (me !== run) return;
      if (i >= list.length) {
        k++; i = 0;
        if (k >= times) return finish();
        return setTimeout(function () { if (me === run) { if (onPart) onPart(k + 1); next(); } }, 900);
      }
      var u = new SpeechSynthesisUtterance(list[i++]);
      if (voice) u.voice = voice;
      u.lang = voice ? voice.lang : "en-US";
      u.rate = (window.Store && +Store.settings().rate) || 0.92;
      u.onend = function () { next(); };
      u.onerror = function () { next(); };
      synth.speak(u);
    }
    if (onPart) onPart(1);
    next();
  }

  // Voices load in the background on some browsers; let the page know when the list changes.
  var listeners = [];
  if (supported() && synth.addEventListener) synth.addEventListener("voiceschanged", function () { listeners.forEach(function (f) { f(); }); });

  window.Speak = { supported: supported, read: readAloud, stop: stop, voices: voices, natural: natural, current: function () { return supported() ? pickVoice() : null; },
    onVoices: function (f) { listeners.push(f); } };
})();
