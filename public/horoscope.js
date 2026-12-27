// Original, lighthearted daily reflections. No external API or birth-date storage.
// Madrid's calendar date is supplied by the app so a headline stays put all day.
const zodiacSigns=[
 ['aries','Aries','♈'],['tauro','Tauro','♉'],['geminis','Géminis','♊'],
 ['cancer','Cáncer','♋'],['leo','Leo','♌'],['virgo','Virgo','♍'],
 ['libra','Libra','♎'],['escorpio','Escorpio','♏'],['sagitario','Sagitario','♐'],
 ['capricornio','Capricornio','♑'],['acuario','Acuario','♒'],['piscis','Piscis','♓']
]
const dailyTitles=[
 'Hoy floreces a tu ritmo','La calma es tu suerte','Un pasito vale oro',
 'Confía en lo chiquito','Haz sitio a lo bonito','Tu paz merece espacio',
 'Brilla sin tener prisa','Elige la ternura','Una pausa también suma',
 'Tu intuición pide calma','Las raíces dan fuerza','Hoy toca darte un mimo',
 'Abre espacio a la magia','Celebra lo que crece','Un gustito sin culpa',
 'Tu constancia da frutos','Escucha tu propio ritmo','Lo sencillo te abraza',
 'El sol también descansa','Quédate con lo que suma','Hoy siembra ilusión',
 'Tu energía es tu jardín','Dale tiempo a lo bonito','Respira, vas a tu ritmo',
 'Un detalle cambia el día','Tu hogar está en ti','Hoy menos es más',
 'Haz las paces con la pausa','Cuida lo que te hace bien','Que te encuentre la alegría',
 'Otro día para florecer'
]
function dailyHoroscope(date,sign='tauro'){
 if(sign==='off')return null
 const index=zodiacSigns.findIndex(([id])=>id===sign)
 const i=index<0?1:index,epoch=Math.floor(Date.parse(date+'T00:00:00Z')/86400000)
 const choice=Number.isFinite(epoch)?((epoch+i*7)%dailyTitles.length+dailyTitles.length)%dailyTitles.length:0
 const [,name,symbol]=zodiacSigns[i]
 return {name,symbol,title:dailyTitles[choice]}
}
if(typeof module!=='undefined')module.exports={zodiacSigns,dailyHoroscope}
