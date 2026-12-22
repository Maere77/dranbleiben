"""Erzeugt die fünf Designvorlagen als Artboards unter project/."""
import json, math, os, random, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'project')

LOGIC = '''
const EX = [
{ n: 'Liegestütze', r: '8', u: 'Wdh.', d: '3 × 8' },
{ n: 'Kniebeugen', r: '15', u: 'Wdh.', d: '3 × 15' },
{ n: 'Plank', r: '30', u: 'Sekunden', d: '3 × 30 s' },
{ n: 'Glute Bridge', r: '12', u: 'Wdh.', d: '3 × 12' }
];
class Component extends DCLogic {
state = { on: START, done: false, cur: CUR };
tap(i, k) {
const on = this.state.on.slice();
on[i * 3 + k] = !on[i * 3 + k];
this.setState({ on, done: false });
}
next(i) {
const on = this.state.on.slice();
const k = [0, 1, 2].find((x) => !on[i * 3 + x]);
if (k === undefined) return;
on[i * 3 + k] = true;
let cur = i;
if (k === 2) { const open = [0, 1, 2, 3].find((e) => [0, 1, 2].some((x) => !on[e * 3 + x])); if (open !== undefined) cur = open; }
this.setState({ on, cur });
}
finish() { this.setState(this.state.done ? { done: false, on: Array(12).fill(false), cur: 0 } : { done: true, on: Array(12).fill(true) }); }
renderVals() {
const { on, done, cur } = this.state;
const n = on.filter(Boolean).length;
const base = { finish: () => this.finish(), button: done ? 'Nochmals ansehen' : 'Workout abhaken' };
VALS
}
}
'''

def board(file, title, fonts, css, body, vals, start=5, cur=1):
    on = json.dumps([i < start for i in range(12)])
    logic = LOGIC.replace('START', on).replace('CUR', str(cur)).replace('VALS', vals.strip())
    html = f'''<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?{fonts}&amp;display=swap">
<style>
body{{margin:0}}
button{{font:inherit;color:inherit;border:0;background:none;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}}
{css}
@media (prefers-reduced-motion:reduce){{*{{animation:none!important;transition:none!important}}}}
</style>
</helmet>
{body.strip()}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":844}}}}'>{logic}</script>
</body>
</html>
'''
    with open(os.path.join(OUT, file), 'w') as f:
        f.write(html)

ROOT = 'position: relative; width: 390px; height: 844px; box-sizing: border-box; overflow: hidden;'

# ---------------------------------------------------------------- 1 Schweinehund
def sprite(rows, colors, px):
    rows = [r + r[::-1] for r in rows]
    w = len(rows[0]); assert all(len(r) == w for r in rows), [len(r) for r in rows]
    out = []
    for c, col in colors.items():
        d = ''
        for y, r in enumerate(rows):
            x = 0
            while x < w:
                if r[x] == c:
                    s = x
                    while x < w and r[x] == c: x += 1
                    d += f'M{s} {y}h{x-s}v1h-{x-s}z'
                else: x += 1
        if d: out.append(f'<path fill="{col}" d="{d}"></path>')
    return f'<svg aria-hidden="true" width="{w*px}" height="{len(rows)*px}" viewBox="0 0 {w} {len(rows)}" shape-rendering="crispEdges" style="display: block">{"".join(out)}</svg>'

DOG = ["..KKK.......", ".KBBBK.KKKKK", ".KBBBBKPPPPP", "KBBBBKPPPPPP", "KBBBKPPPPPPP", "KBBBKPKKKKPP", "KBBBKPWWKKPP", "KBBKPPPWKKPP",
       ".KBKPPPPPPPP", "..KKPPPKKKKK", "...KPPKSSSSS", "...KPPKSSKSS", "...KPPKSSKSS", "...KPPPKKKKK", "...KPPPPPPPP", "....KPPKKKKK",
       "...KDPPPWPPP", "..KDDPPPPPPP", "..KDPPPSSSSS", ".KDPPPSSSSSS", ".KDPPPSSSSSS", "KKPPPKSSSSSS", "KPPPPKKKKKKK", "KWKWKK......"]
HERO = ["........KKKK", ".......KHHHH", ".......KHHHH", ".......KRRRR", "..KKK..KTKTT", ".KTTTK.KTTTT", ".KTTK...KTTT", ".KTTK..KKTTT",
        ".KTTTKKTTTTT", ".KTTTTTTYYTT", "..KTTTTTYYYY", "...KKKTTYYYY", "......KTYYYY", "......KYYYYY", ".......KYYYY", ".......KYYYY",
        ".......KNNNN", "......KNNNNN", "......KNNNNK", "......KTTTK.", "......KTTTK.", "......KTTK..", ".....KRRRK.."]
dog = sprite(DOG, dict(K='#2b1626', B='#8a3b3f', P='#ff9fa8', D='#e0707f', S='#ffd0c9', W='#ffffff'), 7)
hero = sprite(HERO, dict(K='#2b1626', H='#5a2a22', R='#e8352e', T='#c97b4a', Y='#ffffff', N='#1746a2'), 6)
board('Main.dc.html', 'Schweinehund', 'family=Jersey+15',
 '''@keyframes hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
.hero{animation:hop 1s steps(2) infinite}
.move:active{transform:translate(3px,3px)}''',
 f'''
<div style="{ROOT} background: #ffb52e; color: #2b1626; font-family: 'Jersey 15', 'Courier New', monospace; font-weight: 400; font-size: 23px; line-height: 1.1">
<svg aria-hidden="true" width="390" height="430" viewBox="0 0 78 86" shape-rendering="crispEdges" style="position: absolute; left: 0; top: 0">
<path fill="#ff7a3d" d="M0 0h78v14h-78z"></path><path fill="#ff9436" d="M0 14h78v14h-78z"></path>
<path fill="#fff0b8" d="M28 26h10v2h3v3h2v12h-2v3h-3v2h-10v-2h-3v-3h-2v-12h2v-3h3z"></path>
<path fill="#d9472b" d="M0 46h6v-6h9v4h7v-9h10v7h8v-5h12v8h8v-10h9v6h9v20h-78z"></path>
<path fill="#2f8f83" d="M0 55h78v31h-78z"></path><path fill="#27796f" d="M0 60h20v2h-20zM34 66h30v2h-30zM6 76h24v2h-24zM52 80h26v2h-26z"></path>
<path fill="#1d5c55" d="M42 58h33v3h-33zM4 80h31v3h-31z"></path>
</svg>
<div style="position: absolute; left: 14px; top: 16px; width: 226px; box-sizing: border-box; padding: 10px 12px 12px; background: #fff6dc; border: 4px solid #2b1626">
<h1 style="margin: 0 0 8px; font-size: 26px; font-weight: 400; line-height: 1">Innerer Schweinehund</h1>
<div style="height: 14px; border: 3px solid #2b1626; background: #2b1626"><div style="height: 14px; background: #e8352e; transition: width .3s steps(5); width: {{{{hp}}}}"></div></div>
</div>
<div style="position: absolute; right: 16px; top: 120px; transition: transform .3s steps(4), opacity .3s; transform: {{{{dogMove}}}}; transform-origin: bottom">{dog}</div>
<div class="hero" style="position: absolute; left: 28px; top: 266px">{hero}</div>
<div style="position: absolute; left: 0; right: 0; top: 422px; bottom: 0; box-sizing: border-box; padding: 16px 14px 18px; background: #2b1626; display: flex; flex-direction: column; gap: 12px">
<p role="status" style="margin: 0; box-sizing: border-box; height: 74px; padding: 11px 14px; background: #fff6dc; font-size: 25px; line-height: 1.05">{{{{message}}}}</p>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; flex: 1">
<sc-for list="{{{{moves}}}}" as="m" hint-placeholder-count="4">
<button class="move" onClick="{{{{m.hit}}}}" style="text-align: left; padding: 10px 12px; box-sizing: border-box; background: {{{{m.bg}}}}; color: #2b1626; display: flex; flex-direction: column; justify-content: space-between">
<span style="font-size: 27px">{{{{m.n}}}}</span>
<span style="display: flex; justify-content: space-between; align-items: center; width: 100%"><span>{{{{m.d}}}}</span><span style="display: flex; gap: 5px">
<sc-for list="{{{{m.pips}}}}" as="p" hint-placeholder-count="3"><span style="width: 13px; height: 13px; border: 3px solid #2b1626; background: {{{{p}}}}"></span></sc-for></span></span>
</button>
</sc-for>
</div>
<button onClick="{{{{finish}}}}" style="height: 58px; background: #e8352e; color: #ffffff; font-size: 31px; box-shadow: inset 0 -6px 0 #a81f24">{{{{button}}}}</button>
</div>
</div>''',
 '''
const left = 12 - n;
return { ...base, hp: `${(left / 12) * 100}%`,
dogMove: left === 0 ? 'translateY(46px) scaleY(.45)' : `translateX(${n % 2 ? 6 : 0}px)`,
message: left === 0 ? 'Besiegt! Der Schweinehund macht heute keinen Mucks mehr.' : n === 0 ? 'Der Schweinehund will aufs Sofa. Wähle eine Attacke!' : `Treffer! Noch ${left} ${left === 1 ? 'Satz' : 'Sätze'}, dann liegt er flach.`,
moves: EX.map((e, i) => { const p = [0, 1, 2].map((k) => on[i * 3 + k]); return { ...e, hit: () => this.next(i), bg: p.every(Boolean) ? '#8fd3b6' : '#ffb52e', pips: p.map((x) => (x ? '#2b1626' : '#fff6dc')) }; }) };''')

# ---------------------------------------------------------------- 2 Muscle Beach
sun = ''.join(f'<rect x="-130" y="{y}" width="260" height="{h}" fill="#ff5a4e"></rect>' for y, h in [(20, 5), (42, 8), (66, 12), (93, 17)])
palm = lambda x, y, s, f: f'<g transform="translate({x} {y}) scale({s*f} {s})" fill="none" stroke="#0c3b46" stroke-linecap="round"><path stroke-width="11" d="M0 190C6 120 -4 60 16 0"></path><path stroke-width="0" fill="#0c3b46" d="M16 2C-10 -34 -52 -34 -76 -2C-46 -18 -14 -12 16 2C-22 -8 -56 14 -62 48C-40 18 -14 6 16 2C6 22 2 44 10 66C22 44 24 22 16 2C40 8 62 26 66 54C78 22 54 -4 16 2C48 -14 74 -10 94 10C84 -28 44 -42 16 2C22 -28 8 -52 -14 -62C-12 -38 -2 -14 16 2z"></path></g>'
board('Strand.dc.html', 'Muscle Beach', 'family=Shrikhand&amp;family=Outfit:wght@500;700',
 '''@keyframes sway{0%,100%{transform:rotate(-2.2deg)}50%{transform:rotate(2.2deg)}}
.rings{animation:sway 5s ease-in-out infinite;transform-origin:230px -160px}''',
 f'''
<div style="{ROOT} background: #ffe3b0; color: #0c3b46; font-family: Outfit, 'Trebuchet MS', sans-serif; font-weight: 500; font-size: 17px; line-height: 1.25">
<svg aria-hidden="true" width="390" height="430" viewBox="0 0 390 430" style="position: absolute; left: 0; top: 0">
<path fill="#ff5a4e" d="M0 0h390v430h-390z"></path>
<path fill="#ff7f50" d="M0 128h390v300h-390z"></path><path fill="#ffa552" d="M0 206h390v200h-390z"></path><path fill="#ffc35c" d="M0 268h390v130h-390z"></path>
<g style="transition: transform .7s cubic-bezier(.2,.8,.2,1); transform: {{{{sun}}}}"><circle r="118" fill="#fff0a8"></circle></g>
<path fill="#138a94" d="M0 326h390v104h-390z"></path>
<path fill="none" stroke="#ffe3b0" stroke-width="4" stroke-linecap="round" d="M150 342h118M120 356h52M196 356h94M160 370h30M214 370h48"></path>
<path fill="#0f6c78" d="M0 378C60 366 110 390 180 380S320 366 390 382V430H0z"></path>
<path fill="#ffe3b0" d="M0 404C70 388 130 414 210 402S330 392 390 404V430H0z"></path>
{palm(34, 222, 1.02, 1)}
<g transform="translate(526 0) scale(-1 1)"><g class="rings"><path fill="none" stroke="#0c3b46" stroke-width="3" d="M182 -10V262M284 -10V262"></path>
<g fill="none" stroke="#ffffff" stroke-width="7"><circle cx="182" cy="276" r="15"></circle><circle cx="284" cy="276" r="15"></circle></g>
<g fill="none" stroke="#0c3b46" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="13" d="M184 284L198 232L214 194M282 284L268 232L252 194"></path><path stroke-width="34" d="M225 200H241"></path><path stroke-width="30" d="M233 204V262"></path><path stroke-width="17" d="M228 274L286 312L346 300M238 270L300 300L356 284"></path></g>
<circle cx="233" cy="160" r="17" fill="#0c3b46"></circle><path d="M216 156h34" stroke="#ff5a4e" stroke-width="6"></path></g></g>
</svg>
<div style="position: absolute; left: 22px; right: 22px; top: 22px; color: #ffffff">
<h1 style="margin: 0; width: 210px; font: 400 31px/1.05 Shrikhand, Georgia, serif">Ganzkörper Basics</h1>
</div>
<div style="position: absolute; left: 22px; right: 22px; top: 428px; bottom: 20px; display: flex; flex-direction: column">
<p role="status" style="margin: 0 0 4px; font: 400 23px/1.2 Shrikhand, Georgia, serif; color: #c22f2a">{{{{message}}}}</p>
<sc-for list="{{{{rows}}}}" as="e" hint-placeholder-count="4">
<div style="flex: 1; display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #0c3b46">
<div><div style="font-size: 20px; font-weight: 700">{{{{e.n}}}}</div><div>{{{{e.d}}}}</div></div>
<div style="display: flex; gap: 6px"><sc-for list="{{{{e.sets}}}}" as="s" hint-placeholder-count="3">
<button onClick="{{{{s.tap}}}}" aria-pressed="{{{{s.on}}}}" aria-label="{{{{s.label}}}}" style="width: 46px; height: 46px; border-radius: 50%; font-weight: 700; border: 3px solid {{{{s.line}}}}; background: {{{{s.bg}}}}; color: {{{{s.ink}}}}; transition: background .2s">{{{{e.r}}}}</button>
</sc-for></div>
</div>
</sc-for>
<button onClick="{{{{finish}}}}" style="margin-top: 16px; height: 60px; flex: none; border-radius: 30px; background: #c22f2a; color: #ffffff; font: 400 23px/1 Shrikhand, Georgia, serif">{{{{button}}}}</button>
</div>
</div>''',
 '''
return { ...base, sun: `translate(150px, ${372 - n * 14.5}px)`,
message: n === 12 ? 'Die Sonne steht ganz oben' : n === 0 ? 'Mit jedem Satz steigt die Sonne' : `Noch ${12 - n} ${n === 11 ? 'Satz' : 'Sätze'} bis ganz oben`,
rows: EX.map((e, i) => ({ ...e, sets: [0, 1, 2].map((k) => { const x = on[i * 3 + k]; return { on: x, tap: () => this.tap(i, k), label: `${e.n}, Satz ${k + 1}`, bg: x ? '#138a94' : 'transparent', bg2: '', line: x ? '#138a94' : '#0c3b46', ink: x ? '#ffffff' : '#0c3b46', ...(x ? { bg: '#0f6c78', line: '#0f6c78' } : {}) }; }) })) };''')

# ---------------------------------------------------------------- 3 Flüssigchrom
petals = '<sc-for list="{{petals}}" as="p" hint-placeholder-count="12"><circle cx="{{p.x}}" cy="{{p.y}}" r="26" style="transition: transform .6s cubic-bezier(.3,1.6,.5,1); transform-box: fill-box; transform-origin: center; transform: {{p.t}}"></circle></sc-for>'
board('Chrom.dc.html', 'Flüssigchrom', 'family=Unbounded:wght@500;800&amp;family=Instrument+Sans:wght@500;600', '',
 f'''
<div style="{ROOT} background: #1a2bff; color: #ffffff; font-family: 'Instrument Sans', Arial, sans-serif; font-weight: 500; font-size: 17px; line-height: 1.25; padding: 24px 20px 20px; display: flex; flex-direction: column">
<h1 style="margin: 0; font: 800 31px/1.05 Unbounded, 'Arial Black', sans-serif; letter-spacing: -.03em; position: relative">Ganzkörper Basics</h1>
<svg aria-hidden="true" width="390" height="352" viewBox="0 0 390 352" style="margin: -4px 0 -8px -20px; flex: none; overflow: visible">
<defs>
<filter id="chrome" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b"></feGaussianBlur>
<feColorMatrix in="b" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 24 -11" result="shape"></feColorMatrix>
<feGaussianBlur in="shape" stdDeviation="13" result="height"></feGaussianBlur>
<feDiffuseLighting in="height" surfaceScale="30" diffuseConstant="1.05" lighting-color="#ffffff" result="rough"><feDistantLight azimuth="238" elevation="48"></feDistantLight></feDiffuseLighting>
<feGaussianBlur in="rough" stdDeviation="1.8" result="light"></feGaussianBlur>
<feComponentTransfer in="light" result="bands"><feFuncR type="table" tableValues="0.02 0.55 0.95 0.25 0.05 0.6 0.98 0.72 1 1"></feFuncR><feFuncG type="table" tableValues="0.03 0.62 0.97 0.32 0.08 0.68 0.98 0.8 1 1"></feFuncG><feFuncB type="table" tableValues="0.25 0.95 1 0.85 0.4 0.95 1 0.98 1 1"></feFuncB></feComponentTransfer>
<feSpecularLighting in="height" surfaceScale="12" specularConstant="1.1" specularExponent="38" lighting-color="#ffffff" result="spec"><feDistantLight azimuth="238" elevation="55"></feDistantLight></feSpecularLighting>
<feComposite in="bands" in2="shape" operator="in" result="metal"></feComposite>
<feComposite in="spec" in2="shape" operator="in" result="gloss"></feComposite>
<feMerge><feMergeNode in="metal"></feMergeNode><feMergeNode in="gloss"></feMergeNode></feMerge>
</filter>
</defs>
<ellipse cx="195" cy="334" rx="112" ry="11" fill="#0d17a8"></ellipse>
<g filter="url(#chrome)"><circle cx="195" cy="172" r="{{{{core}}}}"></circle>{petals}</g>
</svg>
<p role="status" style="margin: 0 0 6px; font: 500 17px/1.3 Unbounded, 'Arial Black', sans-serif; letter-spacing: -.02em">{{{{message}}}}</p>
<div style="flex: 1; display: flex; flex-direction: column">
<sc-for list="{{{{rows}}}}" as="e" hint-placeholder-count="4">
<div style="flex: 1; display: flex; align-items: center; justify-content: space-between">
<div style="display: flex; flex-direction: column"><span style="font-size: 19px; font-weight: 600">{{{{e.n}}}}</span><span>{{{{e.d}}}}</span></div>
<div style="display: flex; gap: 6px"><sc-for list="{{{{e.sets}}}}" as="s" hint-placeholder-count="3">
<button onClick="{{{{s.tap}}}}" aria-pressed="{{{{s.on}}}}" aria-label="{{{{s.label}}}}" style="width: 54px; height: 44px; border-radius: 22px; font-weight: 600; box-sizing: border-box; border: 2px solid #ffffff; background: {{{{s.bg}}}}; color: {{{{s.ink}}}}">{{{{e.r}}}}</button>
</sc-for></div>
</div>
</sc-for>
</div>
<button onClick="{{{{finish}}}}" style="margin-top: 10px; height: 60px; flex: none; border-radius: 30px; color: #0a1250; font: 800 18px/1 Unbounded, 'Arial Black', sans-serif; letter-spacing: -.02em; background: linear-gradient(180deg, #ffffff 0%, #d5dcff 42%, #9fb0ff 50%, #eef1ff 62%, #ffffff 100%); box-shadow: inset 0 0 0 2px #ffffff">{{{{button}}}}</button>
</div>''',
 '''
return { ...base, core: 26 + n * 2.2,
petals: on.map((x, i) => { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; return { x: Math.round(195 + Math.cos(a) * 112), y: Math.round(172 + Math.sin(a) * 112), t: x ? `translate(${Math.round(-Math.cos(a) * 22)}px, ${Math.round(-Math.sin(a) * 22)}px) scale(1.62)` : 'scale(.62)' }; }),
message: n === 12 ? 'Alles verschmolzen' : `${n} von 12 Sätzen verschmolzen`,
rows: EX.map((e, i) => ({ ...e, sets: [0, 1, 2].map((k) => { const x = on[i * 3 + k]; return { on: x, tap: () => this.tap(i, k), label: `${e.n}, Satz ${k + 1}`, bg: x ? '#ffffff' : 'transparent', ink: x ? '#1a2bff' : '#ffffff' }; }) })) };''')

# ---------------------------------------------------------------- 4 Grosse Zahl
board('Zahl.dc.html', 'Grosse Zahl', 'family=Anybody:wdth,wght@50..150,400..900',
 '''.big:active .num{transform:scale(.94)}''',
 f'''
<div style="{ROOT} background: {{{{bg}}}}; color: #17090f; font-family: Anybody, Impact, sans-serif; font-weight: 600; font-size: 18px; line-height: 1.15; transition: background .35s">
<div style="position: absolute; left: 0; right: 0; bottom: 0; height: {{{{level}}}}; background: {{{{fill}}}}; transition: height .5s cubic-bezier(.2,.9,.2,1), background .35s"></div>
<button class="big" onClick="{{{{hit}}}}" aria-label="{{{{hitLabel}}}}" style="position: absolute; left: 0; top: 0; width: 390px; height: 664px; box-sizing: border-box; padding: 26px 20px 0; text-align: left; display: flex; flex-direction: column; justify-content: space-between; color: #17090f">
<span style="font-size: 46px; font-weight: 900; font-stretch: 75%; line-height: .95">{{{{name}}}}</span>
<span class="num" style="display: block; align-self: center; font-size: {{{{size}}}}; font-weight: 900; font-stretch: {{{{stretch}}}}; line-height: .8; letter-spacing: -.04em; transition: transform .12s">{{{{number}}}}</span>
<span style="display: flex; justify-content: space-between; align-items: flex-end; font-size: 24px; font-weight: 800; padding-bottom: 8px"><span>{{{{unit}}}}</span><span>{{{{setText}}}}</span></span>
</button>
<div style="position: absolute; left: 0; right: 0; bottom: 0; height: 180px; box-sizing: border-box; padding: 12px 20px 20px; display: flex; flex-direction: column; justify-content: space-between">
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px"><sc-for list="{{{{tabs}}}}" as="t" hint-placeholder-count="4">
<button onClick="{{{{t.pick}}}}" aria-pressed="{{{{t.active}}}}" style="height: 66px; display: flex; flex-direction: column; justify-content: space-between; text-align: left; box-shadow: inset 0 {{{{t.bar}}}} 0 #17090f; padding-top: 14px; box-sizing: border-box; font-size: 15px; font-weight: 700; font-stretch: 75%"><span>{{{{t.n}}}}</span><span>{{{{t.count}}}}</span></button>
</sc-for></div>
<button onClick="{{{{finish}}}}" style="height: 62px; background: #17090f; color: #ffffff; font-size: 23px; font-weight: 800; font-stretch: 100%">{{{{button}}}}</button>
</div>
</div>''',
 '''
const LOOK = [['#ffc2b0', '#ff5a36', '400px', '150%'], ['#ffd6ec', '#ff7ac1', '430px', '60%'], ['#bfe3ff', '#45a8ff', '430px', '56%'], ['#fff0a3', '#ffd000', '430px', '62%']];
const e = EX[cur], look = LOOK[cur];
const count = (i) => [0, 1, 2].filter((k) => on[i * 3 + k]).length;
const c = count(cur);
return { ...base, name: e.n, number: e.r, unit: e.u, bg: look[0], fill: look[1], size: look[2], stretch: look[3],
level: `${Math.round(180 + (c / 3) * 664)}px`, hit: () => this.next(cur), hitLabel: `${e.n}, ${e.r} ${e.u}, nächsten Satz abhaken`,
setText: c === 3 ? 'Geschafft' : `Satz ${c + 1} von 3`,
tabs: EX.map((x, i) => ({ n: x.n, active: i === cur, bar: i === cur ? '8px' : '2px', count: `${count(i)}/3`, pick: () => this.setState({ cur: i }) })) };''')

# ---------------------------------------------------------------- 5 Sternbild
P = [(146, 306), (232, 306), (150, 262), (227, 262), (164, 218), (214, 218), (189, 246), (189, 150), (146, 112), (236, 108), (110, 66), (284, 62)]
L = [(0, 2), (2, 4), (1, 3), (3, 5), (4, 5), (4, 6), (5, 6), (4, 7), (5, 7), (7, 8), (8, 10), (7, 9), (9, 11)]
random.seed(4)
dust = ''.join(f'<circle cx="{random.randint(4,386)}" cy="{random.randint(4,420)}" r="{random.choice([.7,.9,1.2,1.6])}" opacity="{random.choice([.35,.5,.8])}"></circle>' for _ in range(120))
def ticks(r1, r2, n, skip=0):
    return ''.join(f'M{195+math.cos(a)*r1:.1f} {190+math.sin(a)*r1:.1f}L{195+math.cos(a)*r2:.1f} {190+math.sin(a)*r2:.1f}' for a in [2*math.pi*i/n for i in range(n)])
board('Sternbild.dc.html', 'Sternbild', 'family=Marcellus&amp;family=Alegreya+Sans:wght@500;700',
 '''@keyframes turn{to{transform:rotate(360deg)}}
.dial{animation:turn 240s linear infinite;transform-origin:195px 190px}''',
 f'''
<div style="{ROOT} background: #0a3338; color: #ffe9df; font-family: 'Alegreya Sans', 'Gill Sans', sans-serif; font-weight: 500; font-size: 18px; line-height: 1.2">
<svg aria-hidden="true" width="390" height="430" viewBox="0 0 390 430" style="position: absolute; left: 0; top: 0">
<defs><radialGradient id="glow"><stop offset="0" stop-color="#1f6a6c"></stop><stop offset="1" stop-color="#0a3338"></stop></radialGradient><radialGradient id="halo"><stop offset="0" stop-color="#ffc9b0" stop-opacity=".75"></stop><stop offset="1" stop-color="#ffc9b0" stop-opacity="0"></stop></radialGradient></defs>
<circle cx="195" cy="190" r="240" fill="url(#glow)"></circle>
<g fill="#ffe9df">{dust}</g>
<g class="dial" fill="none" stroke="#e8a58c"><circle cx="195" cy="190" r="178" stroke-width="1.5"></circle><circle cx="195" cy="190" r="164" stroke-width=".8"></circle><path stroke-width=".9" d="{ticks(164,171,120)}"></path><path stroke-width="1.6" d="{ticks(164,178,24)}"></path></g>
<g fill="none" stroke="#e8a58c" stroke-width=".7" opacity=".55"><path d="M17 190H373M195 12V368"></path><ellipse cx="195" cy="190" rx="164" ry="58"></ellipse><ellipse cx="195" cy="190" rx="58" ry="164"></ellipse></g>
<sc-for list="{{{{lines}}}}" as="l" hint-placeholder-count="13"><line x1="{{{{l.a}}}}" y1="{{{{l.b}}}}" x2="{{{{l.c}}}}" y2="{{{{l.d}}}}" stroke="#ffe9df" stroke-width="{{{{l.w}}}}" stroke-dasharray="{{{{l.dash}}}}" opacity="{{{{l.o}}}}"></line></sc-for>
<sc-for list="{{{{stars}}}}" as="s" hint-placeholder-count="12"><g style="{{{{s.pos}}}}"><circle r="24" fill="url(#halo)" opacity="{{{{s.o}}}}"></circle><path fill="{{{{s.fill}}}}" stroke="#ffe9df" stroke-width="1" d="M0 -11L2.6 -2.6L11 0L2.6 2.6L0 11L-2.6 2.6L-11 0L-2.6 -2.6z"></path></g></sc-for>
</svg>
<div style="position: absolute; left: 24px; right: 24px; top: 382px; bottom: 20px; display: flex; flex-direction: column">
<h1 style="margin: 0; text-align: center; font: 400 35px/1.1 Marcellus, Georgia, serif">Ganzkörper Basics</h1>
<p role="status" style="margin: 6px 0 4px; text-align: center; font-size: 19px; color: #ffc9b0">{{{{message}}}}</p>
<sc-for list="{{{{rows}}}}" as="e" hint-placeholder-count="4">
<div style="flex: 1; display: flex; align-items: center; justify-content: space-between; border-top: 1px solid #3d7373">
<div style="display: flex; align-items: baseline; gap: 10px"><span style="font: 400 21px/1.1 Marcellus, Georgia, serif">{{{{e.n}}}}</span><span style="color: #ffc9b0">{{{{e.d}}}}</span></div>
<div style="display: flex"><sc-for list="{{{{e.sets}}}}" as="s" hint-placeholder-count="3">
<button onClick="{{{{s.tap}}}}" aria-pressed="{{{{s.on}}}}" aria-label="{{{{s.label}}}}" style="width: 44px; height: 48px; display: grid; place-items: center"><svg aria-hidden="true" width="30" height="30" viewBox="-13 -13 26 26"><path fill="{{{{s.fill}}}}" stroke="#ffc9b0" stroke-width="1.3" d="M0 -12L3 -3L12 0L3 3L0 12L-3 3L-12 0L-3 -3z"></path></svg></button>
</sc-for></div>
</div>
</sc-for>
<button onClick="{{{{finish}}}}" style="margin-top: 10px; height: 58px; flex: none; background: #ffc9b0; color: #0a3338; font: 400 22px/1 Marcellus, Georgia, serif">{{{{button}}}}</button>
</div>
</div>''',
 f'''
const P = {json.dumps(P)};
const L = {json.dumps(L)};
return {{ ...base,
message: n === 12 ? 'Der Handstand steht am Himmel' : `Noch ${{12 - n}} ${{n === 11 ? 'Stern' : 'Sterne'}} bis zum Handstand`,
lines: L.map(([a, b]) => {{ const x = on[a] && on[b]; return {{ a: P[a][0], b: P[a][1], c: P[b][0], d: P[b][1], w: x ? 2.4 : 1, dash: x ? 'none' : '2 6', o: x ? 1 : 0.55 }}; }}),
stars: P.map((p, i) => ({{ pos: {{ transform: `translate(${{p[0]}}px, ${{p[1]}}px) scale(${{on[i] ? 1.15 : 0.7}})`, transition: 'transform .5s cubic-bezier(.3,1.8,.5,1)' }}, o: on[i] ? 1 : 0, fill: on[i] ? '#ffe9df' : '#0a3338' }})),
rows: EX.map((e, i) => ({{ ...e, sets: [0, 1, 2].map((k) => {{ const x = on[i * 3 + k]; return {{ on: x, tap: () => this.tap(i, k), label: `${{e.n}}, Satz ${{k + 1}}`, fill: x ? '#ffc9b0' : 'transparent' }}; }}) }})) }};''', start=9)

files = [('Main.dc.html', '1 Schweinehund'), ('Strand.dc.html', '2 Muscle Beach'), ('Chrom.dc.html', '3 Flüssigchrom'), ('Zahl.dc.html', '4 Grosse Zahl'), ('Sternbild.dc.html', '5 Sternbild')]
now = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
index = {'v': 3, 'createdOnFiles': {'v': 1, 'at': now}, 'title': 'Dranbleiben, fünf Designvorlagen', 'launch': {'view': 'canvas'}, 'pages': [],
         'boards': {f: {'x': i * 470, 'y': 0, 'w': 390, 'h': 844, 'title': t, 'is_interactive': True} for i, (f, t) in enumerate(files)},
         'order': [f for f, _ in files], 'notes': {}, 'designSystems': []}
with open(os.path.join(OUT, 'canvas.json'), 'w') as f:
    json.dump(index, f, ensure_ascii=False)
