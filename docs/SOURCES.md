# Sources (for coaches and parents)

Everything in this app comes from the Academic Games Leagues of America (AGLOA). Nothing is invented.
This page is for adults only; the app itself never mentions answer keys or corrections.

## Where each part comes from

| In the app | AGLOA source |
|---|---|
| Rules, scoring, sections A/C/D/E, 9 examples per round, 30 seconds | *PROPAGANDA Tournament Rules 2026-27* (PropRules2026-27.pdf, updated July 2026), agloa.org/prop-docs |
| Technique names and numbers | *Propaganda Technique List* (PropagandaTechniqueList.pdf) |
| "In short", "What it means" and the example on each Study page | AGLOA learning guides: *Section A/C/D/E Techniques Explained* (public Google Docs linked from agloa.org) |
| Practice Sets 1-3 for each section (240 examples with explanations) | AGLOA learning guides: *Section X Practice Session #2, #3 and #4 Examples Explained* (A.4, A.6, A.7, C.3, C.5, C.6, D.3, D.5, D.6, E.3, E.5, E.6) |
| "From the Definitive Guide" examples (246 for Elementary & Middle, plus 8 marked "Junior/Senior Only") | *Propaganda: The Definitive Guide* (2019 edition: 2019PropGuidelinesSecA/C/D/E.pdf) |
| Forms of Reasoning (Junior & Senior level, Section E: 66 examples) | *Non Sequitur ORAL Practice Examples* and *Non Sequitur WRITTEN Practice Examples* with their answer key; the four forms from the Guide's "Expansion of Non Sequitur Technique" |

## Levels

AGLOA plays Propaganda at two levels: **Elementary/Middle** and **Junior/Senior** (rules PT11 and PT16,
and the Guide's "Junior/Senior Only" notes). The documents don't give grade ranges for the divisions
(academicgames.org says only that players are in grades 4-12), and Michigan's Minor Division isn't
mentioned, so the app names the levels by division and uses Elementary & Middle for younger players too.

The **Junior & Senior** level (Settings) adds the Guide examples marked "Junior/Senior Only" (or whose
comment limits them to Junior/Senior), and in Section E the forms-of-reasoning arguments: one or two per
round, as the Guide describes. Visual examples, videos and two-answer examples are Junior/Senior too but
are not in the app. Explanations for the forms-of-reasoning examples were written from the answer key
(it names the form for each No Technique answer).

The rules and Guide PDFs were read from an offline copy of agloa.org/prop-docs. Not used, because they
were not available: the sample round at agloa.org/sample-prop and the online quiz archive.

Tournament rounds in the app are mixes of the examples above. They are practice, not official AGLOA rounds.

## Iris's recorded voice

The examples are read aloud from recordings in `audio/`, made with **Chatterbox TTS** (Resemble AI,
MIT license), an open-source text-to-speech model run offline. Its voice is matched to a short
reference clip (`tools/audio/voice-reference.wav`) spoken by the **Kokoro** "af_heart" voice
(Apache 2.0). No real person's voice is copied.

Every recording was checked with speech recognition (OpenAI Whisper, `tools/audio/check_audio.py`):
the words it heard were compared with the text, and recordings that didn't match were made again.
Any that still didn't pass are listed in `tools/audio/skip.txt`, and the app reads those with the
device's own voice. If a recording can't load, the app also falls back to the device voice.

To re-record: `python3 tools/audio/make_audio.py`, check with `tools/audio/check_audio.py`, then
`python3 tools/audio/make_manifest.py` to update `js/data/audio.js`.

## How the files are built

`tools/source/` holds the transcribed material. `python3 tools/build_data.py` turns it into
`js/data/content.js`. `tools/parse_guide.py` is the script that pulled the labeled examples out of the
Definitive Guide text.

## Changes made to AGLOA explanations

No answers were changed. In the first version, the Guide parser marked "Junior/Senior Only" for a whole
group of examples instead of one example at a time; this is fixed (three Repetition examples are now
back in Elementary & Middle, and four Junior/Senior examples were taken out of it).

Explanations were shortened and simplified for 8-11 year olds throughout.
These explanations had mistakes and were rewritten:

- **Section A, Practice Set 1** (Practice Session #2): the Michael Jackson example's explanation talked about Frank Sinatra. Rewritten to match the example.
- **Section A, Practice Set 3** (Practice Session #4): the Beverly Hills example's explanation was garbled. Rewritten.
- **Section D, Practice Set 3** (Practice Session #4): the Minecraft example's explanation contradicted the example. Rewritten.
- **Section E, Practice Set 3** (Practice Session #4): the tax/deficit example's explanation was factually wrong. Rewritten.
- **Section E, Practice Set 3** (Practice Session #4): the Renegades example's explanation was garbled. Rewritten.

## Content note

As AGLOA's own material does, some examples mention alcohol, guns, politicians, political parties and
stereotypes (that is what several techniques, like Prejudice and Appeal to Prejudice, are about).
All of them were kept on purpose.
