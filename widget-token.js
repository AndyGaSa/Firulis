// Widget token (scoped, revocable) for Gajito — pure helpers, no I/O.
// A token is bound to ONE user + ONE iron med. It can only read that med's
// punch-card snapshot and toggle today's take. It never exposes full state,
// other meds, photos, steps or account data. Works for Google accounts:
// the token is minted from an authenticated session (cookie), so no
// Google password / local password is ever needed by Scriptable.
const crypto = require('node:crypto')

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/ // 32 random bytes, base64url
const TTL_MS = 180 * 86400000 // 180 days, renewable, revocable anytime
const IRON_RE = /hierro|iron|ferro|ferritin/i

const digest = (key) => crypto.createHash('sha256').update(key).digest('hex')
const mintKey = () => crypto.randomBytes(32).toString('base64url')
const isIronMed = (med) => !!med && IRON_RE.test(med.name || '')

function isoDay(d) {
  const p = (n) => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}
function shiftDay(iso, n) {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return isoDay(d)
}
function weekOf(iso) {
  const d = new Date(iso + 'T12:00:00')
  const monday = shiftDay(iso, -((d.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => shiftDay(monday, i))
}
const takenOn = (state, medId, iso) => !!(state?.days?.[iso]?.taken?.[medId])

// Snapshot returned to the widget: only this med, only punch-card fields.
function snapshot(state, med, today) {
  const start = med.start || today
  let totalTaken = 0
  for (let d = start; d <= today; d = shiftDay(d, 1)) if (takenOn(state, med.id, d)) totalTaken++
  return {
    medName: med.name,
    start,
    week: weekOf(today).map((d) => takenOn(state, med.id, d)),
    todayTaken: takenOn(state, med.id, today),
    totalTaken,
    dayNumber: Math.max(1, Math.round((new Date(today) - new Date(start)) / 86400000) + 1),
  }
}

// Toggle ONLY today's take for the bound med. Returns new taken boolean.
function toggleToday(state, medId, today, hhmm) {
  const day = (state.days[today] ??= {})
  day.taken ??= {}
  if (day.taken[medId]) delete day.taken[medId]
  else day.taken[medId] = hhmm
  return !!day.taken[medId]
}

module.exports = { TOKEN_RE, TTL_MS, digest, mintKey, isIronMed, snapshot, toggleToday, weekOf }
