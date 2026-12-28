// Mimo's performance is sampled in seconds. All joints, facial accents and
// particles share a playhead, including after a dashboard refresh.
const MimoStudio = (() => {
  const { sin, cos, PI, max, min, abs } = Math
  const clamp = (x) => max(0, min(1, x))
  const ease = (x) => {
    x = clamp(x)
    return x * x * (3 - 2 * x)
  }
  const ramp = (t, a, b) => ease((t - a) / (b - a))
  const hold = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d))
  const beat = (t, a, b, c) => hold(t, a, b, b, c)
  const round = (x) => Math.round(x * 1000) / 1000
  const move = (x, y) => `translate(${round(x)} ${round(y)})`
  const turn = (a, x = 0, y = 0) => `rotate(${round(a)} ${x} ${y})`
  const scale = (x, y = x) => `scale(${round(x)} ${round(y)})`
  const attr = (el, name, value) => el.setAttribute(name, value)
  const transform = (el, value) => attr(el, 'transform', value)
  const fade = (el, x) => {
    el.style.opacity = round(clamp(x))
  }
  const rigs = new WeakMap()
  const motions = typeof window !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null
  const gestures = ['snuggle', 'hello', 'spin', 'giggle']
  const breathPeriod = { calm: 3.68, cheer: 2.86, sad: 4.7, low: 5.2, sleep: 5.8 }
  function jump(p, t, start, height, length = 0.63) {
    const u = clamp((t - start) / length),
      air = 4 * u * (1 - u),
      end = start + length
    const crouch = beat(t, start - 0.28, start - 0.08, start + 0.06)
    const land = beat(t, end - 0.045, end + 0.09, end + 0.36)
    p.lift += height * air
    p.stretch +=
      0.065 * beat(u, 0, 0.18, 0.77) -
      0.085 * crouch -
      0.115 * land +
      0.032 * beat(t, end + 0.2, end + 0.35, end + 0.58)
    p.leaf +=
      17 * crouch -
      22 * beat(u, 0.06, 0.36, 0.83) +
      23 * land -
      9 * beat(t, end + 0.19, end + 0.38, end + 0.68)
    p.open += air
    p.kickL += 6 * air
    p.kickR += 3 * air
  }
  // Eyes anticipate turns. The shoulder stays on the peel while the paw reaches.
  function curious(p, t) {
    const follow = hold(t, 0.8, 1.35, 5.25, 6.12)
    const sweep = 1 - 2 * ramp(t, 2.4, 4.05)
    const reach = hold(t, 1.53, 2.16, 2.57, 3.54)
    const look = hold(t, 8.05, 8.37, 9.23, 9.9)
    const wave = hold(t, 10.05, 10.57, 11.67, 12.28)
    const stretch = hold(t, 14.18, 14.96, 15.46, 16.14)
    p.butterfly = hold(t, 0.29, 1, 5.87, 6.55)
    p.gazeX += follow * sweep * 7 - look * 6
    p.gazeY -= follow * (5 + 2 * cos(t * 2.7)) - look * 2
    p.tilt += hold(t, 1, 1.8, 5.12, 6.33) * (1 - 2 * ramp(t, 2.8, 4.36)) * 6 - 4 * look - 6 * wave
    p.round = hold(t, 1.15, 1.48, 2.54, 2.96) + beat(t, 4.1, 4.46, 5.27)
    p.raiseR += reach * 1.03 + wave * (1.12 + 0.11 * sin(15 * t))
    p.kickL += wave * 4
    p.squeeze += hold(t, 10.46, 10.7, 11.47, 11.86) + stretch
    p.stretch += reach * 0.04 + stretch * 0.068 - beat(t, 13.7, 14.08, 14.6) * 0.05
    p.open += stretch * 0.93
    p.leaf += stretch * 12 + sin(11 * t) * beat(t, 5.2, 5.44, 6.03) * 13
    p.round += stretch
  }
  function droop(p, t, low) {
    const inhale = beat(t, 0.12, 1.27, 2.27)
    const exhale = hold(t, 1.15, 2.54, 3.58, 4.82)
    const wipe = hold(t, 4.1, 4.72, 5.67, 6.4)
    const peek = hold(t, 6.66, 7.27, 8.11, 9.13)
    const tremble = beat(t, 9.4, 9.72, 10.73)
    p.tilt += -4 - 4.8 * exhale + 7 * wipe + 6 * peek
    p.gazeY += 4 + 3.3 * exhale - 6 * peek - 3 * inhale
    p.gazeX -= 3 + 3 * exhale - 6 * peek
    p.stretch += -0.042 + 0.05 * inhale - 0.044 * exhale
    p.leaf += -29 - 14 * exhale + 9 * peek + 7 * inhale
    p.shut = max(p.shut, exhale * 0.85, hold(t, 4.48, 4.79, 5.48, 5.98))
    p.round = hold(t, 1.16, 1.69, 2.31, 2.86)
    p.sigh = hold(t, 1.66, 2.12, 2.32, 3.29)
    p.tear = hold(t, 2.99, 3.76, 4.61, 4.93)
    p.raiseL += wipe * (0.55 + 0.035 * cos(17 * t))
    p.x += sin(28 * t) * tremble * (low ? 1.7 : 0.9)
    p.lip = tremble * sin(30 * t)
    p.tuck += 0.27 + 0.54 * exhale + 0.5 * tremble
    p.brows = 0.87
  }
  function dusty(p, t) {
    const itch = hold(t, 0.35, 0.85, 1.96, 2.54)
    const tickle = beat(t, 2.35, 2.85, 3.2) + beat(t, 3.18, 3.58, 3.96)
    const sneeze = beat(t, 3.6, 4.04, 4.47)
    const shake = hold(t, 6.38, 6.73, 7.44, 8.01)
    p.raiseR += itch * (0.72 + 0.095 * sin(t * 16))
    p.tilt += itch * (-9 + 2 * sin(16 * t)) + tickle * 5 - 12 * sneeze + shake * 8 * sin(t * 21)
    p.stretch += tickle * 0.061 - 0.115 * sneeze
    p.leaf += tickle * 18 - 23 * sneeze + shake * 15 * cos(t * 21)
    p.gazeX += itch * 6 + shake * 2 * sin(21 * t)
    p.gazeY += -5 * tickle + sneeze * 7
    p.shut = max(p.shut, itch * 0.62, tickle * 0.6)
    p.squeeze = max(p.squeeze, hold(t, 3.69, 3.89, 4.17, 4.73), shake)
    p.round = tickle * 0.8 + sneeze
    p.open += 0.7 * sneeze + 0.5 * shake
    p.dust = hold(t, 3.82, 4.06, 4.38, 5.15)
    p.brows = 0.8 - 0.8 * p.squeeze
  }
  function joyful(p, t) {
    jump(p, t, 0.63, 13)
    jump(p, t, 1.62, 8, 0.45)
    p.tilt += beat(t, 0.46, 1.03, 1.43) * -8 + beat(t, 1.29, 1.85, 2.38) * 7
    const dance = hold(t, 3.18, 3.96, 6.49, 7.36),
      step = sin(5.2 * t) * dance
    const laugh = hold(t, 8.64, 9.19, 10.19, 10.76)
    p.tilt += step * 9
    p.kickL += max(0, step) * 8
    p.kickR += max(0, -step) * 8
    p.raiseL += max(0, -step) + laugh * 0.45
    p.raiseR += max(0, step) + laugh * 0.45
    p.squeeze += hold(t, 0.56, 0.81, 1.9, 2.4) + laugh
    p.sparkle = hold(t, 0.52, 0.79, 1.69, 2.49)
    p.stretch += 0.037 * abs(step) + 0.044 * laugh * sin(19 * t)
    p.gazeX += step * 4
  }
  function action(p, event) {
    const { age: t, kind, side } = event
    const go = hold(t, 0, 0.24, 0.94, 1.58)
    const relish = hold(t, 0.12, 0.33, 1.08, 1.56)
    const hop = kind === 'spin' || kind === 'reward' || kind === 'level'
    const run = kind === 'sport'
    p.gazeX = p.gazeX * (1 - go) + side * 4 * go
    p.gazeY *= 1 - go
    p.leaf += beat(t, 0.08, 0.23, 0.47) * 16 - 10 * beat(t, 0.3, 0.49, 0.79)
    p.squeeze = max(p.squeeze, relish)
    p.smile = relish
    p.tilt *= 1 - go
    p.brows *= 1 - go
    if (hop) {
      jump(p, t, 0.3, kind === 'level' ? 22 : 14, 0.78)
      p.tilt += beat(t, 0.2, 0.61, 1.25) * side * 13
    } else if (run) {
      const stride = sin(t * 16) * go
      p.tilt += 7 * stride
      p.lift += abs(stride) * 5
      p.kickL += max(0, stride) * 9
      p.kickR += max(0, -stride) * 9
      p.raiseL += max(0, -stride)
      p.raiseR += max(0, stride)
    } else if (kind === 'clase') {
      const sway = go * sin(t * 9)
      p.tilt += 13 * sway
      p.raiseL += go * 0.6 + sway * 0.53
      p.raiseR += go * 0.6 - sway * 0.53
      p.kickL += 6 * max(0, sway)
      p.kickR += 6 * max(0, -sway)
    } else if (kind === 'skin') {
      p.raiseL += go * (0.52 + 0.08 * sin(t * 22))
      p.raiseR += go * (0.52 - 0.08 * sin(t * 22))
      p.tilt += go * 4 * sin(11 * t)
    } else if (kind === 'take') {
      p.tuck += go * 1.35
      p.stretch += go * 0.04
      p.tilt += 5 * go
    } else if (kind === 'hello') {
      p.raiseR += go * (1.1 + 0.14 * sin(16 * t))
      p.kickL += go * 6
      p.tilt -= go * 9
    } else if (kind === 'giggle') {
      p.stretch += 0.069 * go * sin(22 * t)
      p.tilt += go * 6 * sin(t * 8)
      p.tuck += go
    } else {
      p.tilt += go * side * 7
      p.raiseL += go * 0.48
      p.raiseR += go * 0.48
      p.stretch -= 0.061 * beat(t, 0, 0.22, 0.59)
      p.stretch += 0.038 * beat(t, 0.22, 0.61, 1.45)
    }
    p.burst = hold(t, 0.15, 0.45, 1.04, 1.87)
  }
  function score(t, { mood, dirt, face, baby, dog, tryLook }, event = null) {
    const sleeping = mood === 'sleep' && !face,
      sad = mood === 'sad' || mood === 'low'
    const phase = ((t * 2 * PI) / (breathPeriod[mood] || 3.68)) * (baby ? 1.1 : 1)
    const pulse = sin(phase)
    const blink = (t + (baby ? 0.38 : 0)) % 13.8
    const blinkAt = (v) => hold(blink, v, v + 0.074, v + 0.113, v + 0.249)
    const p = {
      x: 0,
      lift: 0,
      tilt: sin(t * 1.48) * (baby ? 2.36 : 1.55),
      stretch: pulse * (sleeping ? 0.042 : 0.025),
      leaf: sin(phase - 0.85) * 5 + 3 * sin(3.3 * t),
      gazeX: 0,
      gazeY: 0,
      raiseR: 0,
      raiseL: 0,
      tuck: 0,
      open: 0,
      kickL: 0,
      kickR: 0,
      brows: 0,
      shut: 0,
      round: 0,
      squeeze: 0,
      smile: 0,
      lip: 0,
      tear: 0,
      sigh: 0,
      dust: 0,
      butterfly: 0,
      burst: 0,
      sparkle: 0,
    }
    if (!['zen', 'sleepy', 'happy', 'proud'].includes(face) && !sleeping)
      p.shut = max(blinkAt(1.86), blinkAt(5.81), blinkAt(6.16), blinkAt(10.91))
    if (sleeping) {
      p.tilt = -7 + 1.6 * pulse
      p.stretch -= 0.08
      p.leaf -= 17 + 4 * pulse
      p.gazeY = 4
      p.tuck = 0.75
    } else if (face) {
      const wiggle = hold(t % 6, 0.28, 0.96, 2.5, 3.4)
      if (['happy', 'cheeky'].includes(face)) {
        p.stretch += wiggle * 0.043 * sin(17 * t)
        p.tilt += wiggle * 6 * cos(t * 6)
      }
      if (face === 'shy' || face === 'love') p.raiseL = p.raiseR = wiggle * 0.48
      if (face === 'love') p.tilt += wiggle * 8
      if (face === 'wink' || face === 'cheeky') p.raiseR = wiggle * (1 + 0.12 * sin(16 * t))
      if (face === 'curious') p.gazeX += wiggle * 6 * cos(2 * t)
      if (face === 'proud') p.stretch += 0.06 * wiggle
      if (face === 'shy' || face === 'sleepy') p.tilt -= 9 * wiggle
      if (face === 'zen') p.lift = wiggle * 7
    } else if (dirt && t % 24 < 12) {
      p.tilt -= 4
      p.leaf -= 29
      p.gazeY = 4
      p.gazeX = -3
      p.stretch -= 0.042
      p.tuck = 0.27
      dusty(p, t % 12)
    } else if (sad) droop(p, t % 12, mood === 'low')
    else if (mood === 'cheer') joyful(p, t % 12)
    else if (!dog && !dirt && !tryLook) curious(p, t % 17)
    if (event) {
      // Fade the current story out for an interaction, then return to the
      // same instant in the ongoing loop. Never add two jumps together.
      const interrupt = hold(event.age, 0, 0.15, 1.14, 1.84)
      for (const joint of [
        'tilt',
        'stretch',
        'gazeX',
        'gazeY',
        'leaf',
        'lift',
        'open',
        'raiseR',
        'raiseL',
        'kickL',
        'kickR',
        'tuck',
        'tear',
        'sigh',
        'dust',
        'round',
        'squeeze',
        'shut',
        'sparkle',
        'butterfly',
      ]) {
        p[joint] *= 1 - interrupt
      }
      action(p, event)
    }
    return p
  }

  // One pool of accents per live scene. No timers or animated nodes in thumbnails.
  const glint =
    '<path d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9Z" fill="#fff3a7" stroke="#e69745" stroke-width="1.25"/>'
  const bubble =
    '<circle r="9" fill="#bcf1ff" fill-opacity=".72" stroke="#77b9cf" stroke-width="1.25"/><path d="M-5-3q1-3 5-3" stroke="#fff" fill="none" stroke-width="2.1" stroke-linecap="round"/>'
  const heart = `<path d="${typeof module !== 'undefined' ? require('./pet').heartPath : heartPath}" fill="#ff9d9d" stroke="#c96160" stroke-width="2.1"/><path d="M-10-5q1-3 4-3" stroke="#fff3dc" stroke-width="2.4" stroke-linecap="round" fill="none"/>`
  const puff =
    '<path d="M-8 5C-16 5-16-5-9-5C-8-12 2-13 4-7C14-9 16 3 8 4C7 9-6 10-8 5Z" fill="currentColor" stroke="#b48b69" stroke-width="1"/>'
  const flutter = `<g class="visitor" opacity="0" stroke="#99514c" stroke-width="1.35" fill="#fd9c90">
 ${[-1, 1].map((side) => `<g transform="scale(${side} 1)"><g class="wing"><path d="M0 1C2-14 16-14 11-4Q10-2 8-1C16 6 4 11 0 1Z"/><circle fill="#ffe1b9" stroke="none" cx="7" cy="-6" r="2.3"/></g></g>`).join('')}
 <path d="M0 3v-6m0 1-3-4m3 4 3-4" stroke-linecap="round"/></g>`
  function group(n, art) {
    return Array.from({ length: n }, () => '<g opacity="0">' + art + '</g>').join('')
  }
  function addArt(svg) {
    svg.querySelector('.face').insertAdjacentHTML(
      'beforeend',
      `
   <g class="tear" opacity="0"><path d="M0-7C-2-2-6 0-5 4C-4 9 5 9 5 3Q5 0 0-7Z" stroke="#729aad" stroke-width="1.3" fill="#9cdef5"/><circle cx="-2" cy="3" r="1.6" fill="white"/></g>
   <g class="dream" opacity="0">${bubble}</g>`,
    )
    svg
      .querySelector('.bob')
      .insertAdjacentHTML('beforeend', `<g class="breath" opacity="0" color="#fffbec">${puff}</g>`)
    svg
      .querySelector('.stageArt')
      .insertAdjacentHTML(
        'beforeend',
        `${flutter}<g class="accents">${group(9, glint)}</g><g class="dustCloud" color="#dcb283">${group(6, puff)}</g>`,
      )
    svg.querySelector('.mimoBackdrop').insertAdjacentHTML('afterend', '<g class="weather"></g>')
  }
  function atmosphere(r, t) {
    const bg = r.svg.dataset.background
    const petal = bg === 'sakura' || bg === 'kyoto'
    const snow = bg === 'alps' || bg === 'patagonia'
    const lights = bg === 'lavender' || bg.endsWith('night')
    if (r.weather !== bg) {
      r.weather = bg
      r.node('weather').innerHTML = petal
        ? group(10, '<path d="M0 0Q-7-7 2-7Q7-6 0 0" fill="#ffb5bb" stroke="#fff1df" stroke-width=".8"/>')
        : snow
          ? group(18, '<circle r="1.5" fill="#fff"/>')
          : lights
            ? group(12, '<circle r="4.3" fill="#ffdf84" opacity=".21"/><circle r="1.8" fill="#fff3ad"/>')
            : ''
    }
    Array.from(r.node('weather').children).forEach((el, i) => {
      const u = (t / (6 + (i % 5)) + i * 0.38197) % 1
      const x = ((i * 83 + 11) % 260) + sin(i + t * 1.72) * 9
      const y = lights ? ((i * 41 + 8) % 125) + 10 * sin(t * 0.67 + i) : u * 168
      transform(el, move(x, y) + turn(t * (38 + i * 3)) + scale(0.68 + (i % 4) * 0.15))
      fade(el, lights ? 0.55 + 0.45 * sin(i + t * 1.9) : hold(u, 0, 0.1, 0.76, 1))
    })
  }
  function particles(r, t, p, event) {
    const { node, svg } = r
    const u = r.tryLook ? t % 7 : t % 17
    const fly = node('visitor')
    fade(fly, p.butterfly)
    if (p.butterfly) {
      const x = 246 - 49 * ramp(u, 0.28, 1.79) - 134 * ramp(u, 2.38, 4.35) - 78 * ramp(u, 5.25, 6.68)
      const y = 47 + sin(u * 4) * 7 + 15 * cos(u * 3) - 16 * beat(u, 2.41, 3.39, 4.48)
      transform(fly, move(x, y) + turn(-13 + sin(5 * u) * 22))
      for (const wing of fly.querySelectorAll('.wing')) transform(wing, scale(0.66 + 0.34 * sin(t * 31), 1))
    }
    const dirty = +svg.dataset.dirt
    if (dirty) {
      const q = t % 12
      Array.from(node('dustCloud').children).forEach((el, i) => {
        const cloud = clamp((q - 3.85 - i * 0.036) / 1.1)
        const w = (t * 0.33 + i * 0.29) % 1
        const a = cloud > 0 && cloud < 1 ? cloud : w
        const b = 1 - (1 - a) ** 2,
          side = i % 2 ? 1 : -1
        const x = 130 + side * (p.dust ? 35 + 52 * b : 58 + 8 * cos(t * 3 + i))
        const y = p.dust ? 107 + (i - 3) * b * 17 : 144 - 80 * a
        const size = p.dust ? 0.19 + 0.66 * b : 0.16 + 0.12 * a
        fade(
          el,
          p.dust ? p.dust * hold(a, 0, 0.19, 0.63, 1) : i < dirty + 1 ? 0.63 * hold(w, 0, 0.22, 0.71, 1) : 0,
        )
        transform(el, move(x, y) + turn(i * 39 + 35 * a) + scale(size))
      })
    }
    const love = svg.dataset.face === 'love' || svg.dataset.face === 'shy'
    const type = r.cleaning ? 'skin' : event?.kind || (love ? 'snuggle' : 'stars')
    const art = ['snuggle', 'take', 'giggle'].includes(type) ? heart : type === 'skin' ? bubble : glint
    const power = r.cleaning
      ? hold(t - r.cleaning.start, 0, 0.37, 1.02, 1.67)
      : event
        ? p.burst
        : love
          ? hold(t % 6, 0.22, 0.69, 1.83, 2.82)
          : p.sparkle
    if (!power && !r.power) return
    r.power = power
    const time = r.cleaning ? t - r.cleaning.start : event ? event.age : love ? t % 6 : (t % 12) - 0.4
    Array.from(node('accents').children).forEach((el, i) => {
      if (r.art !== art) el.innerHTML = art
      const a = clamp((time - 0.12 - (i % 3) * 0.17) / 1.51)
      const side = i % 2 ? 1 : -1
      const x = 130 + side * (32 + (i % 3) * 18 + 27 * a + sin(i * 4 + a * 6) * 8)
      const y = 115 - ((i * 33) % 70) - a * 54 + 12 * cos(i + 4 * a)
      const size = (art === heart ? 0.47 : 1) * (0.68 + 0.32 * cos(i * 4)) * hold(a, 0, 0.25, 0.68, 1)
      transform(el, move(x, y) + turn(17 * sin(5 * a + i)) + scale(size))
      fade(el, i < (type === 'level' ? 9 : art === heart ? 4 : 6) ? power : 0)
    })
    r.art = art
  }
  // Cloth ripple propagates away from the pole. Both bands share the same curve.
  function flag(r, t) {
    const cloth = r.node('wave')
    if (!cloth) return
    const a = t * (r.demo === 'flag' ? 5.4 : 3.3)
    const width = 45 + 2 * sin(a - 1)
    const b = round(-8 * cos(a)),
      c = round(11 * sin(a - 0.8)),
      d = round(4 * sin(a - 2.8))
    const band = (y, h) =>
      `M1 ${y}C16 ${y + b} 31 ${y + c} ${round(width)} ${y + d}v${h}C31 ${y + h + c} 16 ${y + h + b} 1 ${y + h}Z`
    attr(cloth.children[0], 'd', band(-69, 30))
    attr(cloth.children[1], 'd', band(-59, 10))
    attr(cloth.children[3], 'd', band(-69, 30))
    transform(cloth.children[2], move((width - 45) / 2, (3 * b + 3 * c + d) / 8))
  }
  // A trot, pause, turn behind Mimo, then a short cuddle in his lap. The
  // background and foreground drawings meet at his right shoulder.
  function marlon(r, t, p) {
    const { node, svg } = r
    const u = (t * (r.demo === 'marlon' ? 1.72 : 1)) % 19
    const lap = 1 - hold(u, 2.74, 3.16, 18.55, 18.99)
    const travel = hold(u, 5, 8.43, 11.28, 15.75)
    const walk = hold(u, 4.92, 5.62, 7.99, 8.71) + hold(u, 11.29, 11.81, 15.16, 15.91)
    const direction = 1 - 2 * hold(u, 10.36, 10.62, 16, 16.29)
    const edge = node('wave') ? 64 : 44
    const x = 216 - (216 - edge) * travel - 24 * (1 - hold(u, 2.74, 3.92, 17.33, 19))
    const foot = sin(t * 16) * walk
    fade(node('puppy'), 1 - lap)
    transform(node('puppy'), move(x - 207, -abs(foot) * 2))
    transform(node('dogTurn'), scale(direction, 1))
    transform(node('tail'), turn(-13 + sin(t * 16) * 24, 14, 6))
    transform(node('dogHead'), turn(-10 + walk * 14 + cos(t * 3) * 6, -4, 1))
    transform(
      node('dogEyes'),
      move(0, -13) + scale(1, 1 - 0.93 * beat(t % 4.6, 1.1, 1.19, 1.34)) + move(0, 13),
    )
    transform(node('floppy'), turn(5 * foot, -9, -18))
    transform(node('haunch'), turn((1 - walk) * 13, -4, 12))
    r.paws.forEach((el, i) =>
      transform(
        el,
        move([-10, -2, 10, 17][i] + 2 * foot * (i % 2 ? 1 : -1), 9 - 4 * max(0, foot * (i % 2 ? 1 : -1))),
      ),
    )
    fade(node('freePaw'), 1 - lap)
    fade(node('cuddle'), lap)
    transform(node('cuddle'), move(8 + 19 * (1 - lap), 1 - 3 * (1 - lap)) + scale(0.95))
    transform(node('nuzzle'), turn(-9 + 8 * sin(t * 4), -6, 1))
    transform(node('wagTip'), turn(19 * sin(t * 8), 17, 18))
    transform(node('hugPaw'), turn(7 * sin(t * 5), 60, 27))
    transform(node('hugHeart'), move(0, -5 * sin(t * 3)) + scale(0.65 + 0.09 * sin(t * 6)))
    if (svg.dataset.mood === 'sleep' || svg.dataset.face) return
    const love = hold(u, 0.29, 0.88, 2.25, 2.82)
    p.gazeX += 5 * (1 - 2 * travel) - lap * 5
    p.gazeY -= lap * 1.1
    p.tilt += 4 * lap - 4 * travel
    p.shut = max(p.shut, love)
    p.smile = max(p.smile, love)
  }

  const accents = {}
  function expression(name) {
    return (accents[name] ??= mimoPose(name))
  }
  function face(r, t, p) {
    const { node, svg } = r
    const { mood, face } = svg.dataset
    const doze = mood === 'sleep' && !face
    const v = t % 12
    const nod = doze ? sin(t * 1.1) : 0
    transform(node('watch'), move(p.gazeX, p.gazeY) + turn(-p.tilt * 0.27))
    // Only transient muscle accents are layered over the saved face morph.
    const base = currentMimoPose(svg)
    let pose = base
    if (!face && (p.squeeze || p.round || p.shut || p.smile)) {
      pose = base.slice()
      const blend = (name, start, end, amount) => {
        if (!amount) return
        const target = expression(name)
        for (let i = start; i < end; i++) pose[i] += (target[i] - pose[i]) * clamp(amount)
      }
      blend('asleep', 0, 52, p.shut)
      blend('proud', 0, 52, p.squeeze)
      blend('sniff', 52, 78, p.round)
      blend('cared', 52, 78, p.smile)
    }
    if (pose !== base || r.accent) paintMimoPose(svg, pose)
    r.accent = pose !== base
    const blink = face ? 1 - 0.89 * p.shut : 1
    transform(node('mimo-eyes'), move(0, -3) + scale(1, blink) + move(0, 3))
    const brow = face ? (face === 'curious' ? 0.66 : face === 'proud' ? 0.45 : 0) : p.brows
    fade(node('mimo-brows'), brow)
    transform(node('mimo-brows'), move(0, -p.round * 4 + sin(t * 2)))
    const light = node('eyeLights')
    const closed = ['sleepy', 'zen', 'happy', 'proud'].includes(face) || doze
    fade(light, closed ? 0 : 0.93 * (1 - max(p.squeeze, p.shut)))
    for (let i = 0; i < 2; i++) {
      const j = i * 26
      const x = pose[j],
        y = pose[j + 1]
      transform(light.children[i], move(x - 1.23, y + 2.6))
      if (i === 1) fade(light.children[i], ['cheeky', 'wink'].includes(face) ? 0 : 1)
    }
    transform(node('mimo-mouth'), move(p.lip, nod * 0.7) + scale(1 + p.lip * 0.12, 1 + nod * 0.11))
    fade(node('tear'), p.tear)
    if (p.tear) transform(node('tear'), move(-24, 4 + 10 * ramp(v, 3.54, 4.69)) + scale(p.tear * 0.9))
    fade(node('breath'), p.sigh * 0.92)
    if (p.sigh) {
      const f = clamp((v - 1.66) / 1.63)
      transform(node('breath'), move(-16 - 58 * f, 13 + 13 * sin(PI * f)) + scale(0.3 + f * 0.7))
    }
    fade(node('dream'), doze ? 0.85 * (1 - p.smile) : 0)
    if (doze) transform(node('dream'), move(8 + nod * 3, 2 - nod * 2) + scale(0.85 + 0.33 * nod))
    if (doze) {
      const z = (t % 3.1) / 3.1
      transform(node('sleepMark'), move(-4 + z * 13, 5 - 16 * z) + scale(0.95 + 0.09 * z))
      fade(node('sleepMark'), (1 - p.smile) * hold(z, 0, 0.24, 0.68, 1))
    } else fade(node('sleepMark'), 0)
  }
  // Keep the shuffle bag across shop re-renders. A bag boundary must
  // never repeat the last performance, even when rapidly changing outfits.
  function previewPicker(random = Math.random) {
    let bag = [],
      last
    return () => {
      if (!bag.length) bag = ['hello', 'clase', 'spin', 'snuggle', 'giggle', 'sport', 'butterfly']
      const choices = bag.filter((kind) => kind !== last)
      last = choices[Math.floor(random() * choices.length)]
      bag.splice(bag.indexOf(last), 1)
      return last
    }
  }
  const pickPreview = previewPicker()
  function frame(r, t, event) {
    const { svg, node } = r
    const { mood, dirt, face: cosmetic, stage } = svg.dataset
    const dog = !!node('puppy')
    let previewTime
    if (r.tryLook) {
      const slot = Math.floor(t / 7)
      if (slot !== r.slot) {
        r.slot = slot
        r.kind = pickPreview()
      }
      const age = t % 7
      if (mood === 'calm' && !cosmetic && !event) {
        if (r.kind === 'butterfly') previewTime = dog ? 13.5 + age : age
        else if (age < 1.91) event = { kind: r.kind, age, side: slot % 2 ? -1 : 1 }
      }
    }
    const p = score(
      t,
      { mood, dirt: +dirt, face: cosmetic, baby: stage === 'Bebé', dog, tryLook: r.tryLook },
      event,
    )
    if (previewTime !== undefined) curious(p, previewTime)
    if (node('puppy')) marlon(r, t, p)
    if (node('wave')) {
      flag(r, t)
      if (r.demo === 'flag') {
        const wave = hold(t % 5, 0.08, 0.56, 2, 2.52)
        p.gazeX -= wave * 6
        p.raiseL += wave * (1.09 + 0.13 * sin(t * 16))
        p.tilt += wave * 6
        p.butterfly = 0
      }
    }
    if (r.cleaning) {
      const age = t - r.cleaning.start
      for (const [i, spot] of Array.from(r.cleaning.spots.children).entries()) {
        fade(spot, 1 - ramp(age, 0.18 + i * 0.105, 0.61 + i * 0.105))
      }
      if (age > 1.69) {
        r.cleaning.spots.remove()
        r.cleaning = null
      }
    }
    // Body poses follow the same half-second crossfade as the face contours.
    const key = mood + '|' + cosmetic
    if (r.last && r.key !== key) r.blend = { from: r.last, start: t }
    r.key = key
    if (r.blend) {
      const u = ramp(t - r.blend.start, 0, 0.54)
      for (const k in p) p[k] = r.blend.from[k] * (1 - u) + p[k] * u
      if (u === 1) r.blend = null
    }
    r.last = { ...p }
    if (r.attention && mood !== 'sleep') {
      const { x, y, start } = r.attention
      const follow = hold(t - start, 0, 0.15, 0.41, 1.1)
      p.gazeX += (x * 8 - p.gazeX) * follow
      p.gazeY += (y * 6 - p.gazeY) * follow
      p.tilt += 3 * x * follow
      if (t - start >= 1.1) r.attention = null
    }
    // Leave room for the tip of an adult sprout on high jumps.
    const jump = max(0, p.lift) * (stage === 'Adulto' ? 0.79 : 1)
    const lean = p.tilt
    transform(node('reaction'), move(p.x, -jump))
    transform(
      node('bob'),
      move(0, 41) + turn(lean * 0.74) + scale(1 - 0.55 * p.stretch, 1 + p.stretch) + move(0, -41),
    )
    transform(node('ground'), move(130, 155) + scale(1 - jump * 0.014, 1 - jump * 0.018) + move(-130, -155))
    fade(node('ground'), 0.25 - jump * 0.006)
    if (!r.started) {
      transform(node('stem'), turn(0))
      r.started = true
    }
    transform(node('sprout'), turn(p.leaf - lean * 0.53))
    transform(node('bladeL'), turn(4 * sin(t * 3.1) - p.open * 9))
    transform(node('bladeR'), turn(5 * sin(t * 3.1 - 0.81) + p.open * 12))
    for (const [i, hand, raise, kick] of [
      [0, 'handLeft', p.raiseL, p.kickL],
      [1, 'handRight', p.raiseR, p.kickR],
    ]) {
      const f = clamp(max(raise, p.open))
      const reach = max(raise, p.open)
      const wiggle = sin(2.24 * t + i * 0.78)
      const rotate = reach * 100 + wiggle * 3 - 5 * p.tuck
      const pose =
        move(
          19 * f * f - (node('neckwear') ? 14 * f : 0) - 2 * p.tuck,
          -14 * f + wiggle * 1.2 - p.tuck * 3 - 6 * f * f * f,
        ) + turn(rotate)
      const paw = node(hand)
      transform(paw, pose)
      if (paw) transform(node(hand + 'Mask'), paw.parentNode.getAttribute('transform') + pose)
      transform(r.toes[i], move(0, -kick) + turn((i ? 1 : -1) * (3 + kick * 2.7 + wiggle * 3)))
    }
    if (node('flower')) transform(node('flower'), turn(sin(3 * t) * 13 - p.tilt))
    if (node('scarfTail')) transform(node('scarfTail'), turn(6 * sin(3.2 * t) + p.open * 11, 14, 25))
    if (node('bee'))
      transform(node('bee'), move(1.7 * cos(3 * t), -5 + 4 * sin(3 * t)) + turn(8 * sin(t * 4)))
    if (node('bowTie')) transform(node('bowTie'), turn(-p.tilt + 3 * sin(t * 4)))
    face(r, t, p)
    particles(r, t, p, event)
    atmosphere(r, t)
  }
  function create(svg) {
    addArt(svg)
    const cache = new Map()
    const node = (key) => {
      if (!cache.has(key)) cache.set(key, svg.querySelector('.' + key))
      return cache.get(key)
    }
    return {
      svg,
      node,
      toes: svg.querySelectorAll('.toe'),
      paws: svg.querySelectorAll('.puppy .paw'),
      tryLook: !!svg.closest('.tryLook'),
      demo: svg.closest('.marlonDemo') ? 'marlon' : svg.closest('.flagDemo') ? 'flag' : '',
      time: 0,
      count: 0,
      previous: null,
      event: null,
    }
  }
  // No work on hidden documents, below the fold, or underneath an open sheet.
  const active = new Set()
  let pending = 0
  function tick(now) {
    pending = 0
    const dialog = document.querySelector('dialog[open]')
    for (const r of active) {
      if (!r.svg.isConnected || r.svg.closest('dialog:not([open])')) {
        unmount(r)
        continue
      }
      if (document.hidden || motions.matches || !r.visible || (dialog && !dialog.contains(r.svg))) {
        r.previous = null
        continue
      }
      const dt = r.previous === null ? 0 : now - r.previous
      if (!dt || dt >= 1000 / 40) {
        r.time += min(0.085, dt / 1000)
        r.previous = now
        const event = r.event && { ...r.event, age: r.time - r.event.start }
        if (event?.age > 1.91) r.event = null
        frame(r, r.time, event)
      }
      start()
    }
  }
  function start() {
    if (!pending && !motions.matches && !document.hidden) pending = requestAnimationFrame(tick)
  }
  function unmount(r) {
    observer?.unobserve(r.svg)
    resize?.unobserve(r.svg)
    active.delete(r)
    rigs.delete(r.svg)
  }
  const observer =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries) => {
          for (const entry of entries) {
            const r = rigs.get(entry.target)
            if (r) r.visible = entry.isIntersecting
          }
          start()
        })
      : null
  // Fill the mobile card edge to edge, but keep the actors in a safe area.
  const resize =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver((entries) => {
          for (const {
            target: svg,
            contentRect: { width: w, height: h },
          } of entries) {
            if (!w || !h) {
              if (!svg.isConnected) resize.unobserve(svg)
              continue
            }
            const safe = svg.querySelector('.puppy,.wave') ? 249 : 203
            const zoom = min(1, (176 * w) / h / safe, (260 * h) / w / 165)
            transform(svg.querySelector('.stageArt'), move(130, 88) + scale(zoom) + move(-130, -88))
          }
        })
  function mount(svg, previous) {
    if (!svg || rigs.has(svg)) return
    if (svg.closest('.portrait,.welcome') && resize) {
      svg.setAttribute('preserveAspectRatio', 'xMidYMid slice')
      resize.observe(svg)
    }
    const old = rigs.get(previous)
    for (const r of active) if (!r.svg.isConnected) unmount(r)
    if (motions.matches) return
    const artwork = svg.innerHTML
    const r = create(svg)
    r.artwork = artwork
    if (old && svg.closest('.portrait') && previous.dataset.mood === svg.dataset.mood) {
      r.time = old.time
      r.count = old.count
      r.event = old.event
    }
    // Cosmetics never clean the pet. Only animate an actual drop in dirt
    // on the dashboard, after the new state has already been accepted.
    if (old && svg.closest('.portrait') && +previous.dataset.dirt > 0 && +svg.dataset.dirt === 0) {
      const spots = old.node('grime').cloneNode(true)
      r.node('watch').before(spots)
      r.cleaning = { spots, start: r.time }
    }
    r.visible = !observer
    active.add(r)
    rigs.set(svg, r)
    observer?.observe(svg)
    frame(r, r.time, null)
    start()
  }
  function play(svg, reason) {
    if (motions.matches) return
    mount(svg)
    const r = rigs.get(svg)
    if (!r || (r.event && r.time - r.event.start < 0.29 && reason === 'touch')) return
    const kind = reason === 'touch' ? gestures[r.count++ % gestures.length] : reason
    const side = r.attention && r.time - r.attention.start < 0.7 ? Math.sign(r.attention.x) : 0
    r.event = { kind, start: r.time, side: side || (r.count % 2 ? 1 : -1) }
    start()
  }
  if (motions) {
    // Use the live SVG matrix so even a cropped mobile card tracks a touch
    // correctly. Native scrolling, taps and keyboard activation stay independent.
    const notice = (e) => {
      const target = e.target.closest?.('.portrait,.welcome')
      if (!target || motions.matches) return
      const svg = target.querySelector('.lemon'),
        r = rigs.get(svg)
      if (!r || !r.visible || (e.type === 'pointermove' && r.attention && r.time - r.attention.start < 0.19))
        return
      const matrix = r.node('stageArt').getScreenCTM()
      if (!matrix) return
      const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      r.attention = {
        x: clamp((point.x - 50) / 160) * 2 - 1,
        y: clamp((point.y - 35) / 140) * 2 - 1,
        start: r.time,
      }
    }
    document.addEventListener('pointerdown', notice, { passive: true })
    document.addEventListener('pointermove', notice, { passive: true })
    document.addEventListener('visibilitychange', () => {
      for (const r of active) r.previous = null
      start()
    })
    document.addEventListener('close', start, true)
    motions.addEventListener('change', () => {
      for (const r of active) {
        r.svg.innerHTML = r.artwork
        r.svg.querySelector('.mimoBackdrop').innerHTML = backdrop(r.svg.dataset.background)
        paintMimoPose(r.svg, currentMimoPose(r.svg))
        unmount(r)
      }
      document.querySelectorAll('.portrait .lemon,.welcome .lemon,.scene .lemon').forEach((svg) => mount(svg))
    })
  }
  return { mount, play, score, frame, create, previewPicker }
})()
const mountMimo = MimoStudio.mount,
  playMimo = MimoStudio.play
if (typeof module !== 'undefined') module.exports = MimoStudio
