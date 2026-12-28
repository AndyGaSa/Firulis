const interval = 30 * 60_000
function schedule({ meds, days }, now) {
  const due = []
  let next = +now + interval
  const date = now.toLocaleDateString('sv-SE')
  const time = now.toTimeString().slice(0, 5)
  for (const m of meds) {
    if (!m.alert) continue
    for (const offset of [0, 1]) {
      const at = new Date(now)
      const [h, min] = m.time.split(':').map(Number)
      at.setDate(now.getDate() + offset)
      at.setHours(h, min, 0, 0)
      if (+at >= next || +at + 60000 <= +now) continue
      const day = offset ? at.toLocaleDateString('sv-SE') : date
      if (
        m.start > day ||
        (m.end && day > m.end) ||
        !m.week.includes(at.getDay()) ||
        days[day]?.taken?.[m.id]
      )
        continue
      if (+at <= +now) due.push(m)
      else next = +at
    }
  }
  return { due, next, date, time }
}
function notification(due, time) {
  const names = due.map((m) => [m.name, m.dose].filter(Boolean).join(' · '))
  return { title: 'Gajito a gajito · ' + time, body: names.join(' — ').slice(0, 500) }
}
module.exports = { schedule, notification, interval }
