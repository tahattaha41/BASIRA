#!/usr/bin/env python3
"""المتاهة المتغيرة في المتصفح: لوحة المفاتيح واللمس والتصادم والأبواب والشخصية والتقدم. المنطق نفسه مُختبَر في tests/engine.test.js."""
import sys, json, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'preview/index.html').as_uri()
LV = json.loads((ROOT / 'src/data/maze.json').read_text(encoding='utf-8'))['levels']
fails = []
def check(c, m):
    print(('ok   ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
KEY = {'up': 'ArrowUp', 'down': 'ArrowDown', 'left': 'ArrowLeft', 'right': 'ArrowRight'}
def start(pg, lvl='سهل'):
    pg.goto(URL + '?view=games'); pg.wait_for_timeout(250); pg.locator('#picker button[data-g=maze]').click(); h = pg.locator('#play-host')
    h.locator('.g-chip', has_text=lvl).click(); h.get_by_role('button', name='ابدأ').click(); h.locator('.mz-board').wait_for(); return h
def ST(pg): return pg.evaluate("document.querySelector('.mz-board').__st")
def path(pg, rows): return pg.evaluate("rows=>BSR.maze.solve(BSR.maze.parse(rows)).path", rows)

# مفاتيح الترجمة مكتملة بالعربية والإنجليزية
for lang in ('ar', 'en'):
    d = json.loads((ROOT / f'src/i18n/{lang}.json').read_text(encoding='utf-8'))
    miss = [k for k in ('g.maze.name', 'g.maze.desc', 'g.rules.maze') + tuple(f'mz.{x}' for x in 'level moves keys reset hint board player up down left right done stuck hinted next finish'.split()) + tuple(f'mz.s.{x}' for x in 'wall door gate key open shift'.split()) if not d.get(k)]
    check(not miss, f'maze i18n ({lang}) complete {miss}')

with sync_playwright() as p:
    b = p.chromium.launch()
    for vp, name in (({'width': 390, 'height': 844}, 'phone'), ({'width': 1280, 'height': 800}, 'desktop')):
        pg = b.new_page(viewport=vp); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        h = start(pg)
        s = ST(pg); check(s['level'] == 1 and s['moves'] == 0 and not s['won'], f'maze ({name}): starts at level 1 with 0 moves')
        pad_vis = h.locator('.mz-pad').is_visible(); check(pad_vis == (name == 'phone'), f'maze ({name}): on-screen pad visible only on small screens ({pad_vis})')
        bb = h.locator('.mz-board').bounding_box(); check(bb['x'] >= 0 and bb['x'] + bb['width'] <= vp['width'] + 1, f'maze ({name}): board fits the viewport width')
        # تصادم مع الجدار
        pg.keyboard.press('ArrowUp'); s = ST(pg)
        check(s['moves'] == 0 and s['y'] == 1, f'maze ({name}): wall blocks movement')
        check('جدار' in h.locator('.mz-status').inner_text(), f'maze ({name}): wall feedback shown')
        check(s['state'] == 'blocked', f'maze ({name}): character reacts to the bump (state {s["state"]})')
        # حركة بالأسهم وWASD
        pg.keyboard.press('ArrowRight'); s = ST(pg); check(s['x'] == 2 and s['moves'] == 1, f'maze ({name}): ArrowRight moves right in an RTL page')
        check(s['state'] == 'walking', f'maze ({name}): character walks (state {s["state"]})')
        pg.keyboard.press('a'); s = ST(pg); check(s['x'] == 1 and s['moves'] == 2, f'maze ({name}): A moves left')
        # إعادة
        h.get_by_role('button', name='إعادة المستوى').click(); s = ST(pg); check(s['moves'] == 0 and s['x'] == 1, f'maze ({name}): reset returns to start')
        # لمس: سحب إلى اليمين
        bb = h.locator('.mz-board').bounding_box(); cx, cy = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
        pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx + 70, cy, steps=4); pg.mouse.up(); s = ST(pg)
        check(s['x'] == 2 and s['moves'] == 1, f'maze ({name}): swipe right moves one step')
        if name == 'phone':
            h.locator('.mz-pb.mz-left').click(); s = ST(pg); check(s['x'] == 1, 'maze (phone): on-screen pad moves')
        h.get_by_role('button', name='إعادة المستوى').click()
        # الباب بلا مفتاح في المستوى الثاني: نكمل الأول أولاً
        for lv in range(5):
            rows = LV[lv]['rows']; steps = path(pg, rows)
            if lv == 1:
                for d in ('down', 'down', 'right', 'right', 'right'): pg.keyboard.press(KEY[d])
                check('مفتاحاً' in h.locator('.mz-status').inner_text() and ST(pg)['x'] == 3, 'maze: door blocks without a key')
                h.get_by_role('button', name='إعادة المستوى').click()
            if lv == 2:
                pg.keyboard.press('ArrowRight'); pg.keyboard.press('ArrowRight')
                check('مغلقة' in h.locator('.mz-status').inner_text() or 'البوابة' in h.locator('.mz-status').inner_text(), 'maze: closed gate blocks')
                h.get_by_role('button', name='إعادة المستوى').click()
            for d in steps: pg.keyboard.press(KEY[d])
            s = ST(pg)
            check(s['won'] and s['moves'] == len(steps), f'maze ({name}): level {lv+1} solved with the proven shortest path ({len(steps)} moves)')
            check('★★★' in h.locator('.mz-status').inner_text(), f'maze ({name}): optimal path earns 3 stars')
            if lv == 0: check(ST(pg)['state'] == 'celebrating', 'maze: character celebrates on win')
            pg.keyboard.press('ArrowRight')  # بعد الفوز لا حركة
            check(ST(pg)['moves'] == len(steps), f'maze ({name}): input ignored after winning')
            h.locator('.mz-ctl .btn:not(.ghost)').click()
        h.locator('.g-end').wait_for(timeout=5000); check('5 / 5' in h.locator('.g-score').inner_text(), f'maze ({name}): five levels completed shows 5 / 5')
        check(not errs, f'maze ({name}): no page errors {errs}')
        pg.close()
    b.close()
print('\n%d failed' % len(fails)); sys.exit(1 if fails else 0)
