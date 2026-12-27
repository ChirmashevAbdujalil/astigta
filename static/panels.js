// Menyu, reyting, yutuqlar va grafika sozlamasi oynalari
import {N,call} from './net.js';
const $=i=>document.getElementById(i),el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
export function makePanels(A){let kind='players',period='week',data=null;
const menu=v=>{$('mn').hidden=!v;if(v)A.pause()};$('mnb').onclick=e=>{e.target.blur();menu(true)};$('mnx').onclick=()=>menu(false);$('mn').onclick=e=>{if(e.target==$('mn')||e.target.tagName=='BUTTON')menu(false)};
const table=()=>{const L=data[kind],me=N.user?.id;$('rl').replaceChildren(...L.map((r,i)=>{const d=el('li'),s=el('span',r.name);if(kind=='players'){s.append(el('small',r.team));if(r.id==me)d.className='me'}else s.append(el('small',`${r.n} o‘yinchi`));d.append(el('b',i+1),s,el('em',r.p));return d}));if(!L.length)$('rl').append(el('p','Bu davrda hali hech kim ochko yig‘magan. Birinchi bo‘l!'));
$('rm').textContent=data.me?`Sen ${data.me.rank}-o‘rindasan, ${data.me.p} ochko`:'Sen hali ro‘yxatda yo‘qsan. Missiya bajar yoki o‘quv kunini tugat.'};
async function rating(){$('rt').hidden=false;$('rm').textContent='Yuklanmoqda…';$('rl').textContent='';for(const b of $('rk').children)b.setAttribute('aria-pressed',b.dataset.k==kind);for(const b of $('rp').children)b.setAttribute('aria-pressed',b.dataset.p==period);try{data=await call('rating?period='+period);table()}catch(e){$('rm').textContent=e.message}}
$('rk').onclick=e=>{if(e.target.dataset.k){kind=e.target.dataset.k;rating()}};$('rp').onclick=e=>{if(e.target.dataset.p){period=e.target.dataset.p;rating()}};
async function awards(){$('aw').hidden=false;$('al').textContent='';$('am').textContent='Yuklanmoqda…';try{const L=await call('awards');$('am').textContent=`${L.filter(a=>a.at).length} / ${L.length} ta yutuq olingan`;$('al').replaceChildren(...L.sort((a,b)=>!!b.at-!!a.at).map(a=>{const d=el('li',null,a.at?'got':''),s=el('span',a.name);s.append(el('small',a.info));if(!a.at&&a.goal>1){const p=el('i'),q=el('u');q.style.width=a.now/a.goal*100+'%';p.append(q);s.append(p)}d.append(el('b',a.icon),s,el('em',a.at?'olindi':`${a.now}/${a.goal}`));return d}))}catch(e){$('am').textContent=e.message}}
for(const[i,f]of[['rtb',rating],['rtm',rating],['awb',awards],['awm',awards]])$(i).onclick=f;$('rx').onclick=()=>$('rt').hidden=true;$('ax').onclick=()=>$('aw').hidden=true;
const Q=['past','o‘rta','yuqori'];$('gfx').onclick=()=>gfx();let busy=false;const gfx=async()=>{if(busy)return;busy=true;await A.quality((A.level()+1)%3);busy=false;label();A.say(`Grafika: ${Q[A.level()]}`)},label=()=>$('gfx').textContent=`Grafika: ${Q[A.level()]}`;label();
const D=document.documentElement;
// Telefonda o'yin faqat yonbosh holatda: to'liq ekran va burilishni qulflash (Android). Qulflab bo'lmasa (iPhone), "yonboshla" oynasi chiqadi
const tall=matchMedia('(orientation:portrait) and (pointer:coarse)'),phone=matchMedia('(pointer:coarse)');
const wide=async()=>{try{if(!document.fullscreenElement)await D.requestFullscreen?.({navigationUI:'hide'})}catch{}try{await screen.orientation?.lock?.('landscape')}catch{}};
const turn=()=>{const v=tall.matches&&A.playing();if(v&&$('tu').hidden)A.pause();$('tu').hidden=!v};tall.addEventListener('change',turn);
document.addEventListener('click',e=>{if(phone.matches&&A.playing()&&(e.target.closest('#menu,#iv')||e.target.id=='tub'))wide();turn()});$('tub').hidden=!D.requestFullscreen;$('fs').hidden=!D.requestFullscreen;$('fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():wide();document.addEventListener('fullscreenchange',()=>$('fs').textContent=document.fullscreenElement?'Kichik ekran':'To‘liq ekran');
N.onchange(()=>{const y=N.user?.role=='user';for(const i of['rtb','rtm','awb','awm'])$(i).hidden=!y;if(!y)$('rt').hidden=$('aw').hidden=true});
return{label,turn,get open(){return['mn','rt','aw','tu'].some(i=>!$(i).hidden)}}}
