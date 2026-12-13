"""Pull labeled examples out of the Definitive Guide text.

Usage: python3 tools/parse_guide.py <folder with pdftotext -layout output of 2019PropGuidelinesSecX.pdf> <out.json>
(build_data.py then keeps the examples that are not Junior/Senior-only and have an answer.)
"""
import os, re, json, sys
T = os.path.join(sys.argv[1], '')
tech = {}
for line in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'source', 'tech.txt'), encoding='utf-8'):
    s, n, name = line.split('|')[:3]
    tech.setdefault(s, []).append((int(n), name))
alias = {'A': [(5, 'Conservatism'), (5, 'Radicalism'), (5, 'Moderatism')], 'D': [(10, 'Passing from the Acceptable')], 'E': [], 'C': [(7, 'Slogan')]}
allnames = [(s, n, nm) for s in tech for n, nm in tech[s]]
def classify(sec, head):
    h = re.sub(r'\s+', ' ', head)
    main = re.split(r' rather than ', h)[0]
    if 'No Technique' in main: return 0
    best = None
    for n, nm in tech[sec] + alias.get(sec, []):
        if nm.lower() in main.lower() and (best is None or len(nm) > len(best[1])): best = (n, nm)
    if best: return best[0]
    return None  # other-section or unknown
HEAD = re.compile(r'^(\s*)((?:Junior/|Senior|Only)\s+)?((?:More )?Examples? of .*)$')
STOP = re.compile(r'^\s*(Your Notes|Game Book Definition|From Thinking Straighter|Expanded Definition|Section [A-F] – \d+|\d+\. [A-Z][a-z])')
out = []
for sec in 'ACDE':
    lines = open(T + '2019PropGuidelinesSec%s.txt' % sec, encoding='utf-8').read().split('\n')
    i = 0; n = len(lines)
    while i < n:
        m = HEAD.match(lines[i])
        if not m: i += 1; continue
        jr = bool(m.group(2)) or any('Junior' in lines[k] for k in range(max(0, i - 2), i))
        head = m.group(3).strip()
        # header may wrap
        j = i + 1
        if head.endswith('-') or (j < n and lines[j].strip() and not re.match(r'^\s*([a-z]\.|Senior|Only)', lines[j]) and len(lines[j].strip()) < 40 and not lines[j].strip().endswith('.')):
            head = head.rstrip('-') + ('' if head.endswith('-') else ' ') + lines[j].strip(); j += 1
        body = []        # (line, marked): marked = a "Junior/ Senior Only" margin note sits on this line
        pending = False
        hind = len(lines[i]) - len(lines[i].lstrip()) if not m.group(2) else len(re.match(r'^\s*(?:Junior/|Senior|Only)\s+', lines[i]).group(0))
        MARK = r'^\s*(Senior|Only|Junior/)'
        while j < n and not HEAD.match(lines[j]) and not STOP.match(lines[j]):
            t = lines[j]
            if t.strip() and not re.match(MARK, t) and (len(t) - len(t.lstrip())) < hind and body and any(x.strip() for x, _ in body): break
            if re.match(r'^\s*(Senior|Only|Junior/)\s*$', t): pending = True; j += 1; continue
            marked = pending
            if re.match(r'^\s*(Senior|Only|Junior/)\s{2,}', t):
                t = re.sub(r'^(Senior|Only|Junior/)\s{2,}', '', t.lstrip()); marked = True
            if t.strip(): pending = False
            body.append((t, marked)); j += 1
        ans = classify(sec, head)
        # split into lettered items; an item is Junior/Senior-only if the header or one of its lines is marked
        items, cur = [], None
        for t, mk in body:
            if re.match(r'^\s*[a-z]\. ', t) or cur is None:
                cur = {'lines': [], 'jr': False, 'lettered': bool(re.match(r'^\s*[a-z]\. ', t))}; items.append(cur)
            cur['lines'].append(t); cur['jr'] = cur['jr'] or mk
        if any(x['lettered'] for x in items):
            items = [x for x in items if x['lettered']]
        items = [x for x in items if '\n'.join(x['lines']).strip()]
        for x in items:
            it = re.sub(r'^\s*[a-z]\.\s+', '', '\n'.join(x['lines']).strip())
            parts = re.split(r'\bComment:\s*', it, maxsplit=1)
            dh = lambda z: re.sub(r'(\w)- (\w)', r'\1\2', re.sub(r'\s+', ' ', z)).strip()
            ex = dh(parts[0]); com = dh(parts[1]) if len(parts) > 1 else ''
            # a comment like "Limit examples like this to Junior/Senior Divisions" also makes it Junior/Senior-only
            said = bool(re.search(r'(Limit|limited|confined|only)\b[^.]*Junior/ ?Senior', com))
            out.append({'sec': sec, 'head': re.sub(r'\s+', ' ', head), 'ans': ans, 'jr': jr or x['jr'] or said, 'ex': ex, 'com': com})
        i = j
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
from collections import Counter
print(len(out), Counter((o['sec'], o['ans'] is None, o['jr']) for o in out))
