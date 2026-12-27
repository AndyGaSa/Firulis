function stage(peak){return peak>=6?'Adulto':peak>=3?'Joven':'Bebé'}
function lemon({peak=1,wear={}}={},feeling='calm'){
 const sad=['low','sad'].includes(feeling)
 const has=key=>Object.values(wear).includes(key)
 const baby=peak<3,adult=peak>=6,night=has('night'),beach=has('beach')
 const colors=night?['#40356e','#6b5b9e','#8983ce']:beach?['#a8e7f2','#51bfcb','#ffdda4']:['#e8e1ff','#c4b8ef','#aa9be0']
 const eye=x=>`<g transform="translate(${x} 0)">${sad?'<path d="M-5-3Q0 3 5-3" fill="none"/><path d="M0 4q-7 11 0 11q7 0 0-11" fill="#6fcaff" stroke="none"/>':has('love')?'<path fill="#f45372" stroke="none" d="M0 5C-21-9 -5-15 0-7C6-15 21-9 0 5"/>':has('happy')?'<path fill="none" d="M-5 0Q0-10 5 0"/>':'<ellipse rx="4" ry="6"/><circle fill="white" stroke="none" cx="-1" cy="-2" r="1.7"/>'}</g>`
 return `<svg class="lemon ${feeling}" role="img" aria-label="Limón ${stage(peak)}${has('marlon')?' con Marlon':''}" viewBox="0 0 260 176">
 <rect width="260" height="176" fill="${colors[0]}"/>
 <circle cx="207" cy="40" r="23" fill="#fff2bb"/>${night?'<circle cx="197" cy="31" r="21" fill="#40356e"/>':''}
 <path d="M0 110Q50 84 120 108T260 90V176H0Z" fill="${colors[1]}"/>
 <path d="M0 127Q62 144 128 126T260 128V176H0Z" fill="${colors[2]}"/>
 <g fill="#fff" opacity=".85">${[[33,26],[69,43],[172,29],[233,79],[24,107],[88,15],[190,73]].map(([x,y])=>`<path transform="translate(${x} ${y})" d="M0-6Q1 0 5 0Q0 1 0 6Q-1 0-5 0Q0-1 0-6"/>`).join('')}</g>
 <g fill="#fff4b1">${[12,36,73,176,213,236].map((x,i)=>`<ellipse cx="${x}" cy="${139+i%3*12}" rx="4" ry="2"/>`).join('')}</g>
 <ellipse cx="132" cy="149" rx="54" ry="7" fill="#342458" opacity=".18"/>
 ${has('marlon')?`<g transform="translate(193 111)"><g class="puppy" stroke="#673927" stroke-width="2.4" stroke-linecap="round" fill="#ce824a">
 <path class="tail" d="M15 5Q38-13 31 1Q27 11 14 12"/>
 <rect x="-14" width="36" height="20" rx="10"/><path d="M-11 13v9q4 5 8 0v-7m14 0v7q4 5 8 0v-9"/>
 <path stroke="#e95158" stroke-width="5" d="M-15 6h16"/>
 <rect x="-25" y="-20" width="34" height="29" rx="13" fill="#ffdda5"/>
 <path d="M-20-19Q-36-20-32-3Q-24 5-20-19M3-18Q18-17 13-1Q6 2 3-18"/>
 <path stroke-width="4" d="M-17-8v1m17-1v1"/><ellipse cx="-9" cy="0" rx="9" ry="6" fill="white" stroke="none"/><ellipse cx="-9" cy="-2" rx="3" ry="1.5" fill="#482c22"/></g></g>`:''}
 <g transform="translate(130 147) scale(${baby?.76:adult?1:.9})" stroke="#5b3b27" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round" fill="#523321">
 <path d="M-17-19V-3h-8M17-19V-3h8" stroke-width="6" fill="none"/>
 <g class="bob">
 <path d="M-45-49Q-68-33-60-29Q-54-26-41-39M40-50Q62-57 58-67Q51-72 44-59" fill="#ffd42c"/>
 ${has('flag')?`<g transform="translate(-60 -32) rotate(-8)"><path d="M0 7V-86"/><g class="wave"><path d="M0-83C-22-93-35-74-58-83V-46C-35-37-22-56 0-46Z" fill="#73c9ff" stroke="none"/><path d="M0-71C-22-81-35-62-58-71V-58C-35-49-22-68 0-58Z" fill="white" stroke="none"/><circle cx="-29" cy="-64" r="5" fill="#ffbd27" stroke="none"/></g></g>`:''}
 <g transform="translate(0 ${baby?-53:adult?-64:-59})">
 <g transform="scale(1 ${baby?.88:adult?1.08:1})">
 <path d="M-10-47Q-2-63 9-48C59-41 64 32 12 43Q0 57-10 44C-63 37-63-33-10-47Z" fill="#ffdb32"/>
 <path fill="#ffeb63" stroke="none" d="M-10-45Q-2-58 8-46C40-42 52 3 26 23S-37 34-44 4Q-48-33-10-45"/>
 <path d="M-33-19Q-29-28-21-30" fill="none" stroke="#fff9ba" stroke-width="6"/>
 <g class="leaf"><path d="M1-49Q5-76 35-68Q31-46 1-49" fill="#6ccc82"/><path d="M3-50L20-60" stroke="#348963" stroke-width="2"/></g>
 </g>
 <g class="blink">${eye(-18)}${eye(18)}</g>
 <g fill="#ff9981" stroke="none"><ellipse cx="-29" cy="10" rx="7" ry="4"/><ellipse cx="29" cy="10" rx="7" ry="4"/></g>
 ${sad?'<path d="M-7 13Q0 3 7 13" fill="none"/>':feeling==='cheer'||has('happy')?'<path d="M-8 6H8Q0 25-8 6" fill="#ee7980"/>':'<path d="M-6 7Q0 16 6 7" fill="none"/>'}
 ${baby?'<path d="M-22 27Q0 38 22 27Q1 60-22 27" fill="#fffdf3"/><circle cy="36" r="3" fill="#eb8ba1" stroke="none"/>':''}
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
 modal('Mi limón',`<div class="scene">${lemon(look,preview?'calm':mood())}</div>
 <div class="row"><b>${stage(pet.peak)}</b><b class="cash">● ${pet.coins} monedas</b></div>
 <small>+10 monedas por cada nivel nuevo. Joven en el 3 y adulto en el 6. Si bajas de nivel, tu limón se entristece. Un cuidado de hoy lo anima. Conservas tus compras.</small>
 ${chosen?`<div class="row selection"><b>${chosen[1]}</b>${!owned&&pet.coins<chosen[2]?'<small>Faltan '+(chosen[2]-pet.coins)+' monedas</small>':btn('equip:'+preview,action,'primary compact')}</div>`:'<p>Toca un artículo para probártelo.</p>'}
 <div class="goods">${Object.entries(items).map(([id,[group,title,price]])=>btn('try:'+id,`<small>${group}</small>${title}<small>${pet.wear[group]===id?'✓ En uso':pet.owned.includes(id)?'En tu colección':'● '+price}</small>`,id===preview?'active':'')).join('')}</div>`)
 sheet.scrollTop=0
}
