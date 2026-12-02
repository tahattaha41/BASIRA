#!/usr/bin/env python3
"""الرئيسية الجديدة: بلا شريط متحرك، ألعاب مميزة بروابط حقيقية، صفحة اكتشاف مستقلة (بحث وتصفية فعلية)، فتح لعبة مباشرة."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'preview/index.html').as_uri()
import json
NGAMES = len(json.loads((ROOT / 'src/site.json').read_text(encoding='utf-8'))['games'])
fails = []
def check(c, m):
    print(('ok   ' if c else 'FAIL ') + m)
    if not c: fails.append(m)

with sync_playwright() as p:
    b = p.chromium.launch()
    for w in (360, 390, 412, 768, 1024, 1440):
        pg = b.new_page(viewport={'width': w, 'height': 900}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(300)
        check(pg.locator('.mq, .mq-track').count() == 0, f'{w}: no marquee strip')
        check(pg.locator('#fgrid .fcard').count() == 8, f'{w}: 8 featured games')
        check(pg.locator('#picker .gcard:visible').count() == 0, f'{w}: full grid is not on the home view')
        check(pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), f'{w}: no horizontal overflow (home)')
        pg.goto(URL + '?view=games'); pg.wait_for_timeout(300)
        check(pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), f'{w}: no horizontal overflow (discover)')
        check(not errs, f'{w}: no JS errors ' + str(errs)); pg.close()
    pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(300)
    tod = pg.locator('#fgrid .fcard').first
    check('today' in (tod.get_attribute('class') or ''), 'first featured card is the game of the day')
    slug = tod.get_attribute('data-g')
    check(pg.locator('#cta-start').get_attribute('href') == '/?game=' + slug, 'start button points at the game of the day')
    check(all(a.get_attribute('href') == '/?game=' + a.get_attribute('data-g') for a in pg.locator('#fgrid .fcard').all()), 'every featured card links to its own game url')
    check(pg.locator('a[href="/?view=games"]').count() >= 2, 'explore links lead to the discover view')
    # فتح لعبة مباشرة من الرابط ثم إعادة التحميل
    pg.goto(URL + '?game=detective'); pg.wait_for_timeout(500)
    check(pg.locator('#play-host h3[data-i="g.detective.name"]').count() == 1 and pg.locator('#play-host').get_by_role('button', name='ابدأ').count() == 1, 'direct game url mounts the game start screen')
    pg.reload(); pg.wait_for_timeout(500)
    check(pg.locator('#play-host h3[data-i="g.detective.name"]').count() == 1, 'game url survives reload')
    # صفحة الاكتشاف
    pg.goto(URL + '?view=games'); pg.wait_for_timeout(300)
    check(pg.locator('#picker .gcard:visible').count() == NGAMES, f'discover shows all {NGAMES} games')
    check(pg.locator('#fgrid:visible').count() == 0 and pg.locator('.hero:visible').count() == 0, 'discover hides hero and featured')
    pg.fill('#gsearch', 'المحقق'); pg.wait_for_timeout(100)
    vis = pg.locator('#picker .gcard:visible')
    check(vis.count() == 1 and vis.first.get_attribute('data-g') == 'detective', 'search by name narrows to the detective game')
    pg.fill('#gsearch', 'zzzz'); pg.wait_for_timeout(100)
    check(pg.locator('#picker .gcard:visible').count() == 0 and pg.locator('#gempty:visible').count() == 1, 'empty search shows the empty state')
    pg.fill('#gsearch', ''); pg.locator('.gfilter[data-f=memory]').click()
    n = pg.locator('#picker .gcard:visible').count()
    check(0 < n < NGAMES and pg.locator('#gempty:visible').count() == 0, f'memory filter narrows the grid ({n})')
    pg.fill('#gsearch', 'ذاكرة'); pg.wait_for_timeout(100)
    check(pg.locator('#picker .gcard:visible').count() <= n, 'search and filter combine')
    pg.fill('#gsearch', ''); pg.locator('.gfilter[data-f=all]').click()
    check(pg.locator('#picker .gcard:visible').count() == NGAMES, f'reset returns all {NGAMES}')
    pg.goto(URL + '?view=games&cat=speed'); pg.wait_for_timeout(300)
    check(pg.locator('.gfilter[data-f=speed][aria-pressed=true]').count() == 1, 'cat param preselects the filter')
    # بطاقة -> لعبة -> رجوع
    pg.goto(URL + '?view=games'); pg.wait_for_timeout(300)
    pg.locator('#picker button[data-g=mirrors]').click(); pg.wait_for_timeout(400)
    check(pg.locator('#play-host h3[data-i="g.mirrors.name"]').count() == 1, 'card opens the game')
    pg.go_back(); pg.wait_for_timeout(300)
    check(pg.locator('#play-host').is_hidden(), 'back button leaves the game')
    # الإنجليزية
    pe = b.new_page(); pe.goto(URL + '?lang=en'); pe.wait_for_timeout(400)
    check(pe.locator('#featured h2').inner_text() == 'Featured games', 'English featured title')
    check(not errs, 'no JS errors ' + str(errs)); b.close()
print('\nFAILED:' if fails else '\nALL OK', fails or '')
sys.exit(1 if fails else 0)
