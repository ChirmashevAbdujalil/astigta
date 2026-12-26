// Do'kon va qahramon ko'rinishi. Yangi buyum qo'shish uchun ITEMS ga qator qo'shing: [id, nom, narx, xususiyatlar]
const $=i=>document.getElementById(i),el=(t,x,f)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(f){e.type='button';e.onclick=f}return e};
export const ITEMS={
shirt:['Ko‘ylak',[['ko_k','Ko‘k',0,{s:0x2456a6}],['qizil','Qizil',0,{s:0xc0392b}],['yashil','Yashil',40000,{s:0x1f8f55}],['qora','Qora',40000,{s:0x23262d}],['oq','Oq',40000,{s:0xeef0f2}],['sariq','Sariq',50000,{s:0xf0b429}],['pushti','Pushti',50000,{s:0xe0609a}],['atlas','Atlas',150000,{s:0xc2266b,atlas:1}]]],
pants:['Shim',[['toq','To‘q',0,{l:0x23283a}],['jinsi','Jinsi',30000,{l:0x3b5f94}],['kulrang','Kulrang',30000,{l:0x7c828c}],['oq_sh','Oq',40000,{l:0xe4e4de}]]],
hat:['Bosh kiyim',[['doppi','Do‘ppi',0,{hat:'doppi'}],['yoq','Bosh kiyimsiz',0,{hat:''}],['kepka','Kepka',60000,{hat:'kepka'}],['telpak','Telpak',90000,{hat:'telpak'}],['romol','Ro‘mol',70000,{hat:'romol'}],['quloqchin','Naushnik',120000,{hat:'quloqchin'}],['diplom','Bitiruvchi qalpog‘i',300000,{hat:'diplom'}]]],
hair:['Soch',[['qisqa','Qisqa',0,{f:0}],['uzun','Uzun',0,{f:1}]]],
extra:['Taqinchoq',[['yo_q','Yo‘q',0,{}],['kozoynak','Ko‘zoynak',50000,{gl:0x15171c}],['tilla','Tilla ko‘zoynak',180000,{gl:0xe0a92a}]]],
bag:['Sumka',[['jigar','Jigarrang',0,{bag:1}],['sumkasiz','Sumkasiz',0,{bag:0}],['qora_s','Qora',30000,{bag:1,bagc:0x23262d}],['kok_s','Ko‘k',30000,{bag:1,bagc:0x2a6fb5}],['yashil_s','Yashil',30000,{bag:1,bagc:0x2f8a4e}]]],
car:['Mashina',[['damas_oq','Damas, oq',0,{k:'damas',c:0xf4f5f3,max:26}],['damas_sariq','Damas, sariq',100000,{k:'damas',c:0xf2c21b,max:26}],['damas_qora','Damas, qora',150000,{k:'damas',c:0x23262d,max:27}],['sedan','Sedan, ko‘k',600000,{k:'nexia',c:0x1f56a8,max:30}],['sport','Sport mashina',1500000,{k:'sport',c:0xd8261c,max:35}]]]};
const FREE=Object.fromEntries(Object.entries(ITEMS).map(([k,v])=>[k,v[1][0]])),find=(k,id)=>ITEMS[k][1].find(i=>i[0]===id)??FREE[k];
export const look=w=>{const o={};for(const k in ITEMS)if(k!='car')Object.assign(o,find(k,w?.[k])[3]);return o},ride=w=>find('car',w?.car)[3];
// A: money, profile, apply(wear), save(), beep, allowed()
export function makeShop(A){let tab='shirt',tryOn=null,sel=null;const wear=()=>tryOn??A.profile.wear;
const som=n=>String(n).replace(/\B(?=(\d{3})+$)/g,' ')+' so‘m',own=i=>i[2]===0||A.profile.own.includes(i[0]);
function draw(){$('st').replaceChildren(...Object.entries(ITEMS).map(([k,v])=>{const b=el('button',v[0],()=>{tab=k;reset();draw()});b.setAttribute('aria-pressed',k==tab);return b}));$('sc').textContent=som(A.money);
$('sg').replaceChildren(...ITEMS[tab][1].map(i=>{const b=el('button',i[1],()=>{sel=i;tryOn={...A.profile.wear,[tab]:i[0]};A.apply(tryOn);draw()});b.append(el('small',own(i)?(find(tab,A.profile.wear[tab])[0]==i[0]?'tanlangan':'seniki'):som(i[2])));b.setAttribute('aria-pressed',find(tab,wear()[tab])[0]==i[0]);return b}));
const s=sel,worn=s&&find(tab,A.profile.wear[tab])[0]==s[0];$('sy').hidden=!s||worn;if(s&&!worn){const o=own(s);$('sy').disabled=!o&&A.money<s[2];$('sy').textContent=o?(tab=='car'?'Shuni minaman':'Kiyaman'):A.money<s[2]?`Yana ${som(s[2]-A.money)} kerak`:`Sotib olish: ${som(s[2])}`}}
const reset=()=>{sel=null;if(tryOn){tryOn=null;A.apply(A.profile.wear)}};
$('sy').onclick=()=>{const i=sel;if(!i)return;if(!own(i)){if(A.money<i[2])return;A.money-=i[2];A.profile.own.push(i[0]);A.beep(660,880,1100)}else A.beep(500,700);A.profile.wear={...A.profile.wear,[tab]:i[0]};tryOn=null;sel=null;A.apply(A.profile.wear);A.save();draw()};
const close=()=>{reset();$('sp').hidden=true;A.closed()};$('sx').onclick=close;
return{open(){const w=A.allowed();if(w!==true)return A.say(w);sel=null;$('sp').hidden=false;draw()},close,get isOpen(){return!$('sp').hidden},get car(){return tab=='car'}}}
