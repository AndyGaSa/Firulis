const test = require('node:test')
const assert = require('node:assert/strict')
const { levelProgress, wallet } = require('./public/game')
const { hairSeries, hairChart } = require('./public/goals')
test('Early level costs are 2, 4, 6, 6, 8 and then 10', () => {
  const starts = [0, 2, 6, 12, 18, 26, 36, 46, 56]
  for (let i = 0; i < starts.length; i++) {
    const p = levelProgress(starts[i])
    assert.equal(p.level, i + 1)
    assert.equal(p.progress, 0)
    assert.equal(p.needed, [2, 4, 6, 6, 8][i] || 10)
    assert.equal(p.remaining, p.needed)
    const next = levelProgress(starts[i] + p.needed - 1)
    assert.equal(next.level, i + 1)
    assert.equal(next.remaining, 1)
    assert.equal(levelProgress(starts[i] + p.needed).level, i + 2)
  }
})
test('Legacy maximum and gifts are retained while newly reached levels reward once', () => {
  const s = { days: {}, meds: [], steps: null }
  const prior = {
    peak: 5,
    coins: 31,
    owned: ['marlon', 'flag'],
    wear: { Amigos: 'marlon' },
    freeBackground: null,
  }
  assert.deepEqual(wallet(s, prior), prior)
  const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
  s.days[date] = { sport: true }
  const newcomer = wallet(s)
  assert.equal(newcomer.peak, 2)
  assert.equal(newcomer.coins, 21)
  assert.deepEqual(wallet(s, newcomer), newcomer)
})
test('Hair history uses real measurements in chronological order and preserves gaps', () => {
  const history = {
    '2026-12': { cm: 21.5 },
    '2026-09': { cm: 18.2 },
    '2026-10': { photo: true, cm: null },
    '2026-13': { cm: 19 },
    '2026-11': { cm: 20.3 },
  }
  const series = hairSeries(history)
  assert.deepEqual(
    series.map((x) => [x.month, x.cm]),
    [
      ['2026-09', 18.2],
      ['2026-11', 20.3],
      ['2026-12', 21.5],
    ],
  )
  assert.equal(series[1].index - series[0].index, 2)
  const plot = hairChart(history)
  assert.equal((plot.match(/class="hairPoint"/g) || []).length, 3)
  assert.match(plot, /21,5/)
  assert.match(plot, /18,2/)
  assert.match(plot, /diciembre de 2026/)
  assert.equal(hairChart({ '2026-12': { cm: null, photo: true } }), '')
  assert.equal((hairChart({ '2026-12': { cm: 0 } }).match(/class="hairPoint"/g) || []).length, 1)
})

test('Daily horoscope uses current API headlines and respects sign/off', () => {
  const { dailyHoroscope, zodiacSigns } = require('./public/horoscope')
  const date = '2026-12-27'
  const feed = {
    date,
    available: true,
    headlines: Object.fromEntries(zodiacSigns.map(([id]) => [id, 'Titular ' + id])),
  }
  assert.deepEqual(dailyHoroscope(date, undefined, feed), {
    name: 'Tauro',
    symbol: '♉',
    title: 'Titular tauro',
    unavailable: false,
  })
  assert.equal(dailyHoroscope('2026-12-28', 'tauro', feed).title, null)
  assert.equal(dailyHoroscope(date, 'off', feed), null)
  for (const [id, name, symbol] of zodiacSigns) {
    const value = dailyHoroscope(date, id, feed)
    assert.equal(value.name, name)
    assert.equal(value.symbol, symbol)
    assert.equal(value.title, 'Titular ' + id)
  }
})
test('Daily provider checks date, rejects duplicated readings and caches all translated signs', async () => {
  const { makeProvider, normalize, names } = require('./horoscope-provider')
  let now = new Date('2026-12-27T12:00:00Z'),
    calls = 0,
    translations = 0,
    broken = false,
    stored
  const payload = (date) => ({
    date,
    horoscopes: Object.fromEntries(
      names.map((sign) => [
        sign,
        { content: 'Overview: Be gentle with yourself today, ' + sign + '. Next sentence.' },
      ]),
    ),
  })
  const provider = makeProvider({
    now: () => now,
    read: () => stored,
    write: (value) => (stored = value),
    fetcher: async (url) => {
      if (url === 'https://api.cosmyday.com/content/daily') {
        calls++
        if (broken) throw Error('offline')
        return { ok: true, json: async () => payload(now.toISOString().slice(0, 10)) }
      }
      const link = new URL(url)
      assert.equal(link.hostname, 'api.mymemory.translated.net')
      assert.equal(link.searchParams.get('langpair'), 'en|es')
      translations++
      return {
        ok: true,
        json: async () => ({
          responseStatus: 200,
          responseData: { translatedText: link.searchParams.get('q').replace('Be gentle', 'Sé amable') },
        }),
      }
    },
  })
  const [a, b] = await Promise.all([provider(), provider()])
  assert.equal(calls, 1)
  assert.equal(translations, 12)
  assert.deepEqual(a, b)
  assert.equal(a.headlines.tauro, 'Sé amable with yourself today, Taurus.')
  assert.equal(new Set(Object.values(a.headlines)).size, 12)
  assert.equal((await provider()).available, true)
  assert.equal(calls, 1)
  const restarted = makeProvider({
    now: () => now,
    read: () => stored,
    fetcher: () => {
      throw Error('Must use stored cache')
    },
  })
  assert.deepEqual(await restarted(), a)
  now = new Date('2026-12-28T12:00:00Z')
  broken = true
  assert.equal((await provider()).available, false)
  assert.equal(calls, 2)
  assert.equal((await provider()).available, false)
  assert.equal(calls, 2)
  now = new Date('2026-12-28T12:16:00Z')
  broken = false
  assert.equal((await provider()).date, '2026-12-28')
  assert.equal(calls, 3)
  assert.throws(() => normalize(payload('2026-12-27'), '2026-12-28'))
  const duplicate = payload('2026-12-28')
  for (const entry of Object.values(duplicate.horoscopes))
    entry.content = 'Overview: Exactly the same text for every sign.'
  assert.throws(() => normalize(duplicate, '2026-12-28'))
})

test('Birthday is converted to the tropical zodiac sign locally at month boundaries', () => {
  const { zodiacFromBirthday } = require('./public/horoscope')
  const dates = [
    ['01-19', 'capricornio'],
    ['01-20', 'acuario'],
    ['02-18', 'acuario'],
    ['02-19', 'piscis'],
    ['03-20', 'piscis'],
    ['03-21', 'aries'],
    ['04-19', 'aries'],
    ['04-20', 'tauro'],
    ['05-20', 'tauro'],
    ['05-21', 'geminis'],
    ['06-20', 'geminis'],
    ['06-21', 'cancer'],
    ['07-22', 'cancer'],
    ['07-23', 'leo'],
    ['08-22', 'leo'],
    ['08-23', 'virgo'],
    ['09-22', 'virgo'],
    ['09-23', 'libra'],
    ['10-22', 'libra'],
    ['10-23', 'escorpio'],
    ['11-21', 'escorpio'],
    ['11-22', 'sagitario'],
    ['12-21', 'sagitario'],
    ['12-22', 'capricornio'],
  ]
  for (const [date, sign] of dates) assert.equal(zodiacFromBirthday('2000-' + date), sign, date)
  assert.equal(zodiacFromBirthday('2000-02-29'), 'piscis')
  assert.equal(zodiacFromBirthday('2001-02-29'), null)
  assert.equal(zodiacFromBirthday('2000-13-01'), null)
  assert.equal(zodiacFromBirthday(''), null)
  assert.equal(zodiacFromBirthday('2030-01-01', '2026-12-27'), null)
})

test('Final Spanish titles are deduplicated after translation or cache reload', () => {
  const { uniqueHeadlines } = require('./horoscope-provider')
  assert.deepEqual(
    uniqueHeadlines({ aries: 'Un día de calma.', tauro: 'Un dia de calma!', geminis: 'Cambia de ritmo.' }),
    { aries: 'Un día de calma.', geminis: 'Cambia de ritmo.' },
  )
})

test('Detailed horoscope keeps the requested date and sign, caches individual sections and labels original fallback', async () => {
  const { makeDetailProvider, detailSections } = require('./horoscope-provider')
  const date = '2026-12-27'
  const original = {
    date,
    sign: 'Taurus',
    content:
      "✨ Sunday — Taurus\n\n🪐 Overview: Your rhythm is changing. Take a gentle approach.\n\n💼 Work & goals: Give your plans more time.\n\n❤️ Relationships: Ask a friend how they feel.\n\n⚡ Energy & mood: Make space for a peaceful evening.\n\n🔮 Today's tip: Enjoy a quiet moment.",
  }
  assert.equal(detailSections(original, date, 'tauro').length, 5)
  assert.throws(() => detailSections(original, '2026-12-28', 'tauro'))
  assert.throws(() => detailSections(original, date, 'leo'))
  let fetches = 0,
    translations = 0,
    stored,
    limit = 4
  const detail = makeDetailProvider({
    now: () => new Date(date + 'T12:00:00Z'),
    read: () => stored,
    write: (value) => (stored = value),
    reserve: () => limit-- > 0,
    fetcher: async (url) => {
      if (url === 'https://api.cosmyday.com/content/daily/taurus') {
        fetches++
        return { ok: true, json: async () => original }
      }
      translations++
      return {
        ok: true,
        json: async () => ({
          responseStatus: 200,
          responseData: { translatedText: 'Texto traducido ' + translations },
        }),
      }
    },
  })
  const [a, b] = await Promise.all([detail('tauro'), detail('tauro')])
  assert.equal(fetches, 1)
  assert.equal(translations, 4)
  assert.deepEqual(a, b)
  assert.equal(a.sign, 'tauro')
  assert.equal(a.sections.filter((s) => s.language === 'es').length, 4)
  assert.equal(a.sections.filter((s) => s.language === 'en').length, 1)
  assert.deepEqual(await detail('tauro'), a)
  await assert.rejects(detail('invalid'))
})

test('Tauro warms only the current date, coalesces concurrent work, and retries until five translated sections exist', async () => {
  const { makeHoroscopeWarmer, warmStatus } = require('./horoscope-provider')
  let now = new Date('2026-12-27T06:00:00Z'),
    day = '2026-12-27',
    headlinesReady = false,
    spanish = 4,
    dailyCalls = 0,
    detailCalls = 0
  const warm = makeHoroscopeWarmer({
    now: () => now,
    daily: async () => {
      dailyCalls++
      return { date: day, headlines: headlinesReady ? { tauro: 'Lectura' } : {} }
    },
    detail: async (sign) => {
      detailCalls++
      assert.equal(sign, 'tauro')
      return {
        date: day,
        sign,
        sections: Array.from({ length: 5 }, (_, i) => ({
          language: i < spanish ? 'es' : 'en',
          text: 'Ejemplo',
        })),
      }
    },
  })
  await warm()
  assert.equal(detailCalls, 0)
  headlinesReady = true
  const [partial, other] = await Promise.all([warm(), warm()])
  assert.deepEqual(partial, other)
  assert.equal(detailCalls, 1)
  assert.equal(warmStatus(day, partial).ready, false)
  spanish = 5
  assert.equal(warmStatus(day, await warm()).ready, true)
  await warm()
  assert.equal(detailCalls, 2)
  assert.equal(dailyCalls, 3)
  now = new Date('2026-12-28T06:00:00Z')
  await warm()
  assert.equal(detailCalls, 2, 'stale provider day must not warm')
  day = '2026-12-28'
  assert.equal(warmStatus(day, await warm()).ready, true)
  assert.equal(detailCalls, 3)
  assert.equal(warmStatus(day, partial).sections, 0)
})

test('Compact detail keeps a complete sentence under the translation budget', () => {
  const { compactDetail } = require('./horoscope-provider')
  const first = 'This is a meaningful first sentence for a daily reading.'
  const longer = first + ' ' + 'A second independent sentence with some extra words. '.repeat(5).trim()
  assert.equal(compactDetail(longer), first)
  assert.ok(Buffer.byteLength(compactDetail('a word '.repeat(50)), 'utf8') <= 160)
})

test('New cosmetics preserve old purchase IDs and spending; previews and swaps never grant extra coins', () => {
  const state = { days: {}, meds: [], steps: null }
  const prior = {
    peak: 4,
    coins: 29,
    owned: ['scarf', 'alcala'],
    wear: { Cuello: 'scarf', Fondos: 'alcala' },
    freeBackground: null,
  }
  const unchanged = wallet(state, prior)
  assert.deepEqual(unchanged, prior)
  const gift = wallet(state, prior, 'mongolia')
  assert.equal(gift.coins, 29)
  assert.equal(gift.freeBackground, 'mongolia')
  const hat = wallet(state, gift, 'mushroom')
  assert.equal(hat.coins, 21)
  assert.deepEqual(hat.owned, ['scarf', 'alcala', 'mongolia', 'mushroom'])
  const face = wallet(state, hat, 'zen')
  assert.equal(face.coins, 16)
  assert.equal(wallet(state, face, 'mushroom').coins, 16)
  assert.equal(wallet(state, face, 'scarf').coins, 16)
  assert.deepEqual(wallet(state, face), face)
})

test('Face purchases select multiple owned faces, migrate old selections, and toggle without charging again', () => {
  const { selectedFaces } = require('./public/game')
  const state = { days: {}, meds: [], steps: null }
  const prior = {
    peak: 3,
    coins: 21,
    owned: ['love', 'happy'],
    wear: { Emociones: 'love' },
    freeBackground: null,
  }
  assert.deepEqual(wallet(state, prior), prior)
  const both = wallet(state, prior, 'happy')
  assert.deepEqual(selectedFaces(both), ['love', 'happy'])
  assert.deepEqual(both.faces, ['love', 'happy'])
  assert.equal(both.coins, 21)
  const purchased = wallet(state, both, 'zen')
  assert.equal(purchased.coins, 16)
  assert.deepEqual(selectedFaces(purchased), ['love', 'happy', 'zen'])
  const reloaded = wallet(state, purchased)
  assert.deepEqual(reloaded, purchased)
  assert.deepEqual(selectedFaces({ ...reloaded, faces: ['love', 'wink', 'love', 'scarf'] }), ['love'])
  const removed = wallet(state, reloaded, 'happy')
  assert.equal(removed.coins, 16)
  assert.deepEqual(selectedFaces(removed), ['love', 'zen'])
  const natural = wallet(state, removed, 'natural-face')
  assert.deepEqual(selectedFaces(natural), [])
  assert.equal(natural.coins, 16)
  assert.deepEqual(natural.owned, purchased.owned)
  const gift = wallet(state, natural, 'mongolia')
  const auto = wallet(state, gift, 'auto-background')
  assert.equal(auto.wear.Fondos, undefined)
  assert.equal(auto.freeBackground, 'mongolia')
  assert.deepEqual(auto.owned, gift.owned)
  assert.equal(auto.coins, gift.coins)
})
test('Contextual moods indicate care, neglect and Madrid local sleep hours', () => {
  const { careMood } = require('./public/game')
  const day = new Date('2026-12-27T13:00:00Z'),
    night = new Date('2026-12-27T22:00:00Z')
  assert.equal(careMood({}, day), 'calm')
  assert.equal(careMood({ cared: true }, day), 'cheer')
  assert.equal(careMood({ neglected: true }, day), 'sad')
  assert.equal(careMood({ low: true }, day), 'low')
  assert.equal(careMood({ cared: true }, night), 'sleep')
  assert.equal(careMood({ neglected: true }, new Date('2026-12-28T04:59:00Z')), 'sleep')
  assert.equal(careMood({}, new Date('2026-12-28T05:00:00Z')), 'calm')
  assert.equal(careMood({}, new Date('2026-06-27T21:00:00Z')), 'sleep')
})

test('Madrid 00:21 shows pending publication until the provider advances its date', async () => {
  const { makeProvider } = require('./horoscope-provider')
  let now = new Date('2026-12-27T23:21:00Z'),
    calls = 0
  const provider = makeProvider({
    now: () => now,
    fetcher: async () => {
      calls++
      return { ok: true, json: async () => ({ date: calls === 1 ? '2026-12-27' : '2026-12-28' }) }
    },
  })
  const feed = await provider()
  assert.equal(feed.date, '2026-12-28')
  assert.equal(feed.awaitingPublication, true)
  assert.equal(feed.available, false)
  assert.equal((await provider()).awaitingPublication, true)
  assert.equal(calls, 1)
  now = new Date('2026-12-27T23:36:00Z')
  assert.equal((await provider()).awaitingPublication, undefined)
  assert.equal(calls, 2)
})

test('Weekly steps distinguish missing data from zero and exclude future and out-of-week records', () => {
  const { weeklySteps } = require('./public/views')
  const week = [
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
    '2027-01-03',
  ]
  const days = {
    '2026-12-27': { steps: 5000 },
    '2026-12-28': { steps: 0 },
    '2026-12-30': { steps: 8000 },
    '2027-01-01': { steps: 9400 },
    '2027-01-03': { steps: 17000 },
  }
  assert.deepEqual(weeklySteps(week, {}, week[1], null), { total: null, scale: 1, goals: null })
  assert.deepEqual(weeklySteps(week, days, week[1], 8000), { total: 0, scale: 8000, goals: 0 })
  assert.deepEqual(weeklySteps(week, days, week[4], 8000), { total: 17400, scale: 9400, goals: 2 })
})

test('A Shortcut update can coexist with a dose, but never overrides a manual edit', () => {
  const { mergeHealthSteps } = require('./public/game')
  const key = '2026-12-28'
  const base = { days: {}, meds: [], pet: { peak: 1 } }
  const draft = { ...base, days: { [key]: { taken: { dose: '08:15' } } } }
  const remote = { ...base, days: { [key]: { steps: 8000, fromHealth: true } }, pet: { peak: 2 } }
  const result = mergeHealthSteps(base, draft, remote, key)
  assert.deepEqual(result.days[key], { taken: { dose: '08:15' }, steps: 8000, fromHealth: true })
  assert.equal(result.pet.peak, 2)
  assert.equal(draft.days[key].steps, undefined)
  assert.equal(mergeHealthSteps(base, { ...draft, days: { [key]: { steps: 0 } } }, remote, key), null)
  assert.equal(mergeHealthSteps(base, draft, { ...remote, meds: [{ id: 'dose' }] }, key), null)
  assert.equal(mergeHealthSteps(base, draft, remote, '2026-12-29'), null)
})

test('A delayed request from before Madrid midnight cannot replace the new forecast', async () => {
  const { makeProvider, names } = require('./horoscope-provider')
  let now = new Date('2026-07-14T21:59:59Z'),
    release,
    calls = 0
  const writes = []
  const provider = makeProvider({
    now: () => now,
    write: (x) => writes.push(x.date),
    fetcher: async (url) => {
      if (url.includes('api.cosmyday.com')) {
        const date = ++calls === 1 ? '2026-07-14' : '2026-07-15'
        if (calls === 1)
          await new Promise((resolve) => {
            release = resolve
          })
        return {
          ok: true,
          json: async () => ({
            date,
            horoscopes: Object.fromEntries(
              names.map((sign) => [
                sign,
                { content: 'Overview: Be gentle with yourself today, ' + sign + '.' },
              ]),
            ),
          }),
        }
      }
      return {
        ok: true,
        json: async () => ({
          responseStatus: 200,
          responseData: { translatedText: 'Hoy ' + new URL(url).searchParams.get('q') },
        }),
      }
    },
  })
  const old = provider()
  now = new Date('2026-07-14T22:00:01Z')
  const fresh = provider()
  release()
  assert.equal((await fresh).date, '2026-07-15')
  assert.equal((await old).date, '2026-07-14')
  assert.equal((await provider()).date, '2026-07-15')
  assert.deepEqual(writes, ['2026-07-15'])
})
