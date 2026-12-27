function destination(place){
 const palm=`<path d="M0 0Q-10-28 1-59" fill="none" stroke="#996046" stroke-width="5"/><path fill="#307c64" d="M1-59Q-22-70-29-44Q-9-56 1-59Q-17-45-8-30Q-3-47 1-59Q17-50 24-37Q28-58 1-59Q19-68 30-58Q19-78 1-59Q-3-85-23-76Z"/>`
 const spire=(x,y)=>`<g transform="translate(${x} ${y})"><path d="M-9 90L-6 28L0 0L6 28L9 90" fill="#be785d"/><path d="M0 30V67" stroke="#81534e" stroke-width="4" stroke-dasharray="6 3"/><circle r="4" fill="#ffb332"/></g>`
 const arcs=Array.from({length:7},(_,i)=>`<path transform="translate(${i*19} 0)" d="M0 121V99Q8 84 16 99V121" fill="#97584d"/>`).join('')
 switch(place){
 case 'alcala':return `<rect width="260" height="176" fill="#ffdfc7"/><path fill="#df9973" d="M0 76H260V126H0Z"/><path fill="#b35441" d="M0 80L12 62H250L260 80Z"/>
 <path fill="#f3bd87" d="M0 83H260V89H0Z"/><g>${arcs}<g transform="translate(135)">${arcs}</g></g>
 <path fill="#bc7056" d="M26 82V42H56V82Z"/><path fill="#584c65" d="M20 43L35 28L41 6L47 28L62 43Z"/>
 <circle cx="41" cy="58" r="9" fill="#fff5da"/><path d="M41 51V58L46 61" stroke="#825043" fill="none" stroke-width="2"/>
 <path fill="#e89c7c" d="M0 122H260V176H0Z"/><path fill="#ffd7a3" d="M0 136H260V176H0Z"/>
 <g stroke="#493741" fill="none" stroke-width="2"><path d="M171 32q7-7 14 0q7-7 14 0m-1 12q5-5 10 0q5-5 10 0"/></g>`
 case 'bcn':return `<rect width="260" height="176" fill="#b5e3fa"/><circle cx="202" cy="40" r="24" fill="#ffedac"/>
 <path fill="#a2bccf" d="M0 75Q56 24 126 80T260 61V120H0Z"/>
 ${spire(20,40)}${spire(36,24)}${spire(52,24)}${spire(68,40)}
 <path fill="#f1bc85" d="M22 114L44 65L66 114Z"/>
 <path fill="#d78a6b" d="M0 99H172V80H202V94H216V70H260V130H0Z"/>
 <path d="M0 120Q52 106 120 127T260 104V176H0" fill="#fff2cd"/>
 <path d="M0 126Q52 112 120 133T260 110" fill="none" stroke="#309eb2" stroke-width="10" stroke-dasharray="9 3"/>
 <path d="M0 142Q45 125 120 145T260 126V176H0" fill="#f4b77a"/>`
 case 'rio':return `<rect width="260" height="176" fill="#a6e9ff"/><circle cx="52" cy="40" r="24" fill="#fff6ad"/>
 <path d="M0 94Q44 54 116 93T183 80Q213-18 236 77L260 100V123H0Z" fill="#538e86"/>
 <path d="M0 94Q78 108 260 95V176H0Z" fill="#2ebeca"/>
 <path d="M0 119Q164 159 260 108V176H0Z" fill="#ffe5aa" stroke="white" stroke-width="5"/>
 <g transform="translate(33 140) scale(1.25)">${palm}</g>
 <path d="M0 163q12-10 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0" stroke="#453c49" stroke-width="6" fill="none"/>`
 case 'tigre':return `<rect width="260" height="176" fill="#ffdfab"/><circle cx="60" cy="50" r="28" fill="#fff5ca"/>
 <path fill="#659775" d="M0 73Q20 21 51 71Q70 42 100 80T170 68Q189 35 210 64Q236 9 260 62V120H0Z"/>
 <rect y="100" width="260" height="76" fill="#7fbeb4"/>
 <path d="M14 110V86M60 110V86M228 107V84" stroke="#855545" stroke-width="5"/>
 <path d="M9 65H66V95H9Z" fill="#d75a45"/><path d="M3 66L38 44L73 66Z" fill="#663f38"/><path d="M16 74H28V86H16ZM45 74H58V86H45Z" fill="#ffefc7"/>
 <path d="M10 120h46m140-6h36m-206 7H9" stroke="#fff1ba" stroke-width="3"/>
 <path fill="#ebb281" d="M0 133H260V176H0Z"/><path d="M0 150H260M0 167H260" stroke="#c68966" stroke-width="2"/>`
 default:return ''
 }
}
function stage(peak){return peak>=6?'Adulto':peak>=3?'Joven':'Bebé'}
function lemon({peak=1,wear={}}={},feeling='calm',dirt=0){
 const sad=['low','sad'].includes(feeling)
 const has=key=>Object.values(wear).includes(key)
 const baby=peak<3,adult=peak>=6,night=has('night'),beach=has('beach')
 const colors=night?['#40356e','#6b5b9e','#8983ce']:beach?['#a8e7f2','#51bfcb','#ffdda4']:['#e8e1ff','#c4b8ef','#aa9be0']
 const eye=x=>`<g transform="translate(${x} 0)">${sad?'<path d="M-5-3Q0 3 5-3" fill="none"/><path d="M0 4q-7 11 0 11q7 0 0-11" fill="#6fcaff" stroke="none"/>':has('love')?'<path fill="#f45372" stroke="none" d="M0 5C-21-9 -5-15 0-7C6-15 21-9 0 5"/>':has('happy')?'<path fill="none" d="M-5 0Q0-10 5 0"/>':'<ellipse rx="4.3" ry="8"/><circle fill="white" stroke="none" cx="2" cy="-3" r="2"/>'}</g>`
 return `<svg class="lemon ${feeling}" data-emote="${sad?'sigh':'play'}" role="img" aria-label="Limón ${stage(peak)}${has('marlon')?' con Marlon':''}" viewBox="0 0 260 176">
 <rect width="260" height="176" fill="${colors[0]}"/>
 <circle cx="207" cy="40" r="23" fill="#fff2bb"/>${night?'<circle cx="197" cy="31" r="21" fill="#40356e"/>':''}
 <path d="M0 110Q50 84 120 108T260 90V176H0Z" fill="${colors[1]}"/>
 <path d="M0 127Q62 144 128 126T260 128V176H0Z" fill="${colors[2]}"/>
 <g fill="#fff" opacity=".85">${[[33,26],[69,43],[172,29],[233,79],[24,107],[88,15],[190,73]].map(([x,y])=>`<path transform="translate(${x} ${y})" d="M0-6Q1 0 5 0Q0 1 0 6Q-1 0-5 0Q0-1 0-6"/>`).join('')}</g>
 <g fill="#fff4b1">${[12,36,73,176,213,236].map((x,i)=>`<ellipse cx="${x}" cy="${139+i%3*12}" rx="4" ry="2"/>`).join('')}</g>
 <ellipse cx="132" cy="149" rx="0" ry="0" fill="#342458" opacity=".18"/>
 ${destination(wear.Fondos)}
 <ellipse cx="130" cy="158" rx="60" ry="5" fill="#382442" opacity=".14"/>
 ${has('marlon')?`<g transform="translate(193 111)"><g class="puppy" stroke="#673927" stroke-width="2.4" stroke-linecap="round" fill="#ce824a">
 <path class="tail" d="M15 5Q38-13 31 1Q27 11 14 12"/>
 <rect x="-14" width="36" height="20" rx="10"/><path d="M-11 13v9q4 5 8 0v-7m14 0v7q4 5 8 0v-9"/>
 <path stroke="#e95158" stroke-width="5" d="M-15 6h16"/>
 <rect x="-25" y="-20" width="34" height="29" rx="13" fill="#ffdda5"/>
 <path d="M-20-19Q-36-20-32-3Q-24 5-20-19M3-18Q18-17 13-1Q6 2 3-18"/>
 <path stroke-width="4" d="M-17-8v1m17-1v1"/><ellipse cx="-9" cy="0" rx="9" ry="6" fill="white" stroke="none"/><ellipse cx="-9" cy="-2" rx="3" ry="1.5" fill="#482c22"/></g></g>`:''}
 <g transform="translate(130 156) scale(${baby?.83:adult?.945:.90})" stroke="#291f28" stroke-width="3.3" stroke-linejoin="round" stroke-linecap="round" fill="#291f28">
 <g class="bob">
 <g transform="translate(0 ${baby?-70:adult?-84:-77})">
 <g fill="none" stroke-width="10"><path d="M-19 30Q-31 45-14 ${baby?53:adult?67:60}M12 30L9 ${baby?54:adult?68:61}"/>
 <path stroke="#ffdb1c" stroke-width="4" d="M-19 30Q-31 45-14 ${baby?53:adult?67:60}M12 30L9 ${baby?54:adult?68:61}"/></g>
 <g transform="translate(0 ${baby?56:adult?70:63})" fill="#77de54">
 <path d="M-26-8Q-15-13-7-8L-5 0Q0 15-13 15H-39Q-49 14-44 4Q-40-4-26-4Z"/>
 <path d="M0-7Q10-11 20-7L19-2Q38-5 40 9Q41 16 32 16H3Q-7 16-4 5L0-2Z"/>
 <path stroke="white" opacity=".8" d="M-36 5l4-2M25 3l5 2"/>
 </g>
 <g stroke-width="12" fill="none"><path d="M-36 7Q-56 24-59-9M35 0Q67 17 49 29"/><path d="M-36 7Q-56 24-59-9M35 0Q67 17 49 29" stroke="#ffdd21" stroke-width="5"/></g>
 ${has('flag')?`<g transform="translate(-59 -13) rotate(-5)"><path d="M0 22V-62"/><g class="wave"><path d="M0-60C-22-70-34-51-55-60V-24C-34-15-22-34 0-24Z" fill="#70c3fa" stroke-width="2"/><path d="M0-48C-22-58-34-39-55-48V-36C-34-27-22-46 0-36Z" fill="white" stroke="none"/><circle cx="-28" cy="-42" r="5" fill="#ffb629" stroke="none"/></g></g>`:''}
 <g fill="#fffafa">
 ${has('flag')?'<rect x="-69" y="-19" width="21" height="19" rx="8"/>':`<g class="glove" transform="translate(-58 -10)"><path d="M-8 3Q-22-5-15-15L-11-17L-23-32Q-26-43-17-40L-3-24Q5-35 12-29Q15-25 8-20L5-6Q5 4-8 3Z"/><path d="M-15-14Q-11-24-5-16T-10-10M-12 3Q0 8 6-4" fill="none"/></g>`}
 <path d="M37 18Q44 13 51 24Q64 25 58 34Q57 44 43 41Q23 36 37 18Z"/>
 <path d="M57 33Q45 33 46 26" fill="none"/>
 </g>
 <g transform="rotate(${sad?2:17}) scale(${baby?1.06:1} ${baby?.95:1})">
 <path fill="#ffe01b" d="M-9-44Q0-60 11-45C56-36 54 35 10 43Q0 57-10 44C-53 34-56-35-9-44Z"/>
 <path fill="#fff06c" stroke="none" d="M-8-42Q0-55 9-43C37-33 34 31-13 36Q-47 28-39-13Q-32-37-8-42"/>
 <path fill="none" stroke="#fffbd0" stroke-width="6" d="M-31-10Q-28-25-17-32"/>
 <g fill="#e2b712" stroke="none"><circle cx="26" cy="-24" r="2.8"/><circle cx="20" cy="-29" r="1.7"/><circle cx="12" cy="33" r="2.5"/><circle cx="19" cy="29" r="1.7"/></g>
 <g class="leaf"><path fill="#935a44" d="M-2-49L-8-64L1-65L3-49Z"/><path fill="#72df56" d="M2-49Q13-79 45-72Q38-45 2-49Z"/><path d="M4-50Q18-61 36-67" stroke-width="2.4" fill="none"/></g>
 </g>
 ${baby?`<g class="diaper" stroke-width="2.6">
 <path fill="#fffdf8" d="M-43 15Q-7 27 35 19Q35 36 21 41Q14 42 8 47Q2 51-10 48Q-18 44-27 43Q-41 39-43 15Z"/>
 <path fill="#d2e7fa" d="M-43 15Q-8 26 35 19L34 26Q-8 34-42 22Z"/>
 <path d="M-34 39Q-20 35-13 47M8 46Q13 35 24 39" stroke="#91b8db" stroke-width="2" fill="none"/>
 <path d="M-40 23L-26 26L-28 32L-39 30ZM32 26L20 28L21 34L31 32Z" stroke="#5b6584" stroke-width="1.6" fill="#abd8ff"/>
 <path d="M-5 41C-16 34-8 30-5 34C-2 30 6 34-5 41" fill="#f297a8" stroke="none"/>
 </g>`:''}
 ${dirt?grime(dirt):''}
 <g transform="translate(-6 -3) rotate(7)">
 <g class="face">
 <g class="blink"><g class="eyeL">${eye(-9)}</g><g class="eyeR">${eye(7)}</g></g>
 <path class="winkLine" d="M2 1Q7-4 12 1" fill="none"/>
 <path class="joyEyes" d="M-15 0Q-10-9-5 0M2 0Q7-9 12 0" fill="none"/>
 <g class="mouth">
 <path class="smile" d="M-17 9Q-3 27 16 8" stroke-width="2.7" fill="none"/>
 <path class="grin" d="M-17 9Q-1 22 17 7Q5 32-13 16Z" stroke-width="2"/>
 <g class="tongue"><path d="M1 17C3 11 8 4 12 7Q17 10 10 17L6 19Z" fill="#ff8390" stroke-width="1.8"/><path d="M7 16L10 11" fill="none" stroke="#c74768" stroke-width="1.3"/></g>
 <ellipse class="gasp" cy="14" rx="4" ry="5"/>
 <path class="frown" d="M-11 16Q0 5 10 16" fill="none"/>
 </g>
 <g class="rosy" fill="#ff9172" stroke="none"><ellipse cx="-21" cy="6" rx="5" ry="3"/><ellipse cx="19" cy="6" rx="5" ry="3"/></g>
 </g></g>
 <path class="affection" d="M39-35C15-53 34-65 39-52C48-68 61-52 39-35" fill="#ff6684" stroke-width="2.5"/>

 ${has('cap')?'<path d="M-33-29Q-28-73 16-61Q34-58 36-29" fill="#ed819f"/><rect x="-38" y="-36" width="76" height="15" rx="7" fill="#ffafc5"/><circle cx="4" cy="-66" r="10" fill="#fff"/>':has('crown')?'<path d="M-25-33L-33-63L-13-49L0-71L13-49L33-63L25-33Z" fill="#ffab31"/><circle cy="-45" r="5" fill="#ea6992"/>':''}
 ${has('shades')||has('round')?`<g stroke="#312846" fill="${has('round')?'none':'#42395f'}"><path d="M-5-3h10M-32-4h-12M32-4h12"/>${[-19,19].map(x=>`<rect x="${x-13}" y="-12" width="26" height="24" rx="${has('round')?13:7}"/>`).join('')}${has('shades')?'<path stroke="white" d="M-25-2l5-5M13-2l5-5"/>':''}</g>`:''}
 </g></g></g></svg>`
}
function shop(preview){
 const pet=S.pet
 const chosen=preview&&items[preview],slot=chosen?.[0]
 const look=chosen?{...pet,wear:{...pet.wear,[slot]:preview}}:pet
 const equipped=pet.wear[slot]===preview,owned=pet.owned.includes(preview)
 const action=owned?(equipped?'Quitar':'Equipar'):'Comprar · '+chosen?.[2]+' monedas'
 modal('Tienda del limón',`<div class="scene">${lemon(look,preview?'calm':mood(),dirtLevel(S,today()))}</div>
 <div class="row"><b>${stage(pet.peak)}</b><b class="cash">● ${pet.coins} monedas</b></div>
 <small>+10 monedas por cada nivel nuevo. Joven en el 3 y adulto en el 6. Si bajas de nivel, tu limón se entristece. Un cuidado de hoy lo anima. Conservas tus compras.</small>
 ${chosen?`<div class="row selection"><b>${chosen[1]}</b>${!owned&&pet.coins<chosen[2]?'<small>Faltan '+(chosen[2]-pet.coins)+' monedas</small>':btn('equip:'+preview,action,'primary compact')}</div>`:'<p>Prueba cualquier artículo. Solo gastarás monedas al comprarlo.</p>'}
 <div class="goods">${Object.entries(items).map(([id,[group,title,price]])=>btn('try:'+id,`<small>${group}</small><span class="sample" aria-hidden="true">${lemon({peak:pet.peak,wear:{[group]:id}})}</span>${title}<small>● ${price} monedas ${pet.wear[group]===id?'· ✓ En uso':pet.owned.includes(id)?'· Tuyo':''}</small>`,id===preview?'active':'')).join('')}</div>`)
 sheet.scrollTop=0
}

// Idle gestures are local only. They never change the user's points or inventory.
function emote(svg,reason){
 if(!svg)return
 const down=svg.matches('.sad,.low')
 const choices=reason==='reward'?['delight']:reason==='touch'?['delight','kiss','wink','giggle']:
  down?['sigh','sniff']:['calm','play','wink','giggle','look','surprise']
 const pool=choices.filter(x=>x!==svg.dataset.emote)
 svg.dataset.emote=pool[Math.floor(Math.random()*pool.length)]||choices[0]
 if(reason){
  svg.dataset.until=Date.now()+2200
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   svg.querySelector('.bob').animate([{transform:'translateY(0)'},{transform:'translateY(-8px) rotate(4deg)'},{transform:'translateY(0)'}],{duration:480,easing:'ease-out'})
  }
 }
}
function idle(){
 if(!document.hidden){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  document.querySelectorAll('.portrait .lemon,.welcome .lemon,dialog[open] .scene .lemon').forEach(svg=>{
   if(+svg.dataset.until>Date.now())return
   if(reduced&&!svg.dataset.until)return
   if(svg.dataset.until){
    delete svg.dataset.until
    svg.dataset.emote=svg.matches('.sad,.low')?'sigh':'play'
   }else emote(svg)
  })
 }
 setTimeout(idle,2100+Math.random()*1800)
}
if(typeof document!=='undefined')setTimeout(idle,3000)

function grime(level){
 const patches=[[-30,-14,1],[24,9,.85],[8,-30,1.15],[-25,12,.6],[31,-11,.7],[-13,-28,.5]]
 return '<g class="grime" stroke="none" fill="#88502e" opacity=".77">'+
 patches.slice(0,level*2).map(([x,y,size],i)=>`<g transform="translate(${x} ${y}) rotate(${i*57}) scale(${size})">
 <path d="M-7 1Q-9-5-4-5Q-1-10 3-5Q10-6 7 0Q10 5 4 5Q2 9-2 5Q-8 7-7 1Z"/>
 <circle cx="7" cy="-9" r="2"/><circle cx="-5" cy="9" r="1.6"/></g>`).join('')+'</g>'
}
