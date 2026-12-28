// Shared by Node and the mobile UI. The server always rebuilds the wallet.
const items = {
  marlon: ['Amigos', 'Marlon', 50],
  flag: ['Bandera', 'Argentina', 10],
  shades: ['Gafas', 'De sol', 10],
  round: ['Gafas', 'Redondas', 5],
  cap: ['Gorros', 'Gorro de lana', 10],
  crown: ['Gorros', 'Corona', 15],
  stars: ['Gafas', 'Estrellitas', 7],
  beret: ['Gorros', 'Boina', 7],
  bow: ['Cuello', 'Pajarita', 5],
  scarf: ['Cuello', 'Bufanda', 7],
  flower: ['Adornos', 'Flor', 5],
  headphones: ['Adornos', 'Auriculares', 10],
  petal: ['Gafas', 'Gafas margarita', 7],
  mushroom: ['Gorros', 'Sombrero seta', 8],
  rainhat: ['Gorros', 'Gorro de lluvia', 7],
  leafbow: ['Adornos', 'Lazo de hojita', 5],
  bandana: ['Cuello', 'Pañuelo picnic', 5],
  brooch: ['Cuello', 'Broche lunar', 5],
  berry: ['Gorros', 'Fresita', 7],
  honey: ['Adornos', 'Abejita', 5],
  collar: ['Cuello', 'Cuello de nube', 5],
  amber: ['Gafas', 'Miel', 7],
  sakura: ['Fondos', 'Cerezos en flor', 5],
  paris: ['Fondos', 'Café en París', 5],
  alps: ['Fondos', 'Refugio alpino', 5],
  lavender: ['Fondos', 'Luciérnagas', 5],
  beach: ['Fondos', 'Costa', 10],
  night: ['Fondos', 'Noche estrellada', 10],
  alcala: ['Fondos', 'Alcalá de Henares', 5],
  bcn: ['Fondos', 'Barcelona', 5],
  rio: ['Fondos', 'Brasil · Río', 5],
  tigre: ['Fondos', 'Tigre · Argentina', 5],
  mongolia: ['Fondos', 'Mongolia', 5],
  kyoto: ['Fondos', 'Japón · Kioto', 5],
  patagonia: ['Fondos', 'Patagonia', 5],
  cappadocia: ['Fondos', 'Capadocia', 5],
  love: ['Emociones', 'Enamorado', 5],
  happy: ['Emociones', 'Risa', 5],
  sleepy: ['Emociones', 'Soñoliento', 5],
  wink: ['Emociones', 'Guiño', 5],
  curious: ['Emociones', 'Curioso', 5],
  shy: ['Emociones', 'Tímido', 5],
  proud: ['Emociones', 'Orgulloso', 5],
  cheeky: ['Emociones', 'Travieso', 5],
  zen: ['Emociones', 'En calma', 5],
}
function routinePoints(state, now = new Date()) {
  const today = now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
  let points = 0
  for (let i = 0; i < 28; i++) {
    const date = new Date(Date.parse(today) - i * 86400000)
    const key = date.toISOString().slice(0, 10),
      d = state.days[key] || {}
    const taken =
      d.taken &&
      state.meds.some(
        (m) =>
          d.taken[m.id] && m.start <= key && (!m.end || m.end >= key) && m.week.includes(date.getUTCDay()),
      )
    points +=
      2 * Number(!!(d.sport || d.clase)) +
      Number(state.steps > 0 && d.steps >= state.steps) +
      Number(!!d.skin) +
      Number(!!taken)
  }
  return points
}
// Early rewards come faster; after reaching level 6, every level costs ten.
const LEVEL_COSTS = [2, 4, 6, 6, 8]
function levelProgress(points) {
  let level = 1,
    progress = Math.max(0, Number.isFinite(points) ? Math.floor(points) : 0)
  while (level <= LEVEL_COSTS.length && progress >= LEVEL_COSTS[level - 1]) {
    progress -= LEVEL_COSTS[level - 1]
    level++
  }
  if (level > LEVEL_COSTS.length) {
    level += Math.floor(progress / 10)
    progress %= 10
  }
  const needed = LEVEL_COSTS[level - 1] || 10
  return { level, progress, needed, remaining: needed - progress, fraction: progress / needed }
}
// The grant is a fixed balance component, never an increment to stored coins.
const STARTER_COINS = 11
function itemPrice(key, pet) {
  const [slot, , cost] = items[key]
  return slot === 'Fondos' && !pet.freeBackground && !pet.owned.includes(key) ? 0 : cost
}
// A face selection is an ordered set of owned cosmetics. Existing accounts with
// a single equipped face are migrated without changing the balance or purchases.
function selectedFaces(pet = {}) {
  pet = pet || {}
  const chosen = Array.isArray(pet.faces) ? pet.faces : [pet.wear?.Emociones]
  return [...new Set(chosen.filter((key) => items[key]?.[0] === 'Emociones' && pet.owned?.includes(key)))]
}
const mimoClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid',
  hour: '2-digit',
  hourCycle: 'h23',
})
function madridHour(now = new Date()) {
  return Number(mimoClock.format(now))
}
function dayPhase(now = new Date()) {
  const hour = madridHour(now)
  return hour < 6 || hour >= 20 ? 'night' : hour < 11 ? 'morning' : hour < 17 ? 'day' : 'evening'
}
function careMood({ cared = false, neglected = false, low = false } = {}, now = new Date()) {
  const hour = madridHour(now)
  if (hour >= 23 || hour < 6) return 'sleep'
  if (cared) return 'cheer'
  return low ? 'low' : neglected ? 'sad' : 'calm'
}
function wallet(state, previous, action) {
  const peak = Math.max(previous?.peak || 1, levelProgress(routinePoints(state)).level)
  const owned = [...(previous?.owned || [])]
  const wear = { ...previous?.wear }
  let faces = selectedFaces(previous),
    freeBackground = previous?.freeBackground || null
  // A previously purchased background remains paid; only the first unowned background is free.
  // Older saves predate price tracking. Their Marlon cost ten coins.
  const marlonPaid = owned.includes('marlon') ? (previous.marlonPaid ?? 10) : items.marlon[2]
  let coins =
    STARTER_COINS +
    (peak - 1) * 10 -
    owned.reduce(
      (sum, key) => sum + (key === freeBackground ? 0 : key === 'marlon' ? marlonPaid : items[key][2]),
      0,
    )
  if (action === 'auto-background') delete wear.Fondos
  else if (action === 'natural-face') faces = []
  else if (action) {
    if (typeof action !== 'string' || !Object.hasOwn(items, action)) throw Error('Artículo desconocido')
    const [slot] = items[action]
    if (!owned.includes(action)) {
      const cost = itemPrice(action, { owned, freeBackground })
      if (cost > coins) throw Error('Faltan monedas')
      coins -= cost
      if (slot === 'Fondos' && !freeBackground) freeBackground = action
      owned.push(action)
    }
    if (slot === 'Emociones')
      faces = faces.includes(action) ? faces.filter((key) => key !== action) : [...faces, action]
    else if (wear[slot] === action) delete wear[slot]
    else wear[slot] = action
  }
  if (faces.length) wear.Emociones = faces[0]
  else delete wear.Emociones
  return {
    peak,
    coins,
    owned,
    wear,
    freeBackground,
    ...(owned.includes('marlon') && marlonPaid !== 10 ? { marlonPaid } : {}),
    ...(faces.length > 1 ? { faces } : {}),
  }
}
if (typeof module !== 'undefined')
  module.exports = {
    wallet,
    routinePoints,
    items,
    itemPrice,
    STARTER_COINS,
    levelProgress,
    selectedFaces,
    madridHour,
    dayPhase,
    careMood,
  }

// Count completed days only. Missing today's routine is not a missed day.
function dirtLevel(state, today) {
  for (let ago = 0; ago <= 5; ago++) {
    const date = new Date(Date.parse(today) - ago * 86400000).toISOString().slice(0, 10)
    const day = state.days[date] || {}
    if (
      date === state.joined ||
      day.skin ||
      day.clase ||
      day.sport ||
      day.steps > 0 ||
      Object.values(day.taken || {}).some(Boolean) ||
      day.hairCare
    ) {
      return ago <= 1 ? 0 : ago <= 3 ? 1 : 2
    }
  }
  return state.joined || Object.keys(state.days).length ? 3 : 0
}
if (typeof module !== 'undefined') module.exports.dirtLevel = dirtLevel

// A Shortcut may advance the revision while a form is open. Only rebase
// when today's imported steps are the sole change outside wallet progress.
function mergeHealthSteps(base, draft, remote, key) {
  const incoming = remote.days[key]
  if (!incoming?.fromHealth || !Number.isSafeInteger(incoming.steps)) return null
  const before = base.days[key] || {},
    local = draft.days[key] || {}
  if (before.steps !== local.steps || before.fromHealth !== local.fromHealth) return null
  if (before.steps === incoming.steps && before.fromHealth === incoming.fromHealth) return null
  const imported = { steps: incoming.steps, fromHealth: true }
  const expected = { ...base, days: { ...base.days, [key]: { ...before, ...imported } }, pet: remote.pet }
  if (JSON.stringify(expected) !== JSON.stringify(remote)) return null
  return { ...draft, days: { ...draft.days, [key]: { ...local, ...imported } }, pet: remote.pet }
}
if (typeof module !== 'undefined') module.exports.mergeHealthSteps = mergeHealthSteps
