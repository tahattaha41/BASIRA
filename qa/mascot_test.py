#!/usr/bin/env python3
"""الشخصية المتحركة: حالتها تتبع أحداث اللعب فعلاً (ترحيب، صح، خطأ، فوز، تشجيع)، ومشهد الرئيسية تفاعلي، وتحترم تقليل الحركة."""
import json, re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'preview/index.html').as_uri()
MC = {q['q']: q['o'][q['a']] for q in json.loads((ROOT / 'src/data/bank.json').read_text(encoding='utf-8'))['mcq']}
fails = []
def check(c, m):
    print(('ok   ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
def ex(t): return re.compile('^' + re.escape(t) + '$')
def mood(h, sel): return h.locator(sel + ' svg.mk').first.get_attribute('data-mood')

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL + '?game=mcq'); pg.wait_for_timeout(400)
    h = pg.locator('#play-host')
    check(mood(h, '.mk-say') == 'welcome', 'intro: character welcomes')
    h.locator('.g-chip', has_text=ex('سهل')).click(); h.get_by_role('button', name='ابدأ').click()
    for i in range(10):
        q = h.locator('.g-q').inner_text()
        if i == 0:
            h.locator('.g-opt', has_text=ex(MC[q])).first.click()
            check(mood(h, '.g-fb') == 'happy' and h.locator('.g-fb .mk-txt').inner_text().strip() != '', 'correct answer: happy + message')
        elif i == 1:
            h.locator('.g-opt[data-ok="0"]').first.click()
            check(mood(h, '.g-fb') == 'sad' and h.locator('.g-fb .mk-txt').inner_text().strip() != '', 'wrong answer: sad + message')
        else:
            h.locator('.g-opt', has_text=ex(MC[q])).first.click()
        h.locator('.g-act .btn').last.click()
    check(h.locator('.g-score').count() == 1 and mood(h, '.g-end') == 'win', 'passed round: victory character on result screen')
    h.get_by_role('button', name='جولة جديدة').click(); 
    for i in range(10):
        h.locator('.g-opt[data-ok="0"]').first.click(); h.locator('.g-act .btn').last.click()
    check(mood(h, '.g-end') == 'cheer', 'failed round: encouraging character on result screen')
    check(pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), 'no overflow with character')
    # مشهد الرئيسية
    pg.goto(URL); pg.wait_for_timeout(400)
    sc = pg.locator('#scene'); m0 = pg.locator('#scene-mk svg.mk').get_attribute('data-mood'); t0 = pg.locator('#scene-say').inner_text()
    sc.click(); m1 = pg.locator('#scene-mk svg.mk').get_attribute('data-mood'); t1 = pg.locator('#scene-say').inner_text()
    check(m0 == 'welcome' and m1 != m0 and t1 != t0, f'home scene: click changes mood and line ({m0} -> {m1})')
    sc.focus(); pg.keyboard.press('Enter'); m2 = pg.locator('#scene-mk svg.mk').get_attribute('data-mood')
    check(m2 != m1, 'home scene: keyboard activates it')
    check(sc.get_attribute('role') == 'button' and sc.get_attribute('aria-label'), 'home scene has role and label')
    # تقليل الحركة
    pr = b.new_page(viewport={'width': 390, 'height': 844}, reduced_motion='reduce'); pr.goto(URL); pr.wait_for_timeout(300)
    an = pr.evaluate("getComputedStyle(document.querySelector('#scene-mk svg.mk')).animationName")
    check(an == 'none', 'reduced motion: character is not animated (' + an + ')')
    # إنجليزي
    pe = b.new_page(viewport={'width': 390, 'height': 844}); pe.goto(URL + '?lang=en&game=mcq'); pe.wait_for_timeout(400)
    check(re.search('[A-Za-z]', pe.locator('#play-host .mk-txt').first.inner_text()) is not None, 'English character line')
    check(not errs, 'no JS errors ' + str(errs)); b.close()
print('\nFAILED:' if fails else '\nALL OK', fails or '')
sys.exit(1 if fails else 0)
