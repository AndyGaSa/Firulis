const zodiacSigns=[
 ['aries','Aries','♈'],['tauro','Tauro','♉'],['geminis','Géminis','♊'],
 ['cancer','Cáncer','♋'],['leo','Leo','♌'],['virgo','Virgo','♍'],
 ['libra','Libra','♎'],['escorpio','Escorpio','♏'],['sagitario','Sagitario','♐'],
 ['capricornio','Capricornio','♑'],['acuario','Acuario','♒'],['piscis','Piscis','♓']
]
function dailyHoroscope(date,sign='tauro',feed=null){
 if(sign==='off')return null
 const [id,name,symbol]=zodiacSigns.find(([id])=>id===sign)||zodiacSigns[1]
 const current=feed?.date===date
 return {name,symbol,title:current&&feed.available&&typeof feed.headlines?.[id]==='string'?feed.headlines[id]:null,unavailable:current&&!feed.available}
}
if(typeof module!=='undefined')module.exports={zodiacSigns,dailyHoroscope}
