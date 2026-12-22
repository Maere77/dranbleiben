'use strict';
/* Reine Logik ohne Oberfläche: Übungen, Startworkouts, Texterkennung, Tagesauswahl. */
const Core = (() => {
  // [Name, Sätze, Menge, Einheit ('x' = Wiederholungen, 's' = Sekunden), Hinweis, Suchmuster, Zusätze]
  // Zusätze: p = Pause in Sekunden, cues = Ansagen während der Zeit, step = Gewichtsschritt in kg,
  // w = wie oft das eingetragene Gewicht pro Wiederholung bewegt wird (zwei Hanteln: 2, zusätzlich pro Seite: 4)
  const LIBRARY = [
    ['Standweitsprung', 4, 4, 'x', 'Aus dem Stand mit beiden Beinen ab, Arme mitschwingen, weich landen. Miss ab und zu deine Weite.', 'standweitspr(?:ung|(?:ü|ue)nge)|broad ?jumps?', { p: 90 }],
    ['Explosive Liegestütze', 3, 6, 'x', 'So schnell hochdrücken, dass sich die Hände lösen. Das trainiert den Medizinballstoss.', '(?:explosive|clap(?:ping)?|plyo) (?:push ?ups?|liegest(?:ü|ue)tzen?)', { p: 90 }],
    ['Brett Blau: Brust', 3, 10, 'x', 'Griffe am Liegestützbrett in die blauen Löcher stecken.', 'brett blau(?:: brust)?'],
    ['Brett Rot: Schultern', 3, 8, 'x', 'Griffe am Liegestützbrett in die roten Löcher stecken.', 'brett rot(?:: schultern)?'],
    ['Brett Grün: Trizeps', 3, 8, 'x', 'Griffe am Liegestützbrett in die grünen Löcher stecken, Ellbogen nah am Körper.', 'brett gr(?:ü|ue)n(?:: trizeps)?'],
    ['Brett Gelb: Rücken', 3, 8, 'x', 'Griffe am Liegestützbrett in die gelben Löcher stecken.', 'brett gelb(?:: r(?:ü|ue)cken)?'],
    ['Langhantel-Kniebeugen', 3, 8, 'x', 'Stange auf dem oberen Rücken. Gewicht so wählen, dass du noch zwei schaffen würdest.', '(?:langhantel|barbell|back) ?(?:kniebeugen?|squats?)', { p: 120, w: 1, step: 2.5 }],
    ['Kreuzheben', 3, 6, 'x', 'Rücken gerade, Stange nah an den Beinen. Leicht anfangen.', 'kreuzheben|dead ?lifts?', { p: 120, w: 1, step: 2.5 }],
    ['Langhantel-Rudern', 3, 10, 'x', 'Oberkörper vorgebeugt, Rücken gerade, Stange zum Bauch ziehen.', '(?:langhantel ?rudern)|(?:barbell|bent over) rows?', { p: 90, w: 1, step: 2.5 }],
    ['Hantel-Bodendrücken', 3, 8, 'x', 'Rückenlage am Boden, Hanteln schnell hoch und langsam zurück.', '(?:hantel )?bodendr(?:ü|ue)cken|floor ?press', { p: 90, w: 2, step: 1 }],
    ['Hantel-Schulterdrücken', 3, 8, 'x', 'Bauch fest, nicht ins Hohlkreuz fallen.', '(?:hantel )?schulterdr(?:ü|ue)cken|(?:overhead|shoulder|military) press', { p: 90, w: 2, step: 1 }],
    ['Hantel-Ausfallschritte', 3, 8, 'x', 'Pro Seite. Hanteln hängen seitlich.', 'hantel ausfallschritte?|dumbbell lunges?', { p: 90, w: 4, step: 1 }],
    ['Rumpfkrafttest üben', 4, 30, 's', 'Unterarmstütz. Hebe jede Sekunde abwechselnd einen Fuss 2 bis 5 cm an.', 'rumpfkrafttest(?: (?:ü|ue)ben)?'],
    ['Einbeinstand', 2, 60, 's', 'Zuerst links, dann rechts, Hände hinter dem Rücken. Nach 10 s vibriert es: Augen zu. Nach 20 s zweimal: Kopf in den Nacken. Stell dich neben eine Wand.', 'einbeinstand', { p: 15, cues: [[10, 'Augen schliessen'], [20, 'Kopf in den Nacken']] }],
    ['Einlaufen', 1, 300, 's', 'Ganz locker, du kannst dabei reden.', 'einlaufen|warm ?up run', { p: 0 }],
    ['Schnelle Intervalle', 4, 180, 's', 'Zügig, aber so, dass du alle vier schaffst. In der Pause gehen.', 'schnelle intervalle|intervalle', { p: 120 }],
    ['Auslaufen', 1, 300, 's', 'Locker austraben.', 'auslaufen|cool ?down', { p: 0 }],
    ['Lockerer Dauerlauf', 1, 1500, 's', 'So langsam, dass du in ganzen Sätzen reden kannst. Gehpausen sind erlaubt.', '(?:lockerer )?dauerlauf|joggen|jogging', { p: 0 }],
    ['Enge Liegestütze', 3, 8, 'x', 'Hände schulterbreit oder enger, Ellbogen nah am Körper.', '(?:diamond|close grip|narrow|enge) (?:push ?ups?|liegest(?:ü|ue)tzen?)'],
    ['Pike Push-ups', 3, 6, 'x', 'Hüfte hoch, Kopf senkt sich zwischen die Hände.', 'pike push ?ups?'],
    ['Erhöhte Liegestütze', 3, 10, 'x', 'Hände auf Bank oder Tisch. Je höher, desto leichter.', '(?:incline|erhöhte) (?:push ?ups?|liegest(?:ü|ue)tzen?)'],
    ['Liegestütze', 3, 8, 'x', 'Körper bleibt eine gerade Linie. Zu schwer? Hände auf eine Bank.', 'push ?ups?|press ?ups?|liegest(?:ü|ue)tzen?'],
    ['Dips', 3, 8, 'x', 'Schultern tief, nur so weit runter, wie es sich gut anfühlt.', '(?:bench |chair |trizeps ?|triceps )?dips?'],
    ['Chin-ups', 3, 5, 'x', 'Untergriff, Brust Richtung Stange.', 'chin ?ups?'],
    ['Klimmzüge', 3, 5, 'x', 'Aus dem langen Arm ziehen, ohne Schwung.', 'pull ?ups?|klimmz(?:ü|ue)gen?|klimmzug'],
    ['Rudern am Tisch', 3, 8, 'x', 'Unter einem stabilen Tisch oder einer tiefen Stange, Körper gerade.', '(?:australian|inverted|bodyweight) (?:rows?|pull ?ups?)|rudern(?: am tisch)?'],
    ['Muscle-ups', 3, 3, 'x', 'Explosiv ziehen, dann über die Stange drücken.', 'muscle ?ups?'],
    ['Pistol Squats', 3, 5, 'x', 'Pro Seite. Zum Lernen an etwas festhalten.', 'pistol ?squats?|pistols'],
    ['Jump Squats', 3, 10, 'x', 'Weich landen, Knie über den Füssen.', '(?:jump(?:ing)?|squat) ?(?:squats?|jumps?)'],
    ['Bulgarian Split Squats', 3, 8, 'x', 'Pro Seite. Hinterer Fuss liegt erhöht.', '(?:bulgarian )?split ?squats?'],
    ['Kniebeugen', 3, 15, 'x', 'Fersen bleiben am Boden, Knie zeigen über die Zehen.', '(?:air )?squats?|kniebeugen?'],
    ['Ausfallschritte', 3, 10, 'x', 'Pro Seite. Vorderes Knie bleibt über dem Fuss.', '(?:walking |reverse )?lunges?|ausfallschritte?n?'],
    ['Wandsitzen', 3, 30, 's', 'Rücken an der Wand, Knie etwa im rechten Winkel.', 'wall ?sits?|wandsitz(?:en)?'],
    ['Glute Bridge', 3, 12, 'x', 'Hüfte strecken, oben kurz anspannen.', '(?:glute|hip) ?(?:bridges?|thrusts?)|beckenheben'],
    ['Wadenheben', 3, 15, 'x', 'Langsam absenken.', 'cal(?:f|ves) ?raises?|wadenheben'],
    ['Seitstütz', 3, 20, 's', 'Pro Seite. Hüfte hoch halten.', 'side ?planks?|seitst(?:ü|ue)tz'],
    ['Plank', 3, 30, 's', 'Bauch und Po anspannen, Hüfte nicht durchhängen lassen.', 'planks?|unterarmst(?:ü|ue)tz'],
    ['Hollow Hold', 3, 20, 's', 'Unterer Rücken bleibt am Boden.', 'hollow ?(?:body )?(?:holds?|rocks?)|hollow ?body'],
    ['L-Sit', 3, 10, 's', 'Arme gestreckt, Schultern nach unten drücken.', 'l ?sits?'],
    ['Handstand an der Wand', 3, 20, 's', 'Bauch zur Wand, Schultern lang machen.', '(?:wall )?handst(?:and|ands)(?: hold)?(?: an der wand)?'],
    ['Beinheben', 3, 8, 'x', 'Langsam absenken, Rücken nicht ins Hohlkreuz.', '(?:hanging |lying )?(?:leg|knee) ?raises?|beinheben'],
    ['Sit-ups', 3, 12, 'x', 'Ohne Schwung aufrichten.', 'sit ?ups?'],
    ['Crunches', 3, 15, 'x', 'Nur die Schulterblätter heben sich.', '(?:bicycle )?crunch(?:es)?'],
    ['Russian Twists', 3, 20, 'x', 'Oberkörper dreht mit, nicht nur die Arme.', 'russian ?twists?'],
    ['Dead Bug', 3, 10, 'x', 'Unterer Rücken bleibt fest am Boden.', 'dead ?bugs?'],
    ['Mountain Climbers', 3, 30, 's', 'Schultern über den Händen, Hüfte tief.', 'mountain ?climbers?|bergsteiger'],
    ['Burpees', 3, 8, 'x', 'Ruhiges Tempo, sauber landen.', 'burpees?'],
    ['Hampelmänner', 3, 40, 's', 'Locker bleiben und gleichmässig atmen.', 'jumping ?jacks?|hampelm(?:ä|ae)nner'],
    ['Superman', 3, 10, 'x', 'Arme und Beine heben, oben zwei Sekunden halten.', 'supermans?|supermen'],
    ['Inchworms', 2, 8, 'x', 'Mit den Händen vorlaufen, dann zurück zum Stand.', 'inch ?worms?'],
    ['Aushängen an der Stange', 3, 20, 's', 'Schultern aktiv, ruhig atmen.', '(?:dead|active) ?hangs?|aush(?:ä|ae)ngen(?: an der stange)?'],
    ['Tiefe Hocke halten', 2, 40, 's', 'Fersen am Boden, bei Bedarf festhalten.', 'deep ?squat ?hold|tiefe hocke(?: halten)?'],
    ['Katze-Kuh', 2, 10, 'x', 'Wirbel für Wirbel bewegen.', 'cat ?cows?|katze ?kuh'],
    ['Ausfallschritt mit Drehung', 2, 6, 'x', 'Pro Seite. Der Arm öffnet sich zur Decke.', "world'?s greatest stretch|ausfallschritt mit drehung"],
  ].map(([n, s, r, u, h, re, more]) => ({ n, s, r, u, h, re, ...more }));

  const byName = (name) => LIBRARY.find((x) => x.n.toLowerCase() === name.trim().toLowerCase());
  const make = (name, s, r) => {
    const x = byName(name);
    return { n: x.n, s: s || x.s, r: r || x.r, u: x.u };
  };

  const starters = () => [
    { id: 'start-ganz', title: 'Ganzkörper Basics', ex: [make('Liegestütze'), make('Kniebeugen'), make('Plank'), make('Glute Bridge')] },
    { id: 'start-druck', title: 'Brust und Schultern', ex: [make('Liegestütze'), make('Pike Push-ups'), make('Erhöhte Liegestütze', 2), make('Seitstütz')] },
    { id: 'start-beine', title: 'Beine', ex: [make('Kniebeugen'), make('Ausfallschritte'), make('Wandsitzen'), make('Wadenheben')] },
    { id: 'start-bauch', title: 'Bauch und Rumpf', ex: [make('Dead Bug'), make('Hollow Hold'), make('Beinheben'), make('Superman')] },
    { id: 'start-locker', title: 'Beweglich werden', ex: [make('Katze-Kuh'), make('Inchworms'), make('Ausfallschritt mit Drehung'), make('Tiefe Hocke halten')] },
  ].map((w) => ({ ...w, src: 'start', active: true }));

  /* Fitnesstest der Armee (FTA) für die Rekrutierung, Ausgabe 2025 des BASPO.
     at[i] ist der kleinste Wert für i + 1 Punkte. Längen in cm, Zeiten in Sekunden. */
  const steps = (from, to, by) => Array.from({ length: (to - from) / by + 1 }, (_, i) => from + i * by);
  const clock = (list) => list.split(' ').map((t) => { const [m, s] = t.split(':').map(Number); return m * 60 + s; });
  const TEST = [
    { id: 'jump', n: 'Standweitsprung', u: 'cm', h: 'Drei Versuche, der beste zählt. Gemessen wird von der Absprunglinie bis zur Ferse.', at: steps(165, 285, 5) },
    { id: 'ball', n: 'Medizinballstoss', u: 'cm', h: '2-kg-Ball im Sitzen mit beiden Händen stossen, Rücken an der Wand. Gemessen ab der Wand.', at: [...steps(410, 450, 10), ...steps(470, 850, 20)] },
    { id: 'balance', n: 'Einbeinstand', u: 's', h: 'Beide Beine zusammengezählt, pro Bein höchstens 60 s. Ab 10 s Augen zu, ab 20 s Kopf im Nacken.', at: [11, 14, 17, 20, 23, 26, 29, 31, 33, 35, 37, 39, 41, 43, 45, 47, 49, 51, 54, 58, 64, 71, 79, 88, 100] },
    { id: 'core', n: 'Rumpfkraft', u: 's', h: 'Unterarmstütz, jede Sekunde abwechselnd einen Fuss heben.', at: [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 145, 160, 175, 190, 210, 230, 250, 270, 290] },
    { id: 'run', n: 'Ausdauerlauf Rundbahn', u: 'min', h: 'Start mit 8,5 km/h, alle 200 m wird es 0,5 km/h schneller.', at: clock('1:00 1:25 2:45 4:00 4:36 5:12 6:21 7:27 7:58 8:29 9:29 10:27 11:22 12:15 13:07 13:56 14:44 15:31 16:16 16:38 17:00 17:42 18:23 19:03 19:42') },
    { id: 'shuttle', n: 'Pendellauf 20 m (Halle)', u: 'min', h: 'Ersetzt die Rundbahn bei schlechtem Wetter. Es zählt der bessere der beiden Läufe.', at: clock('1:00 1:25 2:05 2:45 3:22 4:00 5:12 5:46 6:21 7:27 7:58 8:29 8:59 9:29 9:58 10:27 10:54 11:22 11:48 12:15 13:07 13:31 13:56 14:44 15:30') },
  ];
  const points = (id, value) => (value > 0 ? TEST.find((t) => t.id === id).at.filter((x) => x <= value).length : 0);
  const testTotal = (v) => ['jump', 'ball', 'balance', 'core'].reduce((sum, id) => sum + points(id, v[id]), 0)
    + Math.max(points('run', v.run), points('shuttle', v.shuttle));

  /* Krafttest: Das Maximum wird aus wenigen schweren Wiederholungen geschätzt (Formel von Epley). Bis etwa 10 Wiederholungen ist das brauchbar genau. */
  const LIFTS = [
    { id: 'squat', n: 'Kniebeugen', ex: 'Langhantel-Kniebeugen', start: 20, unit: 'kg', h: 'Stange mitzählen. Nimm nur so viel, wie du ohne fremde Hilfe sicher auf den Rücken und wieder ablegen kannst.' },
    { id: 'dead', n: 'Kreuzheben', ex: 'Kreuzheben', start: 30, unit: 'kg', h: 'Stange mitzählen. Der Rücken bleibt gerade. Wird er rund, ist der Satz vorbei.' },
    { id: 'row', n: 'Rudern', ex: 'Langhantel-Rudern', start: 20, unit: 'kg', h: 'Stange mitzählen. Ohne Schwung ziehen, der Oberkörper bleibt ruhig.' },
    { id: 'floor', n: 'Bodendrücken', ex: 'Hantel-Bodendrücken', start: 8, unit: 'kg pro Hantel', h: 'Eine Hantel zählt, nicht beide zusammen. Du liegst am Boden, die Oberarme setzen unten kurz auf.' },
    { id: 'press', n: 'Schulterdrücken', ex: 'Hantel-Schulterdrücken', start: 6, unit: 'kg pro Hantel', h: 'Eine Hantel zählt, nicht beide zusammen. Im Stehen, ohne aus den Beinen zu schieben.' },
  ];
  const MAX_TRIES = 3;
  const maximum = (kg, reps) => (reps < 1 ? 0 : reps === 1 ? kg : kg * (1 + reps / 30));
  const weightFor = (max, reps) => max / (1 + reps / 30);
  const nearest = (kg, step) => Math.max(step, Math.round(kg / step) * step);
  const stepOf = (lift) => byName(lift.ex).step;

  /** Nächster Schritt nach den bisherigen Versuchen [{ kg, r }]: ein weiteres Gewicht oder das Ergebnis. */
  function afterTry(lift, tries) {
    const step = stepOf(lift);
    const last = tries[tries.length - 1];
    if ((last.r < 1 || last.r > 8) && tries.length < MAX_TRIES) {
      if (last.r < 1) return { kg: Math.max(step, Math.min(last.kg - step, nearest(last.kg * 0.9, step))) };
      return { kg: Math.max(last.kg + step, nearest(weightFor(maximum(last.kg, Math.min(last.r, 20)), 5), step)) };
    }
    const good = tries.filter((t) => t.r > 0).pop();
    return good ? { kg: good.kg, r: good.r, max: Math.round(maximum(good.kg, good.r) * 2) / 2 } : { failed: true };
  }

  /** Speichert ein Ergebnis und leitet daraus das Trainingsgewicht ab, mit zwei Wiederholungen Reserve. */
  function saveLift(state, date, lift, result) {
    let entry = state.lifts.find((x) => x.d === date);
    if (!entry) { entry = { d: date, v: {} }; state.lifts.push(entry); }
    entry.v[lift.id] = { kg: result.kg, r: result.r, max: result.max };
    const [y, m, d] = date.split('-').map(Number);
    state.nextLift = day(new Date(y, m - 1, d + 28));
    const step = stepOf(lift);
    const used = state.workouts.filter((w) => w.active !== false).concat(state.workouts).flatMap((w) => w.ex).find((e) => e.n === lift.ex && e.u === 'x');
    state.kg[lift.ex] = Math.max(step, Math.floor(weightFor(result.max, (used || byName(lift.ex)).r + 2) / step) * step);
  }
  const liftHistory = (state, id) => state.lifts.filter((x) => x.v[id]).map((x) => ({ d: x.d, v: x.v[id].max }));
  const liftDue = (state, date) => date >= (state.nextLift || '');

  /** Übungen eines Workouts mit den gerade benutzten Gewichten, so wie sie im Verlauf stehen. Gleich in Logic.markDone(). */
  const performed = (state, ex) => ex.map((e) => (state.kg[e.n] && (byName(e.n) || {}).w ? { ...e, kg: state.kg[e.n] } : { ...e }));

  /** Zahlen für den Rückblick, from und to sind Tage und zählen beide mit. */
  function review(state, from, to) {
    const days = Object.keys(state.log).filter((d) => d >= from && d <= to).sort();
    const sets = {};
    const hours = [0, 0, 0];
    let kilos = 0, streakNow = 0, best = 0, prev = '';
    for (const d of days) {
      const [y, m, n] = d.split('-').map(Number);
      streakNow = prev === day(new Date(y, m - 1, n - 1)) ? streakNow + 1 : 1;
      best = Math.max(best, streakNow);
      prev = d;
      const entry = state.log[d];
      const ex = entry.ex || (state.workouts.find((w) => w.id === entry.id) || { ex: [] }).ex;
      for (const e of ex) {
        sets[e.n] = (sets[e.n] || 0) + e.s;
        if (e.kg && e.u === 'x') kilos += e.s * e.r * e.kg * byName(e.n).w;
      }
      if (entry.id && entry.ts) { const hour = new Date(entry.ts).getHours(); hours[hour < 11 ? 0 : hour < 17 ? 1 : 2]++; }
    }
    const lifts = LIFTS.map((l) => {
      const all = liftHistory(state, l.id).filter((x) => x.d <= to);
      const last = all[all.length - 1];
      if (!last || last.d < from) return null;
      const first = all.filter((x) => x.d < from).pop() || all[0];
      return { n: l.n, unit: l.unit, max: last.v, gain: first === last ? null : last.v - first.v };
    }).filter(Boolean).sort((a, b) => (b.gain || 0) - (a.gain || 0));
    const most = Math.max(...hours);
    return {
      days, best, kilos, lifts,
      sets: Object.values(sets).reduce((a, b) => a + b, 0),
      top: Object.entries(sets).sort((a, b) => b[1] - a[1]).slice(0, 5),
      time: most ? ['Morgen', 'Mittag', 'Abend'][hours.indexOf(most)] : '',
    };
  }

  const THINGS = [[84000, 'eine Lokomotive', 'Lokomotiven'], [12000, 'ein Postauto', 'Postautos'], [5000, 'ein Elefant', 'Elefanten'], [1200, 'ein Kleinwagen', 'Kleinwagen'], [700, 'eine Kuh', 'Kühe'], [80, 'ein Bernhardiner', 'Bernhardiner']];
  function heavyAs(kilos) {
    const thing = THINGS.find((t) => kilos >= t[0]);
    if (!thing) return '';
    const n = Math.round(kilos / thing[0]);
    return n === 1 ? thing[1] : `${n} ${thing[2]}`;
  }

  const testPlan = () => [
    { id: 'test-sprung', title: 'Sprungkraft', ex: [make('Standweitsprung'), make('Langhantel-Kniebeugen'), make('Hantel-Ausfallschritte'), make('Wadenheben')] },
    { id: 'test-lauf', title: 'Lockerer Lauf', ex: [make('Lockerer Dauerlauf')] },
    { id: 'test-stoss', title: 'Stosskraft', ex: [make('Explosive Liegestütze'), make('Brett Blau: Brust'), make('Hantel-Bodendrücken'), make('Langhantel-Rudern')] },
    { id: 'test-rumpf', title: 'Rumpf und Gleichgewicht', ex: [make('Rumpfkrafttest üben'), make('Einbeinstand'), make('Seitstütz'), make('Dead Bug')] },
    { id: 'test-intervall', title: 'Intervalle laufen', ex: [make('Einlaufen'), make('Schnelle Intervalle'), make('Auslaufen')] },
  ].map((w) => ({ ...w, src: 'test', active: true }));

  /** Bringt ältere gespeicherte Daten auf den neuen Stand. Haken und eigene Workouts bleiben. */
  function upgrade(state, date) {
    if (state.v >= 3) return false;
    if (state.v < 2) toTestPlan(state, date);
    state.lifts = [];
    state.nextLift = '';
    state.kg = {};
    state.v = 3;
    return true;
  }

  function toTestPlan(state, date) {
    const t = state.ticks;
    if (t && t.date === date && Object.keys(t.on).length && !state.log[date]) state.override = { date, id: t.id };
    for (const w of state.workouts) if (w.src === 'start' && w.id !== 'start-locker') w.active = false;
    state.workouts = [...testPlan(), ...state.workouts];
    state.stepGoal = 8000;
    state.tests = [];
  }

  function initial() {
    const state = {
      v: 1, workouts: starters(), log: {},
      reminders: [{ on: true, h: 7, m: 30 }, { on: true, h: 18, m: 30 }],
    };
    upgrade(state, '');
    return state;
  }

  const pad = (n) => String(n).padStart(2, '0');
  const day = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  // Gleiche Regel wie Logic.pick() in Java.
  function pick(state, date) {
    const o = state.override;
    const chosen = o && o.date === date && state.workouts.find((w) => w.id === o.id);
    if (chosen) return chosen;
    const last = {};
    for (const [d, e] of Object.entries(state.log)) if (!last[e.id] || d > last[e.id]) last[e.id] = d;
    let best = null;
    for (const w of state.workouts) {
      if (w.active === false) continue;
      if (!best || (last[w.id] || '') < (last[best.id] || '')) best = w;
    }
    return best;
  }

  function streak(state, now) {
    let d = state.log[day(now)] ? now : addDays(now, -1);
    let n = 0;
    while (state.log[day(d)]) { n++; d = addDays(d, -1); }
    return n;
  }

  function minutes(ex) {
    const sec = ex.reduce((sum, e) => sum + e.s * ((e.u === 's' ? e.r : e.r * 3) + 45), 0);
    return Math.max(1, Math.round(sec / 60));
  }

  const findUrl = (text) => {
    const m = text.match(/https:\/\/(?:[a-z0-9-]+\.)*tiktok\.com\/[^\s"<>]+/i);
    return m ? m[0].replace(/[).,!]+$/, '') : '';
  };

  const clamp = (n, max) => Math.max(1, Math.min(max, n));

  function dose(text) {
    const sec = '(s|sek\\w*|sec\\w*|min\\w*)?(?![a-zäöü])';
    let m = text.match(new RegExp(`(\\d{1,2})\\s*[x×*]\\s*(\\d{1,3})(?:\\s*[-–]\\s*\\d+)?\\s*${sec}`, 'i'))
      || text.match(new RegExp(`(\\d{1,2})\\s*(?:sets?|sätze|saetze|runden|rounds)\\s*(?:of|à|a|mit|je|zu|,)?\\s*(\\d{1,3})\\s*${sec}`, 'i'));
    let s = 0, r, unit;
    if (m) { s = +m[1]; r = +m[2]; unit = m[3]; } else {
      m = text.match(new RegExp(`(\\d{1,3})\\s*${sec}`, 'i'));
      if (!m) return null;
      r = +m[1]; unit = m[2];
    }
    if (unit && /^min/i.test(unit)) r *= 60;
    return { s: s && clamp(s, 20), r: clamp(r, 3600), u: unit ? 's' : '', hit: m[0] };
  }

  const MATCHER = new RegExp(LIBRARY.map((x) => `((?<![a-zäöüß])(?:${x.re})(?![a-zäöüß]))`).join('|'), 'gi');

  /** Erkennt Übungen in einer TikTok-Beschreibung oder in einem eingefügten Text. */
  function parse(raw) {
    const url = findUrl(raw);
    const plain = raw.replace(/https?:\/\/\S+/g, ' ');
    const rounds = plain.match(/(\d{1,2})\s*(?:runden|rounds|sets?|sätze)(?!\s*(?:of|à|a|mit|je|zu)?\s*\d)/i);
    const general = rounds ? clamp(+rounds[1], 20) : 0;
    const text = rounds ? plain.replace(rounds[0], ' ') : plain;
    const ex = [];
    const seen = new Set();
    const add = (name, d, lib) => {
      if (seen.has(name.toLowerCase())) return;
      seen.add(name.toLowerCase());
      ex.push({
        n: name,
        s: (d && d.s) || general || (lib ? lib.s : 3),
        r: d ? d.r : (lib ? lib.r : 10),
        u: d ? (d.u || (d.s || !lib ? 'x' : lib.u)) : (lib ? lib.u : 'x'),
      });
    };
    let title = '';
    for (const line of text.split(/\n|;|•|\||,(?!\d)/)) {
      const clean = line.replace(/#/g, ' ').replace(/(?<=[a-zäöü])[-_](?=[a-zäöü])/gi, ' ').replace(/\s+/g, ' ').trim();
      if (!clean) continue;
      const hits = [...clean.matchAll(MATCHER)];
      if (hits.length) {
        const firstDose = dose(clean.slice(0, hits[0].index));
        hits.forEach((hit, i) => {
          const end = hit.index + hit[0].length;
          const from = i ? hits[i - 1].index + hits[i - 1][0].length : 0;
          const to = i + 1 < hits.length ? hits[i + 1].index : clean.length;
          const lib = LIBRARY[hit.slice(1).findIndex(Boolean)];
          add(lib.n, dose(firstDose ? clean.slice(from, hit.index) : clean.slice(end, to)), lib);
        });
        continue;
      }
      const d = dose(clean);
      const rest = d && clean.replace(d.hit, ' ').replace(/^[\s\d.:)\-–]+|[\s:(\-–]+$/g, '').replace(/\s+/g, ' ');
      if (d && (d.s || d.u) && rest.length > 2 && rest.length <= 40 && !/^(?:runden|rounds|sätze|sets|pause|rest|minuten|min)\b/i.test(rest)) add(rest, d, null);
    }
    const first = text.split(/\n|#/).map((l) => l.trim()).find((l) => l && !dose(l));
    if (first) title = first.length > 60 ? first.slice(0, 57).trimEnd() + '…' : first;
    return { url, title, ex };
  }

  return { LIBRARY, TEST, LIFTS, MAX_TRIES, afterTry, saveLift, liftHistory, liftDue, performed, review, heavyAs, weightFor, maximum, nearest, points, testTotal, upgrade, byName, initial, day, addDays, pick, streak, minutes, parse, pad };
})();
if (typeof module !== 'undefined') module.exports = Core;
