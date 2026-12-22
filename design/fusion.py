"""Drei Mischungen aus Schweinehund (Spielidee) und Flüssigchrom (Look)."""
from make import board, ROOT, OUT, files, index
import json, os

FONTS = 'family=Unbounded:wght@500;800&amp;family=Instrument+Sans:wght@500;600;700'
HEAD = "Unbounded, 'Arial Black', sans-serif"
BODY = "'Instrument Sans', Arial, sans-serif"

def chrome(id, goo, height, scale, dark, mid):
    """Filter: Silhouette wird zu flüssigem Metall. dark und mid sind die gespiegelten Umgebungsfarben (0 bis 1)."""
    stops = [dark, mid, (.95, .96, 1), tuple(c * .55 for c in mid), dark, mid, (.98, .98, 1), tuple(.55 + c * .4 for c in mid), (1, 1, 1), (1, 1, 1)]
    t = [' '.join(f'{s[i]:.2f}' for s in stops) for i in range(3)]
    return f'''<filter id="{id}" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="{goo}" result="b"></feGaussianBlur>
<feColorMatrix in="b" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 24 -11" result="shape"></feColorMatrix>
<feGaussianBlur in="shape" stdDeviation="{height}" result="height"></feGaussianBlur>
<feDiffuseLighting in="height" surfaceScale="{scale}" diffuseConstant="1.05" lighting-color="#ffffff" result="rough"><feDistantLight azimuth="238" elevation="48"></feDistantLight></feDiffuseLighting>
<feGaussianBlur in="rough" stdDeviation="1.6" result="light"></feGaussianBlur>
<feComponentTransfer in="light" result="bands"><feFuncR type="table" tableValues="{t[0]}"></feFuncR><feFuncG type="table" tableValues="{t[1]}"></feFuncG><feFuncB type="table" tableValues="{t[2]}"></feFuncB></feComponentTransfer>
<feSpecularLighting in="height" surfaceScale="{scale*.6}" specularConstant="1.1" specularExponent="38" lighting-color="#ffffff" result="spec"><feDistantLight azimuth="238" elevation="55"></feDistantLight></feSpecularLighting>
<feComposite in="bands" in2="shape" operator="in" result="metal"></feComposite><feComposite in="spec" in2="shape" operator="in" result="gloss"></feComposite>
<feMerge><feMergeNode in="metal"></feMergeNode><feMergeNode in="gloss"></feMergeNode></feMerge></filter>'''

def filters(dark, mid):
    return '<defs>' + chrome('big', 5, 22, 74, dark, mid) + chrome('mid', 3, 10, 34, dark, mid) + chrome('small', 2, 6, 19, dark, mid) + '</defs>'

def beast(ink, puddle='', sleepy=False):
    """Schweinehund, rund 250 breit, Mitte bei 0/0, Füsse bei y=140. Gesicht je nach Zustand."""
    sleep = f'<sc-if value="{{{{asleep}}}}" hint-placeholder-val="{{{{ true }}}}"><g fill="none" stroke="{ink}" stroke-width="7" stroke-linecap="round"><path d="M-54 -50Q-38 -36 -22 -50M22 -50Q38 -36 54 -50"></path></g></sc-if>' if sleepy else ''
    return f'''<g filter="url(#mid)"><path d="M-56 -84C-112 -124 -146 -56 -122 6C-108 26 -84 -4 -62 -34zM56 -84C112 -124 146 -56 122 6C108 26 84 -4 62 -34z"></path></g>
<g filter="url(#big)"><ellipse cx="0" cy="-32" rx="86" ry="76"></ellipse><ellipse cx="0" cy="70" rx="106" ry="62"></ellipse><circle cx="-70" cy="120" r="28"></circle><circle cx="70" cy="120" r="28"></circle>{puddle}</g>
<g filter="url(#mid)"><circle cx="-62" cy="66" r="25"></circle><circle cx="62" cy="66" r="25"></circle></g>
<g filter="url(#mid)"><ellipse cx="0" cy="-4" rx="49" ry="33"></ellipse></g>
<g fill="{ink}"><ellipse cx="-16" cy="-6" rx="7" ry="12"></ellipse><ellipse cx="16" cy="-6" rx="7" ry="12"></ellipse></g>
<path d="M-32 42Q0 26 32 42" fill="none" stroke="{ink}" stroke-width="7" stroke-linecap="round"></path><path fill="#ffffff" d="M-27 41L-20 22L-12 35zM27 41L20 22L12 35z"></path>
<sc-if value="{{{{awake}}}}" hint-placeholder-val="{{{{ true }}}}"><g><circle cx="-36" cy="-54" r="15" fill="#ffffff"></circle><circle cx="36" cy="-54" r="15" fill="#ffffff"></circle><circle cx="-32" cy="-51" r="8" fill="{ink}"></circle><circle cx="32" cy="-51" r="8" fill="{ink}"></circle><path d="M-60 -78L-20 -62M60 -78L20 -62" stroke="{ink}" stroke-width="11" stroke-linecap="round"></path></g></sc-if>
<sc-if value="{{{{dead}}}}" hint-placeholder-val="{{{{ false }}}}"><path d="M-48 -66L-24 -42M-24 -66L-48 -42M24 -66L48 -42M48 -66L24 -42" stroke="{ink}" stroke-width="8" stroke-linecap="round"></path></sc-if>{sleep}'''

def hero(band, ink):
    """Chromfigur mit Stirnband, Füsse bei y=74."""
    return f'''<g filter="url(#small)" fill="none" stroke="#000000" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="36" d="M0 -58h.1"></path><path stroke-width="17" d="M-18 -26L-46 -20L-46 -54M18 -26L46 -20L46 -54"></path><path stroke-width="38" d="M0 -20V2"></path><path stroke-width="19" d="M-9 14L-18 64M9 14L18 64"></path></g>
<path d="M-17 -64Q0 -58 17 -64" fill="none" stroke="{band}" stroke-width="8"></path><path d="M16 -64l15 -7l-4 13z" fill="{band}"></path><g fill="{ink}"><circle cx="-6" cy="-53" r="2.6"></circle><circle cx="7" cy="-53" r="2.6"></circle></g>'''

METAL = 'background: linear-gradient(180deg, #ffffff 0%, #dfe5ff 42%, {0} 51%, #f0f2ff 64%, #ffffff 100%)'

# ---------------------------------------------------------------- A Einschmelzen
board('Schmelze.dc.html', 'Einschmelzen', FONTS, '.hit:active{transform:scale(.96)}', f'''
<div style="{ROOT} background: #1a2bff; color: #ffffff; font-family: {BODY}; font-weight: 600; font-size: 17px; line-height: 1.25; padding: 22px 18px 20px; display: flex; flex-direction: column">
<h1 style="margin: 0 0 12px; font: 800 24px/1.05 {HEAD}; letter-spacing: -.03em">Innerer Schweinehund</h1>
<div style="flex: none; height: 26px; box-sizing: border-box; padding: 4px; border-radius: 13px; background: #0a1177"><div style="height: 18px; border-radius: 9px; background: linear-gradient(180deg, #ffb199 0%, #ff5a36 45%, #d93512 55%, #ff7a55 100%); width: {{{{hp}}}}; transition: width .4s"></div></div>
<svg aria-hidden="true" width="390" height="352" viewBox="0 0 390 352" style="margin-left: -18px; flex: none; overflow: visible">
{filters((.02,.03,.28), (.5,.58,.98))}
<ellipse cx="205" cy="322" rx="180" ry="17" fill="#0d17a8"></ellipse>
<g style="transform: {{{{melt}}}}; transition: transform .5s cubic-bezier(.3,1.5,.5,1)">{beast('#0a1177', '<ellipse cx="0" cy="136" rx="{{puddle}}" ry="17"></ellipse>')}</g>
<g filter="url(#small)"><sc-for list="{{{{drops}}}}" as="d" hint-placeholder-count="5"><circle cx="{{{{d.x}}}}" cy="{{{{d.y}}}}" r="{{{{d.r}}}}"></circle></sc-for></g>
<g transform="translate(56 266) scale(.95)">{hero('#ff5a36', '#0a1177')}</g>
</svg>
<p role="status" style="margin: 6px 0 12px; font: 500 16px/1.3 {HEAD}; letter-spacing: -.02em">{{{{message}}}}</p>
<div style="flex: 1; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
<sc-for list="{{{{moves}}}}" as="m" hint-placeholder-count="4">
<button class="hit" onClick="{{{{m.hit}}}}" style="border-radius: 26px; padding: 10px 18px; box-sizing: border-box; text-align: left; display: flex; flex-direction: column; justify-content: space-between; color: {{{{m.ink}}}}; background: {{{{m.bg}}}}; box-shadow: inset 0 0 0 2px #ffffff">
<span style="font-size: 19px; font-weight: 700">{{{{m.n}}}}</span>
<span style="display: flex; justify-content: space-between; align-items: center"><span>{{{{m.d}}}}</span><span style="display: flex; gap: 4px"><sc-for list="{{{{m.pips}}}}" as="p" hint-placeholder-count="3"><span style="width: 13px; height: 13px; border-radius: 50%; box-sizing: border-box; border: 2px solid {{{{m.ink}}}}; background: {{{{p}}}}"></span></sc-for></span></span>
</button></sc-for>
</div>
<button onClick="{{{{finish}}}}" style="margin-top: 12px; flex: none; height: 58px; border-radius: 29px; background: #ff5a36; color: #14062b; font: 800 18px/1 {HEAD}; letter-spacing: -.02em">{{{{button}}}}</button>
</div>''', '''
const left = 12 - n, dead = left === 0;
const sy = 1.24 - n * 0.064, sx = 1 + n * 0.012;
return { ...base, dead, awake: !dead, hp: `${(left / 12) * 100}%`, puddle: 60 + n * 6,
melt: `translate(242px, ${322 - 150 * sy}px) scale(${sx}, ${sy})`,
drops: [[352, 292, 9], [96, 330, 8], [366, 318, 13], [126, 318, 7], [340, 334, 10], [20, 332, 8], [372, 268, 6], [112, 344, 10], [318, 342, 7], [44, 346, 9], [360, 344, 8], [150, 342, 8]].slice(0, n).map(([x, y, r]) => ({ x, y, r })),
message: dead ? 'Eingeschmolzen! Heute gewinnst du.' : n === 0 ? 'Bring ihn zum Schmelzen. Wähle eine Attacke!' : `Treffer! Noch ${left} ${left === 1 ? 'Satz' : 'Sätze'}, dann ist er flüssig.`,
moves: EX.map((e, i) => { const p = [0, 1, 2].map((k) => on[i * 3 + k]), all = p.every(Boolean); return { ...e, hit: () => this.next(i), ink: all ? '#ffffff' : '#0a1250', bg: all ? '#1a2bff' : 'linear-gradient(180deg, #ffffff 0%, #dfe5ff 42%, #a9b8ff 51%, #f0f2ff 64%, #ffffff 100%)', pips: p.map((x) => (x ? (all ? '#ffffff' : '#0a1250') : 'transparent')) }; }) };''')

# ---------------------------------------------------------------- B Kraft klauen
board('Kraftklau.dc.html', 'Kraft klauen', FONTS, '.hit:active{transform:scale(.96)}', f'''
<div style="{ROOT} background: #ff4a1c; color: #2a0500; font-family: {BODY}; font-weight: 600; font-size: 18px; line-height: 1.25">
<svg aria-hidden="true" width="390" height="500" viewBox="0 0 390 500" style="position: absolute; left: 0; top: 0">
{filters((.22,.02,.0), (1,.5,.36))}
<path fill="#e2340a" d="M0 372C90 340 300 340 390 372V500H0z"></path>
<ellipse cx="104" cy="446" rx="{{{{shadeA}}}}" ry="12" fill="#a82100"></ellipse><ellipse cx="280" cy="398" rx="{{{{shadeB}}}}" ry="12" fill="#a82100"></ellipse>
<g style="transform: {{{{foe}}}}; transition: transform .6s cubic-bezier(.3,1.5,.5,1)">{beast('#2a0500')}</g>
<g filter="url(#small)"><sc-for list="{{{{drops}}}}" as="d" hint-placeholder-count="5"><circle cx="{{{{d.x}}}}" cy="{{{{d.y}}}}" r="{{{{d.r}}}}"></circle></sc-for></g>
<g style="transform: {{{{you}}}}; transition: transform .6s cubic-bezier(.3,1.5,.5,1)">{hero('#1a2bff', '#2a0500')}</g>
</svg>
<div style="position: absolute; left: 20px; right: 20px; top: 22px; display: flex; flex-direction: column; gap: 8px">
<h1 style="margin: 0; font: 800 28px/1.05 {HEAD}; letter-spacing: -.03em">{{{{headline}}}}</h1>
<p role="status" style="margin: 0">{{{{message}}}}</p>
</div>
<div style="position: absolute; left: 0; right: 0; top: 474px; bottom: 0; box-sizing: border-box; padding: 20px 20px 14px; border-radius: 34px 34px 0 0; background: #ffffff; display: flex; flex-direction: column">
<div style="display: flex; gap: 5px"><sc-for list="{{{{track}}}}" as="t" hint-placeholder-count="12"><span style="flex: 1; height: 14px; border-radius: 7px; margin-right: {{{{t.gap}}}}; background: {{{{t.bg}}}}"></span></sc-for></div>
<div style="flex: 1; display: flex; align-items: center; justify-content: space-between; gap: 12px">
<div style="display: flex; flex-direction: column; gap: 4px"><span style="font: 800 25px/1.05 {HEAD}; letter-spacing: -.03em">{{{{name}}}}</span><span>{{{{setText}}}}</span></div>
<div style="display: flex; flex-direction: column; align-items: flex-end"><span style="font: 800 74px/.9 {HEAD}; letter-spacing: -.06em">{{{{number}}}}</span><span>{{{{unit}}}}</span></div>
</div>
<button class="hit" onClick="{{{{hit}}}}" style="flex: none; height: 76px; border-radius: 38px; color: #2a0500; font: 800 23px/1 {HEAD}; letter-spacing: -.03em; background: linear-gradient(180deg, #ffffff 0%, #ffd9cd 40%, #ff7a55 51%, #ffe4db 66%, #ffffff 100%); box-shadow: inset 0 0 0 3px #2a0500">{{{{hitText}}}}</button>
<button onClick="{{{{finish}}}}" style="flex: none; height: 48px; margin-top: 6px; font-weight: 700">{{{{button}}}}</button>
</div>
</div>''', '''
const left = 12 - n, dead = left === 0;
const e = EX[cur], c = [0, 1, 2].filter((k) => on[cur * 3 + k]).length;
const a = 0.72 + n * 0.085, b = 1.12 - n * 0.066;
return { ...base, dead, awake: !dead, name: dead ? 'Geschafft' : e.n, number: dead ? '12' : e.r, unit: dead ? 'Sätze' : e.u,
setText: dead ? 'Alle Übungen gemacht' : `Satz ${Math.min(3, c + 1)} von 3`, hit: () => (dead ? this.finish() : this.next(cur)), hitText: dead ? 'Neue Runde' : 'Satz gemacht',
button: dead ? 'Zurück auf Anfang' : 'Ganzes Workout abhaken',
headline: dead ? 'Jetzt bist du der Grosse' : n < 6 ? 'Klau ihm die Kraft' : 'Du bist stärker',
message: dead ? 'Vom Schweinehund ist nur ein Ferkel übrig.' : `Mit jedem Satz wächst du und er schrumpft. Noch ${left}.`,
you: `translate(104px, ${446 - 72 * a}px) scale(${a})`, foe: `translate(280px, ${398 - 146 * b}px) scale(${b})`, shadeA: 44 * a, shadeB: 118 * b,
drops: dead || n === 0 ? [] : [[196, 236, 13], [172, 256, 9], [154, 280, 6], [214, 262, 6]].map(([x, y, r]) => ({ x, y: y + 24, r })),
track: on.map((x, i) => ({ bg: i < n ? '#ff4a1c' : '#ffd9cd', gap: i % 3 === 2 && i < 11 ? '7px' : '0px' })) };''')

# ---------------------------------------------------------------- C Anschleichen
R, GAP = 48, 96
ys = [622 - GAP * i for i in range(4)]
d = f'M90 {ys[0]}H300A{R} {R} 0 0 0 300 {ys[1]}H90A{R} {R} 0 0 1 90 {ys[2]}H300A{R} {R} 0 0 0 300 {ys[3]}H90A{R} {R} 0 0 1 90 {ys[3]-GAP}'
nodes = [[(90, 195, 300) if i % 2 == 0 else (300, 195, 90), y] for i, y in enumerate(ys)]
nodes = [[x, y] for xs, y in nodes for x in xs]
ARC = 3.14159 * R
steps = [0] + [round((i // 3) * (210 + ARC) + (i % 3) * 105 + .1, 1) for i in range(11)] + [round(4 * (210 + ARC), 1)]
board('Schleichweg.dc.html', 'Anschleichen', FONTS, '', f'''
<div style="{ROOT} background: #ff67ba; color: #3a0028; font-family: {BODY}; font-weight: 600; font-size: 17px; line-height: 1.25">
<svg aria-hidden="true" width="390" height="690" viewBox="0 0 390 690" style="position: absolute; left: 0; top: 0">
{filters((.25,.0,.2), (1,.5,.78))}
<path d="{d}" fill="none" stroke="#e03f98" stroke-width="54" stroke-linecap="round"></path>
<ellipse cx="256" cy="262" rx="104" ry="12" fill="#c92a80"></ellipse>
<g style="transform: {{{{foe}}}}; transition: transform .5s">{beast('#3a0028', sleepy=True)}</g>
<g filter="url(#mid)"><path d="{d}" fill="none" stroke="#000000" stroke-width="44" stroke-linecap="round" stroke-dasharray="{{{{dash}}}}" style="transition: stroke-dasharray .5s"></path></g>
<g style="transform: {{{{you}}}}; transition: transform .5s"><g filter="url(#small)"><circle r="31"></circle></g><path d="M-29 -11Q0 -1 29 -11" fill="none" stroke="#1a2bff" stroke-width="10"></path><path d="M27 -12l18 -9l-4 17z" fill="#1a2bff"></path><g fill="#3a0028"><circle cx="-9" cy="6" r="4"></circle><circle cx="11" cy="6" r="4"></circle></g><path d="M-5 16Q1 21 8 16" fill="none" stroke="#3a0028" stroke-width="3.5" stroke-linecap="round"></path></g>
</svg>
<h1 style="position: absolute; left: 20px; top: 22px; width: 350px; margin: 0; font: 800 25px/1.08 {HEAD}; letter-spacing: -.03em">{{{{headline}}}}</h1>
<sc-for list="{{{{labels}}}}" as="l" hint-placeholder-count="4"><p style="position: absolute; left: 80px; width: 230px; top: {{{{l.top}}}}; margin: 0; text-align: center; font-weight: 700">{{{{l.t}}}}</p></sc-for>
<sc-for list="{{{{nodes}}}}" as="s" hint-placeholder-count="12"><button onClick="{{{{s.go}}}}" aria-label="{{{{s.label}}}}" aria-pressed="{{{{s.on}}}}" style="position: absolute; left: {{{{s.x}}}}; top: {{{{s.y}}}}; width: 44px; height: 44px; border-radius: 50%; font-weight: 700; font-size: 18px; transform: scale({{{{s.k}}}}); color: {{{{s.c}}}}; background: {{{{s.bg}}}}; opacity: {{{{s.o}}}}">{{{{s.r}}}}</button></sc-for>
<div style="position: absolute; left: 20px; right: 20px; bottom: 20px; display: flex; flex-direction: column; gap: 14px">
<p role="status" style="margin: 0; text-align: center; font-size: 18px">{{{{message}}}}</p>
<button onClick="{{{{finish}}}}" style="height: 60px; border-radius: 30px; color: #3a0028; font: 800 18px/1 {HEAD}; letter-spacing: -.02em; background: linear-gradient(180deg, #ffffff 0%, #ffdcef 42%, #ff9bd2 51%, #ffeaf5 64%, #ffffff 100%)">{{{{button}}}}</button>
</div>
</div>''', f'''
const NODES = {json.dumps(nodes)}, STEPS = {json.dumps(steps)}, YS = {json.dumps(ys)};
const left = 12 - n, dead = left === 0;
const goTo = (i) => this.setState({{ on: on.map((_, k) => (k < (n === i + 1 ? i : i + 1))), done: false }});
const at = dead ? [90, {ys[3]-GAP}] : n === 0 ? [48, YS[0]] : NODES[n - 1];
return {{ ...base, dead, awake: !dead && n >= 6, asleep: !dead && n < 6,
headline: dead ? 'Der Schweinehund gibt auf' : n < 6 ? 'Pst, der Schweinehund schläft' : 'Er ist wach. Jetzt schnell!',
message: dead ? 'Alle 12 Sätze gemacht.' : `Noch ${{left}} ${{left === 1 ? 'Satz' : 'Sätze'}} bis zum Schweinehund`,
foe: dead ? 'translate(256px, 218px) scale(.76, .32)' : 'translate(256px, 166px) scale(.68)',
you: `translate(${{at[0]}}px, ${{at[1]}}px)`, dash: `${{n ? STEPS[n - 1 + (dead ? 1 : 0)] || 0.1 : 0}} 3000`,
labels: EX.map((e, i) => ({{ t: `${{e.n}}, ${{e.d}}`, top: `${{YS[i] - 57}}px` }})),
nodes: NODES.map(([x, y], i) => ({{ x: `${{x - 22}}px`, y: `${{y - 22}}px`, on: i < n, r: EX[Math.floor(i / 3)].r, go: () => goTo(i), label: `${{EX[Math.floor(i / 3)].n}}, Satz ${{(i % 3) + 1}}`, bg: i < n ? '#3a0028' : '#ffffff', c: i < n ? '#ffffff' : '#3a0028', k: i < n ? 0.72 : 1, o: i === n - 1 && !dead ? 0 : 1 }})) }};''')

new = [('Schmelze.dc.html', '1+3 A Einschmelzen'), ('Kraftklau.dc.html', '1+3 B Kraft klauen'), ('Schleichweg.dc.html', '1+3 C Anschleichen')]
for i, (f, t) in enumerate(new):
    index['boards'][f] = {'x': i * 470, 'y': 964, 'w': 390, 'h': 844, 'title': t, 'is_interactive': True}
    index['order'].append(f)
with open(os.path.join(OUT, 'canvas.json'), 'w') as fh:
    json.dump(index, fh, ensure_ascii=False)
