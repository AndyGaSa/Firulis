const $ = (s) => document.querySelector(s)
const root = $('#root'),
  sheet = $('#sheet')
let prior = 0,
  data,
  S,
  tab = 0,
  register = false,
  busy = false,
  timer,
  actionGeneration = 0
const esc = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;')
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
let date = today(),
  horoscopeFeed = null,
  horoscopeRequestDay = null,
  horoscopeRetryAt = 0,
  horoscopeLoading = false
const dt = (d) => new Date(d + 'T12:00:00Z'),
  shift = (d, i) => new Date(+dt(d) + 86400000 * i).toISOString().slice(0, 10)
const week = (d) => Array.from({ length: 7 }, (_, i) => shift(d, i - ((dt(d).getUTCDay() + 6) % 7)))
const fmt = (d) => dt(d).toLocaleDateString('es', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const paths = {
  health: 'M20 5Q15 1 12 7Q9 1 4 5Q-2 11 12 21Q26 11 20 5ZM8 12H16M12 8V16',
  star: 'M12 2Q12 11 22 12Q12 13 12 22Q12 13 2 12Q12 11 12 2Z',
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  device: 'M8 2H16Q19 2 19 5V19Q19 22 16 22H8Q5 22 5 19V5Q5 2 8 2ZM11 18H13',
  Hoy: 'M3 9l9-7 9 7v12h-6v-8H9v8H3Z',
  Actividad: 'M2 12h5l4-9 4 18 3-9h4',
  Pelo: 'M4 20c4-3 1-7 3-11 1-3 4-5 7-5 4 0 7 3 7 7 0 4-2 7-1 10M9 21c3-4 0-7 2-11 1-2 3-3 5-2M14 21c2-3 1-5 2-9',
  Skincare: 'M12 22V10M12 16Q2 16 2 6Q12 6 12 16M12 12Q12 2 22 2Q22 12 12 12',
  Rutina: 'M5 5h16M5 12h16M5 19h16M2 5h.2M2 12h.2M2 19h.2',
  pill: 'M4 13l9-9a5 5 0 017 7l-9 9a5 5 0 01-7-7ZM8 9l7 7',
  user: 'M16 8a4 4 0 11-8 0 4 4 0 118 0M4 21a8 7 0 0116 0',
  bell: 'M3 17h18l-2-4V9a7 7 0 00-14 0v4ZM10 21h4',
}
const icon = (k) =>
  `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const logo = '<div class="logo"><img alt="" src="/logo.png">Gajito a gajito</div>'
const homeLogo =
  '<button type="button" class="logo homeLogo" data-a="tab:0" aria-label="Gajito a gajito, ir a Hoy"><img alt="" src="/logo.png">Gajito a gajito</button>'
const btn = (a, t, c = 'plain') => `<button type="button" class="${c}" data-a="${a}">${t}</button>`
const pencil = (action, label) =>
  `<button type="button" class="editPencil" data-a="${action}" aria-label="${esc(label)}" title="${esc(label)}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5l5 5M3 21l5-1L21 7a2 2 0 0 0-5-5L3 15Z"/></svg></button>`
const bar = (r) => `<div class="line"><i style="width:${Math.min(100, r * 100)}%"></i></div>`
const hero = (t) =>
  `<section class="hero"><div>${t}</div><svg viewBox="0 0 180 150" preserveAspectRatio="xMaxYMax slice"><circle cx="113" cy="65" r="44" fill="#ffe2a3"/><path fill="#ad9de5" d="M0 150Q130 70 180 85V150"/><path fill="#8875cb" d="M20 150Q130 90 180 120V150"/><g stroke="#44346f" stroke-width="3" fill="none"><path d="M125 160Q140 100 170 76M90 160Q100 120 86 98"/></g>${[
    [86, 96],
    [166, 76],
    [129, 121],
  ]
    .map(
      ([x, y]) =>
        `<g transform="translate(${x} ${y})">${[0, 60, 120].map((a) => `<ellipse rx="6" ry="17" fill="#fffdf3" transform="rotate(${a})"/>`).join('')}<circle r="5" fill="#ffb547"/></g>`,
    )
    .join('')}</svg></section>`
const field = (label, n, v = '', type = 'text', attrs = '') =>
  `<label>${label}<input name="${n}" type="${type}" value="${esc(v)}" required ${attrs}></label>`
function modal(title, html, action = '') {
  sheet.setAttribute('aria-label', title)
  sheet.innerHTML = `<div class="row"><h2>${title}</h2>${btn('close', 'Cerrar')}</div><form id="${action}">${html}${action ? '<button class="primary full">Guardar</button>' : ''}<p role="alert"></p></form>`
  sheet.showModal()
  sheet.scrollTop = 0
}
function message(t) {
  if (sheet.open) {
    const alert = sheet.querySelector('[role=alert]')
    if (alert) {
      alert.textContent = t
      alert.scrollIntoView({ block: 'nearest' })
      return
    }
  }
  $('#toast').textContent = t
  clearTimeout(timer)
  timer = setTimeout(() => ($('#toast').textContent = ''), 3500)
}
async function api(url, body) {
  let r
  try {
    r = await fetch(
      '/' + url,
      body
        ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
        : {},
    )
  } catch {
    throw Error('No hay conexión. Comprueba los cambios antes de volver a intentarlo.')
  }
  if (r.status === 401 && body) {
    location.reload()
    throw Error('Sesión caducada')
  }
  if (r.status === 401) {
    S = null
    sheet.close()
    login()
    return null
  }
  if (r.status === 422) throw Error('Ese usuario ya existe. Elige otro o inicia sesión.')
  if (r.status === 429) throw Error('Demasiados intentos. Espera un minuto.')
  if (url === 'auth/google' && !r.ok) throw Error('No se pudo verificar tu cuenta de Google.')
  if (r.status === 409)
    throw Object.assign(Error('Se actualizó en otro dispositivo. Revisa los datos y vuelve a intentarlo.'), {
      conflict: true,
    })
  if (!r.ok)
    throw Error(
      url === 'state' && !body
        ? 'No se pudieron cargar tus registros.'
        : url === 'auth'
          ? 'Revisa el usuario y la contraseña.'
          : 'No se pudo guardar. Inténtalo otra vez.',
    )
  return body && url !== 'steps/link' && url !== 'widget/link' ? null : r.json()
}
async function load() {
  let result
  try {
    result = await api('state')
  } catch (error) {
    if (S || $('#auth')) throw error
    root.innerHTML = `<section class="login" id="loadError">${logo}
   <div class="notice"><h2>No pudimos abrir tu día</h2>
   <p>Comprueba la conexión y vuelve a intentarlo para ver tus registros.</p>
   ${btn('retryLoad', 'Volver a intentar', 'primary full')}</div></section>`
    return
  }
  data = result
  if (!data) {
    S = null
    return
  }
  S = data.state
  render()
  if (S.newAccount) goals(true)
}
let actionSnapshot
async function save(item, photo, gesture, retry = true) {
  const previous = S.pet
  const pet = wallet(S, previous, item)
  const justEquipped =
    items[item]?.[0] === 'Emociones' &&
    selectedFaces(pet).includes(item) &&
    !selectedFaces(previous).includes(item)
      ? item
      : null
  try {
    await api('state', { state: S, rev: data.rev, item, photo })
  } catch (error) {
    if (!retry || !error.conflict || item || !actionSnapshot) throw error
    const fresh = await api('state')
    if (!fresh) return
    if (fresh.name !== data.name || fresh.rev !== data.rev + 1) throw error
    const merged = mergeHealthSteps(JSON.parse(actionSnapshot), S, fresh.state, today())
    if (!merged) throw error
    // Commit against the new revision once. Keep the original draft and
    // revision paired until the server confirms the write.
    const original = data
    data = { ...fresh, state: merged }
    S = merged
    prior = routinePoints(fresh.state)
    try {
      return await save(item, photo, gesture, false)
    } catch (second) {
      data = original
      throw second
    }
  }
  S.pet = pet
  data.rev++
  sheet.close()
  if (returnDate !== null) {
    date = returnDate
    returnDate = null
  }
  render()
  if (justEquipped) {
    const svg = $('.portrait .lemon')
    if (svg) {
      applyFace(svg, justEquipped)
      svg.dataset.nextFace = Date.now() + FACE_INTERVAL
    }
  }
  if (item) return shop(null, null, false, justEquipped)
  celebrate(pet.peak - previous.peak, gesture)
}
function login() {
  $('#publicHoroscopeCredit').hidden = false
  root.innerHTML = `<div class="login">${logo}
 <div class="welcome ${companionBackground({})}"><div><h1>${register ? 'Crear cuenta' : '¡Hola!'}</h1><p>Un día a la vez con Mimo.</p></div>${lemon()}</div>
 <div id="googleLogin"></div><div class="divider" hidden>o usa tu usuario</div>
 <form id="auth">${field('Usuario', 'name', '', 'text', 'autocomplete="username" autocapitalize="none" minlength="2" maxlength="40" pattern="[a-zA-Z0-9._\\-]+"')}
 <label for="pw">Contraseña${register ? ' · mínimo 7 caracteres' : ''}</label>
 <div class="pw"><input required type="password" id="pw" name="password" minlength="7" maxlength="200" autocomplete="${register ? 'new' : 'current'}-password">
 <button type="button" class="plain" data-a="eye" aria-label="Mostrar contraseña" aria-pressed="false"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12Q12-4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3.5"/><path class="slash" d="M3 3L21 21"/></svg></button></div>
 <button class="primary full">${register ? 'Crear cuenta' : 'Entrar'}</button>
 ${btn('register', register ? 'Ya tengo cuenta' : 'Crear una cuenta', 'plain full')}</form>
 <p class="privacy"><a href="/privacy.html">Política de privacidad</a></p></div>`
  mountMimo(root.querySelector('.welcome .lemon'))
  showGoogle()
}
let googleReady
async function showGoogle() {
  const container = $('#googleLogin')
  try {
    googleReady ??= api('providers').then(({ google }) => {
      if (!google) return false
      return new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = 'https://accounts.google.com/gsi/client?hl=es'
        script.onerror = reject
        script.onload = () => {
          window.google.accounts.id.initialize({
            client_id: google,
            callback: ({ credential }) =>
              run(async () => {
                await api('auth/google', { credential })
                await load()
              }),
          })
          resolve(true)
        }
        document.head.append(script)
      })
    })
    if ((await googleReady) && container.isConnected) {
      container.nextElementSibling.hidden = false
      window.google.accounts.id.renderButton(container, {
        shape: 'pill',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        locale: 'es',
        width: Math.min(400, container.clientWidth),
      })
    }
  } catch {
    container.textContent = 'Google no está disponible. Puedes usar tu contraseña.'
  }
}
const day = (d) => S.days[d] || {}
const active = (d) => day(d).sport || day(d).clase
const planned = (d) =>
  S.meds
    .filter((m) => m.start <= d && (!m.end || m.end >= d) && m.week.includes(dt(d).getUTCDay()))
    .sort((a, b) => a.time.localeCompare(b.time))
// The card's main content is an actual button; quick actions remain separate.
const card = (k, t, sub, action = '', c = '', edit = '', label = 'Editar ' + t) => {
  const content = `<span class="icon ${c}">${icon(k)}</span><span class="grow"><b>${esc(t)}</b><small>${esc(sub)}</small></span>`
  return edit
    ? `<div class="card editableCard ${action ? 'hasAction' : ''}"><button type="button" class="cardBody" data-a="${esc(edit)}" aria-label="${esc(label)}">${content}</button>${action}</div>`
    : `<div class="card">${content}${action}</div>`
}
const section = (t, a = '') => `<div class="row section"><h2>${t}</h2>${a}</div>`
const toggle = (a, t, v) => btn(a, (v ? '✓ ' : '＋ ') + t, 'compact grow ' + (v ? 'done' : ''))
function score() {
  return routinePoints(S)
}
function mood(now = new Date()) {
  const d = day(today()),
    loss = S.pet.peak - levelProgress(score()).level,
    dirt = dirtLevel(S, today())
  const cared = !!(
    d.hairCare ||
    d.skin ||
    active(today()) ||
    (S.steps > 0 && d.steps >= S.steps) ||
    planned(today()).some((m) => d.taken?.[m.id])
  )
  return careMood({ cared, low: loss > 1 || dirt >= 2, neglected: !!(loss || dirt) }, now)
}
// Follow the clock, including when returning from the background, without
// replacing an open form or changing the user's day/face selection.
let moodHour = -1
function refreshMimoClock() {
  if (!S || document.hidden) return
  const now = new Date(),
    hour = madridHour(now)
  if (hour === moodHour) return
  moodHour = hour
  const svg = $('.portrait .lemon')
  if (!svg) return
  const feeling = mood(now),
    info = MOOD_INFO[feeling]
  updateMimoMood(svg, feeling)
  const badge = $('.mimoMood'),
    heading = $('.mimoHeading')
  if (badge) {
    badge.dataset.mood = feeling
    badge.textContent = info.icon + ' ' + info.label
  }
  if (heading) heading.textContent = info.heading
  refreshSceneBackground(svg, now)
}
function celebrate(levels, gesture) {
  const points = score(),
    gain = points - prior,
    now = levelProgress(points),
    before = levelProgress(prior),
    up = now.level > before.level
  const line = $('.level i')
  const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (gain > 0) emote($('.portrait .lemon'), up ? 'level' : gesture || 'reward')
  if (gain > 0 && line && animate) {
    const frames = [{ width: before.fraction * 100 + '%' }]
    if (up) frames.push({ width: '100%', offset: 0.55 }, { width: '0%', offset: 0.56 })
    frames.push({ width: now.fraction * 100 + '%' })
    line.animate(frames, { duration: 950, easing: 'ease-in-out' })
  }
  message(
    levels > 0
      ? '¡Nivel ' + S.pet.peak + '!  +' + levels * 10 + ' monedas'
      : '✓ ' +
          (up ? '¡Nivel ' + now.level + '!' : 'Guardado') +
          (gain > 0 ? '  +' + gain + (gain === 1 ? ' punto' : ' puntos') : ''),
  )
  if (animate)
    $('#toast').animate(
      [
        { transform: 'translateX(-50%) scale(.6)', opacity: 0 },
        { transform: 'translateX(-50%) scale(1.09)', offset: 0.7 },
        { transform: 'translateX(-50%) scale(1)' },
      ],
      380,
    )
}
function render() {
  prepareShopArt()
  $('#publicHoroscopeCredit').hidden = true
  const previousMimo = root.querySelector('.portrait .lemon')
  const w = week(date),
    d = day(date),
    list = planned(date),
    count = list.filter((m) => d.taken?.[m.id]).length
  const n = w.filter((x) => x <= today() && active(x)).length,
    month = date.slice(0, 7),
    hair = S.hair[month]
  const names = ['Hoy', 'Actividad', 'Pelo', 'Rutina']
  let html = `<header class="row">${homeLogo}<div class="headerActions">${pencil('quickEdit', 'Editar desde aquí')}${btn('alerts', icon('bell') + '<span class="sr">Avisos</span>')}${btn('account', icon('user') + '<span class="sr">Cuenta</span>')}</div></header>`
  if (tab < 2)
    html +=
      section(
        date === today() ? 'Hoy, ' + fmt(date) : fmt(date),
        btn('prev', '‹<span class="sr">Semana anterior</span>') +
          btn('today', 'Hoy') +
          btn('next', '›<span class="sr">Semana siguiente</span>'),
      ) + calendarWeek(w)
  const activity = `<div class="row movement">${toggle('clase', 'Clase', d.clase)}${toggle('sport', 'Ejercicio', d.sport)}</div>
 <div class="card stepsCard">${btn('steps', `<span class="icon mint">${icon('Actividad')}</span><span class="grow">${d.steps == null ? 'Pasos' : Number(d.steps).toLocaleString('es') + ' pasos'}<small>${d.fromHealth ? 'Salud · ' : ''}${S.steps ? 'Meta diaria · ' + Number(S.steps).toLocaleString('es') : 'Definir meta diaria'}</small>${S.steps ? bar((d.steps || 0) / S.steps) : ''}</span>`, 'stepsMain')}</div>`
  if (tab === 0) {
    const pts = score(),
      progress = levelProgress(pts),
      feeling = mood(),
      dirt = dirtLevel(S, today()),
      horoscope = dailyHoroscope(today(), S.zodiac, horoscopeFeed)
    html += `<section class="companion ${companionBackground(S.pet)}"><div class="info"><small>${stage(S.pet.peak)} · Nivel ${progress.level}</small>
 <h2 class="mimoHeading">${MOOD_INFO[feeling].heading}</h2>
 <span class="mimoMood" data-mood="${feeling}">${MOOD_INFO[feeling].icon} ${MOOD_INFO[feeling].label}</span>
 <small>${list.length ? count + ' de ' + list.length + ' tomas' : 'Sin tomas previstas'}</small>
 ${btn('shop', 'Tienda · ' + coin() + ' ' + S.pet.coins, 'store')}</div>
 ${btn('pet', lemon(S.pet, feeling, dirt) + '<span class="sr">Acariciar a Mimo</span>', 'portrait')}</section>
 <button type="button" class="level" data-a="level"><span class="row"><b>✦ Nivel ${progress.level}</b><small>${progress.progress} / ${progress.needed} para subir ›</small></span>${bar(progress.fraction)}</button>`
    if (horoscope && date === today())
      html += `<button type="button" class="horoscopeCard" data-a="horoscopeDetail" aria-haspopup="dialog"><span class="horoscopeSign" aria-hidden="true">${horoscope.symbol.replace(/\uFE0F/g, '')}&#xFE0E;</span><span class="grow"><small class="horoscopeLabel">${horoscope.name} · Horóscopo de hoy</small><span class="horoscopeTitle" aria-live="polite">${esc(horoscopeLabel(horoscope))}</span></span><span aria-hidden="true" class="horoscopeArrow">›</span></button>`
    if (dirt)
      html +=
        '<small class="careHint">Un poco de cuidado y vuelvo a brillar. Registra tus pasos, skincare o actividad de hoy.</small>'
    html += doseList(list, d, count)
    html +=
      section('Cuidados') +
      card(
        'Skincare',
        'Skincare',
        'Cuidado diario',
        btn('skin', d.skin ? '✓ Hecho' : 'Marcar', 'compact ' + (d.skin ? 'done' : '')),
        'peach',
        'editDay:' + date,
        'Editar skincare',
      ) +
      section(
        'Movimiento',
        btn(S.goal ? 'tab:1' : 'goals', S.goal ? n + ' de ' + S.goal + ' días ›' : 'Mis metas ›'),
      ) +
      activity +
      card(
        'Pelo',
        'Mi pelo',
        hair?.cm != null ? hair.cm + ' cm' : 'Medición mensual',
        btn('tab:2', 'Ver ›'),
        'peach',
        'hair',
        'Editar medida, foto y notas',
      )
  }
  if (tab === 1) {
    const points = score(),
      progress = levelProgress(points)
    html +=
      section(w.includes(today()) ? 'Esta semana' : 'Semana del ' + fmt(w[0]), btn('goals', 'Mis metas')) +
      activityReport(w, n)
    html += section(date === today() ? 'Hoy' : fmt(date)) + activity
    html += `<details class="scoreGuide"><summary>Nivel ${progress.level} · ${points} puntos en 28 días</summary>
 <p>Clase o ejercicio suman 2 puntos por día. Llegar a tu meta de pasos, registrar skincare y marcar una toma pautada suman 1 punto cada uno como máximo al día.</p>
 <p>Los puntos duran 28 días. Cada nivel que alcanzas por primera vez te da 10 monedas. Conservas tus compras aunque baje tu nivel.</p></details>`
    html += section('Registro semanal') + weeklyRecords(w)
  }
  if (tab === 2) {
    const monthLabel = (x) =>
      dt(x + '-01').toLocaleDateString('es', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    html += section(
      'Mi pelo',
      btn('prevMonth', '‹<span class="sr">Mes anterior</span>') +
        btn('today', 'Este mes') +
        btn('nextMonth', '›<span class="sr">Mes siguiente</span>'),
    )
    const months = Object.keys(S.hair).sort().reverse()
    html +=
      hero(
        `<small>${monthLabel(month)}</small><h2>${hair?.cm != null ? hair.cm + ' cm' : 'Sin medida'}</h2>${hair ? btn('hair', 'Editar', 'primary') : btn('hair', '＋ Registrar', 'primary')}`,
      ) +
      section(
        S.hairGoal ? 'Meta · ' + Number(S.hairGoal) + ' cm' : 'Objetivo de longitud',
        btn('goals', 'Editar meta', 'plain'),
      ) +
      (hair?.cm && S.hairGoal ? bar(hair.cm / S.hairGoal) : '') +
      '<p>Mide desde el mismo punto cada mes, con el pelo en condiciones similares.</p>' +
      section(
        'Evolución',
        months.filter((x) => S.hair[x].photo).length >= 2 ? btn('compareHair', 'Comparar fotos') : '',
      ) +
      hairChart(S.hair) +
      (months.length
        ? ''
        : card(
            'Pelo',
            'Tu primera medida',
            'Guarda la longitud de este mes para comparar el crecimiento.',
            btn('hair', 'Medir'),
            'peach',
          )) +
      months
        .map((x, i) => {
          const v = S.hair[x],
            prev = S.hair[months[i + 1]],
            delta = prev?.cm != null && v.cm != null ? (v.cm - prev.cm).toFixed(1) : null
          return (
            card(
              'Pelo',
              monthLabel(x) + (v.cm == null ? '' : ' · ' + v.cm + ' cm'),
              (delta ? (delta > 0 ? '+' : '') + delta + ' cm · ' : '') + v.note,
              '',
              'peach',
              'month:' + x,
              'Editar ' + monthLabel(x),
            ) +
            (v.photo
              ? `<button type="button" class="hairPhotoButton" data-a="month:${esc(x)}" aria-label="Editar foto de ${esc(monthLabel(x))}"><img loading="lazy" class="hairPhoto" src="/photo/${esc(x)}" alt="Seguimiento de ${esc(monthLabel(x))}"></button>`
              : '')
          )
        })
        .join('')
  }
  if (tab === 3) html += routineView()
  if (tab === 0 && date === today() && S.zodiac !== 'off')
    html +=
      '<footer class="dailySource"><a href="https://cosmyday.com/horoscope" target="_blank" rel="noopener noreferrer">Horóscopo por CosmyDay</a></footer>'
  root.innerHTML =
    html +
    '<nav aria-label="Secciones">' +
    names.map((k, i) => btn('tab:' + i, icon(k) + k, i === tab ? 'current' : '')).join('') +
    '</nav>'
  root.querySelector('nav .current').setAttribute('aria-current', 'page')
  continueMimoFace(previousMimo, root.querySelector('.portrait .lemon'))
  document.querySelector('[data-a="nextMonth"]')?.toggleAttribute('disabled', month >= today().slice(0, 7))
  document
    .querySelectorAll('[data-a^="date:"],[data-a^="editDay:"]')
    .forEach((b) => (b.disabled = b.dataset.a.split(':')[1] > today()))
  document.querySelector('[data-a="next"]')?.toggleAttribute('disabled', shift(w[0], 7) > today())
  refreshHoroscope()
}
function horoscopeLabel(item) {
  if (item.title) return item.title
  if (!item.unavailable) return 'Consultando el cielo…'
  return horoscopeFeed?.awaitingPublication ? 'Pendiente de publicación' : 'Horóscopo no disponible'
}
async function refreshHoroscope() {
  if (
    !S ||
    S.zodiac === 'off' ||
    tab !== 0 ||
    date !== today() ||
    !navigator.onLine ||
    document.hidden ||
    horoscopeLoading
  )
    return
  const day = today()
  if (dailyHoroscope(day, S.zodiac, horoscopeFeed)?.title) {
    prefetchTauro(day)
    return
  }
  if (horoscopeRequestDay === day && Date.now() < horoscopeRetryAt) return
  horoscopeRequestDay = day
  horoscopeRetryAt = Date.now() + 15 * 60 * 1000
  horoscopeLoading = true
  try {
    const response = await fetch('/api/horoscope', { cache: 'no-store' })
    if (!response.ok) throw Error('Unavailable')
    const feed = await response.json()
    if (feed.date !== day) throw Error('Fecha distinta')
    horoscopeFeed = feed
  } catch {
    horoscopeFeed = { date: day, available: false, failed: true }
    horoscopeRetryAt = Date.now() + 60000
  } finally {
    horoscopeLoading = false
  }
  if (!S || S.zodiac === 'off' || tab !== 0 || today() !== day) return
  const item = dailyHoroscope(day, S.zodiac, horoscopeFeed),
    title = $('.horoscopeTitle')
  if (title && item) title.textContent = horoscopeLabel(item)
  if (title && sheet.open && sheet.querySelector('[data-waiting-forecast]')) showHoroscopeDetail()
  prefetchTauro(day)
}
let editing
function medForm(m) {
  editing = m?.id
  modal(
    m ? 'Editar toma' : 'Nueva toma',
    (!m
      ? '<div class="chips">' +
        ['Kit prenatal', 'Anticonceptiva', 'Vitaminas']
          .map((x) => btn('preset:' + x, x, 'compact'))
          .join('') +
        '</div>'
      : '') +
      field('Nombre', 'name', m?.name, 'text', 'maxlength="60"') +
      field('Cantidad o indicación', 'dose', m?.dose || '1 toma', 'text', 'maxlength="80"') +
      field('Hora · Madrid', 'time', m?.time || '09:00', 'time') +
      '<small>Días de la semana</small><div class="chips">' +
      [1, 2, 3, 4, 5, 6, 0]
        .map((i) =>
          btn('weekday:' + i, 'DLMXJVS'[i], 'compact ' + (!m || m.week.includes(i) ? 'active' : '')),
        )
        .join('') +
      '</div>' +
      field('Inicio', 'start', m?.start || (tab === 3 ? today() : date), 'date') +
      `<label>Fin opcional<input type="date" name="end" value="${esc(m?.end)}"></label><label><input type="checkbox" name="alert" ${(m?.alert ?? data.alerts) ? 'checked' : ''}>Aviso a esta hora</label><small>${data.alerts ? '' : 'Activa los avisos desde la campana.'} Sigue siempre la pauta indicada. Editar cambia también el calendario anterior.</small>` +
      (m ? btn('stop:' + m.id, 'Finalizar desde mañana', 'plain danger full') : ''),
    'med',
  )
}
let editingTake,
  returnDate = null
function useEditDate(value) {
  if (value !== date) {
    returnDate = date
    date = value
  }
}
function quickEdit() {
  const selected = tab < 2 ? date : today()
  const daily = planned(selected)
  modal(
    'Editar desde aquí',
    `<small>Registros de ${fmt(selected)} · Toca una tarjeta para editarla.</small>
 ${card('Actividad', 'Pasos', 'Total diario y objetivo', '', 'mint', 'editSteps:' + selected, 'Editar pasos')}
 ${card('Actividad', 'Actividad y skincare', 'Clase, ejercicio y cuidados', '', 'mint', 'editDay:' + selected, 'Editar actividad y skincare')}
 ${daily.map((m) => card('pill', m.name, m.time + ' · ' + m.dose, '', '', (tab < 2 ? 'editTake:' : 'editTodayTake:') + m.id, 'Editar registro de ' + m.name)).join('')}
 ${section('Configuración')}
 ${btn('add', '＋ Nueva toma', 'full')}
 ${S.meds.map((m) => card('pill', m.name, m.time + ' · ' + m.dose, '', '', 'edit:' + m.id, 'Editar pauta de ' + m.name)).join('')}
 ${card('Pelo', 'Mi pelo', 'Medida, foto y notas del mes', '', 'peach', 'hair', 'Editar pelo')}
 ${card('Actividad', 'Mis metas', 'Pasos, ejercicio y longitud', '', 'mint', 'goals', 'Editar metas')}
 `,
  )
}
let detailCacheDay,
  detailCache = new Map(),
  detailPending = new Map(),
  detailRetryAt = new Map()
function detailDay(day) {
  if (detailCacheDay !== day) {
    detailCacheDay = day
    detailCache = new Map()
    detailPending = new Map()
    detailRetryAt = new Map()
  }
}
function validReading(feed, day, id) {
  return (
    feed?.date === day &&
    feed.sign === id &&
    feed.available &&
    Array.isArray(feed.sections) &&
    feed.sections.length > 0
  )
}
function cachedReading(day, id) {
  detailDay(day)
  return detailCache.get(id)
}
async function loadReading(day, id, { force = false } = {}) {
  detailDay(day)
  const cached = detailCache.get(id)
  if (
    cached &&
    (!force || (cached.sections.length === 5 && cached.sections.every((s) => s.language === 'es')))
  )
    return cached
  if (detailPending.has(id)) return detailPending.get(id)
  const work = (async () => {
    try {
      const response = await fetch('/api/horoscope/detail/' + encodeURIComponent(id), { cache: 'no-store' })
      if (!response.ok) throw Error('Unavailable')
      const feed = await response.json()
      if (!validReading(feed, day, id)) throw Error('Unavailable')
      if (detailCacheDay === day) detailCache.set(id, feed)
      return feed
    } catch {
      if (cached) return cached
      throw Error('Unavailable')
    } finally {
      if (detailCacheDay === day) detailPending.delete(id)
    }
  })()
  detailPending.set(id, work)
  return work
}
function prefetchTauro(day) {
  if (
    (S?.zodiac ?? 'tauro') !== 'tauro' ||
    tab !== 0 ||
    document.hidden ||
    !dailyHoroscope(day, 'tauro', horoscopeFeed)?.title
  )
    return
  const cached = cachedReading(day, 'tauro')
  if (cached?.sections.length === 5 && cached.sections.every((s) => s.language === 'es')) return
  if (detailPending.has('tauro') || Date.now() < (detailRetryAt.get('tauro') || 0)) return
  detailRetryAt.set('tauro', Date.now() + 15 * 60 * 1000)
  void loadReading(day, 'tauro', { force: true }).catch(() => {})
}
function showHoroscopeDetail() {
  const sign = zodiacSigns.find(([id]) => id === (S.zodiac ?? 'tauro'))
  if (!sign) return
  const [id, name, symbol] = sign,
    day = today(),
    reading = dailyHoroscope(day, id, horoscopeFeed)
  modal(
    symbol + ' ' + name + ' · Hoy',
    `<div class="horoscopeDetailIntro"><small>${fmt(day)} · Lectura lúdica</small>${reading?.title ? `<h3>${esc(reading.title)}</h3>` : ''}</div><div class="horoscopeDetailContent" aria-live="polite"><p>Consultando tu lectura…</p></div><footer class="dailySource"><a href="https://cosmyday.com/horoscope" target="_blank" rel="noopener noreferrer">Horóscopo por CosmyDay</a> · Traducción automática</footer>`,
  )
  const content = sheet.querySelector('.horoscopeDetailContent')
  sheet.scrollTop = 0
  if (!reading?.title && (horoscopeLoading || horoscopeFeed?.awaitingPublication || horoscopeFeed?.failed)) {
    content.dataset.waitingForecast = 'true'
    if (horoscopeLoading) return
    const info = horoscopeFeed.awaitingPublication
      ? 'CosmyDay todavía no ha publicado la lectura de hoy. Se comprueba cada 15 minutos mientras estás en Hoy.'
      : 'No se pudo cargar el horóscopo. Volveremos a intentarlo en un minuto.'
    content.innerHTML = '<p>' + info + '</p>' + btn('retryForecast', 'Volver a consultar', 'full')

    return
  }
  function display(feed) {
    if (content.isConnected && sheet.open && validReading(feed, day, id))
      content.innerHTML = feed.sections
        .map(
          (section) =>
            `<section class="horoscopeDetailSection"><h3>${esc(section.label)}${section.language === 'en' ? ' <small>Original en inglés</small>' : ''}</h3><p>${esc(section.text)}</p></section>`,
        )
        .join('')
  }
  // Render synchronously from the in-memory daily cache where possible.
  const cached = cachedReading(day, id)
  if (cached) {
    display(cached)
    return
  }
  // Closing the modal must not wait for the public feed or replace a new form.
  void loadReading(day, id)
    .then(display)
    .catch(() => {
      if (content.isConnected && sheet.open)
        content.innerHTML =
          '<p>La lectura detallada no está disponible ahora. Puedes abrir la fuente para consultarla.</p>'
    })
}
function horoscopeForm() {
  const selected = S.zodiac ?? 'tauro'
  modal(
    'Horóscopo de Mimo',
    '<p>Una lectura lúdica publicada cada día por CosmyDay y traducida automáticamente. Elige tu signo o apágala.</p><label>Signo<select name="zodiac">' +
      zodiacSigns
        .map(
          ([id, name, symbol]) =>
            `<option value="${id}" ${selected === id ? 'selected' : ''}>${symbol} ${name}</option>`,
        )
        .join('') +
      `<option value="off" ${selected === 'off' ? 'selected' : ''}>Sin horóscopo</option></select></label>`,
    'horoscope',
  )
}
function takeForm(m) {
  if (!m) return
  editingTake = m.id
  const value = day(date).taken?.[m.id]
  modal(
    'Editar registro · ' + esc(m.name),
    `<p>${fmt(date)} · Pauta: ${esc(m.time)} · ${esc(m.dose)}</p>
 <label><input type="checkbox" name="taken" ${value ? 'checked' : ''}>Toma registrada</label>
 <label>Hora real (opcional)<input type="time" name="takenAt" value="${/^\d\d:\d\d$/.test(value || '') ? esc(value) : ''}"></label>
 <small>Este registro no modifica la pauta ni los avisos.</small>
 ${btn('edit:' + m.id, 'Editar pauta y avisos', 'plain full')}`,
    'takenEdit',
  )
}
function dayForm() {
  const d = day(date)
  modal(
    'Editar día · ' + fmt(date),
    `<label><input type="checkbox" name="clase" ${d.clase ? 'checked' : ''}>Clase</label>
 <label><input type="checkbox" name="sport" ${d.sport ? 'checked' : ''}>Ejercicio</label>
 <label><input type="checkbox" name="skin" ${d.skin ? 'checked' : ''}>Skincare</label>
 <label>Pasos del día<input name="steps" type="number" min="0" max="200000" inputmode="numeric" placeholder="Sin registrar" value="${esc(d.steps)}"></label>`,
    'dayEdit',
  )
}
function updateSteps(obj) {
  const d = (S.days[date] ??= {})
  if (obj.steps === '') {
    delete d.steps
    delete d.fromHealth
  } else if (d.steps !== +obj.steps) Object.assign(d, { steps: +obj.steps, fromHealth: false })
}
async function alerts(on) {
  if (on && (await Notification.requestPermission()) !== 'granted')
    throw Error('Permiso denegado. Revisa Ajustes → Notificaciones.')
  let timeout
  const sw = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_, reject) => {
      timeout = setTimeout(
        () => reject(Error('No se pudo iniciar el servicio de avisos. Abre de nuevo la app.')),
        10000,
      )
    }),
  ]).finally(() => clearTimeout(timeout))
  if (on) {
    const sub = await sw.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: data.publicKey,
    })
    await api('push', { sub })
  } else {
    await api('push', { sub: null })
    await (await sw.pushManager.getSubscription())?.unsubscribe()
  }
  await load()
  sheet.close()
  message(on ? 'Avisos activados · prueba enviada' : 'Avisos desactivados')
}
async function click(a, id) {
  // A suspended tab may still show yesterday when the first tap arrives.
  // Never redirect a registration to a different day silently.
  if (S && !sheet.open && last !== today()) {
    last = date = today()
    render()
    if (
      [
        'take',
        'skin',
        'sport',
        'clase',
        'editDay',
        'editTake',
        'steps',
        'hair',
        'add',
        'date',
        'stepDay',
        'viewDay',
      ].includes(a)
    ) {
      message('Ha cambiado el día. Revisa la fecha y vuelve a tocar para registrar.')
      return
    }
  }
  if (['tab', 'date', 'viewDay', 'prev', 'next', 'today'].includes(a)) $('#toast').textContent = ''
  const d = () => (S.days[date] ??= {}),
    m = S?.meds.find((x) => x.id === id)
  switch (a) {
    case 'retryLoad':
      return load()
    case 'tour':
      return tour(+id)
    case 'finish':
      return finishTour(true)
    case 'skip':
      return finishTour(false)
    case 'install':
      return installGuide()
    case 'eye': {
      const input = $('#pw'),
        button = $('[data-a=eye]'),
        show = input.type === 'password'
      input.type = show ? 'text' : 'password'
      button.setAttribute('aria-pressed', String(show))
      button.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña')
      return
    }
    case 'pet':
      return emote($('.portrait .lemon'), 'touch')
    case 'shop':
      return shop()
    case 'category':
      return shop(null, id)
    case 'try':
      return shop(id)
    case 'replay':
      return shop(id, null, true)
    case 'equip':
      return save(id)
    case 'register':
      register = !register
      return login()
    case 'close':
      if ($('#firstGoals')) return tour(0)
      if (returnDate !== null) {
        date = returnDate
        returnDate = null
      }
      return sheet.close()
    case 'tab':
      if (tab === 2 || tab === 3 || id === '0' || id === '3') date = today()
      tab = +id
      break
    case 'today':
      date = today()
      break
    case 'prevMonth':
    case 'nextMonth': {
      const x = dt(date.slice(0, 7) + '-01')
      x.setUTCMonth(x.getUTCMonth() + (a === 'prevMonth' ? -1 : 1))
      const next = x.toISOString().slice(0, 10)
      if (next <= today()) date = next
      break
    }
    case 'prev':
      date = shift(date, -7)
      break
    case 'next':
      date = shift(date, 7) > today() ? today() : shift(date, 7)
      break
    case 'viewDay':
      if (id > today()) return
      date = id
      tab = 0
      break
    case 'stepDay':
      if (id > today()) return
      useEditDate(id)
      return stepForm()
    case 'compareHair':
      return compareHair()
    case 'date':
      date = id
      break
    case 'level':
      return levelGuide()
    case 'month':
      date = id + '-01'
      render()
      return click('hair')
    case 'quickEdit':
      return quickEdit()
    case 'editTodayTake':
      useEditDate(today())
      return takeForm(m)
    case 'editTake':
      return takeForm(m)
    case 'editSteps':
      if (id > today()) return
      useEditDate(id)
      return stepForm()
    case 'editDay':
      if (id > today()) return
      useEditDate(id)
      return dayForm()
    case 'add':
    case 'edit':
      return medForm(m)
    case 'preset':
      return (sheet.querySelector('[name=name]').value = id)
    case 'weekday':
      return sheet.querySelector('[data-a="weekday:' + id + '"]').classList.toggle('active')
    case 'stop':
      if (confirm('¿Finalizar esta pauta después de hoy?')) {
        m.end = today()
        await save()
      }
      return
    case 'take': {
      const log = (d().taken ??= {})
      if (log[id]) {
        if (!confirm('¿Deshacer el registro de esta toma?')) return
        delete log[id]
      } else
        log[id] =
          date === today()
            ? new Date().toLocaleTimeString('es', {
                timeZone: 'Europe/Madrid',
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'sin hora'
      return save(undefined, undefined, 'take')
    }
    case 'skin':
    case 'clase':
    case 'sport':
      d()[a] = !d()[a]
      return save(undefined, undefined, a)
    case 'goals':
      return goals()
    case 'steps':
      return stepForm()
    case 'health':
      return healthGuide()
    case 'connect':
    case 'disconnect':
      return linkHealth(a)
    case 'widget':
      return widgetGuide()
    case 'widgetConnect':
    case 'widgetDisconnect':
      return linkWidget(a)
    case 'copyHealth':
      return copyHealth(id)
    case 'hair':
      return hairForm()
    case 'hairPoint':
      return selectHairPoint(id)
    case 'horoscope':
      return horoscopeForm()
    case 'retryForecast':
      if (date !== today()) {
        sheet.close()
        date = today()
        render()
        return
      }
      if (!navigator.onLine) return message('Sin conexión. Se actualizará al volver a conectarte.')
      horoscopeRetryAt = 0
      sheet.querySelector('.horoscopeDetailContent').textContent = 'Consultando tu lectura…'
      void refreshHoroscope()
      return
    case 'horoscopeDetail':
      return showHoroscopeDetail()
    case 'account':
      return accountView()
    case 'refreshApp':
      return refreshAppNow()
    case 'logout':
      await api('logout', {})
      return location.reload()
    case 'alerts':
      return alertSettings()
    case 'on':
    case 'off':
      return alerts(a === 'on')
  }
  render()
  window.scrollTo(0, 0)
}
async function submit(form) {
  const obj = Object.fromEntries(new FormData(form)),
    month = date.slice(0, 7)
  switch (form.id) {
    case 'auth':
      await api('auth', { ...obj, register })
      return load()
    case 'med': {
      const week = [...sheet.querySelectorAll('.active')].map((b) => +b.dataset.a.split(':')[1])
      if (!week.length || (obj.end && obj.end < obj.start)) throw Error('Revisa los días y las fechas.')
      const med = { ...obj, id: editing || crypto.randomUUID(), week, alert: !!obj.alert }
      if (editing)
        Object.assign(
          S.meds.find((m) => m.id === editing),
          med,
        )
      else S.meds.push(med)
      break
    }
    case 'hair':
      return saveHair(form, obj, month)
    case 'firstGoals':
    case 'goals':
      S.steps = +obj.steps || null
      S.goal = +obj.goal || null
      S.hairGoal = +obj.hairGoal || null
      if (form.id === 'firstGoals') {
        if (obj.birthday) {
          const sign = zodiacFromBirthday(obj.birthday, today())
          if (!sign) throw Error('Revisa la fecha de nacimiento.')
          S.zodiac = sign
        }
        await api('state', { state: S, rev: data.rev })
        data.rev++
        return tour(0)
      }
      break
    case 'takenEdit': {
      const log = ((S.days[date] ??= {}).taken ??= {})
      if (obj.taken) log[editingTake] = obj.takenAt || 'sin hora'
      else delete log[editingTake]
      break
    }
    case 'dayEdit': {
      const d = (S.days[date] ??= {})
      for (const key of ['clase', 'sport', 'skin']) d[key] = !!obj[key]
      updateSteps(obj)
      break
    }
    case 'horoscope':
      if (obj.zodiac !== 'off' && !zodiacSigns.some(([id]) => id === obj.zodiac))
        throw Error('Elige un signo válido.')
      S.zodiac = obj.zodiac
      break
    case 'steps':
      S.steps = +obj.target || null
      updateSteps(obj)
      break
    default:
      return
  }
  await save()
}
async function run(fn) {
  if (busy) return
  busy = true
  actionGeneration++
  const before = (actionSnapshot = JSON.stringify(S))
  try {
    if (S) prior = score()
    await fn()
  } catch (e) {
    if (before && data) S = data.state = JSON.parse(before)
    if (e.conflict) {
      sheet.classList.remove('tour')
      sheet.close()
      if (returnDate !== null) {
        date = returnDate
        returnDate = null
      }
      try {
        await load()
      } catch {
        message('No se pudo actualizar. Comprueba la conexión antes de continuar.')
        return
      }
    }
    message(e.message)
  } finally {
    actionSnapshot = null
    busy = false
    applyPendingVersion()
  }
}
sheet.oncancel = (e) => {
  if (returnDate !== null) {
    date = returnDate
    returnDate = null
  }
  if ($('#firstGoals')) {
    e.preventDefault()
    return tour(0)
  }
  if (sheet.classList.contains('tour')) {
    e.preventDefault()
    run(() => finishTour(false))
  }
}
document.onclick = (e) => {
  const a = e.target.closest('[data-a]')?.dataset.a
  if (a) run(() => click(...a.split(':')))
}
document.addEventListener('keydown', (e) => {
  const target = e.target.closest?.('[data-a^="hairPoint:"]')
  if (target && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault()
    run(() => click(...target.dataset.a.split(':')))
  }
})
document.onsubmit = (e) => {
  e.preventDefault()
  run(() => submit(e.target))
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js')
let last = today(),
  refreshingState = false
// A Shortcut updates the server independently of the web app. Pull the latest
// state when returning to the app and every few seconds while it is visible.
// Do not lock clicks or replace a form, and discard responses racing local edits.
async function refresh() {
  if (!S || busy || sheet.open || document.hidden || refreshingState || reloading || !navigator.onLine) return
  refreshingState = true
  const generation = actionGeneration,
    previous = data
  try {
    const headers = previous.tag && last === today() ? { 'X-State-Tag': previous.tag } : {}
    const response = await fetch('/state', { cache: 'no-store', headers })
    if (response.status === 204) return
    if (!response.ok) {
      if (
        response.status === 401 &&
        generation === actionGeneration &&
        !busy &&
        !sheet.open &&
        !document.hidden
      )
        run(load)
      return
    }
    const fresh = await response.json()
    if (
      generation !== actionGeneration ||
      data !== previous ||
      busy ||
      sheet.open ||
      document.hidden ||
      reloading
    )
      return
    if (fresh.rev < data.rev) return
    const newDay = last !== today()
    if (newDay) {
      last = date = today()
      returnDate = null
    }
    const changed =
      newDay ||
      fresh.rev !== data.rev ||
      fresh.health?.updated !== data.health?.updated ||
      !!fresh.health !== !!data.health ||
      fresh.alerts !== data.alerts ||
      JSON.stringify(fresh.state.pet) !== JSON.stringify(S.pet)
    if (!changed) {
      data.tag = fresh.tag
      return
    }
    data = fresh
    S = fresh.state
    render()
  } catch {
  } finally {
    refreshingState = false
  }
}
// PWA update: compare the version embedded in the loaded document with the live server.
// Never destroy an in-progress form, login, tour or save. Nothing sensitive is stored here.
const loadedRevision = document.querySelector('meta[name=firulis-revision]')?.content
let pendingVersion = null,
  checkingVersion = false,
  reloading = false,
  versionStream = null
function applyPendingVersion() {
  if (!pendingVersion || reloading || document.hidden) return
  const status = $('#updateStatus')
  const loginDraft = !S && [...document.querySelectorAll('#auth input')].some((input) => input.value)
  if (busy || sheet.open || loginDraft) {
    status.hidden = false
    status.textContent = 'Nueva versión disponible. Se actualizará al terminar.'
    return
  }
  reloading = true
  // A deployment may temporarily serve mixed revisions. Avoid a tight reload loop.
  try {
    const key = 'firulis-update:' + loadedRevision + ':' + pendingVersion
    const lastAttempt = Number(sessionStorage.getItem(key) || 0)
    if (Date.now() - lastAttempt < 15000) {
      reloading = false
      return
    }
    sessionStorage.setItem(key, String(Date.now()))
    sessionStorage.setItem('firulis-view', JSON.stringify({ tab, date }))
  } catch {}
  status.hidden = false
  status.textContent = 'Actualizando Gajito…'
  reloadForRevision(pendingVersion)
}
function reloadForRevision(revision) {
  const url = new URL(location.href)
  url.searchParams.set('_fv', revision)
  // A new document URL also bypasses stale HTML caches in an installed PWA.
  location.replace(url.href)
}
function refreshAppNow() {
  try {
    sessionStorage.setItem('firulis-view', JSON.stringify({ tab, date }))
  } catch {}
  reloading = true
  reloadForRevision('manual-' + Date.now())
}
function receiveVersion(revision) {
  if (typeof revision !== 'string' || !revision || revision === loadedRevision) return
  pendingVersion = revision
  applyPendingVersion()
}
function stopVersionStream() {
  versionStream?.close()
  versionStream = null
}
function startVersionStream() {
  if (document.hidden || !navigator.onLine || versionStream || !loadedRevision || !('EventSource' in window))
    return
  versionStream = new EventSource('/version-events')
  versionStream.addEventListener('revision', (event) => {
    try {
      receiveVersion(JSON.parse(event.data).revision)
    } catch {}
  })
}
async function checkVersion() {
  if (
    document.hidden ||
    !navigator.onLine ||
    checkingVersion ||
    !loadedRevision ||
    (loadedRevision === 'local' && location.protocol !== 'https:')
  )
    return
  checkingVersion = true
  try {
    const response = await fetch('/healthz?_=' + Date.now(), { cache: 'no-store' })
    if (!response.ok) return
    const health = await response.json()
    if (!health.ok || typeof health.revision !== 'string') return
    receiveVersion(health.revision)
  } catch {
  } finally {
    checkingVersion = false
  }
}
try {
  const currentURL = new URL(location.href)
  const marker = currentURL.searchParams.get('_fv')
  if (marker && (marker === loadedRevision || marker.startsWith('manual-'))) {
    currentURL.searchParams.delete('_fv')
    history.replaceState(null, '', currentURL.href)
  }
  const view = JSON.parse(sessionStorage.getItem('firulis-view') || 'null')
  sessionStorage.removeItem('firulis-view')
  if (
    view &&
    Number.isInteger(view.tab) &&
    view.tab >= 0 &&
    view.tab <= 3 &&
    /^\d{4}-\d{2}-\d{2}$/.test(view.date) &&
    view.date <= today()
  ) {
    tab = view.tab
    date = view.date
  }
} catch {}
sheet.addEventListener('close', () => {
  applyPendingVersion()
  refresh()
})
function wakeVersion() {
  startVersionStream()
  checkVersion()
  applyPendingVersion()
  refresh()
  refreshMimoClock()
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopVersionStream()
  else wakeVersion()
})
window.addEventListener('online', wakeVersion)
window.addEventListener('offline', stopVersionStream)
window.addEventListener('pageshow', wakeVersion)
window.addEventListener('focus', wakeVersion)
window.addEventListener('pagehide', stopVersionStream)
setInterval(() => {
  refresh()
  refreshHoroscope()
  refreshMimoClock()
}, 5000)
// The live stream already reports releases. Poll only as a fallback.
setInterval(() => {
  if (versionStream?.readyState !== 1) checkVersion()
}, 30000)
function connection() {
  if (navigator.onLine && horoscopeFeed?.failed) {
    horoscopeRetryAt = 0
    void refreshHoroscope()
  }
  $('#connection').hidden = navigator.onLine
  if (navigator.onLine && !S && !busy && (!root.children.length || $('#loadError'))) run(load)
}
window.addEventListener('offline', connection)
window.addEventListener('online', connection)
$('#connection').hidden = navigator.onLine
run(load)
wakeVersion()
