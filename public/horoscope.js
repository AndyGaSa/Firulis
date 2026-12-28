const zodiacSigns = [
  ['aries', 'Aries', '♈'],
  ['tauro', 'Tauro', '♉'],
  ['geminis', 'Géminis', '♊'],
  ['cancer', 'Cáncer', '♋'],
  ['leo', 'Leo', '♌'],
  ['virgo', 'Virgo', '♍'],
  ['libra', 'Libra', '♎'],
  ['escorpio', 'Escorpio', '♏'],
  ['sagitario', 'Sagitario', '♐'],
  ['capricornio', 'Capricornio', '♑'],
  ['acuario', 'Acuario', '♒'],
  ['piscis', 'Piscis', '♓'],
]
// Common tropical zodiac date ranges; use only the calendar day, never retain the birthday.
function zodiacFromBirthday(value, maximum = '9999-12-31') {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value < '1900-01-01' ||
    value > maximum
  )
    return null
  const parsed = new Date(value + 'T00:00:00Z')
  if (!Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== value) return null
  const month = parsed.getUTCMonth() + 1,
    day = parsed.getUTCDate()
  const cutoff = [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22][month - 1]
  const starts = [
    'acuario',
    'piscis',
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
  ]
  return starts[(month + 10 + (day >= cutoff ? 1 : 0)) % 12]
}
function dailyHoroscope(date, sign = 'tauro', feed = null) {
  if (sign === 'off') return null
  const [id, name, symbol] = zodiacSigns.find(([id]) => id === sign) || zodiacSigns[1]
  const current = feed?.date === date
  return {
    name,
    symbol,
    title: current && feed.available && typeof feed.headlines?.[id] === 'string' ? feed.headlines[id] : null,
    unavailable: current && !(feed.available && typeof feed.headlines?.[id] === 'string'),
  }
}
if (typeof module !== 'undefined') module.exports = { zodiacSigns, dailyHoroscope, zodiacFromBirthday }
