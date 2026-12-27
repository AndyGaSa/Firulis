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
 const auth={name:'test',password:'long-test-password'}
 const local=await session('/auth',{...auth,register:true})
 assert.equal((await request('/auth',{...auth,register:true})).status,422)
 assert.equal((await request('/auth',{...auth,password:'wrong-password'})).status,403)
 assert.equal((await request('/state')).status,401)
 const data=await (await request('/state',undefined,local)).json()
 data.state.goal=6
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
 assert.equal(profile.state.goal,3)
 assert.equal(profile.name,'Cuenta de Google')
 assert.equal((await request('/auth',{...auth,name:'google:123',register:true})).status,400)
})
