"""Kör appen i Chromium med mobilskärm. python tests/browser.py [mapp för skärmbilder]
Fungerar på Windows, macOS och Linux. Appen kopieras till en tillfällig mapp, eftersom symlänkar kräver administratör på Windows."""
import atexit, sys, json, subprocess, time, os, tempfile, shutil, urllib.request
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); sys.stderr.reconfigure(encoding='utf-8')
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else tempfile.mkdtemp(); os.makedirs(out, exist_ok=True)
PORT = 8123; URL = f'http://localhost:{PORT}/app/'
root = tempfile.mkdtemp(); atexit.register(shutil.rmtree, root, True)
shutil.copytree(REPO, os.path.join(root, 'app'), ignore=shutil.ignore_patterns('.git', 'node_modules', 'tests', 'docs', 'tools'))  # underkatalog, som på GitHub Pages
def serve():
    p = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', root], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); atexit.register(p.kill)
    for _ in range(50):
        try: urllib.request.urlopen(URL, timeout=1); return p
        except OSError: time.sleep(.1)
    raise SystemExit('servern startade inte')
facit = lambda t: round(eval(t.replace('×', '*').replace('÷', '/').replace('−', '-')))
fails = []
def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FEL  ') + name, extra if not ok else ''); ok or fails.append(name)

def type_answer(p, n):
    for c in str(n): p.get_by_role('button', name=c, exact=True).click()
    p.get_by_role('button', name='Klar', exact=True).click()
def problem(p): return p.locator('.problem').inner_text()
def play(p, wrong=()):
    n = p.locator('.round .bubbles i').count(); seen = []
    for i in range(n):
        p.wait_for_selector(f'.round .bubbles i:nth-child({i + 1}).now')
        t = problem(p); seen.append(t); a = facit(t); type_answer(p, a + 1 if i in wrong else a)
        if i in wrong: p.wait_for_timeout(480); p.get_by_role('button', name='Nästa').click()
    p.wait_for_selector('.result h1'); return seen
rows = lambda p: p.locator('tbody tr').count()
read_idb = """() => new Promise(yes => { const r = indexedDB.open('huvudrakning', 1);
  r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('state'); q.onsuccess = () => { r.result.close(); yes(JSON.parse(q.result)); }; }; })"""
write_idb = """json => new Promise((yes, no) => { const r = indexedDB.open('huvudrakning', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(json, 'state');
    t.oncomplete = () => { r.result.close(); yes(1); }; t.onerror = () => no(t.error); };
  r.onerror = () => no(r.error); })"""
# Exakt så som version 0.1 sparade: v 1, inget val av färdighet, omgångar utan skill.
V01 = json.dumps({'app': 'huvudrakning', 'v': 1, 'nextId': 3,
  'skills': {'tal.mult': {'grade': 2, 'window': [{'ok': True, 'ms': 3000}], 'recent': [{'ok': False, 'ms': 5000}, {'ok': True, 'ms': 3000}]}},
  'mistakes': [{'id': 'm2', 'skill': 'tal.mult', 'grade': 1, 'text': '7 × 8', 'answer': {'n': 56, 'd': 1}, 'stage': 'same', 'okDays': []}],
  'rounds': [{'level': 1, 'mode': 'train', 'count': 10, 'ok': 8, 'ms': 61000, 'medianMs': 5200, 'clock': True, 'paused': False, 'at': 1765360000000},
             {'level': 1, 'mode': 'mistakes', 'count': 1, 'ok': 1, 'ms': 4000, 'medianMs': 4000, 'clock': False, 'paused': False, 'at': 1765360100000}],
  'best': {'1:10': 61000}, 'settings': {'level': 1, 'count': 10, 'clock': True, 'installHidden': False}}, ensure_ascii=False)

# Text som inte får plats i sin ruta, eller grannar som ligger över varandra, i sidhuvudet och knappraden.
SQUEEZE = """(() => {
  const bad = [], name = e => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 20) || e.tagName, r = e => e.getBoundingClientRect();
  for (const e of document.querySelectorAll('.home header *, .home .dock *, .home .lv *'))
    if (e.clientWidth > 0 && e.scrollWidth - e.clientWidth > 1) bad.push('trångt: ' + name(e));
  for (const e of document.querySelectorAll('.home .dock [role=switch], .home .seg button'))
    if (r(e).width < parseFloat(getComputedStyle(e).width) - 1 || r(e).right > innerWidth) bad.push('klippt: ' + name(e));
  for (const box of document.querySelectorAll('.home .top, .home .opts, .home .opt, .home .row, .home .lv')) {
    const k = [...box.children].map(r);
    for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++)
      if (k[i].left < k[j].right - 1 && k[j].left < k[i].right - 1 && k[i].top < k[j].bottom - 1 && k[j].top < k[i].bottom - 1) bad.push('överlapp: ' + name(box.children[i]) + ' / ' + name(box.children[j]));
  }
  for (const e of document.querySelectorAll('.home .lv > *')) if (r(e).right > r(e.parentElement).right + 1) bad.push('utanför: ' + name(e));
  return bad; })()"""

srv = serve()
with sync_playwright() as pw:
    b = pw.chromium.launch()
    opt = dict(viewport={'width': 390, 'height': 780}, device_scale_factor=2, has_touch=True, is_mobile=True, locale='sv-SE')
    cx = b.new_context(**opt); p = cx.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    p.goto(URL); p.wait_for_selector('.home'); p.screenshot(path=out + '/1-start.png')
    check('Blandat är förvalt', p.get_by_role('radio', name='Blandat').is_checked() and p.get_by_role('button', name='Träna blandat').is_visible())
    p.get_by_role('button', name='Träna blandat').click(); p.wait_for_selector('.round')
    a = facit(problem(p)); [p.get_by_role('button', name=c, exact=True).click() for c in str(a)]
    p.screenshot(path=out + '/2-uppgift.png'); p.get_by_role('button', name='Klar', exact=True).click()
    p.wait_for_selector('.round .bubbles i:nth-child(2).now'); check('rätt svar går vidare själv', True)
    q = problem(p); type_answer(p, facit(q) + 1)
    box = p.locator('.next').bounding_box(); p.mouse.click(box['x'] + box['width'] * .85, box['y'] + box['height'] / 2)
    check('dubbeltryck hoppar inte över facit', str(facit(q)) in p.locator('.verdict').inner_text())
    p.wait_for_timeout(480); p.screenshot(path=out + '/3-fel.png'); p.get_by_role('button', name='Nästa').click()
    p.get_by_role('button', name='Klar', exact=True).click(); check('tomt svar rättas inte', p.locator('.bubbles .now').count() == 1)
    hide = "v=>{Object.defineProperty(document,'hidden',{value:v,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}"
    p.evaluate(hide, True); t1 = p.locator('.time').inner_text(); p.wait_for_timeout(2300); p.evaluate(hide, False)
    check('klockan står still i bakgrunden', p.locator('.time').inner_text() == t1); p.screenshot(path=out + '/4-paus.png')
    p.get_by_role('button', name='Fortsätt').click()
    p.get_by_role('button', name='Avsluta').click(); p.locator('dialog').get_by_role('button', name='Avsluta').click(); p.wait_for_selector('.home')
    check('misstaget finns på startsidan', p.get_by_role('button', name='Mina misstag (1)').is_visible())
    p.get_by_role('button', name='Träna blandat').click(); play(p, (2, 5)); p.screenshot(path=out + '/5-resultat.png', full_page=True)
    check('resultat 8 av 10', p.locator('h1').inner_text() == '8 av 10 rätt'); check('personbästa vid 80 %', p.locator('.pb').count() == 1)
    for w in ((1,), (), (0, 1, 2, 3), ()): p.get_by_role('button', name='Träna igen').click(); play(p, w)
    p.get_by_role('button', name='Till start').click(); p.screenshot(path=out + '/6-start-efter.png')
    p.get_by_role('button', name='Historik').click(); p.wait_for_timeout(200); p.screenshot(path=out + '/7-historik.png', full_page=True)
    p.get_by_role('button', name='Tillbaka').click(); p.get_by_role('button', name='Inställningar').click(); p.screenshot(path=out + '/8-installningar.png')
    check('version 0.2 i inställningar', p.locator('.ver').inner_text() == 'Version 0.2, nivå 1')
    with p.expect_download() as dl: p.evaluate("navigator.canShare=undefined"); p.get_by_role('button', name='Spara säkerhetskopia').click()
    with open(dl.value.path(), encoding='utf-8') as f: kopia = f.read()
    ond = json.loads(kopia); ond['mistakes'] = [{'id': 'm1', 'skill': 'x', 'text': '<img src=x onerror=alert(1)>'}]
    p.set_input_files('#backup', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': json.dumps(ond).encode('utf-8')})
    p.wait_for_selector('.note:has-text("går inte att läsa")'); check('trasig kopia avvisas', True)
    k = json.loads(kopia); k['rounds'] = k['rounds'][:2]
    p.set_input_files('#backup', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': json.dumps(k, ensure_ascii=False).encode('utf-8')})
    p.get_by_role('button', name='Ersätt').click(); p.wait_for_selector('.note:has-text("inläst")'); check('giltig kopia läses in', True)
    p.evaluate("navigator.serviceWorker.ready.then(()=>1)"); p.evaluate("caches.open('annan-app-1').then(()=>1)")
    # Offline på riktigt: servern stängs av
    srv.terminate(); srv.wait(); p.close(); p = cx.new_page(); p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    p.goto(URL); p.wait_for_selector('.home'); p.get_by_role('button', name='Historik').click()
    check('resultaten finns kvar offline', rows(p) == 2)
    p.get_by_role('button', name='Tillbaka').click(); p.get_by_role('button', name='Träna blandat').click(); play(p); check('hel omgång utan server', True)
    check('typsnittet finns offline', p.evaluate("document.fonts.check('16px Lexend')")); check('annan apps cache är orörd', p.evaluate("caches.has('annan-app-1')"))
    srv = serve()
    # Träna en enda färdighet
    p.get_by_role('button', name='Till start').click(); p.get_by_role('radio', name='Multiplikation').check()
    check('valet syns på startknappen', p.get_by_role('button', name='Träna multiplikation').is_visible() and p.get_by_role('radio', name='Multiplikation').is_checked())
    check('exakt ett val åt gången', p.locator('.pick input:checked').count() == 1)
    p.get_by_role('button', name='Träna multiplikation').click(); seen = play(p, (4,))
    only = all('×' in t and not any(c in t for c in '+−÷()') for t in seen)
    check('multiplikation: 10 uppgifter, bara ×', len(seen) == 10 and only, seen)
    check('träna igen behåller valet', p.get_by_role('button', name='Träna multiplikation igen').is_visible())
    p.get_by_role('button', name='Till start').click(); p.get_by_role('button', name='Historik').click()
    check('historiken visar multiplikation för sig', p.locator('select').input_value() == 'tal.mult' and rows(p) == 1, (p.locator('select').input_value(), rows(p)))
    p.locator('select').select_option(label='Blandat'); check('historiken visar blandat för sig', rows(p) == 3, rows(p))
    p.get_by_role('button', name='Tillbaka').click(); p.get_by_role('button', name='Historik').click()
    check('historiken öppnas på valet från startsidan', p.locator('select').input_value() == 'tal.mult' and rows(p) == 1)
    p.reload(); p.wait_for_selector('.home')
    check('valet finns kvar efter omladdning', p.get_by_role('radio', name='Multiplikation').is_checked() and p.get_by_role('button', name='Träna multiplikation').is_visible())
    check('inga fel i konsolen', not errs, errs)
    # Sparade data från version 0.1
    cx4 = b.new_context(**opt); p = cx4.new_page(); p.goto(URL + 'manifest.webmanifest'); p.evaluate(write_idb, V01)
    p.goto(URL); p.wait_for_selector('.home')
    check('0.1: misstaget finns kvar', p.get_by_role('button', name='Mina misstag (1)').is_visible())
    check('0.1: räknas som blandat', p.get_by_role('radio', name='Blandat').is_checked())
    check('0.1: svårigheten finns kvar', p.locator('.pick label:has-text("Multiplikation") [aria-label="Svårighet 2 av 3"]').count() == 1)
    p.get_by_role('button', name='Historik').click(); check('0.1: omgången finns i historiken', rows(p) == 1 and p.locator('tbody td').nth(1).text_content() == '8 av 10')  # tabellen ligger i en stängd <details>
    p.get_by_role('button', name='Tillbaka').click(); p.get_by_role('button', name='Träna blandat').click(); play(p)
    check('0.1: personbästa finns kvar', 'snabbare' in p.locator('.pb').inner_text(), p.locator('.pb').all_inner_texts())
    s = p.evaluate(read_idb)
    check('0.1: sparas som version 2', s['v'] == 2 and s['settings']['focus'] is None and len(s['rounds']) == 3 and s['best']['1:10'] < 61000, s.get('best'))
    cx4.close()
    # Lagring som inte går att öppna
    cx2 = b.new_context(**opt); p = cx2.new_page(); p.add_init_script("IDBFactory.prototype.open=()=>{throw Error('nej')}"); p.goto(URL); p.wait_for_selector('.note')
    p.get_by_role('button', name='Träna blandat').click(); play(p); check('fungerar utan lagring', True)
    # iPhone, smala och låga skärmar, mörkt läge
    cx3 = b.new_context(**{**opt, 'user_agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'}); p = cx3.new_page(); p.goto(URL); p.wait_for_selector('.guide'); check('iPhone får installationsguide', True); p.screenshot(path=out + '/9-iphone.png')
    for w, hh in ((320, 568), (360, 640), (430, 932), (820, 1180), (740, 360)):
        c = b.new_context(**{**opt, 'viewport': {'width': w, 'height': hh}}, color_scheme='dark'); p = c.new_page(); p.goto(URL); p.wait_for_selector('.home')
        home_over = p.evaluate("document.documentElement.scrollWidth-innerWidth")
        btn = p.get_by_role('button', name='Träna blandat').bounding_box()
        low = p.evaluate("Math.min(...[...document.querySelectorAll('.pick label')].map(e => e.getBoundingClientRect().height))")
        check(f'{w}x{hh} startsidan: ingen sidledsrullning, startknappen syns, val minst 44 px', home_over <= 0 and btn['y'] >= 0 and btn['y'] + btn['height'] <= hh and low >= 44, (home_over, btn, low))
        squeezed = p.evaluate(SQUEEZE); check(f'{w}x{hh} startsidan: inget trycks ihop eller överlappar', not squeezed, squeezed)
        over = [home_over]; p.get_by_role('button', name='Träna blandat').click()
        p.evaluate("()=>{const e=document.querySelector('.problem');e.textContent='35 × 9 − 72 ÷ 9';e.className='problem long'}")
        over.append(p.evaluate("document.documentElement.scrollWidth-innerWidth")); m = p.evaluate("(()=>{const e=document.querySelector('.round main');return e.scrollHeight-e.clientHeight})()")
        p.screenshot(path=f'{out}/m-{w}x{hh}.png'); check(f'{w}x{hh} ryms', max(over) <= 0 and m <= 0, (over, m)); c.close()
    # Skärmbilder av startsidan med Multiplikation vald
    for w, hh in ((390, 780), (320, 568)):
        c = b.new_context(**{**opt, 'viewport': {'width': w, 'height': hh}}); p = c.new_page(); p.goto(URL); p.wait_for_selector('.home')
        p.get_by_role('radio', name='Multiplikation').check(); p.wait_for_selector('.pick label:has(:checked):has-text("Multiplikation")')
        p.screenshot(path=f'{out}/start-multiplikation-{w}x{hh}.png'); c.close()
    b.close()
srv.terminate(); print('\nFEL: ' + ', '.join(fails) if fails else '\nAllt gick igenom'); sys.exit(bool(fails))
