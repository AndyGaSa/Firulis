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

test('Daily horoscope uses current API headlines and respects sign/off',()=>{
 const {dailyHoroscope,zodiacSigns}=require('./public/horoscope')
 const date='2026-12-27'
 const feed={date,available:true,headlines:Object.fromEntries(zodiacSigns.map(([id])=>[id,'Titular '+id]))}
 assert.deepEqual(dailyHoroscope(date,undefined,feed),{name:'Tauro',symbol:'♉',title:'Titular tauro',unavailable:false})
 assert.equal(dailyHoroscope('2026-12-28','tauro',feed).title,null)
 assert.equal(dailyHoroscope(date,'off',feed),null)
 for(const [id,name,symbol] of zodiacSigns){
  const value=dailyHoroscope(date,id,feed)
  assert.equal(value.name,name);assert.equal(value.symbol,symbol)
  assert.equal(value.title,'Titular '+id)
 }
})
test('Daily provider validates date and uses one cached request, not one per user',async()=>{
 const {makeProvider,normalize,names}=require('./horoscope-provider')
 let now=new Date('2026-12-27T12:00:00Z'),calls=0,broken=false
 const payload=date=>({date,lang:'es',full:false,items:names.map(sign=>({sign,text:'Un día de calma. Segundo fragmento.'}))})
 const provider=makeProvider({now:()=>now,fetcher:async(url,options)=>{
  calls++
  assert.equal(url,'https://sigastra.com/api/v1/daily?lang=es')
  assert.match(options.headers.Referer,/\/horoscopo$/)
  if(broken)throw Error('offline')
  return {ok:true,json:async()=>payload(now.toISOString().slice(0,10))}
 }})
 const [a,b]=await Promise.all([provider(),provider()])
 assert.equal(calls,1);assert.deepEqual(a,b);assert.equal(a.headlines.tauro,'Un día de calma.')
 assert.equal((await provider()).available,true);assert.equal(calls,1)
 now=new Date('2026-12-28T12:00:00Z');broken=true
 assert.equal((await provider()).available,false);assert.equal(calls,2)
 assert.equal((await provider()).available,false);assert.equal(calls,2)
 now=new Date('2026-12-28T12:16:00Z');broken=false
 assert.equal((await provider()).date,'2026-12-28');assert.equal(calls,3)
 assert.throws(()=>normalize(payload('2026-12-27'),'2026-12-28'))
})
