"""Run after npm run build. Requires Playwright for Python and Chromium."""
import json
import os
import shutil
import statistics
import subprocess
from playwright.sync_api import sync_playwright


def server(vite):
    return subprocess.Popen(
        ['node', '-e', "const s=require('./server').listen(0,'127.0.0.1',()=>console.log(s.address().port))"],
        cwd='.' if vite else os.getenv('BASE_DIR', '.'),
        env={**os.environ, 'FIRULIS_VITE': str(vite), 'APP_REVISION': 'abcdef123456',
             'DB': ':memory:', 'CONTACT': 'mailto:test@example.org', 'GOOGLE_CLIENT_ID': ''},
        stdout=subprocess.PIPE, text=True,
    )


def account(browser, url):
    context = browser.new_context()
    response = context.request.post(url+'auth', data=dict(name='benchmark', register=True, password='example7'))
    cookie = response.headers['set-cookie'].split(';')[0]
    headers = {'Cookie': cookie}
    state = context.request.get(url+'state', headers=headers).json()
    state['state'].update(newAccount=False, steps=8000)
    assert context.request.post(url+'state', headers=headers, data=state).ok
    context.close()
    return dict(name='firulis', value=cookie.split('=', 1)[1], url=url, httpOnly=True)


def measure(browser, url, vite, cookie):
    context = browser.new_context(viewport={'width': 390, 'height': 844})
    if cookie:
        context.add_cookies([cookie])
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    cdp = context.new_cdp_session(page)
    cdp.send('Network.enable')
    cdp.send('Network.emulateNetworkConditions', dict(offline=False, latency=60,
             downloadThroughput=500000, uploadThroughput=250000))
    selector = '.portrait .lemon' if cookie else '#auth'
    page.add_init_script("""new MutationObserver((_, observer)=>{
        if(document.querySelector('%s')){
          window.readyTime=performance.now()
          observer.disconnect()
        }
    }).observe(document,{subtree:true,childList:true})""" % selector)
    row = []
    for _ in range(2):
        page.goto(url, wait_until='domcontentloaded')
        page.wait_for_selector(selector, timeout=6000)
        row.extend(page.evaluate("""()=>{
          const files=performance.getEntriesByType('resource').filter(x=>x.name.includes('?v='))
          return [Math.round(readyTime),files.length,files.reduce((s,x)=>s+x.transferSize,0)]
        }"""))
        assert row[-2] == (2 if vite else 9), row
    if cookie:
        page.locator('[data-a="shop"]').click(timeout=4000)
        page.wait_for_selector('dialog[open] .goods', timeout=4000)
    else:
        page.locator('[data-a="eye"]').click(timeout=4000)
        assert page.locator('#pw').get_attribute('type') == 'text'
    assert not errors, errors
    context.close()
    return row


servers = [server(i) for i in range(2)]
try:
    urls = ['http://127.0.0.1:'+s.stdout.readline().strip()+'/' for s in servers]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        print(browser.version, flush=True)
        cookies = [account(browser, url) for url in urls]
        for screen in ['login', 'today']:
            results = [[], []]
            for i in range(8):
                for j in ([1, 0] if i % 2 else [0, 1]):
                    row = measure(browser, urls[j], j, cookies[j] if screen == 'today' else None)
                    if i:
                        results[j].append(row)
                    print(screen, i, j, row, flush=True)
            print(screen, 'medians', json.dumps([list(map(statistics.median, zip(*r))) for r in results]), flush=True)
        browser.close()
finally:
    for process in servers:
        process.terminate()
        process.wait()
