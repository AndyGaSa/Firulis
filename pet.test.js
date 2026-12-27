const test=require('node:test')
const assert=require('node:assert/strict')
const {mimoPose,contourPath,mixMimoPose,easeMimo}=require('./public/pet')
const expressions=['calm','wink','giggle','look','lookLeft','surprise','sleepy','shy','stretch','kiss','play','sniff','sigh','delight']
const accessories=['','love','happy','sleepy','wink','curious','shy']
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
