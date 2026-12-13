# Propaganda Practice

A study app for the Academic Games **PROPAGANDA** game (AGLOA), 2026-27 sections **A, C, D and E**,
for Elementary and Middle Division players (ages about 8-11). Iris the detective owl helps out.

- **Tournament Round**: 9 examples from one section, read aloud twice, 30 seconds, pick 0-10 and BOLD or Cautious, scored like a real round (best 36).
- **Practice Sets**: AGLOA's practice examples with explanations, plus Definitive Guide examples and one-technique drills.
- **Quick Mix**, **Review My Misses**, **Study the Techniques**, **Settings** (level, read-aloud voice and speed, timer, sound, resets).
- **Iris's recorded voice**: every example is recorded with a natural-sounding open-source voice (see docs/SOURCES.md); the device voice is the backup.
- **Levels**: Elementary & Middle (default) or Junior & Senior, which adds AGLOA's Junior/Senior-only examples and the Section E forms of reasoning.

Progress is saved only on the device (localStorage). No accounts, no tracking. Works offline once loaded.

## Running it

It's a plain static site with no build step. Open `index.html` through any web server, for example
`python3 -m http.server`, or turn on GitHub Pages for this branch (Settings > Pages > Deploy from a branch).

Content comes from AGLOA; see [docs/SOURCES.md](docs/SOURCES.md). To change content, edit `tools/source/`
and run `python3 tools/build_data.py`. Bump `CACHE` in `sw.js` on every release.

This app is not made by AGLOA.
