function targetInput(label,key,value,max,decimal=false){
 return `<label>${label}<input type="number" name="${key}" value="${esc(value)}" placeholder="Opcional" min="${decimal?0.1:1}" max="${max}" step="${decimal?0.1:1}" inputmode="${decimal?'decimal':'numeric'}"></label>`
}
function goals(first=false){
 modal(first?'¿Qué te propones?':'Mis metas',
 '<p>Elige lo que quieras seguir. Puedes dejar campos en blanco y cambiarlos cuando quieras.</p>'+
 targetInput('Pasos al día','steps',S.steps,200000)+
 targetInput('Días de ejercicio a la semana','goal',S.goal,7)+
 targetInput('Longitud deseada del pelo (cm)','hairGoal',S.hairGoal,500,true),
 first?'firstGoals':'goals')
 if(first){
  sheet.querySelector('[data-a=close]').textContent='Omitir'
  sheet.querySelector('.primary').textContent='Continuar'
 }
}
function stepForm(){
 modal('Pasos · '+fmt(date),
 '<label>Pasos del día<input name="steps" type="number" min="0" max="200000" inputmode="numeric" placeholder="Sin registrar" value="'+esc(day(date).steps)+'"></label>'+
 targetInput('Mi meta diaria','target',S.steps,200000)+btn('health',data.health?'Salud del iPhone · Configurar':'Conectar con Salud del iPhone','plain full'),'steps')
}
function hairForm(){
 const month=date.slice(0,7),h=S.hair[month]
 modal('Mi pelo · '+month,`<label>Longitud en cm<input name="cm" type="number" min="0" max="500" step="0.1" inputmode="decimal" value="${esc(h?.cm)}"></label>
 <label>Foto del mes<input name="image" type="file" accept="image/*"></label>
 <img id="preview" alt="Foto del mes" ${h?.photo?'src="/photo/'+month+'"':'hidden'}>
 ${h?.photo?'<label><input type="checkbox" name="remove">Eliminar foto guardada</label>':''}
 <label>Notas opcionales<textarea name="note" maxlength="300">${esc(h?.note)}</textarea></label>`,'hair')
 const input=sheet.querySelector('[name=image]'),preview=$('#preview')
 input.onchange=async()=>{
  if(!input.files.length)return
  try{
   input.jpeg=encodePhoto(input.files[0])
   const url=await input.jpeg
   preview.src=url
   preview.hidden=false
   if(input.form.elements.remove)input.form.elements.remove.checked=false
  }catch{input.value='';message('No se pudo leer la imagen. Prueba con JPEG o PNG.')}
 }
}
async function encodePhoto(file){
 if(file.size>25000000)throw Error('La imagen supera 25 MB.')
 const image=await createImageBitmap(file)
 const canvas=document.createElement('canvas'),scale=Math.min(1,1080/Math.max(image.width,image.height))
 canvas.width=Math.round(image.width*scale)
 canvas.height=Math.round(image.height*scale)
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
 image.close()
 for(const q of [.84,.68,.48,.3]){
  const url=canvas.toDataURL('image/jpeg',q)
  if(url.length<630000)return url
 }
 throw Error('Prueba con una imagen más pequeña.')
}
async function saveHair(form,obj,month){
 const old=S.hair[month]
 let photo
 if(obj.remove)photo={month,jpeg:null}
 else if(obj.image.size)photo={month,jpeg:(await form.elements.image.jpeg).split(',')[1]}
 const hasPhoto=photo?!!photo.jpeg:!!old?.photo
 if(!old&&!hasPhoto&&!obj.cm&&!obj.note.trim())throw Error('Añade una foto, una medida o una nota.')
 ;(S.days[today()]??={}).hairCare=true
 S.hair[month]={cm:obj.cm===''?null:+obj.cm,note:obj.note,photo:hasPhoto}
 await save(undefined,photo)
}

function healthGuide(key){
 const sync=data.health
 const updated=sync?.updated?new Date(sync.updated).toLocaleString('es',{timeZone:'Europe/Madrid'}):null
 const header='<p>Usa Atajos para enviar a Firulis la fecha y el total de pasos de hoy. Cada envío sustituye el total del día, incluido el manual. Hora de Madrid.</p>'
 const instructions=`<ol>
 <li>Abre <b>Atajos</b> en el iPhone y pulsa +. Añade «Buscar muestras de salud», elige <b>Pasos</b> con fecha de inicio de hoy y permite la lectura. Deja el límite desactivado.</li>
 <li>Si usas también un Apple Watch, filtra por una sola fuente. Usa «Calcular estadísticas» para sumar los valores y redondea el resultado a un entero. Comprueba el total con Salud, que puede combinar fuentes de otro modo.</li>
 <li>Añade «Fecha actual» y «Dar formato a fecha». Usa el formato personalizado <b>yyyy-MM-dd</b>.</li>
 <li>Añade «Obtener contenido de URL» con esta dirección.
 <code id="syncURL">${location.origin}/sync/steps</code>${btn('copyHealth:syncURL','Copiar URL','compact')}
 </li>
 <li>Elige <b>POST</b>. En Cabeceras añade <b>Authorization</b> con el valor completo que copias al generar la clave, incluido Bearer.</li>
 <li>En Cuerpo de la solicitud elige <b>JSON</b>. Añade <b>steps</b> de tipo Número con la suma redondeada y <b>date</b> de tipo Texto con la fecha formateada.</li>
 <li>Ejecuta el atajo, acepta los permisos y comprueba la última sincronización aquí. En Automatización puedes programarlo cada noche antes de medianoche. iOS puede exigir desbloquear el teléfono.</li>
 </ol>`
 modal('Salud del iPhone',header+
 (sync?`<p><b>${updated?'Último envío · '+updated:'Pendiente del primer envío'}</b></p>`:'')+
 (key?`<p>Clave de escritura de pasos. Solo se muestra ahora. No la compartas.</p>
 <code hidden id="syncKey">Bearer ${key}</code>${btn('copyHealth:syncKey','Copiar autorización','primary full')}`:
 btn('connect',sync?'Renovar clave':'Generar clave de pasos','primary full'))+
 instructions+(sync?btn('disconnect','Desconectar Salud','danger full'):''))
 sheet.scrollTop=0
}
async function linkHealth(action){
 if(data.health&&!confirm('El atajo actual dejará de funcionar. ¿Continuar?'))return
 const result=await api('steps/link',{action})
 data.health=result.linked?{updated:null}:null
 healthGuide(result.key)
}
async function copyHealth(id){
 const el=document.getElementById(id)
 try{
  await navigator.clipboard.writeText(el.textContent)
  sheet.querySelector('[data-a="copyHealth:'+id+'"]').textContent='✓ Copiado'
 }catch{el.hidden=false;el.style.userSelect='all'}
}
