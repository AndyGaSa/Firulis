// Views share the same day, schedule and wallet as the quick actions.
const quantity = (n) => Number(n).toLocaleString('es-ES')
const dayName = (key) => dt(key).toLocaleDateString('es', { weekday: 'long', timeZone: 'UTC' })
function calendarWeek(dates) {
  return `<div class="week" role="group" aria-label="Semana seleccionada">${dates
    .map((key, i) => {
      const value = day(key),
        scheduled = planned(key)
      const taken = scheduled.filter((m) => value.taken?.[m.id]).length
      const mark =
        tab === 1
          ? active(key)
            ? 'complete'
            : ''
          : scheduled.length
            ? scheduled.length === taken
              ? 'complete'
              : taken
                ? 'partial'
                : ''
            : ''
      const note =
        tab === 1
          ? active(key)
            ? ', ejercicio registrado'
            : ''
          : scheduled.length
            ? `, ${taken} de ${scheduled.length} tomas`
            : ''
      return `<button type="button" class="${date === key ? 'active' : ''} ${mark}" data-a="date:${key}" aria-label="${dayName(key)}, ${fmt(key)}${note}" aria-pressed="${key === date}" ${key === today() ? 'aria-current="date"' : ''}><small>${'LMXJVSD'[i]}</small>${Number(key.slice(-2))}</button>`
    })
    .join('')}</div>`
}
function doseList(list, record, count) {
  const title =
    'Mis tomas' +
    (list.length
      ? ` <span class="counter ${count === list.length ? 'all' : ''}">${count}/${list.length}</span>`
      : '')
  const heading = section(title, btn('add', '＋ Añadir'))
  if (!list.length)
    return (
      heading +
      (S.meds.length
        ? '<p class="empty">No hay tomas previstas para este día.</p>'
        : btn(
            'add',
            icon('pill') +
              '<span><b>Configura tu primera toma</b><small>Medicamentos, vitaminas o suplementos</small></span>',
            'emptyDose',
          ))
    )
  return (
    heading +
    list
      .map((m) => {
        const log = record.taken?.[m.id]
        const note = log
          ? 'Registrada ' + (log === 'sin hora' ? log : 'a las ' + log)
          : m.alert && data.alerts
            ? 'Aviso activo'
            : ''
        const main = `<span class="doseTime">${esc(m.time)}</span><span class="grow"><b>${esc(m.name)}</b><small>${esc(m.dose)}</small>${note ? `<small class="doseNote">${esc(note)}</small>` : ''}</span>`
        return `<div class="card editableCard hasAction dose ${log ? 'logged' : ''}">
   ${btn('editTake:' + m.id, main, 'cardBody')}
   <button type="button" class="compact ${log ? 'done' : 'primary'}" data-a="take:${esc(m.id)}" aria-label="${log ? 'Deshacer registro de' : 'Registrar'} ${esc(m.name)} · ${esc(m.time)}">${log ? '✓ Tomada' : 'Registrar'}</button>
  </div>`
      })
      .join('')
  )
}
function weeklySteps(dates, days, cutoff, target) {
  const values = dates
    .filter((key) => key <= cutoff)
    .map((key) => days[key]?.steps)
    .filter(Number.isFinite)
  return {
    total: values.length ? values.reduce((sum, v) => sum + v, 0) : null,
    scale: Math.max(1, target || 0, ...values),
    goals: target ? values.filter((v) => v >= target).length : null,
  }
}
if (typeof module !== 'undefined') module.exports = { weeklySteps }
function activityReport(dates, n) {
  const { total, scale, goals } = weeklySteps(dates, S.days, today(), S.steps)
  const stats = total === null ? '—' : quantity(total)
  const plot = dates
    .map((key, i) => {
      const value = day(key).steps,
        future = key > today(),
        known = Number.isFinite(value) && !future
      const label = known ? quantity(value) + ' pasos' : future ? 'Día futuro' : 'Sin registro'
      return `<button class="stepColumn ${date === key ? 'chosen' : ''}" type="button" data-a="stepDay:${key}" aria-label="${fmt(key)} · ${label}" ${future ? 'disabled' : ''}>
   <span class="stepTrack"><i class="${known && S.steps && value >= S.steps ? 'met' : ''}" style="height:${known ? (value / scale) * 100 : 0}%"></i></span>
   ${'LMXJVSD'[i]}</button>`
    })
    .join('')
  return `<div class="report">
  <div class="row"><div><small>Pasos de la semana</small><strong>${stats}</strong></div>
  <div><small>Días de ejercicio</small><strong>${n}${S.goal ? `<span> / ${S.goal}</span>` : ''}</strong></div></div>
  <div class="stepPlot">${plot}${S.steps ? `<i class="goalMark" style="bottom:calc(26px + ${(80 * S.steps) / scale}px)"></i>` : ''}</div>
  <small>${goals === null ? 'Toca una barra para registrar pasos.' : `Meta de ${quantity(S.steps)} pasos · ${goals} ${goals === 1 ? 'día logrado' : 'días logrados'}`}</small>
 </div>`
}
function weeklyRecords(dates) {
  return dates
    .filter((key) => key <= today())
    .map((key) => {
      const d = day(key)
      const tags = [
        d.clase ? 'Clase' : '',
        d.sport ? 'Ejercicio' : '',
        d.steps == null ? '' : quantity(d.steps) + ' pasos',
      ].filter(Boolean)
      return card(
        'Actividad',
        fmt(key),
        tags.join(' · ') || 'Sin registro',
        btn('viewDay:' + key, 'Ver ›'),
        'mint',
        'editDay:' + key,
        'Editar ' + fmt(key),
      )
    })
    .join('')
}
function routineView() {
  const now = today()
  const sorted = [...S.meds].sort((a, b) => a.time.localeCompare(b.time))
  const group = (title, entries) =>
    entries.length
      ? `<h3 class="groupTitle">${title}</h3>` +
        entries
          .map((m) => {
            const days =
              m.week.length === 7
                ? 'Todos los días'
                : [1, 2, 3, 4, 5, 6, 0]
                    .filter((i) => m.week.includes(i))
                    .map((i) => 'DLMXJVS'[i])
                    .join(' ')
            const range = [
              m.start > now ? 'Desde ' + fmt(m.start) : '',
              m.end ? 'Hasta ' + fmt(m.end) : '',
            ].filter(Boolean)
            return card(
              'pill',
              m.time + ' · ' + m.name,
              [m.dose, days, ...range, m.alert ? (data.alerts ? 'Aviso activo' : 'Aviso sin activar') : '']
                .filter(Boolean)
                .join(' · '),
              '',
              '',
              'edit:' + m.id,
              'Editar pauta de ' + m.name,
            )
          })
          .join('')
      : ''
  const current = sorted.filter((m) => !m.end || m.end >= now)
  const ended = sorted.filter((m) => m.end && m.end < now)
  return (
    section('Mi rutina', btn('add', '＋ Añadir')) +
    (current.length
      ? ''
      : hero('<small>PARA EMPEZAR</small><h2>Organiza tus tomas</h2>' + btn('add', '＋ Añadir', 'primary'))) +
    card(
      'bell',
      'Avisos en el móvil',
      data.alerts ? 'Activados · Hora de Madrid' : 'Configura los recordatorios',
      btn('alerts', 'Gestionar', 'compact'),
      'mint',
    ) +
    group(
      'Por la mañana',
      current.filter((m) => m.time < '12:00'),
    ) +
    group(
      'Por la tarde',
      current.filter((m) => m.time >= '12:00' && m.time < '20:00'),
    ) +
    group(
      'Por la noche',
      current.filter((m) => m.time >= '20:00'),
    ) +
    (ended.length
      ? `<details><summary>Finalizadas · ${ended.length}</summary>${group('Historial', ended)}</details>`
      : '') +
    '<p>Usa una entrada por horario. Toca una pauta para cambiar sus días o avisos.</p>'
  )
}
function compareHair() {
  const months = Object.keys(S.hair)
    .filter((x) => S.hair[x].photo)
    .sort()
  if (months.length < 2) return
  const column = (id, start) =>
    `<label>${id}<select class="compareMonth">${months.map((x) => `<option value="${esc(x)}" ${x === start ? 'selected' : ''}>${esc(hairMonthLabel(x, true))}</option>`).join('')}</select><img alt="Foto de ${esc(start)}" src="/photo/${encodeURIComponent(start)}"></label>`
  modal(
    'Comparar fotos',
    `<div class="compare">${column('Antes', months[0])}${column('Después', months.at(-1))}</div><p aria-live="polite" id="difference"></p>`,
  )
  const [from, to] = sheet.querySelectorAll('.compareMonth')
  function show() {
    for (const picker of [from, to]) {
      for (const option of picker.options)
        option.disabled = picker === from ? option.value >= to.value : option.value <= from.value
      const image = picker.nextElementSibling
      image.src = '/photo/' + encodeURIComponent(picker.value)
      image.alt = 'Foto de ' + picker.value
    }
    const a = S.hair[from.value].cm,
      b = S.hair[to.value].cm
    $('#difference').textContent =
      a == null || b == null
        ? 'Falta una medida para calcular la diferencia.'
        : `${a} cm → ${b} cm · ${b > a ? '+' : ''}${(b - a).toLocaleString('es', { maximumFractionDigits: 1 })} cm`
  }
  from.onchange = to.onchange = show
  show()
}

function accountView() {
  const entry = (id, title, sub, kind) =>
    btn(
      id,
      `<span class="icon">${icon(kind)}</span><span class="grow">${title}<small>${sub}</small></span><span aria-hidden="true">›</span>`,
      'setting',
    )
  modal(
    'Mi cuenta',
    `<p class="identity">${esc(data.name)}</p>
  ${entry('goals', 'Mis metas', 'Pasos, ejercicio y pelo', 'Actividad')}
  ${entry('alerts', 'Avisos', data.alerts ? 'Activados en esta sesión' : 'Configurar recordatorios', 'bell')}
  ${entry('health', 'Salud del iPhone', data.health ? 'Gestionar conexión' : 'Sincronizar pasos con Atajos', 'health')}
  ${entry('widget', 'Widget de hierro', data.widget ? 'Gestionar clave Scriptable' : 'Conectar widget Scriptable', 'health')}
  ${entry('horoscope', 'Horóscopo', zodiacSigns.find(([id]) => id === S.zodiac)?.[1] || 'Elegir signo', 'star')}
  ${entry('tour:0', 'Repetir tutorial', 'Conoce las secciones', 'book')}
  ${entry('install', 'Instalar en el móvil', 'Añadir a inicio', 'device')}
  <small class="version">Gajito a gajito · v2.0 · ${esc(loadedRevision?.slice(0, 7) || 'local')} · Madrid</small>
  ${btn('refreshApp', 'Actualizar app', 'full')}${btn('logout', 'Cerrar sesión', 'plain danger full')}`,
  )
}
function alertSettings() {
  const enabled = S.meds.filter((m) => m.alert && (!m.end || m.end >= today())).length
  const supported = 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator
  const denied = supported && Notification.permission === 'denied'
  const needsHome = ios() && !installed()
  const explanation = needsHome
    ? 'En iOS 16.4 o posterior, añade Gajito a la pantalla de inicio desde Safari. Abre el icono para activar los avisos.'
    : denied
      ? 'Permite las notificaciones de Gajito en los ajustes del dispositivo.'
      : !supported
        ? 'Este navegador no admite avisos en este modo.'
        : data.alerts
          ? 'Puedes enviar un aviso de prueba a este dispositivo.'
          : 'Al aceptar el permiso recibirás una notificación de prueba.'
  modal(
    'Avisos',
    `<div class="notice"><b>${enabled === 1 ? '1 pauta con aviso' : enabled + ' pautas con aviso'}</b>
 <small>${enabled ? 'Horarios de Madrid.' : 'Marca «Aviso a esta hora» en cada pauta de Rutina.'}</small></div>
 <p>${explanation}</p>
 ${needsHome ? btn('install', 'Ver cómo instalar', 'primary full') : supported && !denied ? btn('on', data.alerts ? 'Enviar prueba' : 'Activar y enviar prueba', 'primary full') : ''}
 ${data.alerts ? btn('off', 'Desactivar avisos', 'plain danger full') : ''}
 <p>El nombre, la cantidad y la hora pueden verse con el móvil bloqueado. Los avisos requieren conexión y una sesión activa. Pueden retrasarse o fallar. Mantén una alarma de respaldo.</p>`,
  )
}
function levelGuide() {
  const progress = levelProgress(score())
  const peak = S.pet.peak
  modal(
    'Mi progreso',
    `<div class="notice"><b>Nivel ${progress.level} · ${stage(peak)}</b>
 ${bar(progress.fraction)}<p>${progress.remaining === 1 ? 'Falta 1 punto' : 'Faltan ' + progress.remaining + ' puntos'} para el nivel ${progress.level + 1}.</p>
 <small>Récord · Nivel ${peak} &nbsp; ${coin()} ${S.pet.coins}</small></div>
 <h3 class="groupTitle">Puntos por día</h3>
 ${[
   ['Clase o ejercicio', 2],
   ['Objetivo de pasos', 1],
   ['Skincare', 1],
   ['Registrar una toma pautada', 1],
 ]
   .map(([label, value]) => `<p class="row">${label}<b>+${value}</b></p>`)
   .join('')}
 <p>Cada objetivo suma una vez al día. Solo cuentan los últimos 28 días. Cada nivel que superas por primera vez te da 10 monedas. Mimo crece en los niveles 3 y 6 y conserva su etapa y sus compras.</p>
 ${btn('shop', 'Ir a la tienda', 'primary full')}`,
  )
}
