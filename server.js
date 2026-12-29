process.env.TZ = 'Europe/Madrid'
const { wallet } = require('./public/game')
const { schedule, notification, interval } = require('./schedule')
const express = require('express'),
  crypto = require('node:crypto'),
  push = require('web-push')
const { DatabaseSync } = require('node:sqlite')
const app = express(),
  db = new DatabaseSync(process.env.DB || 'firulis.db')
const { OAuth2Client } = require('google-auth-library')
const googleId = process.env.GOOGLE_CLIENT_ID
const googleClient = new OAuth2Client(googleId)
const initialState = () =>
  JSON.stringify({
    joined: new Date().toLocaleDateString('sv-SE'),
    newAccount: true,
    zodiac: 'off',
    meds: [],
    days: {},
    hair: {},
    steps: null,
    goal: null,
    hairGoal: null,
  })
db.exec(`CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,hash TEXT,state TEXT,rev INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,name TEXT,expires INTEGER,sub TEXT);
CREATE TABLE IF NOT EXISTS config(keys TEXT);
CREATE TABLE IF NOT EXISTS photos(name TEXT,month TEXT,image BLOB NOT NULL,PRIMARY KEY(name,month));
CREATE TABLE IF NOT EXISTS sent(id TEXT PRIMARY KEY, at INTEGER)`)
const sql = (q) => db.prepare(q)
let keys = sql('SELECT * FROM config').get()
if (!keys) sql('INSERT INTO config VALUES(?)').run(JSON.stringify(push.generateVAPIDKeys()))
const { publicKey, privateKey } = JSON.parse(sql('SELECT * FROM config').get().keys)
push.setVapidDetails(process.env.CONTACT, publicKey, privateKey)
app.disable('x-powered-by')
app.use((req, res, next) => {
  res
    .set('Cache-Control', 'no-store')
    .set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client; frame-src https://accounts.google.com/gsi/; connect-src 'self' https://accounts.google.com/gsi/; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; frame-ancestors 'none'; base-uri 'none'",
    )
  next()
})
const revision = process.env.APP_REVISION || 'local'
const pageRevision = /^[\w.-]{1,128}$/.test(revision) ? revision : 'local'
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const bundled = process.env.FIRULIS_VITE === '1'
const publicRoot = join(__dirname, bundled ? 'dist/public' : 'public')
const indexHtml = readFileSync(join(publicRoot, 'index.html'), 'utf8').replaceAll(
  '__FIRULIS_REVISION__',
  pageRevision,
)
app.get(['/', '/index.html'], (req, res) => res.type('html').send(indexHtml))
// Only cache exact release URLs from this page. Never cache API responses,
// the HTML update signal, the service worker or an old revision on a new server.
if (/^[0-9a-f]{7,64}$/i.test(pageRevision)) {
  const { brotliCompressSync, gzipSync, constants } = require('node:zlib')
  const assets = new Map()
  for (const [, file] of indexHtml.matchAll(/(?:src|href)="\/([\w.-]+\.(?:js|css))\?v=/g)) {
    const identity = readFileSync(join(publicRoot, file))
    const compressed = join(__dirname, 'dist', file)
    assets.set('/' + file + '?v=' + pageRevision, {
      identity,
      gzip: bundled ? readFileSync(compressed + '.gz') : gzipSync(identity),
      br: bundled
        ? readFileSync(compressed + '.br')
        : brotliCompressSync(identity, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }),
    })
  }
  app.use((req, res, next) => {
    const asset = assets.get(req.originalUrl)
    if (!asset || !['GET', 'HEAD'].includes(req.method)) return next()
    res.vary('Accept-Encoding')
    const encoding = req.acceptsEncodings('br', 'gzip', 'identity')
    if (!encoding) return res.sendStatus(406)
    if (encoding !== 'identity') res.set('Content-Encoding', encoding)
    res.set('Cache-Control', 'public, max-age=31536000, immutable')
    res.type(req.path.endsWith('.css') ? 'css' : 'js').send(asset[encoding])
  })
}
app.use(
  express.static(publicRoot, {
    setHeaders(res, file) {
      // Only public artwork may be reused across shop renders.
      if (/[/\\](?:paisajes(?:-viaje|-cozy)?\.webp|(?:paper|icon|logo)\.png)$/.test(file))
        res.setHeader('Cache-Control', 'public, max-age=86400')
    },
  }),
  express.json({ limit: '1mb' }),
)
app.use('/auth', require('express-rate-limit').rateLimit({ windowMs: 60000, limit: 20 }))
const hash = (p, s) => crypto.scryptSync(p, s, 64)
app.post('/auth', (req, res) => {
  const { name, password, register } = req.body || {}
  if (
    typeof name !== 'string' ||
    !/^[-\w.]{2,40}$/.test(name) ||
    typeof password !== 'string' ||
    password.length < 7 ||
    password.length > 200
  )
    return res.sendStatus(400)
  const user = sql('SELECT * FROM users WHERE name=?').get(name)
  if (register) {
    if (user) return res.sendStatus(422)
    const salt = crypto.randomUUID()
    sql('INSERT INTO users VALUES(?,?,?,0)').run(
      name,
      salt + ':' + hash(password, salt).toString('hex'),
      initialState(),
    )
  } else {
    const [salt, key] = user?.hash.split(':') || ['dummy']
    const h = hash(password, salt)
    if (!user || !crypto.timingSafeEqual(h, Buffer.from(key, 'hex'))) return res.sendStatus(403)
  }
  startSession(res, name)
})
app.get('/healthz', (req, res) => {
  sql('SELECT 1').get()
  res.json({ ok: true, revision: pageRevision })
})
// Public daily headlines are shared by all accounts; no account or health data goes upstream.
const {
  makeProvider,
  makeDetailProvider,
  makeHoroscopeWarmer,
  warmStatus,
  keys: horoscopeKeys,
  SOURCE,
} = require('./horoscope-provider')
const { zodiacSigns } = require('./public/horoscope')
db.exec(`CREATE TABLE IF NOT EXISTS horoscope_cache(date TEXT PRIMARY KEY, payload TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS horoscope_details(date TEXT NOT NULL, sign TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(date,sign));
CREATE TABLE IF NOT EXISTS horoscope_translation_budget(date TEXT PRIMARY KEY, bytes INTEGER NOT NULL)`)
// The previous release already translated today's public headlines before this
// budget table existed; account for that once when upgrading an existing cache.
const todayMadrid = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
const previousFeed = sql('SELECT payload FROM horoscope_cache WHERE date=?').get(todayMadrid)
if (previousFeed) {
  try {
    const loaded = JSON.parse(previousFeed.payload)
    if (loaded?.headlines && loaded.complete === undefined)
      sql('INSERT OR IGNORE INTO horoscope_translation_budget VALUES(?,?)').run(
        new Date().toISOString().slice(0, 10),
        Math.min(2640, Object.keys(loaded.headlines).length * 220),
      )
  } catch {}
}
function reserveTranslation(bytes, cap = 4200) {
  const date = new Date().toISOString().slice(0, 10)
  const result = sql(
    'INSERT INTO horoscope_translation_budget VALUES(?,?) ON CONFLICT(date) DO UPDATE SET bytes=bytes+excluded.bytes WHERE bytes+excluded.bytes<=?',
  ).run(date, bytes, cap)
  sql('DELETE FROM horoscope_translation_budget WHERE date<?').run(date)
  return !!result.changes
}
const fetchHoroscope = makeProvider({
  reserve: (bytes) => reserveDetailTranslation(bytes, 'headlines'),
  read: (date) => {
    try {
      return JSON.parse(sql('SELECT payload FROM horoscope_cache WHERE date=?').get(date)?.payload || 'null')
    } catch {
      return null
    }
  },
  write: (feed) => {
    sql('INSERT OR REPLACE INTO horoscope_cache VALUES(?,?)').run(feed.date, JSON.stringify(feed))
    sql('DELETE FROM horoscope_cache WHERE date<?').run(feed.date)
  },
})
function readHoroscopeDetail(date, sign) {
  try {
    return JSON.parse(
      sql('SELECT payload FROM horoscope_details WHERE date=? AND sign=?').get(date, sign)?.payload || 'null',
    )
  } catch {
    return null
  }
}
function reserveDetailTranslation(bytes, sign) {
  const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
  const taurusReady = warmStatus(day, readHoroscopeDetail(day, 'tauro')).ready
  // Leave 1,500 bytes available for the daily Taurus reader until it is ready.
  return reserveTranslation(bytes, sign === 'tauro' || taurusReady ? 4200 : 2700)
}
const fetchHoroscopeDetail = makeDetailProvider({
  reserve: reserveDetailTranslation,
  read: readHoroscopeDetail,
  write: (feed) => {
    sql('INSERT OR REPLACE INTO horoscope_details VALUES(?,?,?)').run(
      feed.date,
      feed.sign,
      JSON.stringify(feed),
    )
    sql('DELETE FROM horoscope_details WHERE date<?').run(feed.date)
  },
})
const escapeHtml = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
app.get('/api/horoscope', async (req, res) => res.json(await fetchHoroscope()))
// Read-only status of the configured public warmup, never user activity.
app.get('/api/horoscope/prefetch-status', (req, res) => {
  const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
  res.json(warmStatus(date, readHoroscopeDetail(date, 'tauro')))
})
app.get('/horoscopo', async (req, res) => {
  const feed = await fetchHoroscope()
  const cards = zodiacSigns
    .map(
      ([id, name, symbol]) =>
        `<article class="card"><div class="grow"><h2>${symbol} ${name}</h2><p>${escapeHtml(feed.headlines[id] || 'Horóscopo temporalmente no disponible.')}</p></div></article>`,
    )
    .join('')
  res
    .type('html')
    .send(
      `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Horóscopo diario · Gajito a gajito</title><link rel="stylesheet" href="/style.css?v=${pageRevision}"><main><a href="/">← Gajito a gajito</a><h1>Horóscopo diario</h1><p>${escapeHtml(feed.date)} · Lectura lúdica, traducción automática.</p><p><a href="${SOURCE}">Horóscopo por CosmyDay</a></p>${cards}</main></html>`,
    )
})

// Lightweight public deployment signal. A restarted container disconnects
// old streams; reconnecting immediately receives the new revision.
// Bound connections, and let clients fall back to polling if full.
let versionClients = 0
app.get('/version-events', (req, res) => {
  if (versionClients >= 64) return res.sendStatus(503)
  versionClients++
  res.set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store, no-transform',
    'X-Accel-Buffering': 'no',
    'Connection': 'keep-alive',
  })
  res.flushHeaders()
  res.write('retry: 1000\nevent: revision\ndata: ' + JSON.stringify({ revision: pageRevision }) + '\n\n')
  const pulse = setInterval(() => res.write(': heartbeat\n\n'), 15000).unref()
  res.once('close', () => {
    clearInterval(pulse)
    versionClients--
  })
})

app.get('/providers', (req, res) => res.json({ google: googleId || null }))
app.post('/auth/google', async (req, res) => {
  if (!googleId) return res.sendStatus(404)
  const credential = req.body?.credential
  if (!req.is('application/json') || typeof credential !== 'string' || credential.length > 10000)
    return res.sendStatus(400)
  let payload
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: googleId })
    payload = ticket.getPayload()
  } catch {
    return res.sendStatus(403)
  }
  if (!payload?.sub || payload.email_verified !== true) return res.sendStatus(403)
  // A colon is forbidden in local usernames. Never merge accounts by email.
  const name = 'google:' + payload.sub
  sql('INSERT OR IGNORE INTO users VALUES(?,NULL,?,0)').run(name, initialState())
  startSession(res, name)
})
function startSession(res, name) {
  const id = crypto.randomUUID(),
    maxAge = 90 * 86400000
  sql('INSERT INTO sessions VALUES(?,?,?,NULL)').run(id, name, Date.now() + maxAge)
  res.cookie('firulis', id, { httpOnly: true, secure: true, sameSite: 'strict', maxAge }).sendStatus(200)
}
db.exec(
  'CREATE TABLE IF NOT EXISTS step_links(name TEXT PRIMARY KEY,digest TEXT UNIQUE NOT NULL,updated INTEGER)',
)
const digest = (key) => crypto.createHash('sha256').update(key).digest('hex')
// Shortcuts has no session cookie. This endpoint accepts only a scoped write key.
app.post(
  '/sync/steps',
  require('express-rate-limit').rateLimit({ windowMs: 60000, limit: 60 }),
  (req, res) => {
    const token = req.get('authorization')?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1]
    const link =
      token &&
      sql('SELECT name,state,rev FROM step_links JOIN users USING(name) WHERE digest=?').get(digest(token))
    if (!link) return res.sendStatus(401)
    const date = new Date().toLocaleDateString('sv-SE')
    const steps = req.body?.steps
    if (!Number.isSafeInteger(steps) || steps < 0 || steps > 200000 || req.body.date !== date)
      return res.sendStatus(400)
    const state = JSON.parse(link.state)
    const day = (state.days[date] ??= {})
    if (day.steps !== steps || !day.fromHealth) {
      day.steps = steps
      day.fromHealth = true
      state.pet = wallet(state, state.pet)
      const result = sql('UPDATE users SET state=?,rev=rev+1 WHERE name=? AND rev=?').run(
        JSON.stringify(state),
        link.name,
        link.rev,
      )
      if (!result.changes) return res.sendStatus(409)
    }
    sql('UPDATE step_links SET updated=? WHERE name=?').run(Date.now(), link.name)
    res.json({ ok: true, date, steps })
  },
)

const widget = require('./widget-token')
db.exec(
  'CREATE TABLE IF NOT EXISTS widget_links(name TEXT PRIMARY KEY,digest TEXT UNIQUE NOT NULL,med_id TEXT NOT NULL,expires INTEGER NOT NULL,updated INTEGER)',
)
// Scriptable has no session cookie and Google accounts have no password.
// This scoped, revocable token can only read/toggle ONE iron med's today take.
function widgetLink(req) {
  const token = req.get('authorization')?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1]
  if (!token) return null
  const link = sql(
    'SELECT name,med_id,expires,state,rev FROM widget_links JOIN users USING(name) WHERE digest=?',
  ).get(widget.digest(token))
  if (!link || link.expires < Date.now()) return null
  const state = JSON.parse(link.state)
  const med = (state.meds || []).find((m) => m.id === link.med_id)
  if (!widget.isIronMed(med)) return null
  return { ...link, state, med }
}
const widgetLimit = require('express-rate-limit').rateLimit({ windowMs: 60000, limit: 60 })
app.get('/widget/iron', widgetLimit, (req, res) => {
  const link = widgetLink(req)
  if (!link) return res.sendStatus(401)
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
  res.json({ ok: true, expires: link.expires, ...widget.snapshot(link.state, link.med, today) })
})
app.post('/widget/iron/toggle', widgetLimit, (req, res) => {
  const link = widgetLink(req)
  if (!link) return res.sendStatus(401)
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
  if (req.body?.date !== today) return res.sendStatus(400)
  const hhmm = new Date().toLocaleTimeString('sv-SE', { timeZone: 'Europe/Madrid' }).slice(0, 5)
  const taken = widget.toggleToday(link.state, link.med.id, today, hhmm)
  link.state.pet = wallet(link.state, link.state.pet)
  const result = sql('UPDATE users SET state=?,rev=rev+1 WHERE name=? AND rev=?').run(
    JSON.stringify(link.state),
    link.name,
    link.rev,
  )
  if (!result.changes) return res.sendStatus(409)
  sql('UPDATE widget_links SET updated=? WHERE name=?').run(Date.now(), link.name)
  res.json({ ok: true, taken, ...widget.snapshot(link.state, link.med, today) })
})
app.use((req, res, next) => {
  req.sid = req.headers.cookie?.match(/(?:^|; )firulis=([\w-]+)/)?.[1] || ''
  req.user = sql('SELECT * FROM sessions JOIN users USING(name) WHERE id=? AND expires>?').get(
    req.sid,
    Date.now(),
  )
  if (!req.user) return res.sendStatus(401)
  next()
})
// Reading details is on demand and authenticated; only the sign goes to the public provider.
app.get(
  '/api/horoscope/detail/:sign',
  require('express-rate-limit').rateLimit({ windowMs: 60000, limit: 30 }),
  (req, res) => {
    if (!horoscopeKeys.includes(req.params.sign)) return res.sendStatus(400)
    fetchHoroscopeDetail(req.params.sign)
      .then((feed) => res.json(feed))
      .catch(() => res.sendStatus(503))
  },
)
app.post('/steps/link', (req, res) => {
  if (!req.is('application/json')) return res.sendStatus(415)
  if (req.body?.action === 'disconnect') {
    sql('DELETE FROM step_links WHERE name=?').run(req.user.name)
    return res.json({ linked: false })
  }
  if (req.body?.action !== 'connect') return res.sendStatus(400)
  const key = crypto.randomBytes(32).toString('base64url')
  sql('INSERT OR REPLACE INTO step_links(name,digest) VALUES(?,?)').run(req.user.name, digest(key))
  res.json({ linked: true, key })
})

// Mint/rotate/revoke the widget token. Session cookie required, so a Google
// login works exactly like a password login. Key shown once; only digest stored.
app.post('/widget/link', (req, res) => {
  if (!req.is('application/json')) return res.sendStatus(415)
  if (req.body?.action === 'disconnect') {
    sql('DELETE FROM widget_links WHERE name=?').run(req.user.name)
    return res.json({ linked: false })
  }
  if (req.body?.action !== 'connect') return res.sendStatus(400)
  const state = JSON.parse(req.user.state)
  const meds = (state.meds || []).filter(widget.isIronMed)
  const med = meds.find((m) => m.id === req.body.medId) || (meds.length === 1 ? meds[0] : null)
  if (!med) return res.status(422).json({ error: 'iron-med', count: meds.length })
  const key = widget.mintKey()
  const expires = Date.now() + widget.TTL_MS
  sql('INSERT OR REPLACE INTO widget_links(name,digest,med_id,expires) VALUES(?,?,?,?)').run(
    req.user.name,
    widget.digest(key),
    med.id,
    expires,
  )
  res.json({ linked: true, key, medName: med.name, expires })
})
app.get('/widget/link', (req, res) => {
  const row = sql('SELECT med_id,expires,updated FROM widget_links WHERE name=?').get(req.user.name)
  res.json(row ? { linked: true, expires: row.expires, updated: row.updated } : { linked: false })
})
app.get('/state', (req, res) => {
  const { state, name, rev, sub } = req.user
  const health = sql('SELECT updated FROM step_links WHERE name=?').get(name) || null
  const widgetLinkRow = sql('SELECT expires,updated FROM widget_links WHERE name=?').get(name) || null
  // Every persisted edit increments rev. The wallet also changes at Madrid midnight.
  const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
  const tag = digest(JSON.stringify([req.sid, rev, health, widgetLinkRow, !!sub, day, pageRevision, publicKey]))
  if (req.get('X-State-Tag') === tag) return res.status(204).end()
  const parsed = JSON.parse(state)
  parsed.pet = wallet(parsed, parsed.pet)
  res.json({
    tag,
    health,
    widget: widgetLinkRow,
    state: parsed,
    name: name.startsWith('google:') ? 'Cuenta de Google' : name,
    rev,
    publicKey,
    alerts: !!sub,
  })
})
app.post('/logout', (req, res) => {
  sql('DELETE FROM sessions WHERE id=?').run(req.sid)
  res.clearCookie('firulis', { secure: true, sameSite: 'strict' }).sendStatus(200)
})
app.get('/photo/:month', (req, res) => {
  const row = sql('SELECT image FROM photos WHERE name=? AND month=?').get(req.user.name, req.params.month)
  if (!row) return res.sendStatus(404)
  res.set('X-Content-Type-Options', 'nosniff').type('image/jpeg').send(Buffer.from(row.image))
})
app.post('/state', (req, res) => {
  const { state, rev } = req.body
  if (
    !Array.isArray(state?.meds) ||
    !state.days ||
    !state.hair ||
    state.meds.some(
      (m) =>
        !m ||
        typeof m.name !== 'string' ||
        typeof m.dose !== 'string' ||
        typeof m.id !== 'string' ||
        typeof m.start !== 'string' ||
        typeof m.time !== 'string' ||
        (m.end != null && typeof m.end !== 'string') ||
        !/^\d\d:\d\d$/.test(m.time) ||
        !Array.isArray(m.week),
    )
  )
    return res.sendStatus(400)
  const old = JSON.parse(req.user.state)
  if (rev !== req.user.rev) return res.sendStatus(409)
  try {
    state.pet = wallet(state, wallet(old, old.pet), req.body.item)
  } catch {
    return res.sendStatus(400)
  }
  const { photo } = req.body
  let bytes
  if (photo) {
    if (!/^\d{4}-(0[1-9]|1[012])$/.test(photo.month) || !state.hair[photo.month]) return res.sendStatus(400)
    if (photo.jpeg !== null) {
      if (typeof photo.jpeg !== 'string') return res.sendStatus(400)
      bytes = Buffer.from(photo.jpeg, 'base64')
      if (
        bytes.length < 4 ||
        bytes.length > 480000 ||
        bytes.readUInt16BE(0) !== 0xffd8 ||
        bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
      )
        return res.sendStatus(400)
    }
    state.hair[photo.month].photo = !!bytes
  }
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = sql('UPDATE users SET state=?,rev=rev+1 WHERE name=? AND rev=?').run(
      JSON.stringify(state),
      req.user.name,
      rev,
    )
    if (!result.changes) {
      db.exec('ROLLBACK')
      return res.sendStatus(409)
    }
    if (bytes) sql('INSERT OR REPLACE INTO photos VALUES(?,?,?)').run(req.user.name, photo.month, bytes)
    else if (photo) sql('DELETE FROM photos WHERE name=? AND month=?').run(req.user.name, photo.month)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  res.once('finish', () => tick())
  res.sendStatus(200)
})
const send = (sub, payload = { title: 'Gajito a gajito', body: 'Avisos activados. Esta es una prueba.' }) =>
  push.sendNotification(sub, JSON.stringify(payload), { TTL: 300, timeout: 10000 })
app.post('/push', async (req, res) => {
  const sub = req.body?.sub
  if (sub) {
    const u = new URL(sub.endpoint)
    if (
      u.protocol !== 'https:' ||
      u.port ||
      u.username ||
      u.password ||
      !['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com'].includes(u.hostname)
    )
      return res.sendStatus(400)
    try {
      await send(sub)
    } catch {
      return res.sendStatus(502)
    }
    sql(
      'UPDATE sessions SET sub=NULL WHERE json_extract(sub,"$.endpoint")=?'.replace(
        '"$.endpoint"',
        "'$.endpoint'",
      ),
    ).run(sub.endpoint)
  }
  sql('UPDATE sessions SET sub=? WHERE id=?').run(sub ? JSON.stringify(sub) : null, req.sid)
  res.sendStatus(200)
  tick()
})
let timer
function tick(now = new Date()) {
  clearTimeout(timer)
  let wake = +now + interval
  sql('DELETE FROM sessions WHERE expires<?').run(+now)
  sql('DELETE FROM sent WHERE at<?').run(+now - 172800000)
  for (const { id, state, sub } of sql(
    'SELECT * FROM sessions JOIN users USING(name) WHERE sub IS NOT NULL',
  ).all()) {
    const { due, next, date, time } = schedule(JSON.parse(state), now)
    wake = Math.min(wake, next)
    if (!due.length) continue
    const tag = id + date + time
    if (sql('INSERT OR IGNORE INTO sent VALUES(?,?)').run(tag, +now).changes)
      send(JSON.parse(sub), notification(due, time)).catch((e) => {
        if ([404, 410].includes(e.statusCode)) sql('UPDATE sessions SET sub=NULL WHERE id=?').run(id)
        console.error('Push fallido', e.statusCode)
      })
  }
  timer = setTimeout(tick, Math.max(1, wake - Date.now())).unref()
}
tick()
if (require.main === module) {
  app.listen(3000)
  const preload = makeHoroscopeWarmer({ daily: fetchHoroscope, detail: fetchHoroscopeDetail })
  // Do not block startup or repeatedly hit the providers once the date is cached.
  setImmediate(preload)
  setInterval(preload, 15 * 60 * 1000).unref()
}
module.exports = app
