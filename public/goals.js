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
 targetInput('Mi meta diaria','target',S.steps,200000),'steps')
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
