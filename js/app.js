import { h, clockText, seconds } from './dom.js';
import { parse, equal, format } from './rational.js';
import { makeRng } from './rng.js';
import { SKILLS } from './skills.js';
import { TRACKS } from './tracks.js';
import { median, needsPrereq } from './adapt.js';
import { trainPlan, makeQuestion } from './round.js';
import { recordAnswer, dueMistakes, finishRound, weakest, parseBackup, gradeOf, bestKey, roundsFor } from './state.js';
import { openStore } from './store.js';
import { lineChart } from './charts.js';

const PREVIEW = globalThis.HUVUDRAKNING_PREVIEW === true;
const app = document.getElementById('app');
const levels = TRACKS.hp.levels;
const store = await openStore();
let state = store.state;
let installPrompt = null, onKey = null, onHide = null;

const save = () => store.save(state);
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
const show = (name, ...kids) => {
  onKey = onHide = null;
  app.className = name; app.replaceChildren(...kids.flat().filter(Boolean)); scrollTo(0, 0);
  app.querySelector('h1')?.focus({ preventScroll: true });
};
const h1 = t => h('h1', { tabindex: '-1' }, t);
const button = (text, onclick, cls = 'quiet') => h('button', { class: cls, type: 'button', onclick }, text);
const backBar = title => h('header', { class: 'field bar' }, button('Tillbaka', home, 'onfield'), h1(title));
const ask = (title, text, yes, act) => {
  const d = h('dialog', { onclose: () => d.remove(), 'aria-label': title }, h('h2', {}, title), h('p', {}, text),
    h('div', { class: 'row' }, button('Avbryt', () => d.close()), button(yes, () => { d.close(); act(); }, 'main')));
  document.body.append(d); d.showModal();
};

// ---------- Start ----------
// Vald färdighet på vald nivå, annars null (blandat).
const focusNow = () => levels[state.settings.level - 1].skills.includes(state.settings.focus) ? state.settings.focus : null;
const lowerFirst = t => t[0].toLowerCase() + t.slice(1);
const trainLabel = f => f ? `Träna ${lowerFirst(SKILLS[f].name)}` : 'Träna blandat';

const gradeBubbles = g => h('span', { class: 'bubbles small', role: 'img', 'aria-label': `Svårighet ${g} av 3` },
  [1, 2, 3].map(i => h('i', { class: i <= g ? 'fill' : '' })));

// Ett val åt gången: Blandat eller en färdighet. Vanliga radioknappar, så att skärmläsare förstår gruppen.
function picker(level) {
  const cur = focusNow(), pick = f => { state.settings.focus = f; save(); home(); };
  const row = (f, label, extra) => h('label', {}, h('input', { type: 'radio', name: 'focus', checked: cur === f, onchange: () => pick(f) }),
    h('span', {}, label), extra);
  return h('fieldset', { class: 'skills pick' }, h('legend', {}, 'Vad vill du träna?'),
    row(null, 'Blandat'), level.skills.map(id => row(id, SKILLS[id].name, gradeBubbles(gradeOf(state, id)))));
}

function home() {
  const set = state.settings, due = dueMistakes(state, today()).length;
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Antal uppgifter' }, [10, 20, 30].map(n =>
    h('button', { type: 'button', 'aria-pressed': String(set.count === n), onclick: () => { set.count = n; save(); home(); } }, String(n))));
  const clock = h('input', { type: 'checkbox', role: 'switch', checked: set.clock, onchange: e => { set.clock = e.target.checked; save(); } });
  show('home',
    h('header', { class: 'field' }, h('div', { class: 'top' }, h1('Huvudräkning'), button('Inställningar', settings, 'onfield')),
      h('p', {}, TRACKS.hp.name)),
    h('main', {},
      !store.canSave && h('p', { class: 'note' }, 'Resultaten kan inte sparas i det här läget. Öppna appen i ett vanligt fönster, inte privat surfning.'),
      installPrompt && button('Installera appen på telefonen', async () => { const p = installPrompt; installPrompt = null; await p.prompt(); home(); }, 'quiet wide'),
      h('ol', { class: 'levels' }, levels.map((l, i) => h('li', { class: l.skills.length ? 'open' : 'later' },
        h('div', { class: 'lv' }, h('h2', {}, `${i + 1}. ${l.name}`), !l.skills.length && h('span', { class: 'soon' }, 'Kommer')),
        h('p', {}, l.about),
        l.skills.length > 0 && (i === set.level - 1 ? picker(l)
          : h('ul', { class: 'skills' }, l.skills.map(id => h('li', {}, SKILLS[id].name, gradeBubbles(gradeOf(state, id))))))))),
    ),
    h('footer', { class: 'dock' },
      h('div', { class: 'opts' }, h('div', { class: 'opt' }, h('span', {}, 'Uppgifter'), seg), h('label', { class: 'opt' }, h('span', {}, 'Klocka'), clock)),
      button(trainLabel(focusNow()), () => startRound('train'), 'main wide'),
      h('div', { class: 'row' },
        h('button', { class: 'quiet', type: 'button', disabled: !due, onclick: () => startRound('mistakes') }, due ? `Mina misstag (${due})` : 'Inga misstag'),
        button('Historik', () => history()))));
}

// ---------- Omgång ----------
function startRound(mode) {
  const rng = makeRng(crypto.getRandomValues(new Uint32Array(1))[0]);
  const level = state.settings.level, due = dueMistakes(state, today());
  const focus = mode === 'train' ? focusNow() : null;
  const clockOn = mode === 'train' && state.settings.clock;
  const plan = mode === 'mistakes'
    ? rng.shuffle(due).slice(0, 10).map(mistake => ({ kind: 'mistake', mistake }))
    : trainPlan({ levels, level, focus, due, count: state.settings.count, rng });
  const used = new Set(), log = [];
  let i = 0, q, typed = '', phase = 'ask', started = 0, spent = 0, paused = false, shownAt = 0, tick;

  const strip = h('div', { class: 'bubbles', role: 'img' }, plan.map(() => h('i')));
  const time = h('span', { class: 'time' });
  const problem = h('p', { class: 'problem', 'aria-live': 'polite' });
  const answer = h('output', { class: 'answer' });
  const verdict = h('div', { class: 'verdict', 'aria-live': 'assertive' });
  const pad = h('div', { class: 'pad' });
  const dunno = button('Vet inte', () => submit(null), 'quiet');
  const total = () => log.reduce((a, x) => a + x.ms, 0);
  const elapsed = () => spent + (started ? performance.now() - started : 0);

  const key = (label, act, cls = '', aria) => h('button', { type: 'button', class: 'key ' + cls, 'aria-label': aria, onclick: act }, label);
  const type = c => { if (phase === 'ask' && typed.length < 6) { typed += c; answer.textContent = typed; } };
  const erase = () => { if (phase === 'ask') { typed = typed.slice(0, -1); answer.textContent = typed; } };
  const done = () => { if (phase === 'ask' && parse(typed)) submit(parse(typed)); };
  const keys = [...'123456789'].map(c => key(c, () => type(c)));
  keys.push(key('Radera', erase, 'word'), key('0', () => type('0')), key('Klar', done, 'go word'));
  // Nästa ligger där Klar låg. Kort spärr gör att ett dubbeltryck inte hoppar över facit.
  const next = h('button', { type: 'button', class: 'main wide next', onclick: () => { if (performance.now() - shownAt > 450) advance(); } }, 'Nästa');

  const leave = () => { clearInterval(tick); home(); };
  const paint = () => { if (clockOn) time.textContent = clockText(total() + (phase === 'ask' ? elapsed() : 0)); };

  function ask1() {
    q = makeQuestion(plan[i], state, rng, used); used.add(q.text);
    typed = ''; phase = 'ask'; spent = 0; started = performance.now();
    problem.textContent = q.text; problem.className = q.text.length > 11 ? 'problem long' : 'problem'; answer.textContent = ''; answer.className = 'answer'; verdict.replaceChildren();
    strip.setAttribute('aria-label', `Uppgift ${i + 1} av ${plan.length}`);
    strip.children[i].className = 'now'; pad.replaceChildren(...keys); pad.className = 'pad'; dunno.hidden = false; paint();
  }
  function submit(value) {
    if (phase !== 'ask') return;
    const ms = Math.round(elapsed()); started = 0;
    const ok = value !== null && equal(value, q.answer);
    log.push({ q, ok, ms, typed });
    recordAnswer(state, { question: q, ok, ms, clock: clockOn, day: today(), mistakeId: plan[i].mistake?.id }); save();
    phase = 'shown'; shownAt = performance.now(); dunno.hidden = true; paint();
    strip.children[i].className = ok ? 'fill' : 'miss';
    if (ok) {
      answer.classList.add('right'); verdict.append(h('span', { class: 'ok' }, 'Rätt'));
      setTimeout(advance, 550);
    } else {
      answer.textContent = typed || '–'; answer.classList.add('wrong');
      verdict.append(h('span', {}, 'Rätt svar: '), h('strong', {}, format(q.answer)));
      pad.className = 'pad one'; pad.replaceChildren(next);
    }
  }
  function advance() {
    if (phase !== 'shown') return;
    if (++i < plan.length) return ask1();
    phase = 'end'; clearInterval(tick);
    const round = { level, ...(focus && { skill: focus }), mode, count: plan.length, ok: log.filter(x => x.ok).length, ms: total(), medianMs: median(log.map(x => x.ms)), clock: clockOn, paused, at: Date.now() };
    const pb = finishRound(state, round); save(); result(round, pb, log);
  }
  const quit = () => ask('Avsluta omgången?', 'Svaren du har gett är sparade, men omgången hamnar inte i historiken.', 'Avsluta', leave);

  show('round',
    h('header', { class: 'field bar' }, button('Avsluta', quit, 'onfield'), h('h1', { class: 'vh', tabindex: '-1' }, mode === 'train' ? (focus ? SKILLS[focus].name : 'Träning') : 'Mina misstag'), time),
    h('main', {}, strip, h('div', { class: 'sheet' }, problem, answer, verdict, dunno)), pad);
  onKey = e => {
    if (document.querySelector('dialog')) return;
    if (/^\d$/.test(e.key)) type(e.key);
    else if (e.key === 'Backspace') erase();
    else if (e.key === 'Enter') { e.preventDefault(); if (phase === 'ask') done(); else if (!log.at(-1)?.ok && performance.now() - shownAt > 450) advance(); }
  };
  onHide = () => {
    if (phase !== 'ask' || !started) return;
    spent += performance.now() - started; started = 0; paused = true; paint();
    const d = h('dialog', { oncancel: e => e.preventDefault(), 'aria-label': 'Pausad' }, h('h2', {}, 'Pausad'), h('p', {}, clockOn ? 'Klockan står still. En pausad omgång kan inte bli personbästa.' : 'Fortsätt när du är redo.'),
      button('Fortsätt', () => { d.remove(); started = performance.now(); }, 'main wide'));
    document.body.append(d); d.showModal();
  };
  tick = setInterval(paint, 250); ask1();
}

// ---------- Resultat ----------
function result(r, pb, log) {
  const ids = [...new Set(log.map(x => x.q.skill))], weak = ids.length > 1 && weakest(state, ids), best = state.best[bestKey(r)];
  const stuck = ids.find(id => SKILLS[id].prereq.length && needsPrereq(state.skills[id].recent));
  const misses = log.filter(x => !x.ok);
  const fact = (k, v) => h('div', {}, h('dt', {}, k), h('dd', {}, v));
  show('result',
    h('header', { class: 'field' }, h1(`${r.ok} av ${r.count} rätt`), pb.best && h('p', { class: 'pb' }, pb.previous ? `Nytt personbästa, ${seconds(pb.previous - r.ms)} snabbare` : 'Ditt första personbästa')),
    h('main', {},
      h('div', { class: 'bubbles', role: 'img', 'aria-label': `${r.ok} rätt, ${misses.length} fel` }, log.map(x => h('i', { class: x.ok ? 'fill' : 'miss' }))),
      h('dl', {}, fact('Träffsäkerhet', `${Math.round(100 * r.ok / r.count)} %`), r.clock && fact('Total tid', clockText(r.ms)), r.clock && fact('Mediantid per uppgift', seconds(r.medianMs)),
        r.clock && best && fact('Personbästa', clockText(best)), weak && fact('Träna mer på', SKILLS[weak].name)),
      stuck && h('p', { class: 'note' }, `${SKILLS[stuck].name} bygger på ${SKILLS[SKILLS[stuck].prereq[0]].name.toLowerCase()}. Sitter det säkert går resten lättare.`),
      misses.length > 0 && h('section', {}, h('h2', {}, 'Titta på de här igen'), h('ul', { class: 'misses' }, misses.map(x =>
        h('li', {}, h('span', {}, `${x.q.text} = `, h('strong', {}, format(x.q.answer))), h('s', {}, x.typed || 'inget svar')))))),
    h('footer', { class: 'dock' }, button(r.skill ? `Träna ${lowerFirst(SKILLS[r.skill].name)} igen` : 'Träna igen', () => startRound('train'), 'main wide'), button('Till start', home, 'quiet wide')));
}

// ---------- Historik ----------
// Historiken visar blandat eller en färdighet, aldrig båda i samma diagram.
// Den öppnas på det som är valt på startsidan. Listan i historiken byter bara vad som visas just nu.
function history(choice) {
  const have = levels.flatMap(l => l.skills).filter(id => roundsFor(state, id).length);
  const want = choice === undefined ? focusNow() : choice, shown = have.includes(want) ? want : null;
  const pick = have.length > 0 && h('label', { class: 'opt show' }, h('span', {}, 'Visa'),
    h('select', { onchange: e => history(e.target.value || null) },
      h('option', { value: '', selected: shown === null }, 'Blandat'), have.map(id => h('option', { value: id, selected: shown === id }, SKILLS[id].name))));
  const rs = roundsFor(state, shown).slice(-30), timed = rs.filter(r => r.clock);
  const date = r => new Date(r.at).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' });
  const acc = rs.map(r => ({ label: date(r), y: 100 * r.ok / r.count })), med = timed.map(r => ({ label: date(r), y: r.medianMs / 1000 }));
  const top = Math.max(2, Math.ceil(Math.max(0, ...med.map(p => p.y)) / 2) * 2);
  show('history', backBar('Historik'), h('main', {}, pick, !rs.length
    ? h('p', { class: 'empty' }, 'Här ser du hur träffsäkerhet och tid utvecklas. Kör en omgång så kommer den första punkten.')
    : [lineChart({ title: 'Träffsäkerhet per omgång', points: acc, max: 100, show: v => `${Math.round(v)} %` }),
      med.length > 0 && lineChart({ title: 'Mediantid per uppgift', points: med, max: top, show: v => `${v.toFixed(v % 1 ? 1 : 0).replace('.', ',')} s` }),
      h('details', {}, h('summary', {}, 'Visa som tabell'), h('table', {}, h('thead', {}, h('tr', {}, ['Dag', 'Rätt', 'Mediantid'].map(t => h('th', {}, t)))),
        h('tbody', {}, [...rs].reverse().map(r => h('tr', {}, h('td', {}, date(r)), h('td', {}, `${r.ok} av ${r.count}`), h('td', {}, r.clock ? seconds(r.medianMs) : 'utan klocka'))))))]));
}

// ---------- Inställningar ----------
function settings() {
  const msg = h('p', { class: 'note', role: 'status', hidden: true });
  const say = t => { msg.hidden = false; msg.textContent = t; };
  const file = h('input', { type: 'file', accept: '.json,application/json', class: 'vh', id: 'backup', onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const s = f.size < 2e6 ? parseBackup(await f.text()) : null;
    if (!s) return say('Filen går inte att läsa. Välj en säkerhetskopia som är sparad från Huvudräkning. Dina resultat är oförändrade.');
    ask('Ersätta resultaten?', `Kopian har ${s.rounds.length} omgångar. Den ersätter allt som finns på telefonen nu.`, 'Ersätt', () => { state = s; save(); say('Säkerhetskopian är inläst.'); });
  } });
  const backup = async () => {
    const f = new File([JSON.stringify(state)], `huvudrakning-${today()}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [f] }); } catch { /* eleven avbröt */ } return; }
    const a = h('a', { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  show('settings', backBar('Inställningar'), h('main', {},
    h('section', {}, h('h2', {}, 'Dina resultat'), h('p', {}, 'Resultaten finns bara på den här telefonen och skickas inte till någon. Tar du bort appen försvinner de.'),
      PREVIEW ? h('p', { class: 'note' }, 'Säkerhetskopia och installation finns i den riktiga appen, inte i den här provversionen.')
        : h('div', { class: 'stack' }, button('Spara säkerhetskopia', backup), file, h('label', { class: 'quiet btn', for: 'backup' }, 'Läs in säkerhetskopia'))),
    msg, h('p', { class: 'ver' }, 'Version 0.2, nivå 1')));
}

// ---------- Installation på iPhone ----------
const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function iosGuide() {
  show('guide', h('header', { class: 'field' }, h1('Lägg appen på hemskärmen först'), h('p', {}, 'Då fungerar den utan internet och dina resultat sparas.')),
    h('main', {}, h('ol', {}, h('li', {}, 'Tryck på Dela i Safari.'), h('li', {}, 'Välj Lägg till på hemskärmen.'), h('li', {}, 'Öppna Huvudräkning från hemskärmen.'))),
    h('footer', { class: 'dock' }, button('Fortsätt i webbläsaren ändå', () => { state.settings.installHidden = true; save(); home(); }, 'quiet wide')));
}

addEventListener('keydown', e => onKey?.(e));
document.addEventListener('visibilitychange', () => { if (document.hidden) onHide?.(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if (app.className === 'home') home(); });
addEventListener('appinstalled', () => { installPrompt = null; if (app.className === 'home') home(); });
if (!PREVIEW && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (!PREVIEW && isIos && !installed && !state.settings.installHidden) iosGuide(); else home();
