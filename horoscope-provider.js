const SOURCE = 'https://cosmyday.com/horoscope'
const API = 'https://api.cosmyday.com/content/daily'
const TRANSLATE = 'https://api.mymemory.translated.net/get'
const keys = [
  'aries',
  'tauro',
  'geminis',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'escorpio',
  'sagitario',
  'capricornio',
  'acuario',
  'piscis',
]
const names = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
]
function headline(text) {
  if (typeof text !== 'string') return ''
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= 125) return clean
  const clause = clean.match(/^.{45,125}?(?=[;—])/)?.[0]
  if (clause) return clause.trim()
  return (
    clean
      .slice(0, 122)
      .replace(/\s+\S*$/, '')
      .trimEnd() + '…'
  )
}
function normalize(payload, date) {
  if (payload?.date !== date || !payload.horoscopes || typeof payload.horoscopes !== 'object')
    throw Error('Missing current daily forecast')
  const excerpts = {}
  for (let i = 0; i < names.length; i++) {
    const raw = payload.horoscopes[names[i]]?.content
    if (typeof raw !== 'string') continue
    const overview = raw.match(/Overview:\s*([^\n]+)/i)?.[1]?.trim()
    const sentences =
      overview
        ?.match(/[^.!?]+[.!?]?/g)
        ?.map((s) => s.trim())
        .filter((s) => s.length >= 25 && s.length <= 220) || []
    const first = sentences.find((s) => s.length <= 85) || sentences.sort((a, b) => a.length - b.length)[0]
    if (first) excerpts[keys[i]] = first
  }
  if (keys.some((key) => !excerpts[key]) || new Set(Object.values(excerpts)).size !== keys.length)
    throw Error('Incomplete or duplicated daily forecast')
  return excerpts
}
function requestJson(fetcher) {
  return async (url) => {
    const response = await fetcher(url, {
      headers: { 'User-Agent': 'Gajito-a-gajito (daily horoscope)' },
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    })
    if (!response.ok) throw Error('Provider unavailable')
    return response.json()
  }
}
async function translate(text, request, reserve = () => true) {
  if (Buffer.byteLength(text, 'utf8') > 500 || !reserve(Buffer.byteLength(text, 'utf8')))
    throw Error('Translation budget unavailable')
  const url = new URL(TRANSLATE)
  url.searchParams.set('q', text)
  url.searchParams.set('langpair', 'en|es')
  const result = await request(url.href)
  if (Number(result.responseStatus) !== 200 || typeof result.responseData?.translatedText !== 'string')
    throw Error('Translation unavailable')
  const output = result.responseData.translatedText.replace(/\s+/g, ' ').trim()
  if (!output || output === text || /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(output))
    throw Error('Translation not available')
  return output
}
const titleKey = (title) =>
  title
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
function uniqueHeadlines(input) {
  const seen = new Set(),
    headlines = {}
  for (const key of keys) {
    const title = input?.[key]
    if (typeof title !== 'string' || !title.trim()) continue
    const fingerprint = titleKey(title)
    if (fingerprint && !seen.has(fingerprint)) {
      seen.add(fingerprint)
      headlines[key] = title
    }
  }
  return headlines
}
function makeProvider({
  fetcher = fetch,
  now = () => new Date(),
  read = () => null,
  write = () => {},
  reserve = () => true,
} = {}) {
  let current
  const request = requestJson(fetcher)
  function validCached(value, date) {
    return (
      value?.date === date &&
      value.source === SOURCE &&
      value.headlines &&
      typeof value.headlines === 'object'
    )
  }
  const status = (date, headlines = {}) => ({
    date,
    headlines,
    source: SOURCE,
    available: Object.keys(headlines).length > 0,
    complete: keys.every((key) => headlines[key]),
  })
  return async function daily() {
    const time = now(),
      date = time.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
    if (current?.date !== date) {
      const stored = read(date)
      current = {
        date,
        cached: validCached(stored, date) ? status(date, uniqueHeadlines(stored.headlines)) : status(date),
        retryAfter: 0,
      }
    }
    // An old request can finish after Madrid midnight. It must not publish
    // over the new day's cache or clear its in-flight request.
    const slot = current
    let cached = slot.cached
    if (cached.complete) return cached
    if (slot.pending) return slot.pending
    if (+time < slot.retryAfter) return cached
    slot.retryAfter = +time + 15 * 60 * 1000
    slot.pending = (async () => {
      try {
        const payload = await request(API)
        if (!cached.available && /^\d{4}-\d{2}-\d{2}$/.test(payload?.date) && payload.date < date) {
          cached = { ...cached, awaitingPublication: true }
          return cached
        }
        cached = status(date, cached.headlines)
        const excerpts = normalize(payload, date)
        let headlines = { ...cached.headlines }
        const missing = keys.filter((key) => !headlines[key])
        for (let i = 0; i < missing.length; i += 3) {
          const result = await Promise.all(
            missing.slice(i, i + 3).map(async (key) => {
              try {
                return [key, headline(await translate(excerpts[key], request, reserve))]
              } catch {
                return [key, null]
              }
            }),
          )
          // Keep the already published titles; retry only missing or duplicate final Spanish headlines.
          const seen = new Set(Object.values(headlines).map(titleKey))
          for (const [key, title] of result)
            if (title && !seen.has(titleKey(title))) {
              headlines[key] = title
              seen.add(titleKey(title))
            }
        }
        cached = status(date, headlines)
        if (current === slot) write(cached)
        return cached
      } catch {
        return cached
      } finally {
        slot.cached = cached
        slot.pending = null
      }
    })()
    return slot.pending
  }
}
const detailLabels = [
  ['overview', 'Panorama', 'Overview'],
  ['work', 'Trabajo y metas', 'Work & goals'],
  ['relationships', 'Relaciones', 'Relationships'],
  ['energy', 'Energía y ánimo', 'Energy & mood'],
  ['tip', 'Consejo del día', "Today's tip"],
]
function detailSections(payload, date, key) {
  if (
    payload?.date !== date ||
    payload.sign !== names[keys.indexOf(key)] ||
    typeof payload.content !== 'string'
  )
    throw Error('Missing current horoscope')
  const sections = []
  for (const [id, label, heading] of detailLabels) {
    const raw = payload.content
      .match(new RegExp(heading.replaceAll("'", "['’]") + ':\\s*([^\\n]+)', 'i'))?.[1]
      ?.trim()
    if (!raw) continue
    // Keep the original reading, selecting complete sentences to fit the free translator.
    const sentences =
      raw
        .match(/[^.!?]+[.!?]?/g)
        ?.map((s) => s.trim())
        .filter(Boolean) || []
    let text = ''
    for (const sentence of sentences) {
      const next = (text ? text + ' ' : '') + sentence
      if (Buffer.byteLength(next, 'utf8') > 300) break
      text = next
    }
    if (!text)
      text =
        raw
          .slice(0, 240)
          .replace(/\s+\S*$/, '')
          .trimEnd() + '…'
    sections.push({ id, label, text, language: 'en' })
  }
  if (!sections.length) throw Error('Empty reading')
  return sections
}
// Keep a coherent sentence per category when the full paragraph would use too
// much of the free daily translation budget. The source link offers the rest.
function compactDetail(text) {
  if (Buffer.byteLength(text, 'utf8') <= 160) return text
  const sentences =
    text
      .match(/[^.!?]+[.!?]?/g)
      ?.map((s) => s.trim())
      .filter((s) => s.length >= 20 && Buffer.byteLength(s, 'utf8') <= 160) || []
  return (
    sentences[0] ||
    text
      .slice(0, 145)
      .replace(/\s+\S*$/, '')
      .trimEnd() + '…'
  )
}
function makeDetailProvider({
  fetcher = fetch,
  now = () => new Date(),
  read = () => null,
  write = () => {},
  reserve = () => true,
} = {}) {
  const request = requestJson(fetcher),
    pending = new Map(),
    retry = new Map()
  return async function detail(key) {
    const time = now(),
      date = time.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }),
      id = date + ':' + key
    if (!keys.includes(key)) throw Error('Invalid sign')
    const stored = read(date, key)
    const cached =
      stored?.date === date &&
      stored.sign === key &&
      stored.source === SOURCE &&
      Array.isArray(stored.sections)
        ? stored
        : null
    if (cached?.sections.length && cached.sections.every((s) => s.language === 'es')) return cached
    if (pending.has(id)) return pending.get(id)
    if (+time < (retry.get(id) || 0))
      return cached || { date, sign: key, source: SOURCE, sections: [], available: false }
    for (const old of retry.keys()) if (!old.startsWith(date + ':')) retry.delete(old)
    retry.set(id, +time + 15 * 60 * 1000)
    const work = (async () => {
      try {
        const sections = cached?.sections.length
          ? cached.sections
          : detailSections(await request(API + '/' + names[keys.indexOf(key)].toLowerCase()), date, key)
        const result = []
        for (let i = 0; i < sections.length; i += 3)
          result.push(
            ...(await Promise.all(
              sections.slice(i, i + 3).map(async (section) => {
                if (section.language === 'es') return section
                try {
                  return {
                    ...section,
                    text: await translate(compactDetail(section.text), request, (bytes) =>
                      reserve(bytes, key),
                    ),
                    language: 'es',
                  }
                } catch {
                  return section
                }
              }),
            )),
          )
        const feed = { date, sign: key, source: SOURCE, sections: result, available: true }
        write(feed)
        return feed
      } catch {
        return cached || { date, sign: key, source: SOURCE, sections: [], available: false }
      } finally {
        pending.delete(id)
      }
    })()
    pending.set(id, work)
    return work
  }
}
// Public daily readings can be warmed before a user opens the app.
function warmStatus(date, feed) {
  const sections =
    feed?.date === date && feed.sign === 'tauro' && Array.isArray(feed.sections) ? feed.sections : []
  const spanish = sections.filter((s) => s.language === 'es').length
  return {
    date,
    sign: 'tauro',
    sections: sections.length,
    spanish,
    ready: sections.length === 5 && spanish === 5,
  }
}
function makeHoroscopeWarmer({ daily, detail, now = () => new Date() }) {
  let completedDay, pending
  return async function warm() {
    const date = now().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
    if (completedDay === date) return
    if (pending) return pending
    pending = (async () => {
      try {
        // Give the twelve headline translations their normal budget first.
        const feed = await daily()
        if (feed?.date !== date || !feed.headlines?.tauro) return
        const result = await detail('tauro')
        if (warmStatus(date, result).ready) completedDay = date
        return result
      } catch {
        return null
      } finally {
        pending = null
      }
    })()
    return pending
  }
}
module.exports = {
  SOURCE,
  headline,
  normalize,
  makeProvider,
  makeDetailProvider,
  detailSections,
  compactDetail,
  uniqueHeadlines,
  makeHoroscopeWarmer,
  warmStatus,
  keys,
  names,
}
