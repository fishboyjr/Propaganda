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
| "From the Definitive Guide" examples (247, including 50 No Technique examples) | *Propaganda: The Definitive Guide* (2019 edition: 2019PropGuidelinesSecA/C/D/E.pdf) |

Examples the Guide marks "Junior/Senior Only", visual examples, two-answer examples, the Non Sequitur
forms of reasoning and videos are left out, because Elementary and Middle Divisions don't play them.

The rules and Guide PDFs were read from an offline copy of agloa.org/prop-docs. Not used, because they
were not available: the sample round at agloa.org/sample-prop and the online quiz archive.

Tournament rounds in the app are mixes of the examples above. They are practice, not official AGLOA rounds.

## How the files are built

`tools/source/` holds the transcribed material. `python3 tools/build_data.py` turns it into
`js/data/content.js`. `tools/parse_guide.py` is the script that pulled the labeled examples out of the
Definitive Guide text.

## Changes made to AGLOA explanations

No answers were changed. Explanations were shortened and simplified for 8-11 year olds throughout.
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
