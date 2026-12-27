process.env.TZ='Europe/Madrid'
const {schedule,notification,interval}=require('./schedule')
const express=require('express'), crypto=require('node:crypto'), push=require('web-push')
const {DatabaseSync}=require('node:sqlite')
const app=express(), db=new DatabaseSync(process.env.DB||'firulis.db')
if(!process.env.INVITE || process.env.INVITE.length<12) throw Error('INVITE de al menos 12 caracteres')
db.exec(`CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,hash TEXT,state TEXT,rev INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,name TEXT,expires INTEGER,sub TEXT);
CREATE TABLE IF NOT EXISTS config(keys TEXT);
CREATE TABLE IF NOT EXISTS sent(id TEXT PRIMARY KEY, at INTEGER)`)
const sql=q=>db.prepare(q)
let keys=sql('SELECT * FROM config').get()
if(!keys) sql('INSERT INTO config VALUES(?)').run(JSON.stringify(push.generateVAPIDKeys()))
const {publicKey,privateKey}=JSON.parse(sql('SELECT * FROM config').get().keys)
push.setVapidDetails(process.env.CONTACT,publicKey,privateKey)
app.disable('x-powered-by')
app.use((req,res,next)=>{
 res.set('Cache-Control','no-store').set('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
 next()
})
app.use(express.static('public'),express.json({limit:'1mb'}))
app.use('/auth',require('express-rate-limit').rateLimit({windowMs:60000,limit:20}))
const hash=(p,s)=>crypto.scryptSync(p,s,64)
app.post('/auth',(req,res)=>{
 const {name,password,invite,register}=req.body
 if(typeof name!=='string'||!/^[-\w.]{2,40}$/.test(name)||typeof password!=='string'||password.length<10||password.length>200)return res.sendStatus(400)
 const user=sql('SELECT * FROM users WHERE name=?').get(name)
 if(register){
  if(invite!==process.env.INVITE||user)return res.sendStatus(403)
  const salt=crypto.randomUUID()
  sql('INSERT INTO users VALUES(?,?,?,0)').run(name,salt+':'+hash(password,salt).toString('hex'),JSON.stringify({meds:[],days:{},hair:{},steps:8000,goal:3}))
 }else{
  const [salt,key]=user?.hash.split(':')||['dummy']
  const h=hash(password,salt)
  if(!user||!crypto.timingSafeEqual(h,Buffer.from(key,'hex')))return res.sendStatus(403)
 }
 const id=crypto.randomUUID(), maxAge=90*86400000
 sql('INSERT INTO sessions VALUES(?,?,?,NULL)').run(id,name,Date.now()+maxAge)
 res.cookie('firulis',id,{httpOnly:true,secure:true,sameSite:'strict',maxAge}).sendStatus(200)
})
app.use((req,res,next)=>{
 req.sid=req.headers.cookie?.match(/(?:^|; )firulis=([\w-]+)/)?.[1]||''
 req.user=sql('SELECT * FROM sessions JOIN users USING(name) WHERE id=? AND expires>?').get(req.sid,Date.now())
 if(!req.user)return res.sendStatus(401)
 next()
})
app.get('/state',(req,res)=>{
 const {state,name,rev,sub}=req.user
 res.json({state:JSON.parse(state),name,rev,publicKey,alerts:!!sub})
})
app.post('/logout',(req,res)=>{
 sql('DELETE FROM sessions WHERE id=?').run(req.sid)
 res.clearCookie('firulis',{secure:true,sameSite:'strict'}).sendStatus(200)
})
app.post('/state',(req,res)=>{
 const {state,rev}=req.body
 if(!Array.isArray(state?.meds)||!state.days||!state.hair||state.meds.some(m=>!m||typeof m.name!=='string'||!/^\d\d:\d\d$/.test(m.time)||!Array.isArray(m.week)))return res.sendStatus(400)
 res.once('finish',()=>tick())
 res.sendStatus(sql('UPDATE users SET state=?,rev=rev+1 WHERE name=? AND rev=?').run(JSON.stringify(state),req.user.name,rev).changes?200:409)
})
const send=(sub,payload={title:'Firulis',body:'Avisos activados. Esta es una prueba.'})=>
 push.sendNotification(sub,JSON.stringify(payload),{TTL:300,timeout:10000})
app.post('/push',async(req,res)=>{
 const sub=req.body?.sub
 if(sub){
  const u=new URL(sub.endpoint)
  if(u.protocol!=='https:'||u.port||u.username||u.password||!['web.push.apple.com','fcm.googleapis.com','updates.push.services.mozilla.com'].includes(u.hostname))return res.sendStatus(400)
  try{await send(sub)}catch{return res.sendStatus(502)}
  sql('UPDATE sessions SET sub=NULL WHERE json_extract(sub,"$.endpoint")=?'.replace('"$.endpoint"',"'$.endpoint'")).run(sub.endpoint)
 }
 sql('UPDATE sessions SET sub=? WHERE id=?').run(sub?JSON.stringify(sub):null,req.sid)
 res.sendStatus(200)
 tick()
})
let timer
function tick(now=new Date()){
 clearTimeout(timer)
 let wake=+now+interval
 sql('DELETE FROM sessions WHERE expires<?').run(+now)
 sql('DELETE FROM sent WHERE at<?').run(+now-172800000)
 for(const {id,state,sub} of sql('SELECT * FROM sessions JOIN users USING(name) WHERE sub IS NOT NULL').all()){
  const {due,next,date,time}=schedule(JSON.parse(state),now)
  wake=Math.min(wake,next)
  if(!due.length)continue
  const tag=id+date+time
  if(sql('INSERT OR IGNORE INTO sent VALUES(?,?)').run(tag,+now).changes)
   send(JSON.parse(sub),notification(due,time)).catch(e=>{
    if([404,410].includes(e.statusCode))sql('UPDATE sessions SET sub=NULL WHERE id=?').run(id)
    console.error('Push fallido',e.statusCode)
   })
 }
 timer=setTimeout(tick,Math.max(1,wake-Date.now()))
}
tick()
app.listen(3000)
