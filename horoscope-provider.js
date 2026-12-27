const SOURCE='https://sigastra.com/es/horoscopo-diario'
const API='https://sigastra.com/api/v1/daily?lang=es'
const keys=['aries','tauro','geminis','cancer','leo','virgo','libra','escorpio','sagitario','capricornio','acuario','piscis']
const names=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces']
function headline(text){
 if(typeof text!=='string')return ''
 const clean=text.replace(/\s+/g,' ').trim()
 const first=clean.match(/^[^.!?]+[.!?]?/)?.[0]||clean
 if(first.length<=46)return first
 const clause=first.match(/^.{12,46}?(?=[,;:])/)?.[0]
 if(clause)return clause.trim()
 return first.slice(0,43).replace(/\s+\S*$/,'').trimEnd()+'…'
}
function normalize(payload,date){
 if(payload?.date!==date||payload.lang!=='es'||payload.full!==false||!Array.isArray(payload.items))throw Error('Missing daily Spanish forecast')
 const headlines={}
 for(const item of payload.items){
  const key=keys[names.indexOf(item?.sign)],title=headline(item?.text)
  if(key&&title)headlines[key]=title
 }
 if(keys.some(key=>!headlines[key]))throw Error('Incomplete daily forecast')
 return {date,headlines,source:SOURCE,available:true}
}
function makeProvider({fetcher=fetch,now=()=>new Date(),origin='https://firulis.andygarcia.dev'}={}){
 let cached,pending,retryAfter=0,attemptDay
 // Identify our actual publicly accessible attribution page without sending any user data.
 const referer=new URL('/horoscopo',origin).href
 return async function daily(){
  const time=now(),date=time.toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'})
  if(cached?.date===date)return cached
  if(pending)return pending
  if(attemptDay===date&&+time<retryAfter)return {date,headlines:{},source:SOURCE,available:false}
  attemptDay=date;retryAfter=+time+15*60*1000
  pending=(async()=>{
   try{
    const response=await fetcher(API,{headers:{Referer:referer,'User-Agent':'Gajito-a-gajito (daily horoscope)'},signal:AbortSignal.timeout(6000),redirect:'error'})
    if(!response.ok)throw Error('Provider unavailable')
    cached=normalize(await response.json(),date)
    return cached
   }catch{return {date,headlines:{},source:SOURCE,available:false}}
   finally{pending=null}
  })()
  return pending
 }
}
module.exports={SOURCE,headline,normalize,makeProvider,keys,names}
