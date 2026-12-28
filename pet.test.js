const test = require('node:test')
const assert = require('node:assert/strict')
const {
  mimoPose,
  contourPath,
  mixMimoPose,
  easeMimo,
  lemon,
  faceEmote,
  nextSelectedFace,
  FACE_INTERVAL,
  companionBackground,
} = require('./public/pet')
const expressions = [
  'calm',
  'wink',
  'giggle',
  'look',
  'lookLeft',
  'surprise',
  'sleepy',
  'shy',
  'stretch',
  'kiss',
  'play',
  'sniff',
  'sigh',
  'delight',
  'proud',
  'cheeky',
  'zen',
  'cared',
  'asleep',
]
const accessories = ['', 'love', 'happy', 'sleepy', 'wink', 'curious', 'shy', 'proud', 'cheeky', 'zen']
test('Every facial pose has compatible finite cubic contours and closed paths', () => {
  for (const face of accessories)
    for (const e of expressions) {
      const pose = mimoPose(e, face)
      assert.equal(pose.length, 84)
      assert.ok(pose.every(Number.isFinite))
      for (let i = 0; i < 78; i += 26) {
        const path = contourPath(pose.slice(i, i + 26))
        assert.equal((path.match(/C/g) || []).length, 4)
        assert.ok(path.startsWith('M') && path.endsWith('Z'))
      }
    }
})
test('Morphs interpolate eye position, shape, color and mouth continuously', () => {
  const from = mimoPose('calm'),
    to = mimoPose('look')
  const midpoint = mixMimoPose(from, to, easeMimo(0.5))
  assert.deepEqual(mixMimoPose(from, to, 0), from)
  assert.deepEqual(mixMimoPose(from, to, 1), to)
  assert.equal(midpoint[0], from[0] + 4)
  assert.equal(midpoint[26], from[26] + 4)
  const wink = mimoPose('wink')
  assert.notDeepEqual(wink.slice(26, 52), from.slice(26, 52))
  assert.deepEqual(wink.slice(52, 78), from.slice(52, 78))
  const love = mimoPose('calm', 'love')
  assert.notDeepEqual(love.slice(78), from.slice(78))
  const kiss = mimoPose('kiss')
  assert.notDeepEqual(kiss.slice(52, 78), from.slice(52, 78))
})
test('An interrupted transition can start from the exact current shape', () => {
  const start = mimoPose('calm'),
    first = mimoPose('look'),
    second = mimoPose('giggle')
  const moving = mixMimoPose(start, first, easeMimo(0.37))
  assert.deepEqual(mixMimoPose(moving, second, 0), moving)
  assert.notDeepEqual(mixMimoPose(moving, second, 0.01), start)
  const near = mixMimoPose(moving, second, 0.99)
  assert.ok(near.every((v, i) => Math.abs(v - second[i]) <= Math.abs(moving[i] - second[i]) + 0.0001))
})

test('Travel backgrounds preserve the original atlas and select the new postcards independently', () => {
  for (const [keys, asset, w, h] of [
    [['alcala', 'bcn', 'rio', 'tigre'], 'paisajes.webp', 768, 512],
    [['mongolia', 'kyoto', 'patagonia', 'cappadocia'], 'paisajes-viaje.webp', 600, 400],
    [['sakura', 'paris', 'alps', 'lavender'], 'paisajes-cozy.webp', 768, 512],
  ]) {
    keys.forEach((key, i) => {
      const scene = lemon({ peak: 6, wear: { Fondos: key } })
      assert.ok(scene.includes('href="/' + asset + '"'))
      assert.ok(
        scene.includes(
          'viewBox="' + [(i % 2) * w + 2, Math.floor(i / 2) * h + 2, w - 4, h - 4].join(' ') + '"',
        ),
      )
    })
  }
})
test('New accessories and emotions render across all growth stages', () => {
  const { items } = require('./public/game')
  for (const peak of [1, 3, 6])
    for (const key of [
      'berry',
      'honey',
      'amber',
      'collar',
      'scarf',
      'petal',
      'mushroom',
      'rainhat',
      'leafbow',
      'bandana',
      'brooch',
      'proud',
      'cheeky',
      'zen',
    ]) {
      const scene = lemon({ peak, owned: [key], wear: { [items[key][0]]: key } }, 'calm', 0, {
        startFace: key,
      })
      assert.ok(scene.startsWith('<svg'))
      assert.notEqual(scene.replace(/mimo\d+/g, 'mimo'), lemon({ peak }).replace(/mimo\d+/g, 'mimo'), key)
      assert.ok(!scene.includes('undefined'))
    }
  for (const face of ['proud', 'cheeky', 'zen'])
    assert.match(
      lemon({ owned: [face], wear: { Emociones: face } }, 'calm', 0, { startFace: face }),
      new RegExp('data-resting="' + face + '"'),
    )
})

test('Natural mood is separate from cosmetics; only explicit previews can show an unowned face', () => {
  assert.match(lemon({ wear: { Emociones: 'love' } }), /data-face="" data-faces=""/)
  assert.match(lemon({}, 'calm', 0, { previewFace: 'love' }), /data-face="love"/)
  assert.match(lemon({}, 'cheer'), /data-emote="cared"/)
  assert.match(lemon({}, 'sleep'), /data-emote="asleep"/)
  assert.match(lemon({}, 'low', 3), /data-emote="sigh"/)
  for (const state of ['calm', 'cheer', 'sleep', 'low', 'sad']) {
    const scene = lemon({ owned: ['love'], wear: { Emociones: 'love' } }, state, 0, { startFace: 'love' })
    assert.match(scene, /data-face="love"/)
    assert.match(scene, /data-emote="calm"/)
    assert.ok(scene.includes('data-mood="' + state + '"'))
  }
  assert.notDeepEqual(mimoPose(faceEmote('', 'cheer')), mimoPose(faceEmote('happy', 'cheer'), 'happy'))
  assert.notDeepEqual(mimoPose(faceEmote('', 'sleep')), mimoPose(faceEmote('sleepy', 'sleep'), 'sleepy'))
})
test('Rotation alternates the natural state with only owned selected faces every 12 seconds', () => {
  assert.equal(FACE_INTERVAL, 12000)
  assert.equal(nextSelectedFace([], 'love'), '')
  assert.equal(nextSelectedFace(['love'], 'love'), '')
  assert.equal(nextSelectedFace(['love'], ''), 'love')
  assert.equal(nextSelectedFace(['love', 'zen'], 'love'), 'zen')
  assert.equal(nextSelectedFace(['love', 'zen'], 'zen'), '')
  assert.equal(nextSelectedFace(['love', 'zen'], ''), 'love')
  const scene = lemon({
    owned: ['love', 'zen', 'happy'],
    faces: ['love', 'zen', 'wink', 'love'],
    wear: { Emociones: 'love' },
  })
  assert.match(scene, /data-faces="love,zen"/)
  assert.match(scene, /data-face=""/)
  assert.match(lemon({ owned: ['love'], wear: { Emociones: 'love' } }, 'cheer'), /data-emote="cared"/)
  assert.match(
    lemon({ owned: ['love'], wear: { Emociones: 'love' } }, 'cheer', 0, { startFace: 'wink' }),
    /data-face=""/,
  )
  assert.match(
    lemon({ owned: ['love', 'zen'], faces: ['love', 'zen'] }, 'cheer', 0, { startFace: 'zen' }),
    /data-face="zen"/,
  )
})
test('Default scene follows the clock; purchased postcards and night remain unchanged', () => {
  const phases = [
    ['2026-12-27T05:00:00Z', 'morning'],
    ['2026-12-27T10:00:00Z', 'day'],
    ['2026-12-27T16:00:00Z', 'evening'],
    ['2026-12-27T19:00:00Z', 'night'],
    ['2026-06-27T04:00:00Z', 'morning'],
  ]
  for (const [stamp, phase] of phases) {
    const now = new Date(stamp)
    assert.equal(companionBackground({}, now), 'auto-' + phase)
    assert.match(lemon({}, 'calm', 0, { now }), new RegExp('data-background="auto-' + phase + '"'))
    assert.equal(companionBackground({ wear: { Fondos: 'mongolia' } }, now), 'mongolia')
    assert.equal(companionBackground({ wear: { Fondos: 'night' } }, now), 'night')
  }
})

const { score: motionAt } = require('./public/motion')

test('Natural performances have distinct beats without equipped faces', () => {
  const at = (mood, t, dirt = 0) => motionAt(t, { mood, dirt, baby: true })
  assert.ok(at('calm', 1.8).gazeX > 0 && at('calm', 4.4).gazeX < 0)
  assert.equal(at('calm', 2).butterfly, 1)
  assert.equal(at('calm', 2).lift, 0)
  assert.ok(at('sad', 2.2).sigh > 0.9)
  assert.ok(at('sad', 4).tear > 0.9)
  assert.ok(at('sad', 5).raiseL > 0.45)
  assert.ok(at('low', 4.15, 3).dust > 0.95)
  assert.equal(at('low', 4.15, 3).tear, 0)
  assert.ok(at('low', 16, 3).tear > 0.95)
  assert.ok(at('cheer', 0.96).lift > 11)
  assert.equal(at('cheer', 2.4).lift, 0)
  assert.equal(at('sleep', 2, 3).dust, 0)
  assert.equal(at('sleep', 2, 3).lift, 0)
  assert.notEqual(at('sleep', 2).stretch, at('sleep', 4).stretch)
})

test('All loops and rewards stay finite, return to rest and keep their feet above ground', () => {
  const acts = ['snuggle', 'hello', 'spin', 'giggle', 'level', 'skin', 'sport', 'clase', 'take', 'reward']
  for (const mood of ['calm', 'cheer', 'sad', 'low', 'sleep']) {
    for (let i = 0; i < 720; i++) {
      const t = i / 30,
        options = { mood, dirt: mood === 'low' ? 3 : 0, face: '', baby: true }
      const pose = motionAt(t, options)
      assert.ok(Object.values(pose).every(Number.isFinite))
      assert.ok(pose.lift >= 0 && pose.kickL >= 0 && pose.kickR >= 0)
      if (i % 30 === 0)
        for (const kind of acts) {
          const sample = (age) => motionAt(t, options, { kind, age, side: 1 })
          assert.ok(Object.values(sample(0.6)).every(Number.isFinite))
          assert.ok(sample(0.6).lift <= 22)
          assert.deepEqual(sample(1.95), pose)
        }
    }
  }
})

test('No ambient insect competes with Marlon, sleep or an equipped expression', () => {
  for (const option of [{ dog: true }, { face: 'love' }, { mood: 'sleep' }]) {
    assert.equal(motionAt(2, { mood: 'calm', ...option }).butterfly, 0)
  }
})

test('Trying a natural state in the shop bypasses equipped faces without changing them', () => {
  const pet = { owned: ['love', 'happy'], faces: ['love', 'happy'] }
  const preview = lemon(pet, 'sad', 0, { natural: true })
  assert.match(preview, /data-emote="sigh"/)
  assert.match(preview, /data-face="" data-faces="" data-preview="true"/)
  assert.match(lemon(pet, 'calm'), /data-faces="love,happy"/)
})

test('Shop previews shuffle without repeats across redraws and bag boundaries', () => {
  const { previewPicker } = require('./public/motion')
  for (const random of [() => 0, () => 0.999, () => 0.5]) {
    const pick = previewPicker(random)
    let last
    for (let i = 0; i < 10; i++) {
      const choices = Array.from({ length: 7 }, pick)
      assert.notEqual(last, choices[0])
      assert.equal(new Set(choices).size, 7)
      assert.ok(choices.includes('butterfly'))
      last = choices.at(-1)
    }
  }
})

test('Accessory scenes alternate owned postcards with all four defaults without equipping them', () => {
  const next = require('./public/pet').shopScenes()
  const pet = { owned: ['flag', 'rio', 'night'], wear: { Fondos: 'rio' } }
  assert.deepEqual(
    Array.from({ length: 8 }, () => next(pet)),
    ['auto-morning', 'rio', 'auto-day', 'night', 'auto-evening', 'rio', 'auto-night', 'night'],
  )
  assert.equal(pet.wear.Fondos, 'rio')
  assert.equal(next({ owned: [] }), 'auto-morning')
  for (const key of ['bow', 'scarf', 'bandana', 'brooch', 'collar']) {
    assert.match(
      lemon({ wear: { Cuello: key } }, 'calm', 0, { backdrop: 'auto-evening' }),
      /data-background="auto-evening".*class="neckwear"/s,
    )
  }
})
