function targetInput(label, key, value, max, decimal = false) {
  return `<label>${label}<input type="number" name="${key}" value="${esc(value)}" placeholder="Opcional" min="${decimal ? 0.1 : 1}" max="${max}" step="${decimal ? 0.1 : 1}" inputmode="${decimal ? 'decimal' : 'numeric'}"></label>`
}
function goals(first = false) {
  modal(
    first ? '¿Qué te propones?' : 'Mis metas',
    '<p>Elige lo que quieras seguir. Puedes dejar campos en blanco y cambiarlos cuando quieras.</p>' +
      (first
        ? `<label>Fecha de nacimiento (opcional)<input type="date" name="birthday" autocomplete="bday" min="1900-01-01" max="${today()}"></label><small id="birthdaySign">Para tu horóscopo diario. Solo guardamos el signo, no la fecha.</small>`
        : '') +
      targetInput('Pasos al día', 'steps', S.steps, 200000) +
      targetInput('Días de ejercicio a la semana', 'goal', S.goal, 7) +
      targetInput('Longitud deseada del pelo (cm)', 'hairGoal', S.hairGoal, 500, true),
    first ? 'firstGoals' : 'goals',
  )
  if (first) {
    sheet.querySelector('[data-a=close]').textContent = 'Omitir'
    sheet.querySelector('.primary').textContent = 'Continuar'
    const birthday = sheet.querySelector('[name=birthday]')
    birthday.addEventListener('input', () => {
      const sign = zodiacSigns.find(([id]) => id === zodiacFromBirthday(birthday.value, today()))
      $('#birthdaySign').textContent = sign
        ? `${sign[2]} ${sign[1]} · Solo guardamos el signo, no tu fecha.`
        : 'Para tu horóscopo diario. Solo guardamos el signo, no la fecha.'
    })
  }
}
function stepForm() {
  modal(
    'Pasos · ' + fmt(date),
    '<label>Pasos del día<input name="steps" type="number" min="0" max="200000" inputmode="numeric" placeholder="Sin registrar" value="' +
      esc(day(date).steps) +
      '"></label>' +
      targetInput('Mi meta diaria', 'target', S.steps, 200000) +
      btn(
        'health',
        data.health ? 'Salud del iPhone · Configurar' : 'Conectar con Salud del iPhone',
        'plain full',
      ),
    'steps',
  )
}
function hairForm() {
  const month = date.slice(0, 7),
    h = S.hair[month]
  modal(
    'Mi pelo · ' + month,
    `<label>Longitud en cm<input name="cm" type="number" min="0" max="500" step="0.1" inputmode="decimal" value="${esc(h?.cm)}"></label>
 <label>Foto del mes<input name="image" type="file" accept="image/*"></label>
 <canvas id="photoDraft" role="img" aria-label="Vista previa de la nueva foto" hidden></canvas>
 <img id="preview" alt="Foto del mes" ${h?.photo ? 'src="/photo/' + month + '"' : 'hidden'}>
 ${h?.photo ? '<label><input type="checkbox" name="remove">Eliminar foto guardada</label>' : ''}
 <label>Notas opcionales<textarea name="note" maxlength="300">${esc(h?.note)}</textarea></label>`,
    'hair',
  )
  const input = sheet.querySelector('[name=image]'),
    preview = $('#preview'),
    draft = $('#photoDraft')
  const submit = sheet.querySelector('#hair .primary')
  const remove = sheet.querySelector('[name=remove]')
  function updatePreview() {
    draft.hidden = !input.jpeg || !!remove?.checked
    preview.hidden = !h?.photo || !draft.hidden || !!remove?.checked
  }
  if (remove) remove.onchange = updatePreview
  input.onchange = async () => {
    const file = input.files[0]
    input.jpeg = null
    updatePreview()
    submit.disabled = !!file
    if (!file) return
    try {
      const { canvas, jpeg } = await encodePhoto(file)
      if (!input.isConnected || input.files[0] !== file) return
      input.jpeg = jpeg
      draft.width = canvas.width
      draft.height = canvas.height
      draft.getContext('2d').drawImage(canvas, 0, 0)
      if (remove) remove.checked = false
      sheet.querySelector('[role=alert]').textContent = ''
      updatePreview()
    } catch {
      if (input.isConnected && input.files[0] === file) {
        input.value = ''
        message('No se pudo leer la imagen. Prueba con JPEG o PNG de hasta 25 MB.')
      }
    } finally {
      if (!input.files.length || input.files[0] === file) submit.disabled = false
    }
  }
}
async function encodePhoto(file) {
  if (file.size > 25000000) throw Error('La imagen supera 25 MB.')
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas'),
    scale = Math.min(1, 1080 / Math.max(image.width, image.height))
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  for (const q of [0.84, 0.68, 0.48, 0.3]) {
    const url = canvas.toDataURL('image/jpeg', q)
    if (url.length < 630000) return { canvas, jpeg: url.split(',')[1] }
  }
  throw Error('Prueba con una imagen más pequeña.')
}
async function saveHair(form, obj, month) {
  const old = S.hair[month]
  let photo
  if (obj.remove) photo = { month, jpeg: null }
  else if (obj.image.size) {
    if (!form.elements.image.jpeg) throw Error('Espera a que se cargue la foto.')
    photo = { month, jpeg: form.elements.image.jpeg }
  }
  const hasPhoto = photo ? !!photo.jpeg : !!old?.photo
  if (!old && !hasPhoto && !obj.cm && !obj.note.trim()) throw Error('Añade una foto, una medida o una nota.')
  ;(S.days[today()] ??= {}).hairCare = true
  S.hair[month] = { cm: obj.cm === '' ? null : +obj.cm, note: obj.note, photo: hasPhoto }
  await save(undefined, photo)
}

function healthGuide(key) {
  const sync = data.health
  const updated = sync?.updated
    ? new Date(sync.updated).toLocaleString('es', { timeZone: 'Europe/Madrid' })
    : null
  const header =
    '<p>Usa Atajos para enviar a Gajito a gajito la fecha y el total de pasos de hoy. Cada envío sustituye el total del día, incluido el manual. Hora de Madrid.</p>'
  const instructions = `<ol>
 <li>Abre <b>Atajos</b> en el iPhone y pulsa +. Añade «Buscar muestras de salud», elige <b>Pasos</b> con fecha de inicio de hoy y permite la lectura. Deja el límite desactivado.</li>
 <li>Si usas también un Apple Watch, filtra por una sola fuente. Usa «Calcular estadísticas» para sumar los valores y redondea el resultado a un entero. Comprueba el total con Salud, que puede combinar fuentes de otro modo.</li>
 <li>Añade «Fecha actual» y «Dar formato a fecha». Usa el formato personalizado <b>yyyy-MM-dd</b>.</li>
 <li>Añade «Obtener contenido de URL» con esta dirección.
 <code id="syncURL">${location.origin}/sync/steps</code>${btn('copyHealth:syncURL', 'Copiar URL', 'compact')}
 </li>
 <li>Elige <b>POST</b>. En Cabeceras añade <b>Authorization</b> con el valor completo que copias al generar la clave, incluido Bearer.</li>
 <li>En Cuerpo de la solicitud elige <b>JSON</b>. Añade <b>steps</b> de tipo Número con la suma redondeada y <b>date</b> de tipo Texto con la fecha formateada.</li>
 <li>Ejecuta el atajo, acepta los permisos y comprueba la última sincronización aquí. En Automatización puedes programarlo cada noche antes de medianoche. iOS puede exigir desbloquear el teléfono.</li>
 </ol>`
  modal(
    'Salud del iPhone',
    header +
      (sync ? `<p><b>${updated ? 'Último envío · ' + updated : 'Pendiente del primer envío'}</b></p>` : '') +
      (key
        ? `<p>Clave de escritura de pasos. Solo se muestra ahora. No la compartas.</p>
 <code hidden id="syncKey">Bearer ${key}</code>${btn('copyHealth:syncKey', 'Copiar autorización', 'primary full')}`
        : btn('connect', sync ? 'Renovar clave' : 'Generar clave de pasos', 'primary full')) +
      instructions +
      (sync ? btn('disconnect', 'Desconectar Salud', 'danger full') : ''),
  )
  sheet.scrollTop = 0
}

function widgetGuide(key) {
  const sync = data.widget
  const iron = (S.meds || []).filter((m) => /hierro|iron|ferro|ferritin/i.test(m.name || ''))
  modal(
    'Widget de hierro',
    '<p>Conecta el widget de Scriptable con tu toma de hierro. Funciona también si entras con Google: la clave solo permite ver y marcar la toma de hoy, caduca en 180 días y puedes desconectarla cuando quieras.</p>' +
      (iron.length !== 1
        ? `<p><b>${iron.length ? 'Hay varias tomas con «hierro» en el nombre; deja solo una.' : 'Primero crea en Rutina una toma con «Hierro» en el nombre.'}</b></p>`
        : key
          ? `<p>Clave del widget para «${esc(iron[0].name)}». Solo se muestra ahora. Pégala en Scriptable al ejecutar Fiona-Hierro.</p>
 <code hidden id="widgetKey">${key}</code>${btn('copyHealth:widgetKey', 'Copiar clave', 'primary full')}`
          : btn('widgetConnect', sync ? 'Renovar clave' : 'Generar clave del widget', 'primary full')) +
      (sync ? btn('widgetDisconnect', 'Desconectar widget', 'danger full') : ''),
  )
  sheet.scrollTop = 0
}
async function linkWidget(action) {
  if (data.widget && !confirm('La clave actual del widget dejará de funcionar. ¿Continuar?')) return
  try {
    const result = await api('widget/link', { action: action === 'widgetConnect' ? 'connect' : 'disconnect' })
    delete data.tag
    data.widget = result.linked ? { expires: result.expires, updated: null } : null
    widgetGuide(result.key)
  } catch {
    message('No se pudo conectar el widget. Revisa que exista una sola toma con «Hierro» en el nombre.')
  }
}

async function linkHealth(action) {
  if (data.health && !confirm('El atajo actual dejará de funcionar. ¿Continuar?')) return
  const result = await api('steps/link', { action })
  delete data.tag
  data.health = result.linked ? { updated: null } : null
  healthGuide(result.key)
}
async function copyHealth(id) {
  const el = document.getElementById(id)
  try {
    await navigator.clipboard.writeText(el.textContent)
    sheet.querySelector('[data-a="copyHealth:' + id + '"]').textContent = '✓ Copiado'
  } catch {
    el.hidden = false
    el.style.userSelect = 'all'
  }
}

// Real measurements only; a photo without a length is not a zero-centimeter point.
function hairSeries(hair) {
  return Object.entries(hair || {})
    .filter(
      ([month, value]) =>
        /^\d{4}-(0[1-9]|1[0-2])$/.test(month) &&
        typeof value?.cm === 'number' &&
        Number.isFinite(value.cm) &&
        value.cm >= 0 &&
        value.cm <= 500,
    )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, value]) => ({
      month,
      cm: value.cm,
      index: Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)),
    }))
}
const hairNumber = (n) => Number(n.toFixed(1)).toLocaleString('es')
let hairChartMonth
function hairMonthLabel(month, short = false) {
  return new Date(month + '-01T12:00:00Z').toLocaleDateString('es', {
    month: short ? 'short' : 'long',
    year: short ? '2-digit' : 'numeric',
    timeZone: 'UTC',
  })
}
function hairChart(hair) {
  const series = hairSeries(hair)
  if (!series.length) return ''
  const first = series[0],
    last = series.at(-1),
    selected = series.find((p) => p.month === hairChartMonth) || last
  const values = series.map((p) => p.cm),
    min = Math.min(...values),
    max = Math.max(...values)
  const padding = Math.max(0.5, (max - min) * 0.2)
  const bottom = Math.max(0, min - padding),
    top = Math.max(bottom + 1, max + padding)
  const left = 45,
    right = 303,
    yTop = 17,
    yBottom = 129
  const x = (p) =>
    last.index === first.index
      ? (left + right) / 2
      : left + ((p.index - first.index) / (last.index - first.index)) * (right - left)
  const y = (p) => yBottom - ((p.cm - bottom) / (top - bottom)) * (yBottom - yTop)
  const line = series.map((p, i) => (i ? 'L' : 'M') + x(p).toFixed(2) + ' ' + y(p).toFixed(2)).join(' ')
  const area =
    series.length > 1
      ? `<path d="${line} L${x(last)} ${yBottom} L${x(first)} ${yBottom} Z" fill="url(#hairArea)"/>`
      : ''
  const labels =
    series.length <= 4
      ? series
      : [
          ...new Set([
            0,
            Math.round((series.length - 1) / 3),
            Math.round((2 * (series.length - 1)) / 3),
            series.length - 1,
          ]),
        ].map((i) => series[i])
  // Drop intermediate labels that would overlap on an irregular date axis.
  const spaced = labels.filter(
    (p, i) => i === 0 || i === labels.length - 1 || (x(p) - x(labels[i - 1]) > 60 && x(last) - x(p) > 60),
  )
  const delta = last.cm - first.cm
  return `<section class="hairChart" aria-label="Gráfico de longitud del pelo">
 <div class="row"><div><small>ÚLTIMA MEDIDA</small><strong>${hairNumber(last.cm)} <span>cm</span></strong></div>${series.length > 1 ? `<span class="hairChange">${delta > 0 ? '+' : ''}${hairNumber(delta)} cm <small>desde ${hairMonthLabel(first.month, true)}</small></span>` : '<small>Primera medida</small>'}</div>
 <svg class="hairPlot" viewBox="0 0 320 158" role="group" aria-label="Evolución mensual en centímetros">
 <defs><linearGradient id="hairArea" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#aa95e7" stop-opacity=".33"/><stop offset="1" stop-color="#aa95e7" stop-opacity=".03"/></linearGradient></defs>
 ${[top, (top + bottom) / 2, bottom]
   .map((v) => {
     const yy = y({ cm: v })
     return `<line x1="${left}" y1="${yy}" x2="${right}" y2="${yy}" stroke="#e9e3f3" stroke-dasharray="3 4"/><text x="36" y="${yy + 4}" text-anchor="end" fill="#746b87" font-size="10">${hairNumber(v)}</text>`
   })
   .join('')}
 ${area}${series.length > 1 ? `<path d="${line}" fill="none" stroke="#8466c2" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
 ${series.map((p) => `<g class="hairPoint" role="button" tabindex="0" data-a="hairPoint:${p.month}" aria-pressed="${p === selected}" aria-label="${hairMonthLabel(p.month)}, ${hairNumber(p.cm)} centímetros"><title>${hairMonthLabel(p.month)}: ${hairNumber(p.cm)} cm</title><circle cx="${x(p)}" cy="${y(p)}" r="13" fill="transparent"/><circle class="hairDot" cx="${x(p)}" cy="${y(p)}" r="4.3" fill="#8466c2" stroke="white" stroke-width="1.5"/></g>`).join('')}
 ${spaced.map((p) => `<text x="${x(p)}" y="149" text-anchor="${p === first && p !== last ? 'start' : p === last && p !== first ? 'end' : 'middle'}" fill="#746b87" font-size="10">${hairMonthLabel(p.month, true).replace('.', '')}</text>`).join('')}
 </svg><div id="hairChartDetail" class="hairChartDetail" aria-live="polite">${hairMonthLabel(selected.month)} · <b>${hairNumber(selected.cm)} cm</b></div></section>`
}
function selectHairPoint(month) {
  const point = hairSeries(S.hair).find((p) => p.month === month)
  if (!point) return
  hairChartMonth = month
  document
    .querySelectorAll('.hairPoint')
    .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.a === 'hairPoint:' + month)))
  const detail = document.querySelector('#hairChartDetail')
  if (detail) detail.innerHTML = hairMonthLabel(month) + ' · <b>' + hairNumber(point.cm) + ' cm</b>'
}
if (typeof module !== 'undefined') module.exports = { hairSeries, hairChart }
