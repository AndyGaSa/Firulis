const test=require('node:test')
const assert=require('node:assert/strict')
const {mimoPose,contourPath,mixMimoPose,easeMimo,lemon,faceEmote,nextSelectedFace,FACE_INTERVAL,companionBackground}=require('./public/pet')
const expressions=['calm','wink','giggle','look','lookLeft','surprise','sleepy','shy','stretch','kiss','play','sniff','sigh','delight','proud','cheeky','zen','cared','asleep']
const accessories=['','love','happy','sleepy','wink','curious','shy','proud','cheeky','zen']
test('Every facial pose has compatible finite cubic contours and closed paths',()=>{
 for(const face of accessories)for(const e of expressions){
  const pose=mimoPose(e,face)
  assert.equal(pose.length,84)
  assert.ok(pose.every(Number.isFinite))
  for(let i=0;i<78;i+=26){
   const path=contourPath(pose.slice(i,i+26))
   assert.equal((path.match(/C/g)||[]).length,4)
   assert.ok(path.startsWith('M')&&path.endsWith('Z'))
  }
 }
})
test('Morphs interpolate eye position, shape, color and mouth continuously',()=>{
 const from=mimoPose('calm'),to=mimoPose('look')
 const midpoint=mixMimoPose(from,to,easeMimo(.5))
 assert.deepEqual(mixMimoPose(from,to,0),from)
 assert.deepEqual(mixMimoPose(from,to,1),to)
 assert.equal(midpoint[0],from[0]+4)
 assert.equal(midpoint[26],from[26]+4)
 const wink=mimoPose('wink')
 assert.notDeepEqual(wink.slice(26,52),from.slice(26,52))
 assert.deepEqual(wink.slice(52,78),from.slice(52,78))
 const love=mimoPose('calm','love')
 assert.notDeepEqual(love.slice(78),from.slice(78))
 const kiss=mimoPose('kiss')
 assert.notDeepEqual(kiss.slice(52,78),from.slice(52,78))
})
test('An interrupted transition can start from the exact current shape',()=>{
 const start=mimoPose('calm'),first=mimoPose('look'),second=mimoPose('giggle')
 const moving=mixMimoPose(start,first,easeMimo(.37))
 assert.deepEqual(mixMimoPose(moving,second,0),moving)
 assert.notDeepEqual(mixMimoPose(moving,second,.01),start)
 const near=mixMimoPose(moving,second,.99)
 assert.ok(near.every((v,i)=>Math.abs(v-second[i])<=Math.abs(moving[i]-second[i])+.0001))
})

test('Travel backgrounds preserve the original atlas and select the new postcards independently',()=>{
 for(const [keys,asset,w,h] of [
  [['alcala','bcn','rio','tigre'],'paisajes.webp',768,512],
  [['mongolia','kyoto','patagonia','cappadocia'],'paisajes-viaje.webp',600,400]
 ]){
  keys.forEach((key,i)=>{
   const scene=lemon({peak:6,wear:{Fondos:key}})
   assert.ok(scene.includes('href="/'+asset+'"'))
   assert.ok(scene.includes('viewBox="'+[i%2*w+2,Math.floor(i/2)*h+2,w-4,h-4].join(' ')+'"'))
  })
 }
})
test('New accessories and emotions render across all growth stages',()=>{
 const {items}=require('./public/game')
 for(const peak of [1,3,6])for(const key of ['scarf','petal','mushroom','rainhat','leafbow','bandana','brooch','proud','cheeky','zen']){
  const scene=lemon({peak,owned:[key],wear:{[items[key][0]]:key}},'calm',0,{startFace:key})
  assert.ok(scene.startsWith('<svg'))
  assert.notEqual(scene.replace(/mimo\d+/g,'mimo'),lemon({peak}).replace(/mimo\d+/g,'mimo'),key)
  assert.ok(!scene.includes('undefined'))
 }
 for(const face of ['proud','cheeky','zen'])assert.match(lemon({owned:[face],wear:{Emociones:face}},'calm',0,{startFace:face}),new RegExp('data-resting="'+face+'"'))
})

test('Natural mood is separate from cosmetics; only explicit previews can show an unowned face',()=>{
 assert.match(lemon({wear:{Emociones:'love'}}),/data-face="" data-faces=""/)
 assert.match(lemon({},'calm',0,{previewFace:'love'}),/data-face="love"/)
 assert.match(lemon({},'cheer'),/data-emote="cared"/)
 assert.match(lemon({},'sleep'),/data-emote="asleep"/)
 assert.match(lemon({},'low',3),/data-emote="sigh"/)
 for(const state of ['calm','cheer','sleep','low','sad']){
  const scene=lemon({owned:['love'],wear:{Emociones:'love'}},state,0,{startFace:'love'})
  assert.match(scene,/data-face="love"/)
  assert.match(scene,/data-emote="calm"/)
  assert.ok(scene.includes('data-mood="'+state+'"'))
 }
 assert.notDeepEqual(mimoPose(faceEmote('','cheer')),mimoPose(faceEmote('happy','cheer'),'happy'))
 assert.notDeepEqual(mimoPose(faceEmote('','sleep')),mimoPose(faceEmote('sleepy','sleep'),'sleepy'))
})
test('Rotation alternates the natural state with only owned selected faces every 12 seconds',()=>{
 assert.equal(FACE_INTERVAL,12000)
 assert.equal(nextSelectedFace([],'love'),'')
 assert.equal(nextSelectedFace(['love'],'love'),'')
 assert.equal(nextSelectedFace(['love'],''),'love')
 assert.equal(nextSelectedFace(['love','zen'],'love'),'zen')
 assert.equal(nextSelectedFace(['love','zen'],'zen'),'')
 assert.equal(nextSelectedFace(['love','zen'],''),'love')
 const scene=lemon({owned:['love','zen','happy'],faces:['love','zen','wink','love'],wear:{Emociones:'love'}})
 assert.match(scene,/data-faces="love,zen"/)
 assert.match(scene,/data-face=""/)
 assert.match(lemon({owned:['love'],wear:{Emociones:'love'}},'cheer'),/data-emote="cared"/)
 assert.match(lemon({owned:['love'],wear:{Emociones:'love'}},'cheer',0,{startFace:'wink'}),/data-face=""/)
 assert.match(lemon({owned:['love','zen'],faces:['love','zen']},'cheer',0,{startFace:'zen'}),/data-face="zen"/)
})
test('Default scene follows the clock; purchased postcards and night remain unchanged',()=>{
 const phases=[
  ['2026-12-27T05:00:00Z','morning'],['2026-12-27T10:00:00Z','day'],
  ['2026-12-27T16:00:00Z','evening'],['2026-12-27T19:00:00Z','night'],
  ['2026-06-27T04:00:00Z','morning']
 ]
 for(const [stamp,phase] of phases){
  const now=new Date(stamp)
  assert.equal(companionBackground({},now),'auto-'+phase)
  assert.match(lemon({},'calm',0,{now}),new RegExp('data-background="auto-'+phase+'"'))
  assert.equal(companionBackground({wear:{Fondos:'mongolia'}},now),'mongolia')
  assert.equal(companionBackground({wear:{Fondos:'night'}},now),'night')
 }
})
