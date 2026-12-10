"""Kör appen i Chromium med mobilskärm. python3 tests/browser.py [mapp för skärmbilder]"""
import atexit, sys, json, subprocess, time, os, tempfile
from playwright.sync_api import sync_playwright
out = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp(); os.makedirs(out, exist_ok=True)
PORT = 8123; URL = f'http://localhost:{PORT}/app/'
root = tempfile.mkdtemp(); os.symlink(os.getcwd(), root + '/app')   # underkatalog, som på GitHub Pages
def serve(): 
    p = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', root], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); atexit.register(p.kill); time.sleep(.8); return p
facit = lambda t: round(eval(t.replace('×', '*').replace('÷', '/').replace('−', '-')))
fails = []
def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FEL  ') + name, extra if not ok else ''); ok or fails.append(name)

def type_answer(p, n):
    for c in str(n): p.get_by_role('button', name=c, exact=True).click()
    p.get_by_role('button', name='Klar', exact=True).click()
def problem(p): return p.locator('.problem').inner_text()
def play(p, wrong=()):
    n = p.locator('.round .bubbles i').count()
    for i in range(n):
        p.wait_for_selector(f'.round .bubbles i:nth-child({i + 1}).now')
        a = facit(problem(p)); type_answer(p, a + 1 if i in wrong else a)
        if i in wrong: p.wait_for_timeout(480); p.get_by_role('button', name='Nästa').click()
    p.wait_for_selector('.result h1')

srv = serve()
with sync_playwright() as pw:
    b = pw.chromium.launch()
    opt = dict(viewport={'width': 390, 'height': 780}, device_scale_factor=2, has_touch=True, is_mobile=True, locale='sv-SE')
    cx = b.new_context(**opt); p = cx.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    p.goto(URL); p.wait_for_selector('.home'); p.screenshot(path=out + '/1-start.png')
    p.get_by_role('button', name='Starta träningen').click(); p.wait_for_selector('.round')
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
    p.get_by_role('button', name='Starta träningen').click(); play(p, (2, 5)); p.screenshot(path=out + '/5-resultat.png', full_page=True)
    check('resultat 8 av 10', p.locator('h1').inner_text() == '8 av 10 rätt'); check('personbästa vid 80 %', p.locator('.pb').count() == 1)
    for w in ((1,), (), (0, 1, 2, 3), ()): p.get_by_role('button', name='Träna igen').click(); play(p, w)
    p.get_by_role('button', name='Till start').click(); p.screenshot(path=out + '/6-start-efter.png')
    p.get_by_role('button', name='Historik').click(); p.wait_for_timeout(200); p.screenshot(path=out + '/7-historik.png', full_page=True)
    p.get_by_role('button', name='Tillbaka').click(); p.get_by_role('button', name='Inställningar').click(); p.screenshot(path=out + '/8-installningar.png')
    with p.expect_download() as dl: p.evaluate("navigator.canShare=undefined"); p.get_by_role('button', name='Spara säkerhetskopia').click()
    kopia = open(dl.value.path()).read()
    ond = json.loads(kopia); ond['mistakes'] = [{'id': 'm1', 'skill': 'x', 'text': '<img src=x onerror=alert(1)>'}]
    p.set_input_files('#backup', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': json.dumps(ond).encode()})
    p.wait_for_selector('.note:has-text("går inte att läsa")'); check('trasig kopia avvisas', True)
    k = json.loads(kopia); k['rounds'] = k['rounds'][:2]
    p.set_input_files('#backup', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': json.dumps(k).encode()})
    p.get_by_role('button', name='Ersätt').click(); p.wait_for_selector('.note:has-text("inläst")'); check('giltig kopia läses in', True)
    p.evaluate("navigator.serviceWorker.ready.then(()=>1)"); p.evaluate("caches.open('annan-app-1').then(()=>1)")
    # Offline på riktigt: servern stängs av
    srv.terminate(); srv.wait(); p.close(); p = cx.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto(URL); p.wait_for_selector('.home'); p.get_by_role('button', name='Historik').click()
    check('resultaten finns kvar offline', p.locator('tbody tr').count() == 2)
    p.get_by_role('button', name='Tillbaka').click(); p.get_by_role('button', name='Starta träningen').click(); play(p); check('hel omgång utan server', True)
    check('typsnittet finns offline', p.evaluate("document.fonts.check('16px Lexend')")); check('annan apps cache är orörd', p.evaluate("caches.has('annan-app-1')"))
    srv = serve(); check('inga fel i konsolen', not errs, errs)
    # Lagring som inte går att öppna
    cx2 = b.new_context(**opt); p = cx2.new_page(); p.add_init_script("IDBFactory.prototype.open=()=>{throw Error('nej')}"); p.goto(URL); p.wait_for_selector('.note')
    p.get_by_role('button', name='Starta träningen').click(); play(p); check('fungerar utan lagring', True)
    # iPhone, smala och låga skärmar, mörkt läge
    cx3 = b.new_context(**{**opt, 'user_agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'}); p = cx3.new_page(); p.goto(URL); p.wait_for_selector('.guide'); check('iPhone får installationsguide', True); p.screenshot(path=out + '/9-iphone.png')
    for w, hh in ((320, 568), (360, 640), (430, 932), (820, 1180), (740, 360)):
        c = b.new_context(**{**opt, 'viewport': {'width': w, 'height': hh}}, color_scheme='dark'); p = c.new_page(); p.goto(URL); p.wait_for_selector('.home')
        over = [p.evaluate("document.documentElement.scrollWidth-innerWidth")]; p.get_by_role('button', name='Starta träningen').click()
        p.evaluate("()=>{const e=document.querySelector('.problem');e.textContent='35 × 9 − 72 ÷ 9';e.className='problem long'}")
        over.append(p.evaluate("document.documentElement.scrollWidth-innerWidth")); m = p.evaluate("(()=>{const e=document.querySelector('.round main');return e.scrollHeight-e.clientHeight})()")
        p.screenshot(path=f'{out}/m-{w}x{hh}.png'); check(f'{w}x{hh} ryms', max(over) <= 0 and m <= 0, (over, m)); c.close()
    b.close()
srv.terminate(); print('\nFEL: ' + ', '.join(fails) if fails else '\nAllt gick igenom'); sys.exit(bool(fails))
