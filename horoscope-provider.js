const SOURCE='https://cosmyday.com/horoscope'
const API='https://api.cosmyday.com/content/daily'
const TRANSLATE='https://api.mymemory.translated.net/get'
const keys=['aries','tauro','geminis','cancer','leo','virgo','libra','escorpio','sagitario','capricornio','acuario','piscis']
const names=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces']
function headline(text){
 if(typeof text!=='string')return ''
 const clean=text.replace(/\s+/g,' ').trim()
 if(clean.length<=125)return clean
 const clause=clean.match(/^.{45,125}?(?=[;—])/)?.[0]
 if(clause)return clause.trim()
 return clean.slice(0,122).replace(/\s+\S*$/,'').trimEnd()+'…'
}
function normalize(payload,date){
 if(payload?.date!==date||!payload.horoscopes||typeof payload.horoscopes!=='object')throw Error('Missing current daily forecast')
 const excerpts={}
 for(let i=0;i<names.length;i++){
  const raw=payload.horoscopes[names[i]]?.content
  if(typeof raw!=='string')continue
  const overview=raw.match(/Overview:\s*([^\n]+)/i)?.[1]?.trim()
  const sentences=overview?.match(/[^.!?]+[.!?]?/g)?.map(s=>s.trim()).filter(s=>s.length>=25&&s.length<=220)||[]
  const first=sentences.find(s=>s.length<=85)||sentences.sort((a,b)=>a.length-b.length)[0]
  if(first)excerpts[keys[i]]=first
 }
 if(keys.some(key=>!excerpts[key])||new Set(Object.values(excerpts)).size!==keys.length)throw Error('Incomplete or duplicated daily forecast')
 return excerpts
}
function makeProvider({fetcher=fetch,now=()=>new Date(),read=()=>null,write=()=>{}}={}){
 let cached,pending,retryAfter=0,attemptDay
 const request=async(url)=>{
  const response=await fetcher(url,{headers:{'User-Agent':'Gajito-a-gajito (daily horoscope)'},signal:AbortSignal.timeout(8000),redirect:'error'})
  if(!response.ok)throw Error('Provider unavailable')
  return response.json()
 }
 async function translated(text){
  if(Buffer.byteLength(text,'utf8')>500)throw Error('Translation text too long')
  const url=new URL(TRANSLATE);url.searchParams.set('q',text);url.searchParams.set('langpair','en|es')
  const result=await request(url.href)
  if(Number(result.responseStatus)!==200||typeof result.responseData?.translatedText!=='string')throw Error('Translation unavailable')
  const title=headline(result.responseData.translatedText)
  if(!title||title===headline(text)||/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(title))throw Error('Translation not available')
  return title
 }
 function validCached(value,date){return value?.date===date&&value.source===SOURCE&&value.headlines&&typeof value.headlines==='object'}
 const status=(date,headlines={})=>({date,headlines,source:SOURCE,available:Object.keys(headlines).length>0})
 return async function daily(){
  const time=now(),date=time.toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'})
  if(cached?.date!==date){const stored=read(date);cached=validCached(stored,date)?stored:status(date)}
  if(keys.every(key=>cached.headlines[key]))return cached
  if(pending)return pending
  if(attemptDay===date&&+time<retryAfter)return cached
  attemptDay=date;retryAfter=+time+15*60*1000
  pending=(async()=>{
   try{
    const excerpts=normalize(await request(API),date)
    const headlines={...cached.headlines}
    // 12 short public sentences, once a day; use at most three concurrent translates.
    const missing=keys.filter(key=>!headlines[key])
    for(let i=0;i<missing.length;i+=3)await Promise.all(missing.slice(i,i+3).map(async key=>{
     try{headlines[key]=await translated(excerpts[key])}catch{}
    }))
    cached=status(date,headlines);write(cached)
    return cached
   }catch{return cached}
   finally{pending=null}
  })()
  return pending
 }
}
module.exports={SOURCE,headline,normalize,makeProvider,keys,names}
