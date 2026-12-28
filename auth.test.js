const test = require('node:test')
const assert = require('node:assert/strict')
process.env.DB = ':memory:'
process.env.APP_REVISION = 'abcdef123456'
process.env.CONTACT = 'mailto:admin@example.org'
process.env.GOOGLE_CLIENT_ID = 'test.apps.googleusercontent.com'
const { OAuth2Client } = require('google-auth-library')
const app = require('./server')
const bundled = process.env.FIRULIS_VITE === '1'
const entry = bundled ? '/bundle.js' : '/app.js'
const stylesheet = bundled ? '/bundle.css' : '/style.css'

test('Public registration, password login and isolated Google accounts', async (t) => {
  const server = app.listen(0, '127.0.0.1')
  await require('node:events').once(server, 'listening')
  t.after(() => server.close())
  const request = (path, body, cookie = '') =>
    fetch('http://127.0.0.1:' + server.address().port + path, {
      method: body ? 'POST' : 'GET',
      headers: { cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  const session = async (path, body) => {
    const response = await request(path, body)
    assert.equal(response.status, 200)
    return response.headers.get('set-cookie').split(';')[0]
  }
  const health = await (await request('/healthz')).json()
  assert.equal(health.ok, true)
  const page = await request('/')
  assert.ok(page.headers.get('cache-control').includes('no-store'))
  const html = await page.text()
  assert.ok(html.includes('name="firulis-revision" content="' + health.revision + '"'))
  assert.ok(html.includes(entry + '?v=' + health.revision))
  assert.ok(html.includes(stylesheet + '?v=' + health.revision))
  assert.equal(html.includes('/views.js?v=' + health.revision), !bundled)
  assert.ok(!html.includes('__FIRULIS_REVISION__'))
  const auth = { name: 'test', password: 'abcdef7' }
  assert.equal((await request('/auth', { ...auth, password: 'abcdef', register: true })).status, 400)
  const local = await session('/auth', { ...auth, register: true })
  assert.equal((await request('/auth', { ...auth, register: true })).status, 422)
  assert.equal((await request('/auth', { ...auth, password: 'wrong-password' })).status, 403)
  assert.equal((await request('/state')).status, 401)
  const data = await (await request('/state', undefined, local)).json()
  assert.equal(data.state.newAccount, true)
  assert.equal(data.state.steps, null)
  assert.equal(data.state.pet.coins, 11)
  assert.equal(data.state.pet.freeBackground, null)
  data.state.goal = 6
  data.state.hair['2026-01'] = { cm: 25 }
  data.photo = { month: '2026-01', jpeg: Buffer.from([255, 216, 255, 217]).toString('base64') }
  assert.equal((await request('/state', data, local)).status, 200)
  const returning = await session('/auth', auth)
  assert.equal((await (await request('/state', undefined, returning)).json()).state.goal, 6)
  assert.equal((await request('/auth/google', { credential: 'invalid' })).status, 403)
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async ({ idToken, audience }) => {
    assert.equal(audience, process.env.GOOGLE_CLIENT_ID)
    return { getPayload: () => ({ sub: '123', email_verified: idToken === 'verified' }) }
  })
  assert.equal((await request('/auth/google', { credential: 'unverified' })).status, 403)
  const google = await session('/auth/google', { credential: 'verified' })
  const profile = await (await request('/state', undefined, google)).json()
  assert.equal(profile.state.goal, null)
  assert.equal(profile.state.pet.coins, 11)
  assert.equal((await request('/photo/2026-01', undefined, google)).status, 404)
  assert.equal((await request('/photo/2026-01')).status, 401)
  assert.equal((await request('/photo/2026-01', undefined, returning)).status, 200)
  data.photo.jpeg = null
  assert.equal((await request('/state', data, local)).status, 409)
  data.rev++
  assert.equal((await request('/state', data, local)).status, 200)
  assert.equal((await request('/photo/2026-01', undefined, returning)).status, 404)
  assert.equal(profile.name, 'Cuenta de Google')
  assert.equal((await request('/auth', { ...auth, name: 'google:123', register: true })).status, 400)
})

test('Level rewards persist and cannot be farmed by undoing a habit', () => {
  const { wallet } = require('./public/game')
  const state = { days: {}, meds: [], steps: 8000 }
  for (let i = 0; i < 5; i++) {
    const key = new Date(Date.now() - 86400000 * i).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
    state.days[key] = { sport: true }
  }
  const first = wallet(state)
  assert.equal(first.peak, 3)
  assert.equal(first.coins, 31)
  assert.throws(() => wallet(state, first, 'marlon'), /Faltan monedas/)
  const bought = wallet(state, { ...first, peak: 7 }, 'marlon')
  assert.equal(bought.coins, 21)
  assert.equal(bought.wear.Amigos, 'marlon')
  const second = wallet(state, bought, 'flag')
  assert.equal(second.coins, 11)
  assert.throws(() => wallet(state, second, 'crown'))
  const lower = wallet({ ...state, days: {} }, bought)
  assert.deepEqual(wallet(state, lower), bought)
  assert.deepEqual(wallet(state, bought, 'marlon').wear, {})
})

test('Dirt accumulates after complete inactive days and resets with care', () => {
  const { dirtLevel } = require('./public/game')
  const state = { days: {}, joined: '2026-02-01' }
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7].map((n) => dirtLevel(state, '2026-02-0' + n)),
    [0, 0, 1, 1, 2, 2, 3],
  )
  state.days['2026-02-07'] = { steps: 120 }
  assert.equal(dirtLevel(state, '2026-02-07'), 0)
})

test('Shortcuts can replace only today’s steps, without duplicates, until revocation', async (t) => {
  const server = app.listen(0, '127.0.0.1')
  await require('node:events').once(server, 'listening')
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const post = (path, body, headers = {}) =>
    fetch(url + path, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  const auth = await post('/auth', { register: true, name: 'walking', password: 'abcdef7' })
  const cookie = auth.headers.get('set-cookie').split(';')[0]
  const read = () => fetch(url + '/state', { headers: { cookie } }).then((r) => r.json())
  const poll = (tag) => fetch(url + '/state', { headers: { cookie, 'X-State-Tag': tag } })
  const original = await read()
  const unchanged = await poll(original.tag)
  assert.equal(unchanged.status, 204)
  assert.equal(await unchanged.text(), '')
  assert.match(unchanged.headers.get('cache-control'), /no-store/)
  assert.equal((await fetch(url + '/state', { headers: { 'X-State-Tag': original.tag } })).status, 401)
  const link = await (await post('/steps/link', { action: 'connect' }, { cookie })).json()
  const linked = await (await poll(original.tag)).json()
  assert.equal(linked.rev, original.rev)
  assert.notEqual(linked.tag, original.tag)
  assert.equal((await poll(linked.tag)).status, 204)
  const headers = { Authorization: 'Bearer ' + link.key }
  const date = new Date().toLocaleDateString('sv-SE')
  const send = (steps, day = date) => post('/sync/steps', { date: day, steps, goal: 8000 }, headers)
  assert.equal((await send(-10)).status, 400)
  assert.equal((await send(10, '2000-01-01')).status, 400)
  const accepted = await send(20)
  assert.equal(accepted.status, 200)
  assert.equal((await poll(linked.tag)).status, 200)
  assert.deepEqual(await accepted.json(), { ok: true, date, steps: 20 })
  assert.equal((await send(20)).status, 200)
  assert.equal((await read()).rev, 1)
  const before = await read()
  assert.equal(
    (await post('/state', { ...before, state: { ...before.state, steps: 40 } }, { cookie })).status,
    200,
  )
  const stale = await read()
  const second = await send(42)
  assert.deepEqual(await second.json(), { ok: true, date, steps: 42 })
  assert.equal((await post('/state', stale, { cookie })).status, 409)
  const data = await read()
  assert.equal(data.state.days[date].fromHealth, true)
  assert.equal(data.state.steps, 40)
  assert.equal(require('./public/game').routinePoints(data.state), 1)
  assert.equal(data.state.days[date].steps, 42)
  assert.equal(data.state.goal, null)
  assert.ok(data.health.updated)
  await post('/steps/link', { action: 'disconnect' }, { cookie })
  assert.equal((await send(43)).status, 401)
  assert.equal((await read()).state.days[date].steps, 42)
})

test('Starter balance migrates legacy purchases and grants exactly one chosen background', () => {
  const { wallet, items } = require('./public/game')
  const state = { days: {}, meds: [], steps: null }
  const legacy = {
    peak: 3,
    coins: 5,
    owned: ['marlon', 'alcala'],
    wear: { Amigos: 'marlon', Fondos: 'alcala' },
  }
  const granted = wallet(state, legacy)
  assert.equal(granted.coins, 16)
  assert.deepEqual(granted.owned, legacy.owned)
  assert.deepEqual(granted.wear, legacy.wear)
  assert.deepEqual(wallet(state, granted), granted)
  const equipped = wallet(state, granted, 'alcala')
  assert.equal(equipped.freeBackground, null)
  assert.equal(equipped.coins, 16)
  const gift = wallet(state, equipped, 'night')
  assert.equal(gift.freeBackground, 'night')
  assert.equal(gift.coins, 16)
  assert.equal(gift.wear.Fondos, 'night')
  assert.deepEqual(wallet(state, gift), gift)
  const other = wallet(state, gift, 'bcn')
  assert.equal(other.coins, 11)
  const reequipped = wallet(state, other, 'night')
  assert.equal(reequipped.coins, 11)
  assert.equal(reequipped.freeBackground, 'night')
  assert.equal(Object.values(items).filter(([slot]) => slot === 'Emociones').length, 9)
  assert.equal(Object.values(items).filter(([slot]) => !['Emociones', 'Fondos'].includes(slot)).length, 22)
})

test('Shop purchases persist across reload, reject duplicate/stale requests and ignore client wallet edits', async (t) => {
  const server = app.listen(0, '127.0.0.1')
  await require('node:events').once(server, 'listening')
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const post = (path, body, cookie = '') =>
    fetch(url + path, {
      method: 'POST',
      headers: { cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  const auth = await post('/auth', { register: true, name: 'shopper', password: 'abcdef7' })
  const cookie = auth.headers.get('set-cookie').split(';')[0]
  const read = () => fetch(url + '/state', { headers: { cookie } }).then((r) => r.json())
  const start = await read()
  assert.equal(start.state.pet.coins, 11)
  assert.deepEqual((await read()).state.pet, start.state.pet)
  assert.equal((await post('/state', { ...start, item: 'beach' }, cookie)).status, 200)
  assert.equal((await post('/state', { ...start, item: 'night' }, cookie)).status, 409)
  let data = await read()
  assert.equal(data.state.pet.freeBackground, 'beach')
  assert.equal(data.state.pet.coins, 11)
  data.state.pet = { peak: 900, coins: 900, owned: [], wear: {}, freeBackground: null }
  assert.equal((await post('/state', { ...data, item: 'marlon' }, cookie)).status, 400)
  assert.equal((await post('/state', { ...data, item: 'flag' }, cookie)).status, 200)
  data = await read()
  assert.equal(data.state.pet.coins, 1)
  assert.deepEqual(data.state.pet.owned, ['beach', 'flag'])
  assert.equal(data.state.pet.freeBackground, 'beach')
  assert.equal((await post('/state', { ...data, item: 'night' }, cookie)).status, 400)
  assert.deepEqual((await read()).state.pet, data.state.pet)
  assert.equal((await post('/state', { ...data, item: 'beach' }, cookie)).status, 200)
  data = await read()
  assert.equal(data.state.pet.coins, 1)
  assert.equal(data.state.pet.freeBackground, 'beach')
  assert.equal(data.state.pet.wear.Fondos, undefined)
  assert.deepEqual(data.state.pet.owned, ['beach', 'flag'])
})

test('Version events immediately announce only the public revision', async (t) => {
  const server = app.listen(0, '127.0.0.1')
  await require('node:events').once(server, 'listening')
  const controller = new AbortController()
  t.after(() => {
    controller.abort()
    server.close()
  })
  const url = 'http://127.0.0.1:' + server.address().port
  const health = await fetch(url + '/healthz').then((r) => r.json())
  const response = await fetch(url + '/version-events', { signal: controller.signal })
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /^text\/event-stream/)
  assert.match(response.headers.get('cache-control'), /no-store/)
  assert.equal(response.headers.get('x-accel-buffering'), 'no')
  const reader = response.body.getReader()
  const chunk = await reader.read()
  const text = new TextDecoder().decode(chunk.value)
  assert.match(text, /retry: 1000/)
  assert.match(text, /event: revision/)
  assert.deepEqual(JSON.parse(text.match(/data: (.*)/)[1]), { revision: health.revision })
  await reader.cancel()
})

test('Server persists the selected face set and never accepts locked faces from client state', async (t) => {
  const server = app.listen(0, '127.0.0.1')
  await require('node:events').once(server, 'listening')
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const post = (path, body, cookie = '') =>
    fetch(url + path, {
      method: 'POST',
      headers: { cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  const auth = await post('/auth', { register: true, name: 'faces-server', password: 'abcdef7' })
  const cookie = auth.headers.get('set-cookie').split(';')[0]
  const read = () => fetch(url + '/state', { headers: { cookie } }).then((r) => r.json())
  const start = await read()
  start.state.pet.faces = ['happy', 'wink']
  start.state.pet.wear.Emociones = 'wink'
  start.state.pet.owned = ['happy', 'wink']
  assert.equal((await post('/state', { ...start, item: 'love' }, cookie)).status, 200)
  let data = await read()
  assert.deepEqual(data.state.pet.owned, ['love'])
  assert.equal(data.state.pet.wear.Emociones, 'love')
  assert.equal((await post('/state', { ...data, item: 'zen' }, cookie)).status, 200)
  data = await read()
  assert.deepEqual(data.state.pet.faces, ['love', 'zen'])
  assert.equal(data.state.pet.coins, 1)
  assert.equal((await post('/state', { ...data, item: 'happy' }, cookie)).status, 400)
  assert.equal((await post('/state', { ...data, item: 'natural-face' }, cookie)).status, 200)
  data = await read()
  assert.equal(data.state.pet.wear.Emociones, undefined)
  assert.deepEqual(data.state.pet.owned, ['love', 'zen'])
  assert.equal(data.state.pet.coins, 1)
})

test('Only current versioned page assets are immutable and decompress to the original source', async (t) => {
  const server = app.listen(0, '127.0.0.1')
  await require('node:events').once(server, 'listening')
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const version = '?v=' + process.env.APP_REVISION
  for (const file of [entry, stylesheet]) {
    const original = require('node:fs').readFileSync(
      __dirname + (bundled ? '/dist/public' : '/public') + file,
      'utf8',
    )
    for (const encoding of ['gzip', 'br', 'identity']) {
      const response = await fetch(url + file + version, { headers: { 'Accept-Encoding': encoding } })
      assert.equal(response.status, 200)
      assert.match(response.headers.get('cache-control'), /immutable/)
      assert.match(response.headers.get('vary'), /Accept-Encoding/i)
      assert.equal(response.headers.get('content-encoding'), encoding === 'identity' ? null : encoding)
      assert.equal(await response.text(), original)
    }
  }
  for (const path of ['/icon.png', '/logo.png', '/paper.png']) {
    const response = await fetch(url + path)
    assert.equal(response.status, 200)
    assert.match(response.headers.get('cache-control'), /public, max-age=86400/)
    await response.arrayBuffer()
  }
  for (const path of [entry, entry + '?v=old', '/sw.js' + version, '/', '/state', '/healthz']) {
    const response = await fetch(url + path)
    assert.match(response.headers.get('cache-control'), /no-store/)
    await response.text()
  }
})
