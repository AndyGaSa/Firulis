// Shared by Node and the mobile UI. The server always rebuilds the wallet.
const items={
 marlon:['Amigos','Marlon',10],flag:['Bandera','Argentina',10],
 shades:['Gafas','De sol',10],round:['Gafas','Redondas',5],
 cap:['Gorros','Gorro de lana',10],crown:['Gorros','Corona',15],
 stars:['Gafas','Estrellitas',7], beret:['Gorros','Boina',7],
 bow:['Cuello','Pajarita',5], scarf:['Cuello','Bufanda',7],
 flower:['Adornos','Flor',5], headphones:['Adornos','Auriculares',10],
 petal:['Gafas','Gafas margarita',7], mushroom:['Gorros','Sombrero seta',8],
 rainhat:['Gorros','Gorro de lluvia',7], leafbow:['Adornos','Lazo de hojita',5],
 bandana:['Cuello','Pañuelo picnic',5], brooch:['Cuello','Broche lunar',5],
 beach:['Fondos','Costa',10],night:['Fondos','Noche estrellada',10],
 alcala:['Fondos','Alcalá de Henares',5],bcn:['Fondos','Barcelona',5],
 rio:['Fondos','Brasil · Río',5],tigre:['Fondos','Tigre · Argentina',5],
 mongolia:['Fondos','Mongolia',5],kyoto:['Fondos','Japón · Kioto',5],
 patagonia:['Fondos','Patagonia',5],cappadocia:['Fondos','Capadocia',5],
 love:['Emociones','Enamorado',5],happy:['Emociones','Risa',5],
 sleepy:['Emociones','Soñoliento',5], wink:['Emociones','Guiño',5],
 curious:['Emociones','Curioso',5], shy:['Emociones','Tímido',5],
 proud:['Emociones','Orgulloso',5], cheeky:['Emociones','Travieso',5],
 zen:['Emociones','En calma',5]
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
// Early rewards come faster; after reaching level 6, every level costs ten.
const LEVEL_COSTS=[2,4,6,6,8]
function levelProgress(points){
 let level=1,progress=Math.max(0,Number.isFinite(points)?Math.floor(points):0)
 while(level<=LEVEL_COSTS.length&&progress>=LEVEL_COSTS[level-1]){
  progress-=LEVEL_COSTS[level-1]
  level++
 }
 if(level>LEVEL_COSTS.length){level+=Math.floor(progress/10);progress%=10}
 const needed=LEVEL_COSTS[level-1]||10
 return {level,progress,needed,remaining:needed-progress,fraction:progress/needed}
}
// The grant is a fixed balance component, never an increment to stored coins.
const STARTER_COINS=11
function itemPrice(key,pet){
 const [slot,,cost]=items[key]
 return slot==='Fondos'&&!pet.freeBackground&&!pet.owned.includes(key)?0:cost
}
function wallet(state,previous,action){
 const peak=Math.max(previous?.peak||1,levelProgress(routinePoints(state)).level)
 const owned=[...(previous?.owned||[])]
 const wear={...previous?.wear}
 let freeBackground=previous?.freeBackground||null
 // A previously purchased background remains paid; only the first unowned background is free.
 let coins=STARTER_COINS+(peak-1)*10-owned.reduce((sum,key)=>sum+(key===freeBackground?0:items[key][2]),0)
 if(action){
  if(typeof action!=='string'||!Object.hasOwn(items,action))throw Error('Artículo desconocido')
  const [slot]=items[action]
  if(!owned.includes(action)){
   const cost=itemPrice(action,{owned,freeBackground})
   if(cost>coins)throw Error('Faltan monedas')
   coins-=cost
   if(slot==='Fondos'&&!freeBackground)freeBackground=action
   owned.push(action)
  }
  if(wear[slot]===action)delete wear[slot]
  else wear[slot]=action
 }
 return {peak,coins,owned,wear,freeBackground}
}
if(typeof module!=='undefined')module.exports={wallet,routinePoints,items,itemPrice,STARTER_COINS,levelProgress}

// Count completed days only. Missing today's routine is not a missed day.
function dirtLevel(state,today){
 for(let ago=0;ago<=5;ago++){
  const date=new Date(Date.parse(today)-ago*86400000).toISOString().slice(0,10)
  const day=state.days[date]||{}
  if(date===state.joined||day.skin||day.clase||day.sport||day.steps>0||
     Object.values(day.taken||{}).some(Boolean)||day.hairCare){
   return ago<=1?0:ago<=3?1:2
  }
 }
 return state.joined||Object.keys(state.days).length?3:0
}
if(typeof module!=='undefined')module.exports.dirtLevel=dirtLevel
