const tourSteps = [
  [
    0,
    'Tu día de un vistazo',
    'Marca cada toma cuando la hayas hecho. Aquí también puedes registrar skincare, clases, ejercicio y pasos. Toca otra fecha para revisar ese día.',
  ],
  [
    3,
    'Prepara tu rutina',
    'Pulsa «Añadir» para elegir el nombre, la cantidad, la hora y los días. Activa «Aviso» en cada toma y da permiso desde la campana.',
  ],
  [
    1,
    'Elige tus metas',
    'Toca una barra para registrar los pasos de ese día. En Mis metas puedes elegir tu objetivo de pasos y de ejercicio semanal. Clase y ejercicio en la misma fecha cuentan como un día.',
  ],
  [
    2,
    'Sigue tu crecimiento',
    'Guarda una foto, una medida o una nota al mes. Con dos fotos podrás comparar los meses que elijas.',
  ],
  [
    0,
    'Cuida de Mimo',
    'Toca la barra de nivel para ver cómo ganar puntos. Ganas 10 monedas por nivel nuevo para la tienda. Si pierdes puntos al pasar 28 días, Mimo puede ponerse triste. Un cuidado de hoy lo anima.',
  ],
]
const installed = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches
const ios = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
function tour(index) {
  sheet.close()
  const [page, title, copy] = tourSteps[index]
  tab = page
  date = today()
  render()
  window.scrollTo(0, 0)
  sheet.classList.add('tour')
  const end = index === tourSteps.length - 1
  sheet.innerHTML = `<div class="row"><small>Paso ${index + 1} de ${tourSteps.length}</small>${btn('skip', 'Saltar')}</div>
 ${bar((index + 1) / tourSteps.length)}
 <h2>${title}</h2><p>${copy}</p>
 <div class="row">${index ? btn('tour:' + (index - 1), 'Atrás') : ''}
 ${btn(end ? 'finish' : 'tour:' + (index + 1), end ? 'Terminar' : 'Siguiente', 'primary grow')}</div><span role="alert"></span>`
  sheet.setAttribute('aria-label', title)
  sheet.showModal()
  sheet.querySelector('.primary').focus()
}
async function finishTour(suggest) {
  if (S.newAccount) {
    S.newAccount = false
    await api('state', { state: S, rev: data.rev })
    data.rev++
  }
  sheet.classList.remove('tour')
  sheet.removeAttribute('aria-label')
  sheet.close()
  tab = 0
  render()
  if (suggest && !installed()) installGuide()
}
function installGuide() {
  const share = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9H4v13h16V9h-4M12 15V2m-5 5 5-5 5 5"/></svg>`
  modal(
    'Gajito a gajito en tu móvil',
    installed()
      ? '<p>Ya estás usando Gajito a gajito como app.</p>'
      : `
 ${ios() ? '' : '<p>En Android, abre el menú de Chrome y pulsa «Instalar aplicación» o «Añadir a pantalla de inicio».</p>'}
 <h3>En iPhone o iPad</h3>
 <div class="safari" aria-label="Ejemplo de la barra de Safari"><span>‹　›</span><strong>${share} Compartir</strong><span>•••</span></div>
 <ol><li>Abre esta página en Safari y toca <b>Compartir</b>. Si no aparece, abre el menú •••.</li>
 <li>Desliza hacia arriba y pulsa <b>⊞ Añadir a pantalla de inicio</b>.</li>
 <li>Activa «Abrir como app web» si aparece y toca <b>Añadir</b>.</li></ol>
 <p>Entra desde el icono de Gajito a gajito. Para recibir avisos en iOS 16.4 o posterior, pulsa la campana y acepta el permiso.</p>
 ${btn('close', 'Entendido', 'primary full')}`,
  )
}
