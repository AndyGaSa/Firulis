const $=s=>document.querySelector(s)
const root=$('#root'),sheet=$('#sheet')
let prior=0,data,S,tab=0,register=false,busy=false,timer
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'})
let date=today()
const dt=d=>new Date(d+'T12:00:00Z'), shift=(d,i)=>new Date(+dt(d)+86400000*i).toISOString().slice(0,10)
const week=d=>Array.from({length:7},(_,i)=>shift(d,i-(dt(d).getUTCDay()+6)%7))
const fmt=d=>dt(d).toLocaleDateString('es',{day:'numeric',month:'long',timeZone:'UTC'})
const paths={
 Hoy:'M3 9l9-7 9 7v12h-6v-8H9v8H3Z',
 Actividad:'M2 12h5l4-9 4 18 3-9h4',
 Pelo:'M12 22V10M12 16Q2 16 2 6Q12 6 12 16M12 12Q12 2 22 2Q22 12 12 12',
 Rutina:'M5 5h16M5 12h16M5 19h16M2 5h.2M2 12h.2M2 19h.2',
 pill:'M4 13l9-9a5 5 0 017 7l-9 9a5 5 0 01-7-7ZM8 9l7 7',
 user:'M16 8a4 4 0 11-8 0 4 4 0 118 0M4 21a8 7 0 0116 0',
 bell:'M3 17h18l-2-4V9a7 7 0 00-14 0v4ZM10 21h4'}
const icon=k=>`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const logo='<div class="logo"><img alt="" src="/icon.png">Firulis</div>'
const btn=(a,t,c='plain')=>`<button type="button" class="${c}" data-a="${a}">${t}</button>`
const bar=r=>`<div class="line"><i style="width:${Math.min(100,r*100)}%"></i></div>`
const hero=t=>`<section class="hero"><div>${t}</div><svg viewBox="0 0 180 150" preserveAspectRatio="xMaxYMax slice"><circle cx="113" cy="65" r="44" fill="#ffe2a3"/><path fill="#ad9de5" d="M0 150Q130 70 180 85V150"/><path fill="#8875cb" d="M20 150Q130 90 180 120V150"/><g stroke="#44346f" stroke-width="3" fill="none"><path d="M125 160Q140 100 170 76M90 160Q100 120 86 98"/></g>${[[86,96],[166,76],[129,121]].map(([x,y])=>`<g transform="translate(${x} ${y})">${[0,60,120].map(a=>`<ellipse rx="6" ry="17" fill="#fffdf3" transform="rotate(${a})"/>`).join('')}<circle r="5" fill="#ffb547"/></g>`).join('')}</svg></section>`
const field=(label,n,v='',type='text',attrs='')=>`<label>${label}<input name="${n}" type="${type}" value="${esc(v)}" required ${attrs}></label>`
function modal(title,html,action=''){
 sheet.innerHTML=`<div class="row"><h2>${title}</h2>${btn('close','Cerrar')}</div><form id="${action}">${html}${action?'<button class="primary full">Guardar</button>':''}<p role="alert"></p></form>`
 sheet.showModal()
}
function message(t){
 if(sheet.open){sheet.querySelector('p[role]').textContent=t;return}
 $('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',3500)
}
async function api(url,body){
 const r=await fetch('/'+url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 if(r.status===401&&body){location.reload();throw Error('Sesión caducada')}
 if(r.status===401){sheet.close();login();return null}
 if(r.status===422)throw Error('Ese usuario ya existe. Elige otro o inicia sesión.')
 if(r.status===429)throw Error('Demasiados intentos. Espera un minuto.')
 if(url==='auth/google'&&!r.ok)throw Error('No se pudo verificar tu cuenta de Google.')
 if(!r.ok)throw Error(r.status===409?'Se actualizó en otro dispositivo. Vuelve a intentarlo.':url==='auth'?'Revisa el usuario y la contraseña.':'No se pudo guardar. Inténtalo otra vez.')
 return body?null:r.json()
}
async function load(){data=await api('state');if(!data){S=null;return}S=data.state;render()}
async function save(){
 await api('state',{state:S,rev:data.rev});data.rev++;sheet.close();render();celebrate()
}
function login(){
 root.innerHTML=logo+`<div class="login">${hero('<small>TU RUTINA PERSONAL</small><h2>Un día a la vez</h2><small>Tomas, movimiento y cuidados</small>')}<h1>${register?'Crear cuenta':'Bienvenida'}</h1><div id="googleLogin"></div><form id="auth">${field('Usuario','name','','text','autocomplete="username" minlength="2" pattern="[a-zA-Z0-9._\\-]+"')}${field('Contraseña · mínimo 10 caracteres','password','','password','minlength="10" autocomplete="'+(register?'new':'current')+'-password"')}<button class="primary full">${register?'Crear cuenta':'Entrar'}</button>${btn('register',register?'Ya tengo cuenta':'Crear una cuenta','plain full')}</form><p style="text-align:center"><a href="/privacy.html">Política de privacidad</a></p></div>`
 showGoogle()
}
let googleReady
async function showGoogle(){
 const container=$('#googleLogin')
 try{
  googleReady??=api('providers').then(({google})=>{
   if(!google)return false
   return new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://accounts.google.com/gsi/client'
    script.onerror=reject
    script.onload=()=>{
     window.google.accounts.id.initialize({client_id:google,callback:({credential})=>run(async()=>{
      await api('auth/google',{credential})
      await load()
     })})
     resolve(true)
    }
    document.head.append(script)
   })
  })
  if(await googleReady && container.isConnected){
   window.google.accounts.id.renderButton(container,{theme:'outline',size:'large',text:'continue_with',locale:'es',width:Math.min(360,container.clientWidth)})
  }
 }catch{container.textContent='Google no está disponible. Puedes usar tu contraseña.'}

}
const day=d=>S.days[d]||{}
const active=d=>day(d).sport||day(d).clase
const planned=d=>S.meds.filter(m=>m.start<=d&&(!m.end||m.end>=d)&&m.week.includes(dt(d).getUTCDay())).sort((a,b)=>a.time.localeCompare(b.time))
const card=(k,t,sub,action,c='')=>`<div class="card"><span class="icon ${c}">${icon(k)}</span><div class="grow"><b>${esc(t)}</b><small>${esc(sub)}</small></div>${action}</div>`
const section=(t,a='')=>`<div class="row section"><h2>${t}</h2>${a}</div>`
const toggle=(a,t,v)=>btn(a,(v?'✓ ':'＋ ')+t,'compact grow '+(v?'done':''))
function score(){
 let points=0
 for(let i=0;i<28;i++){
  const x=shift(today(),-i),d=day(x)
  points+=Number(!!active(x))*2+Number(d.steps>=S.steps)+Number(!!d.skin)+Number(planned(x).some(m=>d.taken?.[m.id]))
 }
 return points
}
function celebrate(){
 const points=score(),gain=points-prior,up=Math.floor(points/10)>Math.floor(prior/10)
 const line=$('.level i')||$('.hero i')
 const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches
 if(gain>0&&line&&animate){
  const frames=[{width:prior%10*10+'%'}]
  if(up)frames.push({width:'100%',offset:.55},{width:'0%',offset:.56})
  frames.push({width:points%10*10+'%'})
  line.animate(frames,{duration:950,easing:'ease-in-out'})
 }
 message('✓ '+(up?'¡Nivel '+(1+Math.floor(points/10))+'!': 'Guardado')+(gain>0?'  +'+gain+(gain===1?' punto':' puntos'):''))
 if(animate)$('#toast').animate([{transform:'translateX(-50%) scale(.6)',opacity:0},{transform:'translateX(-50%) scale(1.09)',offset:.7},{transform:'translateX(-50%) scale(1)'}],380)
}
function render(){
 const w=week(date),d=day(date),list=planned(date),count=list.filter(m=>d.taken?.[m.id]).length
 const n=w.filter(active).length,month=date.slice(0,7),hair=S.hair[month]
 const names=['Hoy','Actividad','Pelo','Rutina']
 let html=`<header class="row">${logo}<div>${btn('alerts',icon('bell')+'<span class="sr">Avisos</span>') }${btn('account',icon('user')+'<span class="sr">Cuenta</span>')}</div></header>`
 if(tab<3)html+=section(date===today()?'Hoy, '+fmt(date):fmt(date),btn('prev','‹')+btn('today','Hoy')+btn('next','›'))+`<div class="week">${w.map((x,i)=>btn('date:'+x,'<small>'+'LMXJVSD'[i]+'</small>'+Number(x.slice(-2)),date===x?'active':'')).join('')}</div>`
 const activity=`<div class="row">${toggle('clase','Clase',d.clase)}${toggle('sport','Ejercicio',d.sport)}</div>`+card('Actividad',(d.steps||0).toLocaleString('es')+' pasos','Meta diaria · '+S.steps,btn('steps','Anotar'),'mint')
 if(tab===0){
 html+=hero(`<small>TOMAS DEL DÍA</small><h2>${list.length?count+' de '+list.length:'Tu primera toma'}</h2>${list.length?'<small>'+(count===list.length?'Todo registrado':(list.length-count)+' pendientes')+'</small>'+bar(count/list.length):btn('add','＋ Añadir','primary')}`)
 const pts=score()
 html+='<div class="level"><div class="row"><b>✦ Nivel '+(1+Math.floor(pts/10))+'</b><small>'+pts%10+' / 10 para subir</small></div>'+bar(pts%10/10)+'</div>'
 html+=section('Mis tomas',btn('add','＋ Añadir'))
 html+=list.map(m=>card('pill',m.name,m.time+' · '+m.dose+(d.taken?.[m.id]?' · Registrada '+d.taken[m.id]:''),btn('take:'+m.id,d.taken?.[m.id]?'✓ Tomada':'Registrar','compact '+(d.taken?.[m.id]?'done':'primary')))).join('')||'<p>Añade una vitamina, un kit o una pastilla para repetirla cada día.</p>'
 html+=card('Pelo','Skincare','Cuidado diario',btn('skin',d.skin?'✓ Hecho':'Marcar','compact '+(d.skin?'done':'')),'peach')+section('Movimiento',btn('tab:1',n+' de '+S.goal+' días ›'))+activity+card('Pelo','Mi pelo',hair?hair.cm+' cm':'Medición mensual',btn('tab:2','Ver ›'),'peach')
 }
 if(tab===1){
 const points=score()
 html+=hero(`<small>ÚLTIMOS 28 DÍAS</small><h2>Nivel ${1+Math.floor(points/10)}</h2><small>${points} puntos · faltan ${10-points%10}</small>${bar(points%10/10)}`)+section('Esta semana',btn('goals','Editar metas'))+`<b>${n} de ${S.goal} días de ejercicio</b>${bar(n/S.goal)}<p>Clase o ejercicio suma 2 puntos por día. Pasos, skincare y registrar una toma pautada suman 1 punto cada uno como máximo al día. Al salir del periodo de 28 días, los puntos caducan y tu nivel puede bajar.</p>`+activity+section('Registro semanal')+w.map(x=>card('Actividad',fmt(x),[day(x).clase?'Clase':'',day(x).sport?'Ejercicio':'',(day(x).steps||0)+' pasos'].filter(Boolean).join(' · '),btn('date:'+x,'Ver'),'mint')).join('')
 }
 if(tab===2){
 const months=Object.keys(S.hair).sort().reverse()
 html+=hero(`<small>${month}</small><h2>${hair?hair.cm+' cm':'Mi pelo'}</h2>${btn('hair',hair?'Editar medida':'＋ Medir','primary')}`)+'<p>Mide desde el mismo punto cada mes, con el pelo en condiciones similares.</p>'+section('Evolución')+months.map((x,i)=>{
 const v=S.hair[x],prev=S.hair[months[i+1]],delta=prev?(v.cm-prev.cm).toFixed(1):null
 return card('Pelo',x+' · '+v.cm+' cm',(delta?(delta>0?'+':'')+delta+' cm · ':'')+v.note,btn('month:'+x,'Editar'),'peach')
 }).join('')
 }
 if(tab===3)html+=section('Mi rutina',btn('add','＋ Añadir'))+'<p>Una entrada por horario. Puedes añadir el mismo medicamento varias veces.</p>'+S.meds.map(m=>card('pill',m.name,m.dose+' · '+m.time+' · '+m.week.map(i=>'DLMXJVS'[i]).join('')+(m.alert?' · Aviso':'')+(m.end?' · Hasta '+m.end:''),btn('edit:'+m.id,'Editar'))).join('')+btn('alerts','Gestionar avisos','full')
 root.innerHTML=html+'<nav>'+names.map((k,i)=>btn('tab:'+i,icon(k)+k,i===tab?'current':'')).join('')+'</nav>'
 document.querySelectorAll('[data-a^="date:"]').forEach(b=>b.disabled=b.dataset.a.slice(5)>today())
 document.querySelector('[data-a="next"]')?.toggleAttribute('disabled',shift(w[0],7)>today())
}
let editing
function medForm(m){
 editing=m?.id
 modal(m?'Editar toma':'Nueva toma',(!m?'<div class="chips">'+['Kit prenatal','Anticonceptiva','Vitaminas'].map(x=>btn('preset:'+x,x,'compact')).join('')+'</div>':'')+
 field('Nombre','name',m?.name,'text','maxlength="60"')+field('Cantidad o indicación','dose',m?.dose||'1 toma','text','maxlength="80"')+field('Hora · Madrid','time',m?.time||'09:00','time')+
 '<small>Días de la semana</small><div class="chips">'+[1,2,3,4,5,6,0].map(i=>btn('weekday:'+i,'DLMXJVS'[i],'compact '+(!m||m.week.includes(i)?'active':''))).join('')+'</div>'+
 field('Inicio','start',m?.start||date,'date')+
 `<label>Fin opcional<input type="date" name="end" value="${esc(m?.end)}"></label><label><input type="checkbox" name="alert" ${(m?.alert??data.alerts)?'checked':''}>Aviso a esta hora</label><small>${data.alerts?'':'Activa los avisos desde la campana.'} Sigue siempre la pauta indicada. Editar cambia también el calendario anterior.</small>`+(m?btn('stop:'+m.id,'Finalizar desde mañana','plain danger full'):''),'med')
}
async function alerts(on){
 const sw=await navigator.serviceWorker.ready
 if(on){
 if(await Notification.requestPermission()!=='granted')throw Error('Permiso denegado. Revisa Ajustes → Notificaciones.')
 const sub=await sw.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:data.publicKey})
 await api('push',{sub})
 }else{
 await api('push',{sub:null})
 await (await sw.pushManager.getSubscription())?.unsubscribe()
 }
 await load();sheet.close();message(on?'Avisos activados · prueba enviada':'Avisos desactivados')
}
async function click(a,id){
 const d=()=>S.days[date]??={}, m=S?.meds.find(x=>x.id===id)
 switch(a){
 case 'register':register=!register;return login()
 case 'close':return sheet.close()
 case 'tab':tab=+id;if(!tab)date=today();break
 case 'today':date=today();break
 case 'prev':date=shift(date,-7);break
 case 'next':date=shift(date,7)>today()?today():shift(date,7);break
 case 'date':date=id;break
 case 'month':date=id+'-01';render();return click('hair')
 case 'add':case 'edit':return medForm(m)
 case 'preset':return sheet.querySelector('[name=name]').value=id
 case 'weekday':return sheet.querySelector('[data-a="weekday:'+id+'"]').classList.toggle('active')
 case 'stop':if(confirm('¿Finalizar esta pauta después de hoy?')){m.end=today();await save()}return
 case 'take':{
 const log=d().taken??={}
 if(log[id]){if(!confirm('¿Deshacer el registro de esta toma?'))return;delete log[id]}
 else log[id]=date===today()?new Date().toLocaleTimeString('es',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit'}):'sin hora'
 return save()}
 case 'skin':case 'clase':case 'sport':d()[a]=!d()[a];return save()
 case 'goals':return modal('Mis metas',field('Pasos diarios','steps',S.steps,'number','min="1" max="200000"')+field('Días de ejercicio por semana','goal',S.goal,'number','min="1" max="7"'),'goals')
 case 'steps':return modal('Pasos · '+fmt(date),field('Total del día','steps',day(date).steps,'number','min="0" max="200000" inputmode="numeric"'),'steps')
 case 'hair':{
 const h=S.hair[date.slice(0,7)]
 return modal('Pelo · '+date.slice(0,7),field('Longitud en cm','cm',h?.cm,'number','min="0" max="500" step="0.1" inputmode="decimal"')+`<label>Notas opcionales<textarea name="note" maxlength="300">${esc(h?.note)}</textarea></label>`,'hair')}
 case 'account':return modal(esc(data.name),'<p>Hora de Madrid · Pasos manuales</p>'+btn('logout','Cerrar sesión','full'))
 case 'logout':await api('logout',{});return location.reload()
 case 'alerts':return modal('Avisos','<p>En iOS 16.4 o posterior abre Firulis en Safari, pulsa Compartir → Añadir a pantalla de inicio y entra desde el icono. Activa los avisos y acepta el permiso.</p><p>El nombre, la cantidad y la hora pueden verse con el móvil bloqueado. Marca «Aviso» en cada toma de Rutina. Los avisos requieren conexión y una sesión activa. Pueden retrasarse o fallar. Mantén una alarma de respaldo.</p>'+('PushManager' in window?btn(data.alerts?'off':'on',data.alerts?'Desactivar avisos':'Activar y enviar prueba','primary full'):'<small>Este navegador no admite avisos en este modo.</small>'))
 case 'on':case 'off':return alerts(a==='on')
 }
 render();window.scrollTo(0,0)
}
async function submit(form){
 const obj=Object.fromEntries(new FormData(form)),month=date.slice(0,7)
 switch(form.id){
 case 'auth':await api('auth',{...obj,register});return load()
 case 'med':{
 const week=[...sheet.querySelectorAll('.active')].map(b=>+b.dataset.a.split(':')[1])
 if(!week.length||obj.end&&obj.end<obj.start)throw Error('Revisa los días y las fechas.')
 const med={...obj,id:editing||crypto.randomUUID(),week,alert:!!obj.alert}
 if(editing)Object.assign(S.meds.find(m=>m.id===editing),med)
 else S.meds.push(med)
 break}
 case 'hair':S.hair[month]={cm:+obj.cm,note:obj.note};break
 case 'goals':S.steps=+obj.steps;S.goal=+obj.goal;break
 case 'steps':(S.days[date]??={}).steps=+obj.steps;break
 default:return
 }
 await save()
}
async function run(fn){
 if(busy)return
 busy=true
 const before=JSON.stringify(S)
 try{if(S)prior=score();await fn()}catch(e){
 if(before)S=data.state=JSON.parse(before)
 if(e.message.startsWith('Se actualizó')){sheet.close();await load()}
 message(e.message)
 }finally{busy=false}
}
document.onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a)run(()=>click(...a.split(':')))}
document.onsubmit=e=>{e.preventDefault();run(()=>submit(e.target))}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')
let last=today()
function refresh(){
 if(last!==today()){last=date=today();sheet.close()}
 if(S&&!sheet.open&&!document.hidden)run(load)
}
document.addEventListener('visibilitychange',refresh)
setInterval(refresh,60000)
run(load)
