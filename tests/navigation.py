"""Run with Python and Playwright against an isolated local copy of the site."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright, expect


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"
errors = []


def test_views(p, width, height):
    p.set_viewport_size(dict(width=width, height=height))
    p.goto(url)
    find = p.locator
    click = p.click
    text = lambda s: p.get_by_text(s, exact=True)
    for mode in ['day', 'ink']:
        if mode == 'ink':
            click('.day .cta')
            find('.choice').nth(1).click()
            p.keyboard.press('ArrowRight')
        total = 0
        for i in range(10):
            click(f'.{mode} [data-index="{i}"]')
            count = find('article').count()
            assert count > 0
            if i != 9:
                total += count
                query = find('article b').first.inner_text()
                find('dialog input').fill(query)
                click('dialog button:has-text("View connections")')
                assert find('article').count() > 0
                click('dialog button:has-text("Back to modules")')
                expect(find('dialog input')).to_have_value(query)
            click('.close')
            expect(find('.'+mode)).to_be_visible()
        assert total == 67
        for idx, count in [(2, 67), (3, 32)]:
            find('.'+mode+' header button').nth(idx).click()
            assert find('article').count() == count
            find('dialog input').fill('zzzzzz')
            expect(find('#empty')).to_be_visible()
            find('dialog input').fill('')
            find('dialog').evaluate('d=>d.scrollTop=d.scrollHeight')
            expect(find('.close')).to_be_in_viewport()
            p.keyboard.press('Escape')
            expect(find('dialog')).to_be_hidden()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    click('.ink a')
    text('← Resume journey').click()
    expect(find('.step').nth(1)).to_have_attribute('aria-current','step')
    click('.exit')
    for i, size in enumerate([6, 5, 6, 4, 5]):
        click('.day .cta')
        find('.choice').nth(i).click()
        for j in range(size):
            expect(find('.step').nth(j)).to_have_attribute('aria-current','step')
            assert find('.lit').count() in (1, 2)
            assert find('#note').inner_text()
            if j:
                click('#back')
                expect(find('.step').nth(j-1)).to_have_attribute('aria-current','step')
                click('#next')
            click('#next')
        expect(find('.day')).to_be_visible()
    click('.day a')
    click('[aria-label="Original Diagram"]')
    expect(text('Original Source Diagram Reference')).to_be_visible()
    p.keyboard.press('Escape')
    expect(text('Original Source Diagram Reference')).to_be_hidden()
    text('← Overview').click()
    print(width, 'overview, libraries, all journeys and return paths passed')


def detailed(p):
    p.goto(url+'explorer.html')
    text = lambda s: p.get_by_text(s,exact=True)
    for tab, size, action in [('Paths',32,'Unpin'),('Modules',67,'Close')]:
        text(f'{tab} ({size})').click()
        for i in range(size):
            row = p.locator('button').nth(i-size)
            title = row.inner_text().splitlines()[0]
            row.click()
            control = text(action).first
            expect(control).to_be_visible()
            assert title in control.evaluate('b=>b.parentElement.parentElement.innerText')
            control.click()
            expect(control).to_be_hidden()
        print(size, tab, 'opened and dismissed')
    text('End-to-End (5)').click()
    for i in range(5):
        text('Start Trace →').nth(i).click()
        text('Next Hop').click()
        text('Prev').click()
        text('Clear').click()
    for label in ['Zoom In','Zoom Out','Fit Entire Ecosystem']:
        p.get_by_title(label,exact=True).click()
    for label in ['Hide Explorer','Show Explorer','Cards View','Diagram View']:
        p.locator(f'[aria-label="{label}"]').click()
    print('Detailed explorer controls passed')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page()
    page.set_default_timeout(3000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status>=400 else None)
    for dims in [(1280,720),(390,844),(960,540)]:
        test_views(page,*dims)
    page.set_viewport_size(dict(width=1280,height=720))
    detailed(page)
    assert not errors, errors
    browser.close()
