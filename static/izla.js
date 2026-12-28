// Uyni topish: joy nomini xatosi bilan ham qidirish, xarita havolasi yoki koordinatani o'yin nuqtasiga aylantirish, GPS.
// Hisob-kitob shu brauzerda. GPS koordinatasining o'zi yuborilmaydi, faqat qahramonning o'yindagi joyi (game.js joyim).
const LAT=40.773954,LON=72.337124,KX=111320*Math.cos(LAT*Math.PI/180),KY=111050,A=47.2*Math.PI/180,C=Math.cos(A),S=Math.sin(A);
// tools/city.py dagi to_game bilan bir xil
export const oyinga=(lat,lon)=>{const x=(lon-LON)*KX,y=(lat-LAT)*KY;return[x*C-y*S,-(x*S+y*C)-8]};
const KIR={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'j',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'s',ч:'ch',ш:'sh',щ:'sh',ъ:'',ы:'i',ь:'',э:'e',ю:'yu',я:'ya',ў:'o',қ:'q',ғ:'g',ҳ:'h'};
// tutuq belgisi, kirill yozuvi, x/h va w/sh farqi qidiruvga ta'sir qilmaydi
export const oddiy=t=>t.toLowerCase().replace(/[а-яёўқғҳ]/g,c=>KIR[c]??c).replace(/['’`‘ʻʼ"“”«»]/g,'').replace(/x/g,'h').replace(/w/g,'sh').replace(/[^a-z0-9]+/g,' ').trim();
const TASH=/^(kocha|kochasi|kuchasi|kucha|ulitsa|ul|street|mahalla|mahallasi|mfy|mahala|qishloq|qishlogi|tuman|tumani|shahar|shahri|shahr)$/;
// ikki so'z orasidagi farq birdan oshmaydimi (harf almashgan, tushib qolgan yoki ortiqcha)
const yaqin=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,n=0;while(i<a.length&&j<b.length){if(a[i]==b[j]){i++;j++;continue}if(++n>1)return false;if(a.length==b.length){if(a[i]==b[j+1]&&a[i+1]==b[j]){i+=2;j+=2}else{i++;j++}}else if(a.length>b.length)i++;else j++}return n+(a.length-i)+(b.length-j)<2};
// so'rov bo'yicha moslik: 0 — mos emas, 1 — xatosi bor, 2 — ichida bor, 3 — boshlanadi, 4 — aynan
export function izlagich(savol){const q=oddiy(savol);if(!q)return()=>1;const W=q.split(' '),K=W.filter(w=>!TASH.test(w)),so=K.length?K:W,keng=!K.length;return nom=>{const t=oddiy(nom);if(t==q)return 4;const N=t.split(' ');if(t.startsWith(q)||N.filter(w=>!TASH.test(w)).join(' ')==so.join(' '))return 3;if(t.includes(q)||so.every(w=>N.some(n=>n.startsWith(w))))return 2;return!keng&&so.every(w=>N.some(n=>w.length>4&&(yaqin(w,n)||n.length>w.length&&yaqin(w,n.slice(0,w.length)))||w.length<5&&n==w))?1:0}}
const F='(-?\\d{1,3}[.,]\\d{3,})';
const joyla=(a,b)=>{a=+String(a).replace(',','.');b=+String(b).replace(',','.');return a>35&&a<46&&b>55&&b<80?[a,b]:b>35&&b<46&&a>55&&a<80?[b,a]:null};
// matndan koordinata: oddiy son, 40°46'58"N ko'rinishi, Google, Yandex, OpenStreetMap, 2GIS havolasi. Topilmasa null, qisqa havola bo'lsa 'qisqa'
export function koordinata(matn){let t=matn.trim();if(!t)return null;if(/(maps\.app\.goo\.gl|goo\.gl\/maps|yandex\.\w+\/(maps\/)?-\/|2gis\.\w+\/.*\/go\/|go\.2gis)/i.test(t))return'qisqa';try{t=decodeURIComponent(t)}catch{}
const d=[...t.matchAll(/(\d{1,3})\s*°\s*(\d{1,2})\s*['′’]\s*([\d.,]+)\s*(?:["″”]|'')/g)].map(m=>+m[1]+m[2]/60+m[3].replace(',','.')/3600);if(d.length>1)return joyla(d[0],d[1]);
// aniq belgi avval, xarita markazi keyin
for(const r of[`!3d${F}!4d${F}`,`(?:pt|whatshere\\[point\\]|poi\\[point\\])=${F}\\s*,[\\s+]*${F}`,`mlat=${F}&mlon=${F}`,`(?:[?&](?:q|query|ll|destination|center|m)=(?:loc:)?)${F}\\s*,[\\s+]*${F}`,`@${F},${F}`,`/${F}[,/][\\s+]*${F}`,`^\\(?${F}°?\\s*[NnEe]?\\s*[,; ]\\s*${F}`,'^(\\d\\d\\.\\d+)\\s*[, ]\\s*(\\d\\d\\.\\d+)$']){const m=t.match(new RegExp(r));if(m){const p=joyla(m[1],m[2]);if(p)return p}}return null}
// telefon turgan joy: {p:[kenglik,uzunlik], m: aniqlik} yoki xato matni
export const gps=()=>new Promise(ok=>{if(!isSecureContext||!navigator.geolocation)return ok('Joylashuvni avtomatik aniqlash faqat https manzilda ishlaydi. Turgan joyingni xaritada o‘zing belgila.');let eng=null,tam=0,w=0;const T=[],yop=v=>{if(tam)return;tam=1;navigator.geolocation.clearWatch(w);T.forEach(clearTimeout);ok(v)},son=()=>yop(eng??'Joylashuv aniqlanmadi. Ochiq joyda qayta urin yoki turgan joyingni xaritada o‘zing belgila.');
// birinchi javob ko'pincha qo'pol bo'ladi: aniqrog'i kelguncha 6 soniyagacha kutiladi
T.push(setTimeout(son,16000));w=navigator.geolocation.watchPosition(r=>{const m=Math.round(r.coords.accuracy);if(!eng){T.push(setTimeout(son,6000))}if(!eng||m<eng.m)eng={p:[r.coords.latitude,r.coords.longitude],m};if(m<=50)yop(eng)},e=>{if(e.code==1)yop('Joylashuvga ruxsat berilmagan. Brauzer sozlamasidan ruxsat ber yoki turgan joyingni xaritada o‘zing belgila.');else if(!eng)son()},{enableHighAccuracy:true,timeout:15000,maximumAge:0});if(tam)navigator.geolocation.clearWatch(w)});
