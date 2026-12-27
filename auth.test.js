const test=require('node:test')
const assert=require('node:assert/strict')
process.env.DB=':memory:'
process.env.CONTACT='mailto:admin@example.org'
process.env.GOOGLE_CLIENT_ID='test.apps.googleusercontent.com'
const {OAuth2Client}=require('google-auth-library')
const app=require('./server')

test('Public registration, password login and isolated Google accounts',async t=>{
 const server=app.listen(0,'127.0.0.1')
 await require('node:events').once(server,'listening')
 t.after(()=>server.close())
 const request=(path,body,cookie='')=>fetch('http://127.0.0.1:'+server.address().port+path,{
  method:body?'POST':'GET',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)
 })
 const session=async(path,body)=>{
  const response=await request(path,body)
  assert.equal(response.status,200)
  return response.headers.get('set-cookie').split(';')[0]
 }
 assert.equal((await (await request('/healthz')).json()).ok,true)
 const auth={name:'test',password:'abcdef7'}
 assert.equal((await request('/auth',{...auth,password:'abcdef',register:true})).status,400)
 const local=await session('/auth',{...auth,register:true})
 assert.equal((await request('/auth',{...auth,register:true})).status,422)
 assert.equal((await request('/auth',{...auth,password:'wrong-password'})).status,403)
 assert.equal((await request('/state')).status,401)
 const data=await (await request('/state',undefined,local)).json()
 assert.equal(data.state.newAccount,true)
 assert.equal(data.state.steps,null)
 data.state.goal=6
 data.state.hair['2026-01']={cm:25}
 data.photo={month:'2026-01',jpeg:Buffer.from([255,216,255,217]).toString('base64')}
 assert.equal((await request('/state',data,local)).status,200)
 const returning=await session('/auth',auth)
 assert.equal((await (await request('/state',undefined,returning)).json()).state.goal,6)
 assert.equal((await request('/auth/google',{credential:'invalid'})).status,403)
 t.mock.method(OAuth2Client.prototype,'verifyIdToken',async({idToken,audience})=>{
  assert.equal(audience,process.env.GOOGLE_CLIENT_ID)
  return {getPayload:()=>({sub:'123',email_verified:idToken==='verified'})}
 })
 assert.equal((await request('/auth/google',{credential:'unverified'})).status,403)
 const google=await session('/auth/google',{credential:'verified'})
 const profile=await (await request('/state',undefined,google)).json()
 assert.equal(profile.state.goal,null)
 assert.equal((await request('/photo/2026-01',undefined,google)).status,404)
 assert.equal((await request('/photo/2026-01')).status,401)
 assert.equal((await request('/photo/2026-01',undefined,returning)).status,200)
 data.photo.jpeg=null
 assert.equal((await request('/state',data,local)).status,409)
 data.rev++
 assert.equal((await request('/state',data,local)).status,200)
 assert.equal((await request('/photo/2026-01',undefined,returning)).status,404)
 assert.equal(profile.name,'Cuenta de Google')
 assert.equal((await request('/auth',{...auth,name:'google:123',register:true})).status,400)
})

test('Level rewards persist and cannot be farmed by undoing a habit',()=>{
 const {wallet}=require('./public/game')
 const state={days:{},meds:[],steps:8000}
 for(let i=0;i<5;i++){
  const key=new Date(Date.now()-86400000*i).toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'})
  state.days[key]={sport:true}
 }
 const first=wallet(state)
 assert.equal(first.coins,10)
 const bought=wallet(state,first,'marlon')
 assert.equal(bought.coins,0)
 assert.equal(bought.wear.Amigos,'marlon')
 assert.throws(()=>wallet(state,bought,'flag'))
 const lower=wallet({...state,days:{}},bought)
 assert.deepEqual(wallet(state,lower),bought)
 assert.deepEqual(wallet(state,bought,'marlon').wear,{})
})

test('Dirt accumulates after complete inactive days and resets with care',()=>{
 const {dirtLevel}=require('./public/game')
 const state={days:{},joined:'2026-02-01'}
 assert.deepEqual([1,2,3,4,5,6,7].map(n=>dirtLevel(state,'2026-02-0'+n)),[0,0,1,1,2,2,3])
 state.days['2026-02-07']={steps:120}
 assert.equal(dirtLevel(state,'2026-02-07'),0)
})

test('Shortcuts can replace only today’s steps, without duplicates, until revocation',async t=>{
 const server=app.listen(0,'127.0.0.1')
 await require('node:events').once(server,'listening')
 t.after(()=>server.close())
 const url='http://127.0.0.1:'+server.address().port
 const post=(path,body,headers={})=>fetch(url+path,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)})
 const auth=await post('/auth',{register:true,name:'walking',password:'abcdef7'})
 const cookie=auth.headers.get('set-cookie').split(';')[0]
 const read=()=>fetch(url+'/state',{headers:{cookie}}).then(r=>r.json())
 const link=await (await post('/steps/link',{action:'connect'},{cookie})).json()
 const headers={Authorization:'Bearer '+link.key}
 const date=new Date().toLocaleDateString('sv-SE')
 const send=(steps,day=date)=>post('/sync/steps',{date:day,steps,goal:8000},headers)
 assert.equal((await send(-10)).status,400)
 assert.equal((await send(10,'2000-01-01')).status,400)
 assert.equal((await send(20)).status,200)
 assert.equal((await send(20)).status,200)
 assert.equal((await read()).rev,1)
 await send(42)
 const data=await read()
 assert.equal(data.state.days[date].steps,42)
 assert.equal(data.state.goal,null)
 assert.ok(data.health.updated)
 await post('/steps/link',{action:'disconnect'},{cookie})
 assert.equal((await send(43)).status,401)
 assert.equal((await read()).state.days[date].steps,42)
})
