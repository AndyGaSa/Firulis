function stage(peak) {
  return peak >= 6 ? 'Adulto' : peak >= 3 ? 'Joven' : 'Bebé'
}
let sceneId = 0
const originalDestinations = ['alcala', 'bcn', 'rio', 'tigre']
const newDestinations = ['mongolia', 'kyoto', 'patagonia', 'cappadocia']
const destinations = [...originalDestinations, ...newDestinations, 'sakura', 'paris', 'alps', 'lavender']
const faceRules = typeof module !== 'undefined' ? require('./game') : { selectedFaces, dayPhase, items }
const FACE_INTERVAL = 12000
const FACE_EMOTES = {
  love: 'calm',
  happy: 'giggle',
  sleepy: 'sleepy',
  wink: 'wink',
  curious: 'surprise',
  shy: 'shy',
  proud: 'proud',
  cheeky: 'cheeky',
  zen: 'zen',
}
const MOOD_INFO = {
  calm: { label: 'Tranquilo', heading: '¡Hola!', icon: '✦', emote: 'calm' },
  cheer: { label: 'Contento', heading: '¡Qué alegría!', icon: '☀', emote: 'cared' },
  sad: { label: 'Triste', heading: 'Te echo de menos', icon: '♡', emote: 'sigh' },
  low: { label: 'Necesita mimos', heading: '¿Un mimo?', icon: '♡', emote: 'sigh' },
  sleep: { label: 'Durmiendo', heading: 'Buenas noches', icon: '☾', emote: 'asleep' },
}
function faceEmote(face, mood) {
  return FACE_EMOTES[face] || MOOD_INFO[mood]?.emote || 'calm'
}
function companionBackground(pet, now = new Date()) {
  return pet.wear?.Fondos || 'auto-' + faceRules.dayPhase(now)
}
function autoBackdrop(phase) {
  const id = 'sky' + ++sceneId
  const colors = {
    morning: ['#fbe1c8', '#f8c99e', '#fbe6cb', '#f9efdd'],
    day: ['#d7e9ef', '#f9db86', '#c9ddbb', '#f8edc8'],
    evening: ['#f4c6c2', '#f8d294', '#d7a8b8', '#efc5ae'],
    night: ['#3e3b61', '#fff0be', '#5c547c', '#797195'],
  }[phase] || ['#fff5e7', '#f9db86', '#fde2ba', '#fff5e7']
  const [sky, light, hills, ground] = colors,
    night = phase === 'night'
  const stars = night
    ? [
        [22, 26],
        [56, 67],
        [80, 23],
        [99, 48],
        [183, 25],
        [235, 45],
        [214, 92],
        [33, 105],
      ]
    : [
        [35, 60],
        [76, 28],
        [224, 67],
      ]
  const flowers = [
    [16, 145, 1.3],
    [64, 157, 0.75],
    [25, 165, 0.81],
    [235, 148, 1],
    [212, 168, 0.64],
    [249, 163, 1.6],
  ]
  return `<defs>
 <linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".76" stop-color="${night ? '#9483ad' : '#fff1cf'}"/></linearGradient>
 <radialGradient id="${id}glow"><stop stop-color="${light}" stop-opacity=".51"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
 <pattern id="${id}paper" width="72" height="72" patternUnits="userSpaceOnUse"><image width="72" height="72" href="/paper.png"/></pattern></defs>
 <rect width="260" height="176" fill="url(#${id})"/>
 <circle cx="209" cy="${night ? 36 : phase === 'day' ? 34 : phase === 'morning' ? 62 : 92}" r="55" fill="url(#${id}glow)"/>
 ${
   night
     ? `<path d="M206 14A24 24 0 1 0 232 45A20 20 0 0 1 206 14Z" fill="${light}"/>`
     : `<circle cx="207" cy="${phase === 'day' ? 34 : phase === 'morning' ? 62 : 92}" r="23" fill="${light}"/><g fill="#fffdf3" opacity=".72"><path d="M11 45Q14 32 27 35Q41 17 51 35Q65 29 69 44Z"/><path d="M146 23Q152 12 162 16Q170 6 180 18Q191 15 195 24Z"/></g>`
 }
 <path d="M0 90Q22 77 63 94T161 96T260 81V176H0Z" fill="${hills}" opacity=".57"/>
 <path d="M0 114Q37 90 76 109T150 101T260 108V176H0Z" fill="${hills}"/>
 <path d="M0 140Q82 117 155 140T260 128V176H0Z" fill="${ground}"/>
 <g opacity=".63" fill="${night ? '#454570' : '#95b683'}">
 <path d="M0 129Q7 118 16 127Q13 112 27 114Q37 114 38 124Q48 118 57 132L0 140ZM260 135Q249 113 235 123Q235 110 223 113Q215 113 215 123Q201 121 196 132Z"/>
 </g>
 ${flowers
   .map(
     ([x, y, size]) => `<g transform="translate(${x} ${y}) scale(${size})" opacity=".85">
 <path d="M1 4Q-7-2-10 1Q-7 6 1 4Q6 6 9 0Q5-1 1 4" fill="${night ? '#55547e' : '#a2bf80'}"/>
 <g fill="${night ? '#bab5e2' : '#fffdf2'}">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="1.8" ry="3" cy="-2.5" transform="rotate(${a})"/>`).join('')}</g><circle r="1.9" fill="#ffb356"/></g>`,
   )
   .join('')}
 <rect width="260" height="176" fill="url(#${id}paper)" opacity=".048"/>
 <g fill="${night ? '#fff1c5' : '#e6a668'}">${stars.map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0-5Q1 0 4 0Q0 1 0 5Q-1 0-4 0Q0-1 0-5Z"/>`).join('')}</g>`
}
const heartPath = 'M0 10C-28-5-8-20 0-9C8-20 28-5 0 10Z'
function coin() {
  return `<svg class="coinArt" width="21" height="21" viewBox="0 0 30 30" aria-hidden="true">
 <circle cx="15" cy="16" r="13" fill="#dfa042" stroke="#a3672c" stroke-width="1.5"/>
 <circle cx="15" cy="14" r="12" fill="#ffdb72" stroke="#bb792e" stroke-width="1.5"/>
 <circle cx="15" cy="14" r="9" stroke="#ffedac" stroke-width="1.6" fill="none"/>
 <path d="M15 20Q16 10 8 11Q8 17 15 17Q23 15 22 8Q15 8 15 17" fill="#be7933"/>
 <path stroke="#fff9dc" stroke-linecap="round" stroke-width="2" d="M6 10l3-4"/></svg>`
}
const atlases = ['paisajes.webp', 'paisajes-viaje.webp', 'paisajes-cozy.webp']
const artwork = new Map()
function prepareShopArt() {
  for (const file of atlases) {
    if (artwork.has(file)) continue
    const img = new Image()
    artwork.set(file, img)
    img.fetchPriority = 'low'
    img.src = '/' + file
    img
      .decode()
      .then(() => {
        img.ready = true
      })
      .catch(() => artwork.delete(file))
  }
}
function readyScene(bg) {
  const index = destinations.indexOf(bg)
  return index < 0 || artwork.get(atlases[Math.floor(index / 4)])?.ready
    ? bg
    : 'auto-' + faceRules.dayPhase(new Date())
}
function checkBadge(active) {
  return `<span class="owned${active ? ' equipped' : ''}" role="img" aria-label="${active ? 'En uso' : 'En tu colección'}">✓</span>`
}
function backdrop(bg) {
  if (bg?.startsWith('auto-')) return autoBackdrop(bg.slice(5))
  const index = destinations.indexOf(bg)
  if (index >= 0) {
    const cozy = index >= 8,
      fresh = index >= 4 && !cozy,
      tile = index % 4,
      w = fresh ? 600 : 768,
      h = fresh ? 400 : 512
    return `<svg width="260" height="176" viewBox="${(tile % 2) * w + 2} ${Math.floor(tile / 2) * h + 2} ${w - 4} ${h - 4}" preserveAspectRatio="xMidYMid slice" overflow="hidden"><image href="/${atlases[Math.floor(index / 4)]}" width="${w * 2}" height="${h * 2}"/></svg>`
  }
  const night = bg === 'night',
    sea = bg === 'beach'
  return `<rect width="260" height="176" fill="${night ? '#504775' : sea ? '#b8e4ed' : '#fff5e7'}"/>
 ${
   sea || night
     ? `<circle cx="203" cy="40" r="23" fill="#ffefae"/>
 <path d="M0 95Q85 79 150 100T260 81V176H0Z" fill="${night ? '#766799' : '#61bebe'}"/>
 <path d="M0 120Q110 151 260 107V176H0Z" fill="${night ? '#9c8bb4' : '#ffe1ac'}"/>`
     : ''
 }
 <g fill="${night ? '#ffedb9' : '#f9bb59'}">${[
   [33, 52],
   [206, 95],
   [71, 27],
   [226, 54],
   [48, 131],
 ]
   .map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0-7Q1 0 5 0Q0 1 0 7Q-1 0-5 0Q0-1 0-7"/>`)
   .join('')}</g>`
}
function marlon() {
  return `<g transform="translate(207 134)"><g class="puppy"><g class="dogTurn" stroke="#915732" stroke-width="2" fill="#fff1d2" stroke-linejoin="round" stroke-linecap="round">
 <ellipse cx="0" cy="16" rx="26" ry="3" stroke="none" fill="#653d43" opacity=".18"/>
 <g class="haunch"><path class="tail" d="M11 4Q29 3 28-10C39-8 31 9 14 10" fill="#e2a264"/>
 <rect x="-12" y="-7" width="33" height="20" rx="10"/><path d="M9-6Q21-8 20 5Q10 7 9-6" fill="#d99857" stroke="none"/></g>
 ${[-10, -2, 10, 17].map((x, i) => `<path class="paw stride${i % 2}" transform="translate(${x} 9)" d="M-3-2V4Q-7 9 0 8Q4 8 3-2" />`).join('')}
 <g class="dogHead">
 <path d="M-17 0Q-9 5 1 0" fill="none" stroke="#c7533e" stroke-width="5"/><circle cx="-9" cy="5" r="3" fill="#ffcd5b"/>
 <path d="M-25-10C-28-32 6-36 9-13Q11 2-8 1Q-25 1-25-10Z"/>
 <path class="floppy" fill="#d59354" d="M-22-23Q-32-22-33-10Q-31-1-24-9L-17-24Q-17-26-22-23ZM-5-26Q5-33 14-14Q19-2 6-7Q-2-9-5-26Z"/>
 <g fill="#593321" stroke="none"><g class="dogEyes"><circle cx="-17" cy="-13" r="1.7"/><circle cx="-4" cy="-13" r="1.7"/></g><ellipse cx="-11" cy="-9" rx="3" ry="2"/></g>
 <path d="M-15-6Q-12-4-11-8Q-9-4-6-6" fill="none" stroke-width="1.2"/></g></g></g></g>`
}
function sprout(baby, adult, id) {
  const size = baby ? 0.83 : adult ? 1.03 : 0.94
  return `<g transform="translate(2 -44) scale(${size})"><g class="sprout" stroke="#846231" stroke-width="2.15">
 <g class="bladeL"><path d="M0 1C-5-8-44-11-37-34C-31-54 1-37 0 1Z" fill="url(#${id}leaf)"/>
 <path d="M0 0Q-7-17-23-27" fill="none" stroke="#83944d" stroke-width="1.55"/><path d="M-31-31q0-5 5-6" fill="none" stroke="#e1df92"/></g>
 <g class="bladeR"><path d="M0 1C-1-21 20-34 25-21C30-7 11-11 0 1Z" fill="#b3bf68"/>
 <path d="M0 1Q6-10 15-15" stroke="#8c9f51" fill="none" stroke-width="1.5"/></g>
 ${adult ? `<g transform="translate(-1 -4)" fill="#fff9db" stroke="#d49747" stroke-width="1.2">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="4.6" ry="7" cy="-7" transform="rotate(${a})"/>`).join('')}<circle r="3.5" fill="#ffc555"/></g>` : ''}</g></g>`
}
function accessories(has) {
  const glasses = has('round') || has('shades') || has('stars') || has('petal')
  return `${
    has('berry')
      ? `<g stroke="#b65555" stroke-width="2.2">
 <path d="M-38-31C-36-80 27-85 39-30Q0-43-38-31Z" fill="#ef8982"/>
 <path d="M-40-30Q-3-45 41-30L42-23Q1-35-41-22Z" fill="#ffb5a5"/>
 <path d="M0-62Q-17-75-22-62Q-15-58-6-59Q-6-52-1-50Q6-52 6-60Q12-56 22-60Q15-74 0-62Z" fill="#a5bb69" stroke="#77834d"/>
 <path d="M-24-45l2 3m7-11 1 3m14 4v3m14-10-1 3m12 4-2 3" stroke="#fff4c4" stroke-width="3"/></g>`
      : ''
  }
 ${
   has('honey')
     ? `<g transform="translate(36 -32) rotate(23)"><g class="bee" stroke="#85542f" stroke-width="1.8">
 <path d="M0-2C-22-16-2-26 0-9C3-27 21-16 0-2Z" fill="#fffdf3"/>
 <ellipse rx="13" ry="9" fill="#ffc353"/><path d="M2-8Q-1 0 2 8M9-5Q6 1 9 6" fill="none" stroke-width="3.3"/>
 <circle cx="-7" cy="-1" r="1.65" stroke="none" fill="#603721"/><ellipse cx="-8" cy="3" rx="2.6" ry="1.3" stroke="none" fill="#f58974"/></g></g>`
     : ''
 }
 ${
   has('amber')
     ? `<g stroke="#a8643b" fill="none" stroke-width="2.4">
 <path d="M-6-3Q0-7 6-3M-40-6h-6m86 0h6"/>${[-23, 23].map((x) => `<g transform="translate(${x} -2)"><rect x="-17" y="-13" width="34" height="27" rx="10" fill="#d47954" fill-opacity=".26"/><path d="M-11-3l5-5m1 5 3-3" stroke="#fff9d8"/></g>`).join('')}</g>`
     : ''
 }
 ${
   glasses
     ? `<g stroke="#90522f" stroke-width="2.8" fill="none"><path d="M-6-2Q0-7 6-2M-40-4H-48M40-4H48"/>
 ${[-23, 23].map((x) => (has('round') ? `<circle cx="${x}" cy="-2" r="17"/>` : has('petal') ? `<g transform="translate(${x} -2)" stroke="#c58a63" stroke-width="1.35" fill="#ffefd3">${Array.from({ length: 8 }, (_, i) => `<ellipse cy="-15" rx="5.2" ry="7" transform="rotate(${i * 45})"/>`).join('')}<circle r="12.5" stroke="#d7a348" stroke-width="2.5" fill="none"/></g>` : has('stars') ? `<path transform="translate(${x} -2)" d="M0-17L5-6 17-5 8 3 11 15 0 9-11 15-8 3-17-5-5-6Z" fill="#ffda80" stroke="#b98146"/>` : `<g transform="translate(${x} 0) scale(1.25)"><path d="${heartPath}" fill="#653c32" stroke="#d37c56"/><path d="M-10-5l3-3" stroke="#edb995"/></g>`)).join('')}</g>`
     : ''
 }
 ${
   has('cap')
     ? `<g stroke="#bc6860" fill="#f3a198"><path d="M-43-32Q-35-88 21-62Q38-53 40-28"/>
 <path d="M-24-38Q-23-54-12-64M-5-40Q-4-59-1-63M14-39Q16-51 9-60" stroke="#ffcdba" fill="none"/>
 <path d="M-48-36Q0-56 46-33L45-22Q0-40-48-24Z" fill="#ffbead"/><circle cx="-23" cy="-63" r="11" fill="#ffd7c7"/></g>`
     : has('crown')
       ? `<g fill="#ffce56"><path d="M-25-34L-30-59L-13-49L0-69L13-49L30-59L25-34Q0-39-25-34Z"/><path d="M0-57L6-49L0-42L-6-49Z" fill="#ff9690"/>${[-30, 0, 30].map((x) => `<circle cx="${x}" cy="${x ? -59 : -69}" r="4"/>`).join('')}</g>`
       : has('beret')
         ? `<g class="beret" fill="#b9a2d9" stroke="#81669b"><path d="M-39-29Q-47-43-23-54Q4-66 31-48Q53-33 23-26Q-1-38-39-29Z"/><path d="M-36-30Q-3-39 28-28L25-22Q-3-30-35-24Z" fill="#9178b9"/><path d="M-1-56l-2-6" fill="none"/></g>`
         : has('mushroom')
           ? `<g stroke="#b65c53" stroke-width="2"><path d="M-43-32C-48-42-34-68-10-72C19-79 40-63 46-37Q10-29-43-32Z" fill="#e99185"/><path d="M-43-32Q0-45 46-37Q43-27 4-25Q-31-25-43-32Z" fill="#ffe5c9"/><g fill="#fff5df" stroke="none"><ellipse cx="-22" cy="-55" rx="8" ry="5" transform="rotate(-25 -22 -55)"/><ellipse cx="9" cy="-62" rx="9" ry="5"/><ellipse cx="31" cy="-47" rx="6" ry="5"/><ellipse cx="-1" cy="-43" rx="6" ry="4"/></g><path d="M-28-32l8 3m17-5v7m20-8l-3 6" fill="none" stroke="#d09c78" stroke-width="1.3"/></g>`
           : has('rainhat')
             ? `<g stroke="#7d8f6e" stroke-width="2" fill="#a9c5a1"><path d="M-34-33L-27-56Q0-64 25-56L36-32Z"/><path d="M-46-34Q0-47 46-34L49-26Q0-35-49-25Z" fill="#c6d9aa"/><path d="M-32-37Q0-44 32-37" stroke="#f8efc9" stroke-width="4"/><path d="M-14-55l-4 10" stroke="#e6ebc9"/></g>`
             : ''
 }
 ${has('flower') ? `<g transform="translate(43 -29)"><g class="flower" fill="#f3a5b7" stroke="#bd7489" stroke-width="1.6">${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="-7" rx="5" ry="8" transform="rotate(${a})"/>`).join('')}<circle r="4.3" fill="#ffdd86"/></g></g>` : ''}
 ${has('leafbow') ? `<g transform="translate(25 -43) rotate(-17)" stroke="#ad6b8c" stroke-width="1.8" fill="#e8a7c7"><path d="M0 0C-17-16-23-12-19-3Q-24 8-2 5M0 0C17-16 23-10 18-3Q23 7 2 5Z"/><path d="M-2 4l-7 14 8-3 4-10M3 4l12 10-1-9-6-4" fill="#f3c1d5"/><rect x="-4" y="-4" width="8" height="8" rx="3" fill="#f7d0de"/></g>` : ''}
 ${has('headphones') ? `<g class="headphones" stroke="#9e79aa"><path d="M-61-7Q-66-56 0-58Q66-56 61-7" fill="none" stroke-width="5"/><rect x="-68" y="-19" width="13" height="28" rx="5" fill="#c6a9dc"/><rect x="55" y="-19" width="13" height="28" rx="5" fill="#c6a9dc"/><path d="M-63-13v16M63-13v16" stroke="#e9d8f6"/></g>` : ''}
 `
}
function neckwear(has) {
  const trim = '<path d="M-39 16Q0 26 39 16" stroke="#be805d" stroke-width="2" fill="none"/>'
  if (has('bow'))
    return `<g transform="translate(0 26)" stroke="#ae5556" stroke-width="1.8"><g class="bowTie" fill="#ed8989">
 <path d="M-2-3C-18-15-21-9-18-1C-21 11-16 12-2 4ZM2-3C18-15 21-9 18-1C21 11 16 12 2 4Z"/>
 <path d="M-12-2l8 3m16-3-8 3" stroke="#ffd0ba"/><rect x="-4" y="-5" width="8" height="10" rx="3" fill="#ffb5a2"/></g></g>`
  if (has('scarf'))
    return `<g stroke="#537e75" stroke-width="1.7" fill="#89c4ac">
 <g class="scarfTail"><path d="M12 24Q22 23 25 38L14 40L9 28Z"/><path d="M15 40l1 3m3-4 1 3m3-4 1 3"/></g>
 <path d="M-46 14Q0 26 46 14L39 26Q0 39-39 26Z"/>
 <path d="M-36 20Q0 30 36 20" fill="none" stroke="#fff1cb" stroke-width="3"/>
 <path d="M-17 26l-1 3m8-2-1 3m8-3v3m8-3v3m8-4 1 3" stroke="#659c89"/></g>`
  if (has('bandana'))
    return `<g stroke="#b65c51" stroke-width="1.7" fill="#ee8872">
 <path d="M-42 14Q0 24 42 14Q20 29 3 37Q0 39-3 37Q-20 29-42 14Z"/>
 <path d="M-22 21L0 33L22 21" fill="none" stroke="#fff2cf" stroke-dasharray="3 3"/>
 <path d="${heartPath}" transform="translate(0 25) scale(.29)" fill="#fff3cd" stroke="none"/></g>`
  if (has('brooch'))
    return (
      trim +
      `<g transform="translate(0 27)" stroke="#9e6843" stroke-width="1.6"><circle r="10" fill="#a69ad7"/>
 <path d="M1-7A7 7 0 1 0 7 3A7 7 0 0 1 1-7Z" stroke="none" fill="#fff2ac"/><path d="M4-5v5m-2.5-2.5h5" stroke="#fff8d3"/></g>`
    )
  if (has('collar'))
    return `<g stroke="#b68269" stroke-width="1.7" fill="#fff9e6">
 <path d="M-40 15Q0 24 40 15Q35 24 24 24Q21 31 14 29Q6 36 0 25Q-6 36-14 29Q-21 31-24 24Q-35 24-40 15Z"/>
 <path d="${heartPath}" transform="translate(0 24) scale(.35)" fill="#ed9991" stroke-width="4"/></g>`
  return ''
}
function argentina(id) {
  return `<g transform="translate(37 154) scale(.77)" stroke-linecap="round" stroke-linejoin="round">
 <ellipse cy="2" rx="20" ry="4" fill="#814942" opacity=".19"/>
 <path d="M0 1V-72" stroke="#926446" stroke-width="4"/><path d="M0 1V-72" stroke="#e9b97f" stroke-width="1.5"/>
 <circle cy="-73" r="3.5" fill="#ffda79" stroke="#97643a" stroke-width="1.6"/>
 <g class="wave" stroke-width="1.65">
 <path d="M1-69C18-76 29-62 46-68V-38C29-32 18-46 1-39Z" fill="#93cce5" stroke="#7696a2"/>
 <path d="M1-59C18-66 29-52 46-58V-48C29-42 18-56 1-49Z" fill="#fffbee"/>
 <circle cx="23" cy="-54" r="3.2" fill="#ffc853" stroke="#db9641" stroke-width="2.3" stroke-dasharray=".85 1.15"/>
 <path d="M1-69C18-76 29-62 46-68V-38C29-32 18-46 1-39Z" fill="url(#${id}cloth)"/></g>
 <path d="M-6 2Q-18 2-17-7Q-12-8-8-4Q-10-15-3-13Q0-11-1 0Q6-13 12-10Q12-3 5 1Z" stroke="#809053" fill="#b5c77a" stroke-width="1.65"/>
 <path d="M-8 3Q-6-5 1-4Q9-4 10 3Z" fill="#e1b78c" stroke="#aa7d58" stroke-width="1.6"/>
 <g transform="translate(10 -7)" fill="#fffbeb">${[0, 72, 144, 216, 288].map((a) => `<circle cy="-3.3" r="2.6" transform="rotate(${a})"/>`).join('')}<circle r="2.5" fill="#f5b04a"/></g></g>`
}

// The seated pose is drawn in Mimo's local coordinates, in front of his feet.
function cuddle(id) {
  const paw = 'M14 13Q28 7 30 18Q33 29 15 32Q6 31 10 24Q17 22 14 13'
  return `<g class="cuddle" transform="translate(8 1) scale(.95)">
 <g transform="translate(45 30)" stroke="#995c34" stroke-width="2.1" fill="#fff0d6">
 <path class="wagTip" d="M15 16Q32 17 34 4C45 5 38 25 14 21Z" fill="#e4a468"/>
 <path d="M-15-6Q-25 16-14 21Q10 26 22 21Q27 8 11-2Z"/>
 <path d="M9 2Q21 2 22 15Q11 19 9 2" fill="#e6a668" stroke="none"/>
 <ellipse cx="-15" cy="21" rx="8" ry="4"/><ellipse cx="-1" cy="21" rx="7" ry="4"/><ellipse cx="16" cy="21" rx="8" ry="4"/>
 <path d="M-6 10v7m12-7v8" fill="none" stroke-width="1.5"/>
 <path d="M-16 0Q-5 5 10 0" fill="none" stroke="#c65543" stroke-width="5"/><circle cx="-6" cy="5" r="3.5" fill="#ffcd5b"/>
 <g class="nuzzle">
 <path d="M-24-11C-27-36 13-38 15-15Q18 3-6 1Q-24 0-24-11Z"/>
 <path fill="#d9975d" d="M-18-27Q-29-27-33-14C-36-5-26-3-21-10Q-13-19-13-27ZM0-28Q11-35 22-18Q27-8 17-8Q8-8 0-28Z"/>
 <path d="M-19-13q3-5 7 0m8 0q3-5 7 0" stroke="#653522" fill="none"/>
 <ellipse cx="-8" cy="-10" rx="3" ry="2" fill="#653522" stroke="none"/>
 <path d="M-13-7Q-10-4-8-8Q-6-4-3-7" fill="none" stroke-width="1.3"/>
 </g></g>
 <g class="hugPaw"><g transform="translate(40 10)">
  <path d="${paw}" fill="url(#${id}skin)"/>
  <path d="${paw}" fill="url(#${id}grain)" opacity=".095" stroke="none"/>
  <path d="M22 12q4 0 5 4" fill="none" stroke="#ffefaf" stroke-width="2.3"/>
 </g></g>
 <g transform="translate(55 -33)"><path class="hugHeart" d="${heartPath}" fill="#f79791" stroke="#dd7566" stroke-width="1.5"/></g>
 </g>`
}
// One persistent vector contour per eye and mouth. Every expression has the
// same four cubic Béziers, so both the position and shape can be interpolated.
function ellipseContour(rx, ry) {
  const x = rx * 0.5523,
    y = ry * 0.5523
  return [
    0,
    -ry,
    x,
    -ry,
    rx,
    -y,
    rx,
    0,
    rx,
    y,
    x,
    ry,
    0,
    ry,
    -x,
    ry,
    -rx,
    y,
    -rx,
    0,
    -rx,
    -y,
    -x,
    -ry,
    0,
    -ry,
  ]
}
const mimoContours = {
  dot: ellipseContour(3.95, 4.35),
  wide: ellipseContour(4.15, 5.25),
  joy: [0, -6, 3, -6, 6, -3, 6, 0, 6, 1.8, 2, -3, 0, -3, -2, -3, -6, 1.8, -6, 0, -6, -3, -3, -6, 0, -6],
  sleep: [
    0, 1.3, 1.9, 1.3, 3.9, -1.7, 5, -2, 7, -0.5, 3.4, 4, 0, 4, -3.4, 4, -7, -0.5, -5, -2, -3.9, -1.7, -1.9,
    1.3, 0, 1.3,
  ],
  heart: [
    0, -3.4, 2.4, -9, 8, -7, 7, -2.5, 6.6, 1.7, 2.8, 5.7, 0, 7, -2.8, 5.7, -6.6, 1.7, -7, -2.5, -8, -7, -2.4,
    -9, 0, -3.4,
  ],
  smile: [
    0, 2.5, 2.1, 2.5, 3.6, 0.1, 5, 0, 6.5, 1.1, 3.4, 5.6, 0, 5.6, -3.4, 5.6, -6.5, 1.1, -5, 0, -3.6, 0.1,
    -2.1, 2.5, 0, 2.5,
  ],
  grin: [
    0, -0.8, 3, -0.8, 5.8, -2, 6, 0, 6, 4.7, 3.5, 8, 0, 8, -3.5, 8, -6, 4.7, -6, 0, -5.8, -2, -3, -0.8, 0,
    -0.8,
  ],
  o: ellipseContour(3.3, 3.8),
  sad: [
    0, -2.5, 3, -2.5, 6, 0.5, 5, 2.1, 3.8, 2.8, 2, 0.1, 0, 0.1, -2, 0.1, -3.8, 2.8, -5, 2.1, -6, 0.5, -3,
    -2.5, 0, -2.5,
  ],
}
const mimoDark = [92, 48, 29],
  mimoPink = [216, 106, 97]
function moveContour(shape, x, y, sx = 1, sy = sx) {
  return mimoContours[shape].map((n, i) => (i % 2 ? n * sy + y : n * sx + x))
}
// The geometry lives in the same local coordinate system as the cheeks.
function mimoPose(emote = 'calm', face = '') {
  const base = face === 'love' ? 'heart' : face === 'happy' ? 'joy' : 'dot'
  let left = base,
    right = base,
    mouth = 'smile',
    dx = 0,
    dy = 0,
    mx = 0,
    my = 3,
    scale = 1
  switch (emote) {
    case 'wink':
      right = 'joy'
      dx = 1
      break
    case 'giggle':
    case 'delight':
      left = right = 'joy'
      mouth = 'grin'
      my = 3
      break
    case 'sleepy':
      left = right = 'sleep'
      dy = 1.5
      break
    case 'look':
      dx = 8
      dy = -2
      mx = 4
      break
    case 'lookLeft':
      dx = -8
      dy = -2
      mx = -4
      break
    case 'surprise':
      left = right = 'wide'
      dy = -2
      mouth = 'o'
      my = 6
      break
    case 'cared':
      mouth = 'grin'
      my = 3
      scale = 1.02
      break
    case 'asleep':
      left = right = 'sleep'
      dy = 2
      mouth = 'o'
      my = 7
      scale = 0.72
      break
    case 'shy':
      dx = -2
      dy = 2
      scale = 0.86
      break
    case 'proud':
      left = right = 'joy'
      dy = -2
      mouth = 'smile'
      my = 1
      scale = 0.85
      break
    case 'cheeky':
      left = 'wide'
      right = 'joy'
      dx = 2
      mx = 4
      mouth = 'grin'
      my = 4
      scale = 0.9
      break
    case 'zen':
      left = right = 'sleep'
      dy = -1
      mouth = 'smile'
      my = 4
      scale = 1.04
      break
    case 'kiss':
      mouth = 'o'
      my = 5
      scale = 0.9
      break
    case 'play':
      left = right = 'joy'
      mouth = 'grin'
      break
    case 'sniff':
      left = right = 'dot'
      dy = 2
      mouth = 'o'
      my = 6
      break
    case 'sigh':
      left = right = 'dot'
      dy = 2
      mouth = 'sad'
      my = 5
      break
    case 'stretch':
      left = right = 'sleep'
      mouth = 'o'
      my = 5
      break
  }
  return [
    ...moveContour(left, -22 + dx, -3 + dy, scale),
    ...moveContour(right, 22 + dx, -3 + dy, scale),
    ...moveContour(mouth, mx, my),
    ...(left === 'heart' ? mimoPink : mimoDark),
    ...(right === 'heart' ? mimoPink : mimoDark),
  ]
}
function contourPath(numbers) {
  const n = numbers.map((x) => +x.toFixed(3))
  return (
    'M' +
    n.slice(0, 2).join(' ') +
    ' ' +
    [2, 8, 14, 20].map((i) => 'C' + n.slice(i, i + 6).join(' ')).join(' ') +
    'Z'
  )
}
const mixMimoPose = (from, to, t) =>
  t <= 0 ? from.slice() : t >= 1 ? to.slice() : from.map((n, i) => n + (to[i] - n) * t)
const easeMimo = (t) => t * t * (3 - 2 * t)
const mimoColor = (n) => 'rgb(' + n.map(Math.round).join(',') + ')'
function mimoFaceMarkup(emote, face) {
  const pose = mimoPose(emote, face)
  return `<g class="mimo-eyes">
 <g class="mimo-blink"><path class="mimo-eye mimo-left" d="${contourPath(pose.slice(0, 26))}" fill="${mimoColor(pose.slice(78, 81))}"/></g>
 <g class="mimo-blink"><path class="mimo-eye mimo-right" d="${contourPath(pose.slice(26, 52))}" fill="${mimoColor(pose.slice(81, 84))}"/></g></g>
 <g class="mimo-brows" fill="none" stroke="#92532d" stroke-width="1.7" stroke-linecap="round"><path d="M-28-11q6 0 10-5M18-16q4 5 10 5"/></g>
 <path class="mimo-mouth" d="${contourPath(pose.slice(52, 78))}" fill="#713e27"/>
 <g class="eyeLights" fill="#fff9d8" opacity="0"><circle r="1.12"/><circle r="1.12"/></g>`
}
const mimoMotion = new WeakMap()
function currentMimoPose(svg) {
  return mimoMotion.get(svg)?.current || mimoPose(svg.dataset.emote, svg.dataset.face)
}
function paintMimoPose(svg, pose) {
  const left = svg.querySelector('.mimo-left'),
    right = svg.querySelector('.mimo-right'),
    mouth = svg.querySelector('.mimo-mouth')
  if (!left || !right || !mouth) return
  left.setAttribute('d', contourPath(pose.slice(0, 26)))
  right.setAttribute('d', contourPath(pose.slice(26, 52)))
  mouth.setAttribute('d', contourPath(pose.slice(52, 78)))
  left.setAttribute('fill', mimoColor(pose.slice(78, 81)))
  right.setAttribute('fill', mimoColor(pose.slice(81, 84)))
}
function setMimoEmote(svg, emote, fromPose) {
  if (!svg) return
  const previous = mimoMotion.get(svg)
  if (previous?.frame) cancelAnimationFrame(previous.frame)
  const from = fromPose || currentMimoPose(svg),
    to = mimoPose(emote, svg.dataset.face)
  svg.dataset.emote = emote
  const state = { current: from, frame: 0 }
  mimoMotion.set(svg, state)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || from.every((n, i) => n === to[i])) {
    state.current = to
    paintMimoPose(svg, to)
    return
  }
  const began = performance.now(),
    duration = 540
  paintMimoPose(svg, from)
  const step = (now) => {
    if (!svg.isConnected || mimoMotion.get(svg) !== state) return
    const t = Math.max(0, Math.min(1, (now - began) / duration))
    state.current = mixMimoPose(from, to, easeMimo(t))
    paintMimoPose(svg, state.current)
    state.frame = t < 1 ? requestAnimationFrame(step) : 0
  }
  state.frame = requestAnimationFrame(step)
}
// Keep the active face and its timer when the dashboard refreshes without
// a selection change. Changing an expression uses the existing vector morph.
function applyFace(svg, face, fromPose) {
  const from = fromPose || currentMimoPose(svg)
  svg.dataset.face = face
  svg.dataset.resting = faceEmote(face, svg.dataset.mood)
  setMimoEmote(svg, svg.dataset.resting, from)
}
function continueMimoFace(previous, next, force = false) {
  if (!next) return
  mountMimo(next, previous)
  const faces = (next.dataset.faces || '').split(',').filter(Boolean)
  next.dataset.nextFace = Date.now() + FACE_INTERVAL
  if (previous && next.dataset.stage === previous.dataset.stage) {
    // A true change in care state shows the natural face immediately. A
    // background refresh of the same state does not reset the rotation.
    if (
      !force &&
      next.dataset.preview !== 'true' &&
      previous.dataset.preview === next.dataset.preview &&
      previous.dataset.mood === next.dataset.mood &&
      previous.dataset.faces === next.dataset.faces &&
      (!previous.dataset.face || faces.includes(previous.dataset.face))
    ) {
      applyFace(next, previous.dataset.face, currentMimoPose(previous))
      next.dataset.nextFace = previous.dataset.nextFace || next.dataset.nextFace
    } else if (next.dataset.preview !== 'true')
      setMimoEmote(next, next.dataset.emote, currentMimoPose(previous))
  }
}
function nextSelectedFace(faces, current) {
  const cycle = ['', ...faces]
  return cycle[(cycle.indexOf(current) + 1) % cycle.length]
}
if (typeof module !== 'undefined')
  module.exports = {
    heartPath,
    mimoPose,
    contourPath,
    mixMimoPose,
    easeMimo,
    faceEmote,
    nextSelectedFace,
    FACE_INTERVAL,
    companionBackground,
    MOOD_INFO,
  }

function lemon(pet = {}, feeling = 'calm', dirt = 0, options = {}) {
  const { peak = 1, wear = {} } = pet
  const has = (key) => Object.values(wear).includes(key)
  const id = 'mimo' + ++sceneId,
    adult = peak >= 6,
    baby = peak < 3,
    sad = ['low', 'sad'].includes(feeling) || dirt >= 2
  const background = options.backdrop || companionBackground(pet, options.now || new Date()),
    travel = destinations.includes(background)
  const scale = (baby ? 0.88 : adult ? 1.03 : 0.95) * (travel ? 0.91 : 1)
  // Unowned faces can only be drawn in deliberate shop previews; never on the dashboard.
  const faces = options.natural
    ? []
    : options.previewFace && Object.hasOwn(FACE_EMOTES, options.previewFace)
      ? [options.previewFace]
      : faceRules.selectedFaces(pet)
  const preview = !!(options.previewFace || options.natural)
  const face = preview ? faces[0] || '' : faces.includes(options.startFace) ? options.startFace : '',
    restingEmote = faceEmote(face, feeling)
  const body =
    'M-74 1C-74-7-66-7-60-16C-31-56 32-56 60-16C66-7 74-7 74 1Q74 10 63 15C44 58-44 58-63 15Q-74 10-74 1Z'
  const foot = (x) =>
    `<g transform="translate(${x} 45)"><g class="toe"><path d="M-9 1C-9-9 8-11 9 1C10 10-10 10-9 1Z" fill="url(#${id}sole)"/><path d="M-4-2l3-1" stroke="#fff4cc" stroke-width="2.2"/></g></g>`
  const neck = neckwear(has)
  // Clip the body's paint in body coordinates so it stays continuous as each paw moves.
  const arm = (side) => {
    const hand = side < 0 ? 'handLeft' : 'handRight',
      anchor = `scale(${side} 1) translate(${neck ? 45 : 31} 28)`
    const outline = 'M1-3C-3-14-19-19-23-8C-27 2-14 11-5 11'
    return `<clipPath id="${id}${hand}"><path class="${hand}Mask" transform="${anchor}" d="${outline}"/></clipPath>
  <g clip-path="url(#${id}${hand})" stroke="none">
   <rect x="-100" y="-75" width="200" height="150" fill="url(#${id}skin)"/>
   <rect x="-100" y="-75" width="200" height="150" fill="url(#${id}grain)" opacity=".095"/>
  </g>
  <g transform="${anchor}"><g class="${hand}">
   <path d="${outline}" fill="none"/>
   <path d="M-18-8q1-3 5-2" fill="none" stroke="#ffefaf" stroke-width="2.3"/>
  </g></g>`
  }
  return `<svg preserveAspectRatio="xMidYMid meet" class="lemon ${baby ? 'baby' : 'grown'} ${feeling} ${has('marlon') ? 'withDog' : ''}" data-emote="${restingEmote}" data-resting="${restingEmote}" data-face="${face}" data-faces="${faces.join(',')}" data-preview="${preview}" data-mood="${feeling}" data-background="${background}" data-dirt="${dirt}" data-stage="${stage(peak)}" role="img" aria-label="Mimo ${stage(peak)}${has('marlon') ? ' con Marlon' : ''}" viewBox="0 0 260 176">
 <defs>
 <radialGradient id="${id}skin" gradientUnits="userSpaceOnUse" gradientTransform="translate(-74 -46) scale(148 93.25)" cx=".4" cy=".29" r=".73"><stop stop-color="#fff09a"/><stop offset=".67" stop-color="#ffdf68"/><stop offset=".91" stop-color="#ffcf54"/><stop offset="1" stop-color="#f8b649"/></radialGradient>
 <linearGradient id="${id}leaf" x2="0" y2="1"><stop stop-color="#c5ce71"/><stop offset="1" stop-color="#92a558"/></linearGradient>
 <linearGradient id="${id}sole" x2="0" y2="1"><stop stop-color="#fff0bc"/><stop offset="1" stop-color="#ffc174"/></linearGradient>
 <linearGradient id="${id}cloth"><stop stop-color="white" stop-opacity=".2"/><stop offset=".64" stop-color="#604e72" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></linearGradient>
 <radialGradient id="${id}blush"><stop stop-color="#ff8769" stop-opacity=".94"/><stop offset=".51" stop-color="#f88c65" stop-opacity=".66"/><stop offset="1" stop-color="#f79160" stop-opacity="0"/></radialGradient>
 <pattern id="${id}grain" width="72" height="72" patternUnits="userSpaceOnUse"><image width="72" height="72" href="/paper.png"/></pattern>
 </defs>
 <g class="mimoBackdrop">${backdrop(background)}</g>
 <g class="stageArt">
 <ellipse class="ground" cx="130" cy="155" rx="${scale * 63}" ry="7" fill="#925450" opacity=".26"/>
 ${has('marlon') ? marlon() : ''}
 ${has('flag') ? argentina(id) : ''}
 <g transform="translate(130 154) scale(${scale})" stroke="#a66232" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round">
 <g transform="translate(0 -45)"><g class="lively"><g class="reaction">
 <g class="bob">
 <path fill="url(#${id}skin)" d="${body}"/>
 <path d="M-59-11C-36-47 15-56 49-24Q-6-61-59-11Z" fill="#fff5c3" stroke="none"/>
 <path d="M-43-22Q-38-27-30-30" stroke="#fff9db" stroke-width="5.6"/><circle cx="-49" cy="-15" r="2.4" fill="#fff9db" stroke="none"/>
 <path d="M47-20l1 1m-6 2 .3.4m9 2 .5.6" stroke="#e6a642" stroke-width="3.2"/>
 <g class="stem" transform="rotate(${sad ? -29 : 0} 2 -44)">${sprout(baby, adult, id)}</g>
 ${dirt ? grime(dirt) : ''}
 <g class="watch"><g class="face" fill="#693518" stroke="none">
 <ellipse cx="-36" cy="6" rx="16" ry="11" fill="url(#${id}blush)"/><ellipse cx="36" cy="6" rx="16" ry="11" fill="url(#${id}blush)"/>
 <path d="M-41 8l2-3m3 4 2-3m68 2 2-3m3 4 2-3" stroke="#ffcb92" stroke-width="1.9"/>
 ${mimoFaceMarkup(restingEmote, face)}
 </g>${accessories((key) => ['amber', 'round', 'shades', 'stars', 'petal'].includes(key) && has(key))}</g>
 ${accessories((key) => ['berry', 'honey', 'cap', 'crown', 'beret', 'flower', 'headphones', 'mushroom', 'rainhat', 'leafbow'].includes(key) && has(key))}
 <path d="${body}" fill="url(#${id}grain)" opacity=".095" stroke="none" style="pointer-events:none"/>
 ${neck ? `<g class="neckwear">${neck}</g>` : ''}
 ${arm(-1)}<g class="freePaw">${arm(1)}</g>
 <g class="sleepMark" fill="#faf0c8" stroke="#76678b" stroke-width="2.7" opacity="0" font-weight="800" font-family="sans-serif" paint-order="stroke"><text x="54" y="-35" font-size="12">z</text><text x="65" y="-46" font-size="17">Z</text></g>
 </g>
 <g class="feet">${foot(-12)}${foot(12)}</g>
 ${has('marlon') ? cuddle(id) : ''}
 </g></g></g></g></g></svg>`
}
if (typeof module !== 'undefined') module.exports.lemon = lemon
const naturalPreviews = {
  calm: ['Tranquilo', 'calm', 0],
  cheer: ['Contento', 'cheer', 0],
  sleep: ['Durmiendo', 'sleep', 0],
  sad: ['Triste', 'sad', 0],
  low: ['Sin ánimo', 'low', 0],
  dirty: ['Sucio', 'low', 3],
}
// Separate cursors keep thumbnail rendering from advancing the live preview.
function shopScenes() {
  let index = 0
  return (pet) => {
    const owned = pet.owned.filter((key) => faceRules.items[key]?.[0] === 'Fondos')
    const n = index++
    if (owned.length && n % 2) return owned[Math.floor(n / 2) % owned.length]
    return 'auto-' + ['morning', 'day', 'evening', 'night'][(owned.length ? Math.floor(n / 2) : n) % 4]
  }
}
const nextScene = shopScenes()
if (typeof module !== 'undefined') module.exports.shopScenes = shopScenes
let category = 'Accesorios'
function shop(preview, section, replay = false, justEquipped = null) {
  const previousScene = sheet.querySelector('.scene .lemon')
  const stateKey = preview?.startsWith('mood-') ? preview.slice(5) : ''
  const natural = naturalPreviews[stateKey]
  const demo = preview === 'marlon' || preview === 'flag' || !!natural
  if (section) category = section
  const pet = S.pet,
    selected = faceRules.selectedFaces(pet)
  const categories = ['Fondos', 'Accesorios', 'Caras']
  if (pet.owned.length) categories.push('Colección')
  if (!categories.includes(category)) category = 'Accesorios'
  const collection = category === 'Colección'
  const groups = collection
    ? ['Fondos', 'Gorros', 'Gafas', 'Cuello', 'Adornos', 'Amigos', 'Bandera', 'Emociones']
    : category === 'Accesorios'
      ? ['Gorros', 'Gafas', 'Cuello', 'Adornos', 'Amigos', 'Bandera']
      : category === 'Fondos'
        ? ['Fondos']
        : ['Emociones']
  const catalogue = Object.entries(items).filter(([id]) => !collection || pet.owned.includes(id))
  const auto = preview === 'auto-background',
    chosen = auto ? ['Fondos', 'Según la hora', 0] : preview && items[preview],
    slot = chosen?.[0]
  const look = chosen ? { ...pet, wear: { ...pet.wear } } : pet
  if (chosen) {
    if (auto) delete look.wear.Fondos
    else look.wear[slot] = preview
  }
  const sampleScene = shopScenes()
  const scene =
    chosen && !collection && !['Fondos', 'Emociones'].includes(slot) ? readyScene(nextScene(pet)) : null
  const isFace = slot === 'Emociones'
  const equipped = auto ? !pet.wear.Fondos : isFace ? selected.includes(preview) : pet.wear[slot] === preview
  const owned = auto || pet.owned.includes(preview),
    price = chosen && !auto ? itemPrice(preview, pet) : 0
  const action = auto
    ? 'Usar automático'
    : owned
      ? equipped
        ? isFace
          ? 'Quitar de la selección'
          : 'Quitar'
        : isFace
          ? 'Añadir a mis caras'
          : 'Equipar'
      : price === 0
        ? 'Elegir gratis'
        : 'Comprar · ' + price + ' monedas'
  const dirt = dirtLevel(S, today()),
    status = dirt && mood() !== 'sleep' ? 'dirty' : mood()
  const feeling = natural?.[1] || (preview ? 'calm' : mood())
  const amount = natural?.[2] ?? (preview ? 0 : dirt)
  const naturalCards = () =>
    Object.entries(naturalPreviews)
      .map(
        ([key, [title, state, level]]) => `
  <button type="button" class="naturalState ${status === key ? 'current' : ''}" data-a="try:mood-${key}" aria-pressed="${stateKey === key}">
  <span class="sample" aria-hidden="true">${lemon({ peak: pet.peak }, state, level)}</span><b>${title}</b>${status === key ? '<small>Ahora</small>' : ''}</button>`,
      )
      .join('')

  modal(
    'Tienda de Mimo',
    `<div class="boutique">
 <div class="row"><b>${stage(pet.peak)}</b><b class="cash">${coin()} ${pet.coins} ${pet.coins === 1 ? 'moneda' : 'monedas'}</b></div>
 <div class="scene ${chosen && !isFace && !demo ? 'tryLook' : ''} ${demo ? 'demo ' + preview + 'Demo' : ''} ${preview === 'flag' ? 'flagPreview' : ''}">${lemon(look, feeling, amount, { natural, backdrop: scene, previewFace: isFace ? preview : null, startFace: justEquipped })}</div>
 ${demo && (!natural || !matchMedia('(prefers-reduced-motion: reduce)').matches) ? btn('replay:' + preview, '↻ Repetir animación', 'plain replay') : ''}
 ${natural ? `<small class="shopTip">Vista previa · ${natural[0]}</small>` : chosen ? `<div class="row selection"><b>${chosen[1]}</b>${auto && equipped ? '<small>✓ En uso</small>' : !owned && pet.coins < price ? '<small>Faltan ' + (price - pet.coins) + ' monedas</small>' : btn('equip:' + preview, action, 'primary compact')}</div>` : '<small class="shopTip">Prueba un artículo · +10 monedas por nivel nuevo</small>'}
 ${!pet.freeBackground && !collection ? `<div class="starterGift row"><b>🎁 Un fondo de regalo</b>${category !== 'Fondos' ? btn('category:Fondos', 'Elegir ›', 'plain') : '<small>Elige tu favorito</small>'}</div>` : ''}
 <div class="categories" role="group" aria-label="Categorías">${categories.map((c) => `<button type="button" data-a="category:${c}" aria-pressed="${c === category}">${c}</button>`).join('')}</div>
 ${category === 'Caras' ? `<div class="faceSelectionInfo"><b>Mis caras · ${selected.length}</b><small>${selected.length === 0 ? 'Mimo expresa su estado natural.' : selected.length === 1 ? 'Alterna su estado natural con tu cara cada 12 segundos.' : 'Alterna su estado natural y las caras seleccionadas cada 12 segundos.'} Los estados naturales indican sus cuidados.</small>${selected.length ? btn('equip:natural-face', 'Usar estado natural', 'plain') : ''}</div><h3 class="naturalTitle">Prueba los estados naturales</h3><div class="naturalStates">${naturalCards()}</div><h3 class="naturalTitle">Caras de la tienda</h3>` : ''}
 ${groups
   .filter((group) => catalogue.some(([, v]) => v[0] === group))
   .map(
     (group) =>
       `<div class="shopGroup">${category === 'Accesorios' || collection ? `<h3>${group === 'Bandera' ? 'Banderas' : group}</h3>` : ''}<div class="goods">${group === 'Fondos' ? btn('try:auto-background', `<span class="sample" aria-hidden="true">${lemon({ peak: pet.peak })}</span>Según la hora<small>Siempre gratis</small>${!pet.wear.Fondos ? checkBadge(true) : ''}`, auto ? 'selected' : '') : ''}${catalogue
         .filter(([, v]) => v[0] === group)
         .map(([id, [group, title, price]]) =>
           btn(
             'try:' + id,
             `<span class="sample" aria-hidden="true">${lemon({ peak: pet.peak, wear: { [group]: id } }, 'calm', 0, { backdrop: category === 'Accesorios' ? readyScene(sampleScene(pet)) : null, previewFace: group === 'Emociones' ? id : null })}</span>${title}<small>${collection ? '' : !pet.owned.includes(id) && itemPrice(id, pet) === 0 ? '🎁 Gratis' : coin() + ' ' + price + ' monedas'}</small>${(group === 'Emociones' ? selected.includes(id) : pet.wear[group] === id) ? checkBadge(true) : pet.owned.includes(id) ? checkBadge(false) : ''}`,
             id === preview ? 'selected' : '',
           ),
         )
         .join('')}</div></div>`,
   )
   .join('')}
 <small>Joven en el nivel 3 y adulto en el 6. Conservas tus compras aunque bajes de nivel.</small></div>`,
  )
  sheet.scrollTop = 0
  continueMimoFace(previousScene, sheet.querySelector('.scene .lemon'), !!justEquipped)
  if (demo) {
    const svg = sheet.querySelector('.scene .lemon')
    // Accessory demonstrations animate the accessory, not a locked expression.
    if (!natural && replay && matchMedia('(prefers-reduced-motion: reduce)').matches) playOnce(svg, preview)
  }
}

function emote(svg, reason) {
  if (svg && reason) playMimo(svg, reason)
}
function refreshSceneBackground(svg, now) {
  if (!svg.dataset.background?.startsWith('auto-') || svg.closest('.tryLook,.flagDemo,.marlonDemo')) return
  const background = 'auto-' + faceRules.dayPhase(now)
  if (svg.dataset.background === background) return
  svg.dataset.background = background
  svg.querySelector('.mimoBackdrop').innerHTML = backdrop(background)
  const card = svg.closest('.companion,.welcome')
  if (card) {
    card.classList.remove('auto-morning', 'auto-day', 'auto-evening', 'auto-night')
    card.classList.add(background)
  }
}
function updateMimoMood(svg, mood) {
  if (!svg || svg.dataset.mood === mood) return
  const from = currentMimoPose(svg)
  svg.classList.remove('calm', 'cheer', 'sad', 'low', 'sleep')
  svg.classList.add(mood)
  svg.dataset.mood = mood
  applyFace(svg, '', from)
  svg.dataset.nextFace = Date.now() + FACE_INTERVAL
}
function idle() {
  if (!document.hidden) {
    const now = new Date(),
      ms = +now
    document
      .querySelectorAll('.portrait .lemon,.welcome .lemon,dialog[open] .scene .lemon')
      .forEach((svg) => {
        refreshSceneBackground(svg, now)
        const faces = (svg.dataset.faces || '').split(',').filter(Boolean)
        if (!faces.length || svg.dataset.preview === 'true') return
        if (!svg.dataset.nextFace) svg.dataset.nextFace = ms + FACE_INTERVAL
        if (ms >= Number(svg.dataset.nextFace)) {
          applyFace(svg, nextSelectedFace(faces, svg.dataset.face))
          svg.dataset.nextFace = ms + FACE_INTERVAL
        }
      })
  }
  setTimeout(idle, 1000)
}
if (typeof document !== 'undefined') setTimeout(idle, 1000)

function grime(level) {
  const patches = [
    [-51, -3, 0.94],
    [46, 14, 0.77],
    [9, -31, 1.08],
    [-35, 24, 0.75],
    [52, -9, 0.62],
    [-15, -28, 0.56],
  ]
  return (
    '<g class="grime" stroke="none">' +
    patches
      .slice(0, level * 2)
      .map(
        ([x, y, size], i) => `<g transform="translate(${x} ${y}) rotate(${i * 57}) scale(${size})">
 <path d="M-10 0Q-11-6-6-5Q-3-11 2-6Q11-8 9-2Q15 6 6 6Q3 10-2 6Q-10 8-10 0Z" fill="#9d653b" opacity=".77"/>
 <path d="M-8-2Q-6-5-2-3T4-5" fill="none" stroke="#e3ac6e" stroke-width="2"/>
 <g fill="#97532b"><circle cx="9" cy="-9" r="2.4"/><circle cx="1" cy="11" r="1.9"/><circle cx="-12" cy="6" r="1.4"/></g></g>`,
      )
      .join('') +
    '</g>'
  )
}

// A user-requested replay runs only once when system motion is reduced.
function playOnce(svg, preview) {
  const play = (selector, frames, ms) =>
    svg.querySelector(selector)?.animate(frames, { duration: ms, easing: 'ease-in-out' })
  if (preview === 'flag') {
    play(
      '.wave',
      [0, -5, 4, -4, 3, 0].map((x) => ({ transform: 'skewY(' + x + 'deg)' })),
      2700,
    )
  } else {
    play(
      '.cuddle',
      [{ opacity: 1 }, { opacity: 0, offset: 0.24 }, { opacity: 0, offset: 0.83 }, { opacity: 1 }],
      5400,
    )
    play(
      '.puppy',
      [
        { opacity: 0 },
        { opacity: 1, transform: 'translateX(10px)', offset: 0.24 },
        { opacity: 1, transform: 'translateX(-158px)' },
        { opacity: 1, transform: 'translateX(10px)', offset: 0.83 },
        { opacity: 0 },
      ],
      5400,
    )
    play(
      '.nuzzle',
      [{ transform: 'rotate(0)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(0)' }],
      1200,
    )
  }
}
