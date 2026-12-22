'use strict';
const App = (() => {
  const N = window.Native;
  const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const $ = (id) => document.getElementById(id);
  let state;
  let view = 'today';
  let draft = null;      // Workout im Editor
  let lookupFor = '';    // Link, dessen Beschreibung gerade geladen wird
  let monthOffset = 0;
  let timer = null;

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k in el && k !== 'role') el[k] = v;
      else el.setAttribute(k, v);
    }
    el.append(...kids.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
    return el;
  }

  function load() {
    try { state = JSON.parse(N.load()); } catch (e) { state = null; }
    if (!state || !state.workouts) { state = Core.initial(); save(); }
    if (Core.upgrade(state, today())) save();
  }
  const save = () => N.save(JSON.stringify(state));
  const today = () => Core.day(new Date());
  const inMinutes = (e) => e.u === 's' && e.r >= 120 && e.r % 60 === 0;
  const doseText = (e) => `${e.s} × ${inMinutes(e) ? `${e.r / 60} Min.` : `${e.r}${e.u === 's' ? ' Sek.' : ''}`}`;
  const kilo = (n) => String(n).replace('.', ',');
  const readKilo = (text) => Math.max(0, Math.min(500, Math.round((parseFloat(text.replace(',', '.')) || 0) * 4) / 4));
  const shortDate = (key) => key.split('-').reverse().map(Number).join('.');
  const monthName = (d) => d.toLocaleDateString('de-CH', { month: 'long' });
  const mmss = (sec) => (sec < 100 ? String(sec) : `${Math.floor(sec / 60)}:${Core.pad(sec % 60)}`);
  const weekdayIndex = (d) => (d.getDay() + 6) % 7;

  let toastTimer;
  function toast(text) {
    $('toast').textContent = text;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2600);
  }

  /** Zahl mit Minus und Plus, die sich auch eintippen lässt. */
  function stepper(label, unit, value, step, change) {
    const input = h('input', { className: 'field', inputMode: 'decimal', value: kilo(value), 'aria-label': label, onchange: () => set(readKilo(input.value)) });
    function set(n) { value = Math.max(0, Math.min(500, n)); input.value = kilo(value); change(value); }
    return h('div', { className: 'stepper' }, h('button', { 'aria-label': `${label} weniger`, onclick: () => set(value - step) }, '−'), input,
      h('button', { 'aria-label': `${label} mehr`, onclick: () => set(value + step) }, '+'), h('span', {}, unit));
  }

  /* ---------- Heute ---------- */
  function ticks(id) {
    const t = state.ticks;
    if (!t || t.date !== today() || t.id !== id) state.ticks = { date: today(), id, on: {} };
    return state.ticks.on;
  }

  function week() {
    const now = new Date();
    const monday = Core.addDays(now, -weekdayIndex(now));
    return h('div', { className: 'week' }, DAYS.map((name, i) => {
      const key = Core.day(Core.addDays(monday, i));
      const done = !!state.log[key];
      const cls = [done && 'done', key === today() && 'today'].filter(Boolean).join(' ');
      return h('div', { className: cls, role: 'img', 'aria-label': `${name}: ${done ? 'gemacht' : 'offen'}` }, h('i'), name);
    }));
  }

  /* Der Heute-Bildschirm wird einmal gebaut und danach nur aktualisiert, damit die Figuren weich wachsen und schrumpfen. */
  let refreshToday = null;
  let chosen = -1; // von Hand gewählte Übung, sonst -1

  function todayWorkout() {
    const entry = state.log[today()];
    return (entry && state.workouts.find((x) => x.id === entry.id)) || Core.pick(state, today());
  }

  function todayView() {
    const w = todayWorkout();
    refreshToday = null;
    if (!w) {
      return h('div', { className: 'page' }, h('h1', {}, 'Kein Workout aktiv'), h('p', {}, 'Schalte unter Workouts mindestens eines ein.'),
        h('button', { className: 'main block', onclick: () => go('workouts') }, 'Zu den Workouts'));
    }
    const title = h('h1');
    const message = h('p', { role: 'status' });
    const scene = h('div', { className: 'scene' }, $('scene').content.cloneNode(true), h('span', { className: 'drop' }), h('span', { className: 'drop' }), h('span', { className: 'drop' }));
    const mine = h('i', { className: 'mine' });
    const his = h('i', { className: 'his' });
    const current = h('div');
    const cards = h('div', { className: 'cards' });
    const actions = h('div', { className: 'actions' });
    const weekBox = h('div');
    const total = w.ex.reduce((sum, e) => sum + e.s, 0);
    let shown = -1;

    refreshToday = () => {
      const entry = state.log[today()];
      const on = ticks(w.id);
      const open = (i) => Array.from({ length: w.ex[i].s }, (_, k) => k).filter((k) => !on[`${i}-${k}`]);
      const n = entry ? total : Object.keys(on).length;
      const left = total - n;
      const firstOpen = w.ex.findIndex((_, i) => open(i).length);
      if (chosen >= 0 && (!w.ex[chosen] || !open(chosen).length)) chosen = -1;
      const cur = chosen >= 0 ? chosen : Math.max(0, firstOpen);

      scene.style.setProperty('--p', String(n / total));
      scene.classList.toggle('won', left === 0);
      if (shown >= 0 && n > shown) { scene.classList.remove('steal'); void scene.offsetWidth; scene.classList.add('steal'); }
      shown = n;
      mine.style.flexGrow = String(n);
      mine.hidden = n === 0;
      his.style.flexGrow = String(left);
      his.hidden = left === 0;

      title.textContent = left === 0 ? 'Jetzt bist du der Grosse' : n * 2 >= total ? 'Du bist stärker' : 'Klau ihm die Kraft';
      message.textContent = left === 0 ? 'Vom Schweinehund ist nur ein Ferkel übrig.'
        : n === 0 ? `${w.title}, etwa ${Core.minutes(w.ex)} Minuten. Mit jedem Satz wächst du und er schrumpft.`
          : `${w.title}. Noch ${left} ${left === 1 ? 'Satz' : 'Sätze'}.`;

      if (left === 0) {
        const days = Core.streak(state, new Date());
        current.replaceChildren(h('div', { className: 'current' }, h('div', {}, h('h2', {}, 'Geschafft'), h('p', {}, entry ? entry.title : w.title)),
          h('div', { className: 'count' }, h('b', {}, String(days)), days === 1 ? 'Tag am Stück' : 'Tage am Stück')));
      } else {
        const e = w.ex[cur];
        const lib = Core.byName(e.n);
        current.replaceChildren(
          h('div', { className: 'current' },
            h('div', {}, h('h2', {}, e.n), h('p', {}, `Satz ${e.s - open(cur).length + 1} von ${e.s}`)),
            h('div', { className: 'count' }, h('b', {}, String(inMinutes(e) ? e.r / 60 : e.r)), inMinutes(e) ? 'Minuten' : e.u === 's' ? 'Sekunden' : 'Wdh.')),
          h('button', { className: 'main', onclick: () => doSet(w, cur, open(cur)[0]) }, e.u === 's' ? 'Zeit starten' : 'Satz gemacht'),
          lib && lib.w ? stepper('Gewicht', lib.w > 1 ? 'kg pro Hantel' : 'kg mit Stange', state.kg[e.n] || 0, lib.step, (kg) => {
            if (kg) state.kg[e.n] = kg; else delete state.kg[e.n];
            save(); fillCards();
          }) : '',
          lib ? h('p', { className: 'soft hint' }, lib.h) : '');
      }

      const fillCards = () => cards.replaceChildren(...w.ex.map((e, i) => {
        const missing = entry ? [] : open(i);
        const full = !missing.length;
        return h('button', {
          className: ['card', full && 'full', !full && i === cur && 'active'].filter(Boolean).join(' '), disabled: full,
          'aria-label': `${e.n}, ${e.s - missing.length} von ${e.s} Sätzen gemacht`,
          onclick: () => { chosen = i; refreshToday(); $('view').scrollTo({ top: 0, behavior: 'smooth' }); },
        }, h('b', {}, e.n), h('span', {}, doseText(e) + (state.kg[e.n] && (Core.byName(e.n) || {}).w ? ` mit ${kilo(state.kg[e.n])} kg` : ''), h('span', { className: 'pips' }, Array.from({ length: e.s }, (_, k) => h('i', { className: missing.includes(k) ? '' : 'on' })))));
      }));
      fillCards();

      actions.replaceChildren(...[
        w.url && h('button', { className: 'plain', onclick: () => N.openVideo(w.url) }, 'TikTok ansehen'),
        !entry && h('button', { className: 'plain', onclick: () => complete(w) }, 'Ganzes Workout abhaken'),
        (entry || n > 0) && h('button', { className: 'plain', onclick: () => undo(w) }, entry ? 'Haken wieder entfernen' : 'Letzten Satz zurücknehmen'),
        !entry && h('button', { className: 'plain', onclick: () => go('choose') }, 'Anderes Workout wählen'),
      ].filter(Boolean));
      weekBox.replaceChildren(week());
    };
    refreshToday();
    return [
      !N.notificationsAllowed() && h('button', { className: 'notice', onclick: () => N.openNotificationSettings() }, 'Benachrichtigungen sind aus. Antippen und erlauben.'),
      freshReview() && h('button', { className: 'notice calm', onclick: () => openStory(freshReview()) }, `Dein ${freshReview().name}-Rückblick ist da`),
      Core.liftDue(state, today()) && h('button', { className: 'notice calm', onclick: () => { testTab = 'lift'; go('test'); } }, state.lifts.length ? 'Dein monatlicher Krafttest ist fällig' : 'Finde heraus, wie viel du stemmst'),
      h('div', { className: 'fight' }, title, message, scene, h('div', { className: 'power' }, mine, his), h('div', { className: 'sides' }, h('span', {}, 'Du'), h('span', {}, 'Schweinehund')),
        current, cards, stepsBox(), actions, weekBox),
    ];
  }

  function doSet(w, i, k) {
    const e = w.ex[i];
    const mark = (endedAt) => {
      const on = ticks(w.id);
      if (state.log[today()]) return;
      on[`${i}-${k}`] = true;
      state.ticks.order = (state.ticks.order || []).filter((x) => x !== `${i}-${k}`).concat(`${i}-${k}`);
      const total = w.ex.reduce((sum, x) => sum + x.s, 0);
      if (Object.keys(on).length >= total) { complete(w); return; }
      save();
      const lib = Core.byName(e.n);
      const pause = lib && lib.p !== undefined ? lib.p : 60;
      // War das Handy gesperrt, läuft die Pause schon seit dem Ende der Zeit.
      const rest = pause - Math.floor((Date.now() - (endedAt || Date.now())) / 1000);
      if (rest > 0) startTimer('Pause', rest, null); else stopTimer();
      if (view === 'today') refreshToday();
    };
    if (e.u === 's') startTimer(e.n, e.r, mark, (Core.byName(e.n) || {}).cues); else mark();
  }

  function complete(w) {
    state.log[today()] = { id: w.id, title: w.title, ts: Date.now(), ex: Core.performed(state, w.ex) };
    save();
    N.clearReminder();
    stopTimer();
    if (view === 'today') { refreshToday(); $('view').scrollTo({ top: 0, behavior: 'smooth' }); }
  }

  /** Nimmt den Tageshaken zurück. Ist keiner gesetzt oder sind alle Sätze gemacht, auch den letzten Satz. */
  function undo(w) {
    const on = ticks(w.id);
    const wasDone = !!state.log[today()];
    delete state.log[today()];
    const total = w.ex.reduce((sum, x) => sum + x.s, 0);
    if (!wasDone || Object.keys(on).length >= total) {
      const last = (state.ticks.order || []).pop() || Object.keys(on).pop();
      delete on[last];
    }
    stopTimer();
    save();
    refreshToday();
  }

  /* ---------- Schritte ---------- */
  let steps = null;       // heutige Schritte, -1 bei Fehler, null solange unbekannt
  let stepsDenied = false;
  const swiss = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '’');

  function stepsBox() {
    const box = h('div', { id: 'steps' });
    fillSteps(box);
    N.readSteps();
    return box;
  }

  function fillSteps(box) {
    const status = N.stepsStatus();
    if (status === 'none') { box.replaceChildren(); return; }
    if (status === 'ask') {
      box.replaceChildren(h('h2', {}, 'Schritte'), h('p', {}, stepsDenied ? 'Die Erlaubnis fehlt noch. Du kannst sie in Health Connect geben.' : 'Zeig hier deine Schritte aus Samsung Health an.'),
        h('button', { className: 'plain', onclick: () => (stepsDenied ? N.openHealthConnect() : N.askSteps()) }, stepsDenied ? 'Health Connect öffnen' : 'Schritte verbinden'));
      return;
    }
    if (steps === null || steps <= 0) {
      box.replaceChildren(h('h2', {}, 'Schritte'), h('p', {}, steps === null ? 'Werden geladen …' : steps < 0 ? 'Health Connect hat nicht geantwortet.' : 'Heute noch keine Schritte. Bleibt das so, erlaube Samsung Health in Health Connect das Schreiben von Schritten.'),
        steps !== null && h('button', { className: 'plain', onclick: () => N.openHealthConnect() }, 'Health Connect öffnen') || '');
      return;
    }
    const goal = state.stepGoal;
    const left = goal - steps;
    const mine = h('i', { className: 'mine' });
    const rest = h('i');
    mine.style.flexGrow = String(Math.min(steps, goal));
    rest.style.flexGrow = String(Math.max(0, left));
    rest.hidden = left <= 0;
    box.replaceChildren(h('div', { className: 'current' }, h('div', {}, h('h2', {}, 'Schritte'), h('p', {}, left > 0 ? `Noch ${swiss(left)} bis ${swiss(goal)}` : `Ziel von ${swiss(goal)} erreicht`)),
      h('div', { className: 'count small' }, h('b', {}, swiss(steps)))), h('div', { className: 'power' }, mine, rest));
  }

  function onSteps(result) {
    if (!state.stepsFrom) { state.stepsFrom = Core.day(Core.addDays(new Date(), -29)); save(); }
    steps = result.count;
    stepsDenied = false;
    if ($('steps')) fillSteps($('steps'));
  }
  function onStepsDenied() {
    stepsDenied = true;
    if ($('steps')) fillSteps($('steps'));
  }

  /* ---------- Sporttest ---------- */
  let testTab = 'lift';
  function testView() {
    const tab = (id, name) => h('button', { 'aria-pressed': String(testTab === id), onclick: () => { testTab = id; render(); $('view').scrollTop = 0; } }, name);
    return h('div', { className: 'page' }, h('div', { className: 'tabs' }, tab('lift', 'Kraft'), tab('army', 'Sporttest')), testTab === 'lift' ? liftsView() : armyView());
  }

  /* ---------- Krafttest ---------- */
  let run = null; // laufender Test: { lift, est, stage, tries, kg, r }

  function liftsView() {
    const due = Core.liftDue(state, today());
    const doneToday = state.lifts.find((x) => x.d === today());
    return [h('h1', {}, 'Wie viel stemmst du?'),
      h('p', {}, 'Einmal im Monat. Du machst einen schweren Satz, und die App schätzt daraus, was du genau einmal schaffen würdest. Plane pro Übung etwa 10 Minuten ein.'),
      h('p', { className: 'soft' }, !state.lifts.length ? 'Noch kein Test gemacht.' : due ? 'Der nächste Test ist fällig.' : `Nächster Test ab ${shortDate(state.nextLift)}.`),
      Core.LIFTS.map((l) => {
        const all = Core.liftHistory(state, l.id);
        const last = all[all.length - 1];
        return h('div', { className: 'row' }, h('button', { className: 'open lift', onclick: () => startLift(l) },
          h('span', {}, h('b', {}, l.n), h('span', { className: 'soft' }, last ? `Getestet am ${shortDate(last.d)}` : 'Test starten')),
          last ? h('span', { className: 'num' }, h('b', {}, kilo(last.v)), l.unit) : ''));
      }),
      doneToday && !state.log[today()] && h('button', { className: 'main block', onclick: () => { complete({ id: 'krafttest', title: 'Krafttest', ex: [] }); go('today'); } }, 'Als heutiges Workout abhaken'),
      state.lifts.length > 0 && h('button', { className: 'plain', onclick: () => go('log') }, 'Fortschritt ansehen')];
  }

  function startLift(lift) {
    const last = Core.liftHistory(state, lift.id).pop();
    stopTimer();
    run = { lift, est: last ? last.v : 0, stage: last ? 0 : 'ask', tries: [], kg: lift.start, r: 5 };
    if (last) warmUp();
    go('lift');
  }
  /** Aufwärmgewichte: 8 Mal mit der Hälfte, 4 Mal mit 70 %, danach der schwere Satz. */
  function warmUp() {
    const step = Core.byName(run.lift.ex).step;
    run.kg = Core.nearest(run.stage === 0 ? run.est * 0.5 : run.stage === 1 ? run.est * 0.7 : Core.weightFor(run.est, 5), step);
    run.r = 5;
  }

  function liftView() {
    const { lift, stage } = run;
    const step = Core.byName(lift.ex).step;
    const next = (to, pause) => { run.stage = to; warmUp(); if (pause) startTimer('Pause', pause, null); render(); $('view').scrollTop = 0; };
    const back = h('button', { className: 'plain', onclick: () => { stopTimer(); go('test'); } }, stage === 'done' ? 'Alle Übungen' : 'Test abbrechen');
    const big = (n, text) => h('div', { className: 'huge' }, h('b', {}, n), h('span', {}, text));
    let body;
    if (stage === 'ask') {
      body = [h('p', {}, 'Welches Gewicht schaffst du sicher 10 Mal? Schätze lieber zu tief, der Test passt sich an.'),
        stepper('Gewicht', lift.unit, run.kg, step, (kg) => { run.kg = kg; }),
        h('button', { className: 'main', onclick: () => { if (!run.kg) { toast('Trag ein Gewicht ein.'); return; } run.est = Core.maximum(run.kg, 12); next(0); } }, 'Weiter')];
    } else if (stage === 0 || stage === 1) {
      body = [h('p', {}, `Aufwärmen, Satz ${stage + 1} von 2. ${stage ? '4' : '8'} Wiederholungen, ganz locker.`), big(kilo(run.kg), lift.unit),
        h('p', { className: 'soft' }, 'Geht es so leicht nicht, nimm das kleinste Gewicht, das du hast.'),
        h('button', { className: 'main', onclick: () => next(stage + 1, stage ? 120 : 60) }, 'Gemacht')];
    } else if (stage === 2) {
      body = [h('p', {}, `Schwerer Satz${run.tries.length ? `, Versuch ${run.tries.length + 1} von ${Core.MAX_TRIES}` : ''}. Mach so viele saubere Wiederholungen, wie du kannst. Hör auf, sobald die Technik nachlässt.`),
        run.tries.length ? h('p', { className: 'soft' }, run.tries[run.tries.length - 1].r ? 'Das war noch zu leicht für eine gute Schätzung. Nimm jetzt mehr.' : 'Das war zu schwer. Nimm jetzt weniger.') : '',
        h('label', {}, 'Gewicht auflegen'), stepper('Gewicht', lift.unit, run.kg, step, (kg) => { run.kg = kg; }),
        h('label', {}, 'Geschafft'), stepper('Wiederholungen', 'Wiederholungen', run.r, 1, (r) => { run.r = Math.round(r); }),
        h('button', { className: 'main', onclick: enter }, 'Eintragen')];
    } else {
      const all = Core.liftHistory(state, lift.id);
      const before = all[all.length - 2];
      const diff = before && run.result ? run.result.max - before.v : 0;
      const following = Core.LIFTS[Core.LIFTS.indexOf(lift) + 1];
      body = run.result ? [h('p', {}, 'So viel schaffst du geschätzt genau einmal:'), big(kilo(run.result.max), lift.unit),
        h('p', {}, before ? diff > 0 ? `${kilo(diff)} kg mehr als am ${shortDate(before.d)}.` : diff < 0 ? `${kilo(-diff)} kg weniger als am ${shortDate(before.d)}. Schlaf und Tagesform machen viel aus.` : `Gleich viel wie am ${shortDate(before.d)}.` : 'Das ist dein Startwert.'),
        h('p', { className: 'soft' }, `Gemessen mit ${kilo(run.result.kg)} kg, ${run.result.r} Mal. In den Workouts trainierst du jetzt mit ${kilo(state.kg[lift.ex])} ${lift.unit}.`)]
        : [h('p', {}, 'Heute gab es keinen gültigen Versuch. Probier es an einem anderen Tag mit weniger Gewicht.')];
      body.push(following ? h('button', { className: 'main', onclick: () => startLift(following) }, `Weiter mit ${following.n}`) : h('button', { className: 'main', onclick: () => go('test') }, 'Fertig'));
    }
    return h('div', { className: 'page liftrun' }, h('h1', {}, lift.n), body, stage !== 'done' && h('p', { className: 'soft' }, lift.h), back);
  }

  function enter() {
    if (!run.kg) { toast('Trag ein Gewicht ein.'); return; }
    run.tries.push({ kg: run.kg, r: run.r });
    const out = Core.afterTry(run.lift, run.tries);
    if (out.max || out.failed) {
      stopTimer();
      run.stage = 'done';
      run.result = out.failed ? null : out;
      if (run.result) { Core.saveLift(state, today(), run.lift, out); save(); }
    } else {
      run.kg = out.kg;
      run.r = 5;
      startTimer('Pause', 180, null);
    }
    render();
    $('view').scrollTop = 0;
  }

  function armyView() {
    const last = state.tests[state.tests.length - 1];
    const values = last ? { ...last.v } : {};
    const total = h('b');
    const verdict = h('p', { role: 'status' });
    const update = () => {
      const sum = Core.testTotal(values);
      total.textContent = String(sum);
      verdict.textContent = sum >= 110 ? 'Genug für die Magglinger Auszeichnung.' : sum >= 100 ? 'Genug für das Diplom.' : sum >= 80 ? 'Genug für das Sportabzeichen.' : sum > 0 ? `Noch ${80 - sum} Punkte bis 80.` : 'Trag ein, was du schon gemessen hast.';
    };
    const blocks = Core.TEST.map((t) => {
      const pts = h('span', { className: 'pts' });
      const next = h('p', { className: 'soft' });
      const mine = h('i', { className: 'mine' });
      const rest = h('i');
      const show = () => {
        const p = Core.points(t.id, values[t.id]);
        pts.textContent = `${p} von 25`;
        mine.style.flexGrow = String(p); mine.hidden = p === 0;
        rest.style.flexGrow = String(25 - p); rest.hidden = p === 25;
        const target = t.at[p];
        next.textContent = !values[t.id] ? t.h : p === 25 ? 'Volle Punktzahl' : `Der nächste Punkt kommt bei ${t.u === 'min' ? `${Math.floor(target / 60)}:${Core.pad(target % 60)} min` : `${target} ${t.u}`}.`;
        update();
      };
      const field = (id, label, value) => h('input', { className: 'field', id, type: 'number', inputMode: 'numeric', min: '0', value: value === undefined ? '' : String(value), 'aria-label': `${t.n}, ${label}`, oninput: read });
      const v = values[t.id];
      const a = field(`t-${t.id}`, t.u === 'min' ? 'Minuten' : t.u === 'cm' ? 'Zentimeter' : 'Sekunden', v && (t.u === 'min' ? Math.floor(v / 60) : v) || undefined);
      const b = t.u === 'min' && field(`t-${t.id}-s`, 'Sekunden', v ? v % 60 : undefined);
      function read() {
        const n = Math.max(0, parseInt(a.value, 10) || 0) * (b ? 60 : 1) + (b ? Math.max(0, Math.min(59, parseInt(b.value, 10) || 0)) : 0);
        if (n) values[t.id] = n; else delete values[t.id];
        show();
      }
      show();
      return h('section', { className: 'edit' }, h('div', { className: 'top' }, h('h2', {}, t.n), pts), h('div', { className: 'power' }, mine, rest), next,
        h('div', { className: 'nums' }, a, b ? 'min' : t.u, b || '', b ? 's' : ''));
    });
    update();
    return [h('div', { className: 'current' }, h('div', {}, h('h1', {}, 'Sporttest'), verdict), h('div', { className: 'count' }, total, 'von 125')),
      h('p', { className: 'soft' }, 'Sportabzeichen ab 80 Punkten, für Frauen ab 55. Punkte nach der Tabelle 2025 des BASPO.'),
      blocks,
      h('button', {
        className: 'main block', onclick: () => {
          if (!Object.keys(values).length) { toast('Trag mindestens ein Resultat ein.'); return; }
          state.tests = state.tests.filter((x) => x.d !== today()).concat({ d: today(), v: values });
          save(); render(); $('view').scrollTop = 0; toast('Resultate gespeichert');
        },
      }, 'Resultate speichern'),
      state.tests.length > 0 && h('div', { className: 'block' }, h('h2', {}, 'Bisher'), state.tests.slice().reverse().map((x) => h('p', {}, `${shortDate(x.d)}: ${Core.testTotal(x.v)} Punkte`)))];
  }

  /* ---------- Timer ---------- */
  function startTimer(label, seconds, done, cues) {
    stopTimer();
    // Lange Zeiten sind Läufe: Der Bildschirm darf ausgehen, das Ende meldet dann Android.
    if (seconds >= 120) N.timerAlert(seconds); else N.keepAwake(true);
    timer = { end: Date.now() + seconds * 1000, done, cues: (cues || []).slice() };
    const count = h('b', {}, mmss(seconds));
    const text = h('span', {}, label);
    $('timer').replaceChildren(count, text,
      h('button', { onclick: stopTimer }, done ? 'Abbrechen' : 'Überspringen'));
    $('timer').hidden = false;
    timer.id = setInterval(() => {
      const left = Math.ceil((timer.end - Date.now()) / 1000);
      count.textContent = mmss(Math.max(0, left));
      if (timer.cues.length && seconds - left >= timer.cues[0][0]) {
        const nth = (cues || []).length - timer.cues.length;
        text.textContent = timer.cues.shift()[1];
        if (navigator.vibrate) navigator.vibrate(nth ? [150, 120, 150] : 200);
      }
      if (left > 0) return;
      const finished = timer.done;
      const endedAt = timer.end;
      stopTimer();
      if (navigator.vibrate) navigator.vibrate(finished ? [200, 100, 200] : 200);
      if (finished) finished(endedAt);
    }, 200);
  }
  function stopTimer() {
    if (!timer) return;
    clearInterval(timer.id);
    timer = null;
    $('timer').hidden = true;
    N.keepAwake(false);
    N.clearTimerAlert();
  }

  /* ---------- Workouts ---------- */
  const names = (w) => w.ex.map((e) => e.n).join(', ') || 'Noch keine Übungen';

  function chooseView() {
    return h('div', { className: 'page' }, h('h1', {}, 'Was machst du heute?'),
      state.workouts.map((w) => h('div', { className: 'row' }, h('button', {
        className: 'open',
        onclick: () => { state.override = { date: today(), id: w.id }; chosen = -1; stopTimer(); save(); go('today'); },
      }, h('h2', {}, w.title), h('p', { className: 'soft' }, names(w))))),
      h('button', { className: 'plain', onclick: () => go('today') }, 'Zurück'));
  }

  function workoutsView() {
    return h('div', { className: 'page' }, h('h1', {}, 'Workouts'),
      h('p', { className: 'soft' }, 'Eingeschaltete Workouts wechseln sich ab.'),
      h('button', { className: 'main block', onclick: () => go('add') }, 'Workout hinzufügen'),
      state.workouts.map((w) => h('div', { className: w.active === false ? 'row off' : 'row' },
        h('button', { className: 'open', onclick: () => edit(w) }, h('h2', {}, w.title), h('p', { className: 'soft' }, names(w))),
        h('button', {
          className: 'switch', role: 'switch', 'aria-checked': String(w.active !== false), 'aria-label': `${w.title} einplanen`,
          onclick: () => { w.active = w.active === false; save(); render(); },
        }))));
  }

  function addView() {
    const input = h('textarea', { className: 'field', id: 'paste', placeholder: 'Liegestütze 3x10\nKniebeugen 3x15\nPlank 3x30 Sek' });
    return h('div', { className: 'page' }, h('h1', {}, 'Workout hinzufügen'),
      h('p', {}, 'Am schnellsten geht es in TikTok: Teilen antippen und Dranbleiben auswählen.'),
      h('label', { htmlFor: 'paste' }, 'Oder TikTok-Link oder Übungen einfügen'), input,
      h('button', { className: 'main block', onclick: () => (input.value.trim() ? fromText(input.value) : input.focus()) }, 'Workout erstellen'),
      h('button', { className: 'plain', onclick: () => go('workouts') }, 'Zurück'));
  }

  function fromText(text) {
    const p = Core.parse(text);
    draft = { id: '', title: p.title, ex: p.ex, url: p.url, src: p.url ? 'tiktok' : 'eigen', active: true };
    lookupFor = '';
    if (p.url && !p.ex.length) { lookupFor = p.url; N.lookup(p.url); }
    go('edit');
  }

  function onLookup(result) {
    if (!lookupFor || result.asked !== lookupFor || !draft) return;
    lookupFor = '';
    if (result.url) draft.url = result.url;
    if (result.caption) {
      const p = Core.parse(result.caption);
      if (!draft.title) draft.title = p.title;
      if (!draft.ex.length) draft.ex = p.ex;
    }
    if (!draft.title && result.author) draft.title = `Workout von ${result.author}`;
    draft.lookupFailed = !!result.error;
    if (view === 'edit') render();
  }

  function edit(w) {
    draft = JSON.parse(JSON.stringify(w));
    lookupFor = '';
    go('edit');
  }

  function editView() {
    const d = draft;
    const exists = !!d.id;
    const number = (e, key, max, label) => h('input', {
      className: 'field', type: 'number', inputMode: 'numeric', value: String(e[key]), 'aria-label': label,
      onchange: (ev) => { e[key] = Math.max(1, Math.min(max, parseInt(ev.target.value, 10) || 1)); ev.target.value = e[key]; },
    });
    let hint = null;
    if (lookupFor) hint = 'Beschreibung wird von TikTok geladen …';
    else if (d.url && !d.ex.length) {
      hint = d.lookupFailed
        ? 'TikTok war nicht erreichbar. Der Link ist da, tippe unten die Übungen aus dem Video an.'
        : 'In der Beschreibung stehen keine Übungen. Schau das Video an und tippe unten an, was darin vorkommt.';
    }
    const custom = h('input', { className: 'field', id: 'custom', placeholder: 'z. B. Archer Push-ups 3x5' });
    const used = new Set(d.ex.map((e) => e.n));
    return h('div', { className: 'page' }, h('h1', {}, exists ? 'Workout bearbeiten' : 'Neues Workout'),
      d.url && h('button', { className: 'plain', onclick: () => N.openVideo(d.url) }, 'TikTok ansehen'),
      hint && h('p', { role: 'status' }, hint),
      h('label', { htmlFor: 'title' }, 'Name'),
      h('input', { className: 'field', id: 'title', value: d.title, maxLength: 80, oninput: (ev) => { d.title = ev.target.value; } }),
      d.ex.length > 0 && h('label', {}, 'Übungen'),
      d.ex.map((e, i) => h('div', { className: 'edit' }, h('h2', {}, e.n),
        h('div', { className: 'nums' }, number(e, 's', 20, 'Sätze'), '×', number(e, 'r', 3600, 'Menge'),
          h('button', { className: 'unit', 'aria-label': 'Einheit wechseln', onclick: () => { e.u = e.u === 's' ? 'x' : 's'; render(); } }, e.u === 's' ? 'Sek.' : 'Wdh.'),
          h('button', { className: 'remove', onclick: () => { d.ex.splice(i, 1); render(); } }, 'Entfernen')))),
      h('label', { htmlFor: 'custom' }, 'Übung ergänzen'), custom,
      h('button', {
        className: 'plain', onclick: () => {
          const text = custom.value.trim();
          if (!text) { custom.focus(); return; }
          const found = Core.parse(text).ex;
          d.ex.push(...(found.length ? found : [{ n: text.slice(0, 60), s: 3, r: 10, u: 'x' }]));
          render();
        },
      }, 'Ergänzen'),
      h('div', { className: 'chips' }, Core.LIBRARY.filter((x) => !used.has(x.n)).map((x) => h('button', {
        className: 'chip', onclick: () => { d.ex.push({ n: x.n, s: x.s, r: x.r, u: x.u }); render(); },
      }, x.n))),
      h('button', { className: 'main block', onclick: () => store(exists) }, 'Workout speichern'),
      h('div', { className: 'actions' },
        h('button', { className: 'plain', onclick: () => go('workouts') }, 'Abbrechen'),
        exists && h('button', { className: 'plain bad', onclick: remove }, 'Workout löschen')));
  }

  function store(exists) {
    if (!draft.ex.length) { toast('Füge mindestens eine Übung hinzu.'); return; }
    const w = { id: draft.id || `w${Date.now()}`, title: draft.title.trim() || 'Mein Workout', src: draft.src, active: draft.active !== false, ex: draft.ex };
    if (draft.url) w.url = draft.url;
    if (exists) {
      state.workouts[state.workouts.findIndex((x) => x.id === w.id)] = w;
      if (state.ticks && state.ticks.id === w.id) delete state.ticks;
    } else state.workouts.unshift(w);
    save();
    go('workouts');
    toast('Workout gespeichert');
  }

  let removeArmed = 0;
  function remove() {
    if (Date.now() - removeArmed > 4000) { removeArmed = Date.now(); toast('Zum Löschen noch einmal antippen.'); return; }
    removeArmed = 0;
    state.workouts = state.workouts.filter((x) => x.id !== draft.id);
    save();
    go('workouts');
    toast('Workout gelöscht');
  }

  /* ---------- Fortschritt ---------- */
  function svg(tag, props, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
    el.append(...kids);
    return el;
  }

  /** Kurve einer einzelnen Messreihe [{ d, v }]. Antippen zeigt den nächstgelegenen Wert. */
  function curve(title, unit, list) {
    const last = list[list.length - 1];
    const gain = last.v - list[0].v;
    const value = h('b', {}, kilo(last.v));
    const first = `Seit ${shortDate(list[0].d)}: ${gain > 0 ? '+' : gain < 0 ? '−' : '±'}${kilo(Math.abs(gain))}`;
    const note = h('p', { className: 'soft' }, list.length < 2 ? `Getestet am ${shortDate(last.d)}. Ab dem zweiten Test entsteht hier eine Kurve.` : first);
    const head = h('div', { className: 'current' }, h('div', {}, h('h3', {}, title), note), h('div', { className: 'count small' }, value, unit));
    if (list.length < 2) return h('section', { className: 'curve' }, head);
    const W = 372, H = 96, time = (d) => new Date(d).getTime();
    const lo = Math.min(...list.map((p) => p.v)), hi = Math.max(...list.map((p) => p.v));
    const at = list.map((p) => [8 + (W - 16) * (time(p.d) - time(list[0].d)) / (time(last.d) - time(list[0].d)), hi === lo ? H / 2 : 12 + (H - 30) * (1 - (p.v - lo) / (hi - lo))]);
    const dot = svg('circle', { r: 6, class: 'dot' });
    const line = svg('line', { y1: 0, y2: H, class: 'cross' });
    const place = (i, active) => {
      dot.setAttribute('cx', at[i][0]); dot.setAttribute('cy', at[i][1]);
      line.setAttribute('x1', at[i][0]); line.setAttribute('x2', at[i][0]);
      line.classList.toggle('on', active);
      value.textContent = kilo(list[i].v);
      note.textContent = active ? `Am ${shortDate(list[i].d)}` : first;
    };
    const path = at.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L');
    const plot = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'plot', role: 'img', 'aria-label': `${title}: ${list.map((p) => `${shortDate(p.d)} ${kilo(p.v)}`).join(', ')}` },
      svg('path', { d: `M${path}L${W - 8} ${H - 1}L8 ${H - 1}Z`, class: 'wash' }), svg('line', { x1: 0, x2: W, y1: H - 1, y2: H - 1, class: 'base' }), line,
      svg('path', { d: `M${path}`, class: 'data' }), dot);
    const move = (ev) => {
      const box = plot.getBoundingClientRect();
      const x = (ev.clientX - box.left) / box.width * W;
      place(at.reduce((b, p, i) => (Math.abs(p[0] - x) < Math.abs(at[b][0] - x) ? i : b), 0), true);
    };
    plot.addEventListener('pointerdown', move);
    plot.addEventListener('pointermove', move);
    for (const end of ['pointerleave', 'pointercancel']) plot.addEventListener(end, () => place(list.length - 1, false));
    place(list.length - 1, false);
    return h('section', { className: 'curve' }, head, plot);
  }

  function weeksChart() {
    const now = new Date();
    const monday = Core.addDays(now, -weekdayIndex(now));
    const weeks = Array.from({ length: 8 }, (_, i) => {
      const start = Core.addDays(monday, (i - 7) * 7);
      return { start, n: Array.from({ length: 7 }, (_, k) => state.log[Core.day(Core.addDays(start, k))]).filter(Boolean).length };
    });
    return h('div', { className: 'weeks', role: 'img', 'aria-label': weeks.map((w) => `Woche ab ${shortDate(Core.day(w.start))}: ${w.n}`).join(', ') }, weeks.map((w) => {
      const bar = h('i');
      bar.style.height = `${w.n * 14}px`;
      return h('div', {}, h('b', {}, String(w.n)), bar, h('span', {}, `${w.start.getDate()}.${w.start.getMonth() + 1}.`));
    }));
  }

  function logView() {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const prefix = Core.day(first).slice(0, 8);
    const done = Object.keys(state.log).filter((d) => d.startsWith(prefix)).length;
    const n = Core.streak(state, now);
    const move = (by) => () => { monthOffset += by; render(); };
    const lifts = Core.LIFTS.map((l) => [l, Core.liftHistory(state, l.id)]).filter(([, list]) => list.length);
    const periods = reviewPeriods();
    return h('div', { className: 'page' }, h('h1', {}, n ? `${n} ${n === 1 ? 'Tag' : 'Tage'} am Stück` : 'Heute neu starten'),
      h('div', { className: 'teaser' }, h('h2', {}, 'Dein Rückblick'), h('p', {}, 'Alles, was du geschafft hast, als kleine Show.'),
        h('div', { className: 'actions' }, periods.map((p) => h('button', { className: 'pill', onclick: () => openStory(p) }, p.name)))),
      h('h2', { className: 'block' }, 'Kraft'),
      lifts.length ? lifts.map(([l, list]) => curve(l.n, l.unit, list)) : h('p', { className: 'soft' }, 'Nach dem ersten Krafttest siehst du hier, wie viel du stemmst.'),
      h('button', { className: 'plain', onclick: () => { testTab = 'lift'; go('test'); } }, 'Zum Krafttest'),
      state.tests.length > 0 && [h('h2', { className: 'block' }, 'Sporttest'), curve('Punkte', 'von 125', state.tests.map((x) => ({ d: x.d, v: Core.testTotal(x.v) })))],
      h('h2', { className: 'block' }, 'Workouts pro Woche'), weeksChart(),
      h('h2', { className: 'block' }, 'Kalender'),
      h('p', { className: 'soft' }, 'Vergessen abzuhaken? Tippe den Tag an.'),
      h('div', { className: 'month' },
        h('button', { 'aria-label': 'Monat zurück', onclick: move(-1) }, '‹'),
        h('h2', {}, first.toLocaleDateString('de-CH', { month: 'long', year: 'numeric' })),
        h('button', { 'aria-label': 'Monat vor', disabled: monthOffset >= 0, onclick: move(1) }, '›')),
      h('div', { className: 'cal' }, DAYS.map((d) => h('span', { className: 'head' }, d)),
        Array.from({ length: weekdayIndex(first) }, () => h('span')),
        Array.from({ length: count }, (_, i) => {
          const key = prefix + Core.pad(i + 1);
          const cls = [state.log[key] && 'on', key === today() && 'now'].filter(Boolean).join(' ');
          return h('button', {
            className: cls, disabled: key > today(), 'aria-pressed': String(!!state.log[key]),
            onclick: () => {
              if (key === today()) { go('today'); return; }
              if (state.log[key]) { delete state.log[key]; toast('Haken entfernt'); } else { state.log[key] = { id: '', title: 'Nachgetragen', ts: Date.now() }; toast('Tag nachgetragen'); }
              save(); render();
            },
          }, String(i + 1));
        })),
      h('p', { className: 'block' }, done === 1 ? '1 Workout in diesem Monat' : `${done} Workouts in diesem Monat`));
  }

  /* ---------- Rückblick ---------- */
  function period(first, last, name) { return { first, last, name, year: first.getMonth() !== last.getMonth() }; }
  const monthPeriod = (d) => period(new Date(d.getFullYear(), d.getMonth(), 1), new Date(d.getFullYear(), d.getMonth() + 1, 0), monthName(d));
  const hasLog = (p) => Object.keys(state.log).some((d) => d >= Core.day(p.first) && d <= Core.day(p.last));

  /** Angeboten werden dieser und der letzte Monat sowie das Jahr, im Januar das vergangene. Leere Zeiträume fallen weg. */
  function reviewPeriods() {
    const now = new Date();
    const y = now.getMonth() ? now.getFullYear() : now.getFullYear() - 1;
    const list = [monthPeriod(now), monthPeriod(new Date(now.getFullYear(), now.getMonth() - 1, 1)), period(new Date(y, 0, 1), new Date(y, 11, 31), `Jahr ${y}`)].filter(hasLog);
    return list.length ? list : [monthPeriod(now)];
  }
  /** In den ersten fünf Tagen weist der Heute-Bildschirm auf den Rückblick des letzten Monats hin, bis er angesehen ist. */
  function freshReview() {
    const now = new Date();
    if (now.getDate() > 5) return null;
    const p = monthPeriod(new Date(now.getFullYear(), now.getMonth() - 1, 1));
    return state.reviewed !== Core.day(p.first) && hasLog(p) ? p : null;
  }

  let story = null; // { period, slides, at, steps }

  function openStory(p) {
    stopTimer();
    story = { period: p, at: 0, steps: 0 };
    if (!p.year) { state.reviewed = Core.day(p.first); save(); }
    if (N.stepsStatus() === 'ok') {
      // Health Connect gibt nur Daten ab 30 Tagen vor der Erlaubnis heraus.
      if (!state.stepsFrom) { state.stepsFrom = Core.day(Core.addDays(new Date(), -29)); save(); }
      const [y, m, d] = state.stepsFrom.split('-').map(Number);
      const from = Math.max(p.first.getTime(), new Date(y, m - 1, d).getTime());
      const to = Math.min(Date.now(), Core.addDays(p.last, 1).getTime());
      if (from < to) N.readStepsBetween(from, to);
    }
    buildStory();
    $('story').hidden = false;
    showSlide(0);
  }
  function closeStory() { story = null; $('story').hidden = true; $('story').replaceChildren(); render(); }

  function onStepsBetween(result) {
    if (!story || result.count <= 0) return;
    story.steps = result.count;
    buildStory();
    showBars();
  }

  const figure = (cls, beaten) => {
    const el = $('scene').content.querySelector(`.${cls}`).cloneNode(true);
    el.setAttribute('class', `star ${cls}${beaten ? ' beaten' : ''}`);
    return el;
  };

  function buildStory() {
    const p = story.period;
    const r = Core.review(state, Core.day(p.first), Core.day(p.last));
    const title = p.year ? `Dein ${p.first.getFullYear()}` : `Dein ${p.name}`;
    const big = (text) => h('b', { className: ['mega', text.length > 6 ? 'longer' : text.length > 4 ? 'long' : '', text[0] === '+' ? 'plus' : ''].filter(Boolean).join(' ') }, text);
    const slides = [];
    const add = (color, ...kids) => slides.push({ color, kids });
    const n = r.days.length;
    if (!n) {
      add('blue', h('h2', {}, title), h('p', {}, 'Hier ist noch nichts passiert. Hak dein erstes Workout ab, dann gibt es etwas zu zeigen.'), figure('foe'));
      story.slides = slides;
      return;
    }
    add('blue', h('h2', {}, title), h('p', {}, 'Der Schweinehund hat es nicht leicht gehabt.'), figure('you'));
    const marks = p.year
      ? Array.from({ length: 12 }, (_, m) => r.days.filter((d) => +d.slice(5, 7) === m + 1).length).map((c, m) => h('i', { className: c ? 'on' : '' }, String(c), h('span', {}, 'JFMAMJJASOND'[m])))
      : Array.from({ length: p.last.getDate() }, (_, i) => h('i', { className: r.days.includes(Core.day(Core.addDays(p.first, i))) ? 'on' : '' }));
    add('navy', h('p', {}, 'Du hast dich aufgerafft, und zwar'), big(String(n)), h('h2', {}, 'Mal'), h('div', { className: p.year ? 'marks year' : 'marks' }, marks));
    if (r.best > 1) add('hot', h('p', {}, 'Deine längste Serie'), big(String(r.best)), h('h2', {}, 'Tage am Stück'), h('p', {}, 'So lange hatte er nichts zu melden.'));
    if (r.kilos) {
      const thing = Core.heavyAs(r.kilos);
      add('chrome', h('p', {}, 'Mit Hanteln und Langhantel hast du'), big(swiss(Math.round(r.kilos))), h('h2', {}, 'Kilogramm bewegt'), thing && h('p', {}, `Das ist etwa so schwer wie ${thing}.`));
    }
    const strong = r.lifts[0];
    if (strong) {
      add('blue', h('p', {}, strong.gain > 0 ? `Am meisten zugelegt: ${strong.n}` : `Dein Maximum: ${strong.n}`), big(strong.gain > 0 ? `+${kilo(strong.gain)}` : kilo(strong.max)), h('h2', {}, strong.unit),
        h('ul', {}, r.lifts.map((l) => h('li', {}, h('span', {}, l.n), h('b', {}, `${kilo(l.max)} ${l.unit}`)))));
    }
    if (r.top.length) add('navy', h('h2', {}, 'Deine Lieblinge'), h('p', {}, 'Ob du willst oder nicht, davon hast du am meisten gemacht.'), h('ol', {}, r.top.map(([name, sets]) => h('li', {}, h('span', {}, name), h('b', {}, `${sets} ${sets === 1 ? 'Satz' : 'Sätze'}`)))));
    if (story.steps) {
      const from = state.stepsFrom > Core.day(p.first) ? `Gezählt seit ${shortDate(state.stepsFrom)}.` : 'Alles zu Fuss.';
      add('hot', h('p', {}, 'Dazu kommen'), big(swiss(story.steps)), h('h2', {}, 'Schritte'), h('p', {}, from));
    }
    const facts = [['Workouts', n], ['Sätze', r.sets], ['Kilogramm', r.kilos && swiss(Math.round(r.kilos))], ['Längste Serie', r.best > 1 && `${r.best} Tage`], ['Schritte', story.steps && swiss(story.steps)], ['Deine Zeit', r.time]].filter((x) => x[1]);
    add('blue', h('h2', {}, title), figure('foe', true), h('ul', {}, facts.map(([k, v]) => h('li', {}, h('span', {}, k), h('b', {}, String(v))))), h('p', {}, 'Mach einen Screenshot, wenn du damit angeben willst.'));
    story.slides = slides;
  }

  function showBars() {
    const bars = $('story').querySelector('.bars');
    if (bars) bars.replaceChildren(...story.slides.map((_, i) => h('i', { className: i < story.at ? 'past' : i === story.at ? 'now' : '' }, h('span', { onanimationend: () => step(1) }))));
  }
  function showSlide(i) {
    story.at = i;
    const s = story.slides[i];
    $('story').className = s.color;
    $('story').replaceChildren(h('div', { className: 'bars' }),
      h('button', { className: 'back', 'aria-label': 'Zurück', onclick: () => step(-1) }), h('button', { className: 'next', 'aria-label': 'Weiter', onclick: () => step(1) }),
      h('div', { className: 'slide', role: 'status' }, s.kids.filter(Boolean)), h('button', { className: 'close', 'aria-label': 'Schliessen', onclick: closeStory }, '×'));
    showBars();
  }
  function step(by) {
    if (!story || Date.now() - heldUntil < 100) return;
    const i = story.at + by;
    if (i >= story.slides.length) closeStory(); else showSlide(Math.max(0, i));
  }
  // Gedrückt halten hält die Show an, das Loslassen blättert dann nicht weiter.
  let heldSince = 0, heldUntil = 0;
  $('story').addEventListener('pointerdown', () => { heldSince = Date.now(); $('story').classList.add('hold'); });
  for (const end of ['pointerup', 'pointercancel']) $('story').addEventListener(end, () => {
    if (Date.now() - heldSince > 350) heldUntil = Date.now();
    $('story').classList.remove('hold');
  });

  /* ---------- Erinnerungen ---------- */
  function remindersView() {
    const allowed = N.notificationsAllowed();
    return h('div', { className: 'page' }, h('h1', {}, 'Erinnerungen'),
      h('p', { className: 'soft' }, 'Hast du schon abgehakt, bleibt die zweite Erinnerung an diesem Tag stumm.'),
      state.reminders.map((r, i) => h('div', { className: r.on ? 'row' : 'row off' },
        h('input', {
          type: 'time', className: 'time', value: `${Core.pad(r.h)}:${Core.pad(r.m)}`, 'aria-label': `Uhrzeit ${i + 1}`,
          onchange: (ev) => {
            const [hh, mm] = ev.target.value.split(':').map(Number);
            if (Number.isInteger(hh) && Number.isInteger(mm)) { r.h = hh; r.m = mm; save(); toast('Uhrzeit gespeichert'); } else render();
          },
        }),
        h('button', { className: 'switch', role: 'switch', 'aria-checked': String(r.on), 'aria-label': `Erinnerung ${i + 1}`, onclick: () => { r.on = !r.on; save(); render(); } }))),
      N.stepsStatus() !== 'none' && h('div', {}, h('label', { htmlFor: 'goal' }, 'Schrittziel pro Tag'), h('input', {
        className: 'field', id: 'goal', type: 'number', inputMode: 'numeric', value: String(state.stepGoal),
        onchange: (ev) => { state.stepGoal = Math.max(500, Math.min(60000, parseInt(ev.target.value, 10) || 8000)); ev.target.value = state.stepGoal; save(); toast('Schrittziel gespeichert'); },
      })),
      !allowed && h('div', { className: 'block' }, h('h2', {}, 'Benachrichtigungen sind aus'), h('p', {}, 'Ohne diese Erlaubnis kann dich die App nicht erinnern.'),
        h('button', { className: 'plain', onclick: () => N.openNotificationSettings() }, 'Benachrichtigungen erlauben')),
      !N.batteryUnrestricted() && h('div', { className: 'block' }, h('h2', {}, 'Akku-Sparmodus ausnehmen'),
        h('p', {}, 'Samsung legt selten genutzte Apps schlafen. Mit dieser Ausnahme kommen Erinnerungen pünktlich.'),
        h('button', { className: 'plain', onclick: () => N.allowBattery() }, 'Ausnahme erlauben')),
      allowed && h('div', { className: 'block' }, h('h2', {}, 'Ausprobieren'), h('p', {}, 'Schickt dir in 10 Sekunden eine Test-Erinnerung. Du kannst das Handy so lange sperren.'),
        h('button', { className: 'plain', onclick: () => { N.testReminder(); toast('Test kommt in 10 Sekunden'); } }, 'Test-Erinnerung senden')));
  }

  /* ---------- Rahmen ---------- */
  const VIEWS = { today: todayView, choose: chooseView, workouts: workoutsView, test: testView, lift: liftView, add: addView, edit: editView, log: logView, reminders: remindersView };
  const TABS = [['today', 'Heute'], ['workouts', 'Workouts'], ['test', 'Test'], ['log', 'Fortschritt'], ['reminders', 'Erinnern']];
  const PARENT = { choose: 'today', add: 'workouts', edit: 'workouts', lift: 'test' };

  function render() {
    const top = $('view').scrollTop;
    $('view').replaceChildren(...[VIEWS[view]()].flat().filter(Boolean));
    $('view').scrollTop = top;
    const tab = PARENT[view] || view;
    $('nav').replaceChildren(...TABS.map(([id, name]) => {
      const b = h('button', { onclick: () => go(id) }, name);
      if (id === tab) b.setAttribute('aria-current', 'page');
      return b;
    }));
  }
  function go(next) {
    if (next === 'log') monthOffset = 0;
    if (next !== 'edit') { draft = null; lookupFor = ''; }
    view = next;
    render();
    $('view').scrollTop = 0;
  }

  function onShare() { const text = N.takeShared(); if (text) fromText(text); }
  function onResume() {
    const before = todayKey();
    load();
    if (story) return;
    if (view === 'today' && refreshToday && before === todayKey()) { refreshToday(); if ($('steps')) fillSteps($('steps')); N.readSteps(); }
    else if (view !== 'edit' && view !== 'add' && view !== 'test' && view !== 'lift') render();
  }
  /** Ändert sich, sobald der Heute-Bildschirm neu gebaut werden muss. */
  function todayKey() {
    return JSON.stringify([today(), todayWorkout(), N.notificationsAllowed(), Core.liftDue(state, today()), !!freshReview()]);
  }
  function onBack() {
    if (story) { closeStory(); return true; }
    if (view === 'today') return false;
    go(PARENT[view] || 'today');
    return true;
  }

  load();
  render();
  onShare();
  return { onShare, onResume, onBack, onLookup, onSteps, onStepsBetween, onStepsDenied };
})();
window.App = App;
