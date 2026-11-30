import sys, pathlib, itertools
from playwright.sync_api import sync_playwright
URL = pathlib.Path(__file__).resolve().parent.parent.joinpath('preview/index.html').as_uri()
fails = []
def check(c, m):
    print(('ok   ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
def start(pg, slug, lvl='متوسط'):
    pg.goto(URL + '?view=games'); pg.wait_for_timeout(250); pg.locator('#picker button[data-g=%s]' % slug).click(); h = pg.locator('#play-host')
    h.locator('.g-chip', has_text=lvl).click(); h.get_by_role('button', name='ابدأ').click(); return h
def ok(c, s):
    t = c['t']; d = abs(s[c['p']] - s[c['q']]) if c.get('q') is not None else 0
    return {'at': lambda: s[c['p']] == c['k'], 'not': lambda: s[c['p']] != c['k'], 'left': lambda: s[c['p']] < s[c['q']], 'adj': lambda: d == 1, 'far': lambda: d > 1}[t]()
def solutions(n, clues): return [s for s in itertools.permutations(range(n)) if all(ok(c, s) for c in clues)]
with sync_playwright() as p:
    b = p.chromium.launch()
    for vp, name in (({'width': 390, 'height': 844}, 'phone'), ({'width': 1280, 'height': 800}, 'desktop')):
        pg = b.new_page(viewport=vp); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        h = start(pg, 'detective'); h.locator('.det').wait_for()
        S = lambda: pg.evaluate("document.querySelector('.det').__st")
        for lv in range(5):
            st = S(); n = st['n']; assert st['level'] == lv + 1, st
            sols = solutions(n, st['clues'])
            check(len(sols) == 1 and list(sols[0]) == st['sol'], f'detective ({name}) case {lv+1}: the clues have exactly one solution (n={n}, {len(st["clues"])} clues) and it matches the answer')
            if lv == 0:
                # incomplete accusation does nothing; wrong accusation counts a mistake
                h.get_by_role('button', name='اتهم').click(); check(S()['mistakes'] == 0, 'detective: an incomplete accusation is not a mistake')
                wrong = [(st['sol'][i] + 1) % n for i in range(n)]
                for i, k in enumerate(wrong): [h.locator('.det-c[data-p="%d"][data-k="%d"]' % (i, k)).click() for _ in range(2)]
                h.get_by_role('button', name='اتهم').click(); check(S()['mistakes'] == 1 and not S()['solved'], 'detective: a wrong accusation counts one mistake')
                for i, k in enumerate(wrong): h.locator('.det-c[data-p="%d"][data-k="%d"]' % (i, k)).click()  # ✓ -> empty
                h.get_by_role('button', name='تلميح').click(); check(S()['hints'] == 1 and h.locator('.det-c.yes').count() == 1, 'detective: a hint places exactly one correct check mark')
                yes = h.locator('.det-c.yes').first; pi, ki = int(yes.get_attribute('data-p')), int(yes.get_attribute('data-k')); check(S()['sol'][pi] == ki, 'detective: the hinted cell is correct')
                for i in range(n):
                    if i != pi: [h.locator('.det-c[data-p="%d"][data-k="%d"]' % (i, st['sol'][i])).click() for _ in range(2)]
            else:
                for i in range(n): [h.locator('.det-c[data-p="%d"][data-k="%d"]' % (i, st['sol'][i])).click() for _ in range(2)]
            h.get_by_role('button', name='اتهم').click(); pg.wait_for_timeout(100)
            check(S()['solved'], f'detective ({name}) case {lv+1}: the correct accusation closes the case')
            if lv < 4: pg.wait_for_function("(l)=>{const e=document.querySelector('.det');return e&&e.__st&&e.__st.level===l}", arg=lv + 2, timeout=6000)
        h.locator('.g-end').wait_for(timeout=6000); check('5 / 5' in h.locator('.g-score').inner_text(), f'detective ({name}): five cases solved gives 5 / 5')
        check(pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), f'no horizontal overflow ({name})')
        check(not errs, f'no page errors ({name}) {errs[:1]}')
    b.close()
print('\nFAILED: %d' % len(fails) if fails else '\nALL PASS'); sys.exit(1 if fails else 0)
