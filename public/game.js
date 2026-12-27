// Shared by Node and the mobile UI. The server always rebuilds the wallet.
const items={
 marlon:['Amigos','Marlon',10],flag:['Bandera','Argentina',10],
 shades:['Gafas','De sol',10],round:['Gafas','Redondas',5],
 cap:['Gorros','Gorro de lana',10],crown:['Gorros','Corona',15],
 beach:['Fondos','Costa',10],night:['Fondos','Noche estrellada',10],
 alcala:['Fondos','Alcalá de Henares',5],bcn:['Fondos','Barcelona',5],
 rio:['Fondos','Brasil · Río',5],tigre:['Fondos','Tigre · Argentina',5],
 love:['Emociones','Enamorado',5],happy:['Emociones','Risa',5]
}
function routinePoints(state,now=new Date()){
 const today=now.toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'})
 let points=0
 for(let i=0;i<28;i++){
  const date=new Date(Date.parse(today)-i*86400000)
  const key=date.toISOString().slice(0,10),d=state.days[key]||{}
  const taken=d.taken&&state.meds.some(m=>d.taken[m.id]&&m.start<=key&&(!m.end||m.end>=key)&&m.week.includes(date.getUTCDay()))
  points+=2*Number(!!(d.sport||d.clase))+Number(state.steps>0&&d.steps>=state.steps)+Number(!!d.skin)+Number(!!taken)
 }
 return points
}
function wallet(state,previous,action){
 const peak=Math.max(previous?.peak||1,1+Math.floor(routinePoints(state)/10))
 const owned=[...(previous?.owned||[])]
 const wear={...previous?.wear}
 let coins=(peak-1)*10-owned.reduce((sum,key)=>sum+items[key][2],0)
 if(action){
  if(typeof action!=='string'||!Object.hasOwn(items,action))throw Error('Artículo desconocido')
  const [slot,,cost]=items[action]
  if(!owned.includes(action)){
   if(cost>coins)throw Error('Faltan monedas')
   coins-=cost
   owned.push(action)
  }
  if(wear[slot]===action)delete wear[slot]
  else wear[slot]=action
 }
 return {peak,coins,owned,wear}
}
if(typeof module!=='undefined')module.exports={wallet,routinePoints}
