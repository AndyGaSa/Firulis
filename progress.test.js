const test=require('node:test')
const assert=require('node:assert/strict')
const {levelProgress,wallet}=require('./public/game')
const {hairSeries,hairChart}=require('./public/goals')
test('Early level costs are 2, 4, 6, 6, 8 and then 10',()=>{
 const starts=[0,2,6,12,18,26,36,46,56]
 for(let i=0;i<starts.length;i++){
  const p=levelProgress(starts[i])
  assert.equal(p.level,i+1)
  assert.equal(p.progress,0)
  assert.equal(p.needed,[2,4,6,6,8][i]||10)
  assert.equal(p.remaining,p.needed)
  const next=levelProgress(starts[i]+p.needed-1)
  assert.equal(next.level,i+1)
  assert.equal(next.remaining,1)
  assert.equal(levelProgress(starts[i]+p.needed).level,i+2)
 }
})
test('Legacy maximum and gifts are retained while newly reached levels reward once',()=>{
 const s={days:{},meds:[],steps:null}
 const prior={peak:5,coins:31,owned:['marlon','flag'],wear:{Amigos:'marlon'},freeBackground:null}
 assert.deepEqual(wallet(s,prior),prior)
 const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'})
 s.days[date]={sport:true}
 const newcomer=wallet(s)
 assert.equal(newcomer.peak,2)
 assert.equal(newcomer.coins,21)
 assert.deepEqual(wallet(s,newcomer),newcomer)
})
test('Hair history uses real measurements in chronological order and preserves gaps',()=>{
 const history={'2026-12':{cm:21.5},'2026-09':{cm:18.2},'2026-10':{photo:true,cm:null},'2026-13':{cm:19},'2026-11':{cm:20.3}}
 const series=hairSeries(history)
 assert.deepEqual(series.map(x=>[x.month,x.cm]),[['2026-09',18.2],['2026-11',20.3],['2026-12',21.5]])
 assert.equal(series[1].index-series[0].index,2)
 const plot=hairChart(history)
 assert.equal((plot.match(/class="hairPoint"/g)||[]).length,3)
 assert.match(plot,/21,5/)
 assert.match(plot,/18,2/)
 assert.match(plot,/diciembre de 2026/)
 assert.equal(hairChart({'2026-12':{cm:null,photo:true}}),'')
 assert.equal((hairChart({'2026-12':{cm:0}}).match(/class="hairPoint"/g)||[]).length,1)
})

test('Daily horoscope is stable for the same date, changes the next day and respects sign/off',()=>{
 const {dailyHoroscope,zodiacSigns}=require('./public/horoscope')
 const first=dailyHoroscope('2026-12-27')
 assert.equal(first.name,'Tauro')
 assert.deepEqual(dailyHoroscope('2026-12-27','tauro'),first)
 assert.notEqual(dailyHoroscope('2026-12-28','tauro').title,first.title)
 assert.equal(dailyHoroscope('2026-12-27','off'),null)
 for(const [id,name,symbol] of zodiacSigns){
  const value=dailyHoroscope('2026-12-27',id)
  assert.equal(value.name,name);assert.equal(value.symbol,symbol)
  assert.ok(value.title.length<40)
 }
})
