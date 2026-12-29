const test = require('node:test')
const assert = require('node:assert/strict')
process.env.DB = ':memory:'
process.env.CONTACT = 'mailto:admin@example.org'
process.env.GOOGLE_CLIENT_ID = 'test.apps.googleusercontent.com'
const widget = require('./widget-token')
const app = require('./server')

test('widget token helpers scope to one iron med', () => {
  const key = widget.mintKey()
  assert.match(key, widget.TOKEN_RE)
  assert.equal(widget.digest(key).length, 64)
  assert.equal(widget.isIronMed({ name: 'Hierro 14 mg' }), true)
  assert.equal(widget.isIronMed({ name: 'Vitamina D' }), false)
  const state = { meds: [{ id: 'm1', name: 'Hierro', start: '2026-12-28' }], days: {} }
  assert.equal(widget.toggleToday(state, 'm1', '2026-12-29', '09:00'), true)
  const snap = widget.snapshot(state, state.meds[0], '2026-12-29')
  assert.equal(snap.todayTaken, true)
  assert.equal(snap.totalTaken, 1)
  assert.equal(snap.week.length, 7)
})

test('widget token minted from session reads and toggles today only', async (t) => {
  const server = app.listen(0, '127.0.0.1')
  await require('node:events').once(server, 'listening')
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  const request = (path, body, headers = {}) =>
    fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body ? JSON.stringify(body) : undefined,
    })
  const auth = await request('/auth', { name: 'widget-test', password: 'abcdef7', register: true })
  assert.equal(auth.status, 200)
  const cookie = auth.headers.get('set-cookie').split(';')[0]
  const data = await (await request('/state', undefined, { cookie })).json()
  assert.equal(data.widget, null)
  // No iron med yet: minting is refused, never guessed.
  assert.equal((await request('/widget/link', { action: 'connect' }, { cookie })).status, 422)
  data.state.meds = [{ id: 'iron1', name: 'Hierro', dose: '1', time: '09:00', week: [1,2,3,4,5,6,0], start: new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }) }]
  assert.equal((await request('/state', data, { cookie })).status, 200)
  const minted = await (await request('/widget/link', { action: 'connect' }, { cookie })).json()
  assert.equal(minted.linked, true)
  assert.match(minted.key, widget.TOKEN_RE)
  const bearer = { authorization: 'Bearer ' + minted.key }
  assert.equal((await request('/widget/iron')).status, 401)
  const snap = await (await request('/widget/iron', undefined, bearer)).json()
  assert.equal(snap.ok, true)
  assert.equal(snap.todayTaken, false)
  assert.equal(snap.state, undefined)
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
  assert.equal((await request('/widget/iron/toggle', { date: '2000-01-01' }, bearer)).status, 400)
  const toggled = await (await request('/widget/iron/toggle', { date: today }, bearer)).json()
  assert.equal(toggled.taken, true)
  const after = await (await request('/state', undefined, { cookie })).json()
  assert.ok(after.state.days[today].taken.iron1)
  assert.ok(after.widget.expires > Date.now())
  // Revocation kills the token immediately.
  assert.equal((await request('/widget/link', { action: 'disconnect' }, { cookie })).status, 200)
  assert.equal((await request('/widget/iron', undefined, bearer)).status, 401)
})
