process.env.TZ = 'Europe/Madrid'
const test = require('node:test'),
  assert = require('node:assert/strict')
const { schedule, notification, interval } = require('./schedule')
const now = new Date('2026-01-05T23:50:30')
const med = {
  id: 'a',
  name: 'Vitamina D',
  dose: '1 cápsula',
  alert: true,
  time: '00:07',
  start: '2026-01-05',
  week: [2],
}
const state = { meds: [med], days: {} }
test('Despierta a la hora exacta incluso al cruzar medianoche', () => {
  const at = new Date('2026-01-06T00:07:00')
  assert.equal(schedule(state, now).next, +at)
  const result = schedule(state, at)
  assert.deepEqual(notification(result.due, result.time), {
    title: 'Gajito a gajito · 00:07',
    body: 'Vitamina D · 1 cápsula',
  })
})
test('Espera 30 minutos sin tomas próximas', () => {
  assert.equal(schedule({ ...state, meds: [] }, now).next, +now + interval)
})
test('Omite tomas registradas y alertas desactivadas', () => {
  const at = new Date('2026-01-06T00:07:00')
  assert.deepEqual(schedule({ ...state, days: { '2026-01-06': { taken: { a: true } } } }, at).due, [])
  assert.deepEqual(schedule({ ...state, meds: [{ ...med, alert: false }] }, at).due, [])
})
