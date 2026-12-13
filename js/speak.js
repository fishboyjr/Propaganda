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
  function pickVoice() {
    var vs = synth.getVoices() || [];
    var en = vs.filter(function (v) { return /^en(-|_|$)/i.test(v.lang); });
    var local = en.filter(function (v) { return v.localService; });
    return (local[0] || en[0] || null);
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
      u.rate = 0.92;
      u.onend = function () { next(); };
      u.onerror = function () { next(); };
      synth.speak(u);
    }
    if (onPart) onPart(1);
    next();
  }

  // Voices load in the background on some browsers.
  if (supported() && synth.addEventListener) synth.addEventListener("voiceschanged", function () {});

  window.Speak = { supported: supported, read: readAloud, stop: stop };
})();
