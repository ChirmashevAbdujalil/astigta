// Sirena va mayoqcha: YPX, tez yordam va qutqaruv mashinalarida. Yoqilganda atrofdagi mashinalar chetga oladi (city.js traffic)
export function makeSirena({car,bor,ovoz,say,el}){let t=0,o=null,g=null;const S={c:null,
bos(){const c=car();if(!c||!bor(c))return;S.c=S.c?null:c;say(S.c?'Sirena yoqildi':'Sirena o‘chdi');if(S.c)chal();else jim()},
tick(dt,avto=[]){t+=dt;const c=car();if(S.c&&(c!==S.c||!bor(c))){const e=S.c;S.c=null;jim();yon(e.g,0)}el.hidden=!(c&&bor(c));if(!el.hidden){el.textContent=S.c?'Sirenani o‘chirish':'Sirena';el.setAttribute('aria-pressed',!!S.c);yon(c.g,!!S.c)}if(S.c&&o)o.frequency.value=860+340*Math.sin(t*3.1);for(const a of avto)yon(a.g,!!a.chaqna)}};
const yon=(p,on)=>{const L=p.userData.sir;if(!L)return;const f=t*7%2;L[0].visible=!!on&&f<1&&f*4%1<.62;L[1].visible=!!on&&f>=1&&f*4%1<.62};
const chal=()=>{try{const a=ovoz();o=a.createOscillator();g=a.createGain();o.type='triangle';g.gain.value=.035;o.connect(g).connect(a.destination);o.start()}catch{o=null}},jim=()=>{try{g?.gain.setTargetAtTime(0,g.context.currentTime,.05);o?.stop(o.context.currentTime+.3)}catch{}o=g=null};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.c){S.c=null;jim()}});return S}
