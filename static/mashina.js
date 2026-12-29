// Mashinalar: haqiqiy modellarning o'lchami (metr) va ko'rinishi bo'yicha. Kuzov yon siluetidan silliq shakllanadi (f — old, r — orqa chiziq,
// pastdan tepaga [x,y]; w — [balandlik, yarim en]), qolgan hamma narsa (oyna, fara, panjara, eshik) bitta rasmga metrda chiziladi.
// Rasmda pushti (v,0,v) = kuzov bo'yog'i: shu tufayli bitta rasm hamma rangdagi mashinaga yetadi. Shaffof joy = g'ildirak uyasi.
import * as T from 'three';
import {scene} from './world.js';
import {AVTO} from './avto.js';
import {ISHM} from './ishmashina.js';
import {EKO} from './ekomobil.js';
const PI=Math.PI,P=(v=1)=>{const c=Math.round(255*v);return`rgb(${c},0,${c})`},BK='#161616',RUB='#0c0c0c',CHR='#c9ced2',GL='#0a1216';
const lerp=(a,b,t)=>a+(b-a)*t,at=(L,y)=>{if(y<=L[0][0])return L[0][1];for(let i=1;i<L.length;i++)if(y<=L[i][0])return lerp(L[i-1][1],L[i][1],(y-L[i-1][0])/(L[i][0]-L[i-1][0]));return L.at(-1)[1]};
// ---- chizish yordamchilari; m — nuqtani rasm koordinatasiga o'tkazadi
const Q=(g,m)=>{const q={g,poly(a,c,r=0){g.beginPath();const p=a.map(m),n=p.length,b=(i,j)=>[(p[i][0]+p[j][0])/2,(p[i][1]+p[j][1])/2];if(!r)p.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));else{g.moveTo(...b(n-1,0));for(let i=0;i<n;i++){const j=(i+1)%n,h=(i+n-1)%n,s=Math.min(r,Math.hypot(p[i][0]-p[j][0],p[i][1]-p[j][1])/2,Math.hypot(p[i][0]-p[h][0],p[i][1]-p[h][1])/2);g.arcTo(...p[i],...b(i,j),s)}}g.closePath();g.fillStyle=c;g.fill();return q},
line(a,c=P(.3),w=.009){g.beginPath();a.map(m).forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.strokeStyle=c;g.lineWidth=w;g.lineJoin=g.lineCap='round';g.stroke();return q},
box(x,y,w,h,c,r=0){return q.poly([[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],c,r)},
circ(x,y,r,c,ry=r){const p=m([x,y]);g.beginPath();g.ellipse(p[0],p[1],r,ry,0,0,7);g.fillStyle=c;g.fill();return q},
text(t,x,y,h,c,w=9,f='800'){const p=m([x,y]);g.save();g.translate(...p);g.scale(.01,-.01);g.font=`${f} ${h*100}px Montserrat,Arial,sans-serif`;const l=g.measureText(t).width/100;if(l>w)g.scale(w/l,1);g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(t,0,0);g.restore();return q},
both(f){f(1);f(-1);return q},
// yon oyna: rezina hoshiya, tepadan osmon aksi va o'rindiqlar soyasi
glass(a,r=.05,seats=[],e=.018){const p=a.map(m),X=p.map(v=>v[0]),Y=p.map(v=>v[1]),y0=Math.min(...Y),y1=Math.max(...Y),x0=Math.min(...X),x1=Math.max(...X);q.poly(a,RUB,r);g.lineWidth=e*2;g.strokeStyle=RUB;g.stroke();const l=g.createLinearGradient(0,y0,0,y1);l.addColorStop(0,GL);l.addColorStop(.55,'#111c21');l.addColorStop(1,'#24343c');q.poly(a,l,r);g.save();g.clip();for(const s of seats){g.fillStyle='#04090b';g.beginPath();g.roundRect(s-.17,y0-.1,.36,(y1-y0)*.62+.1,.07);g.fill();g.beginPath();g.roundRect(s-.1,y0+(y1-y0)*.62,.2,(y1-y0)*.24,.05);g.fill()}
g.fillStyle='#6f8a9218';for(const k of[.18,.42]){const w=(x1-x0);g.beginPath();g.moveTo(x0+w*k,y0);g.lineTo(x0+w*(k+.12),y0);g.lineTo(x0+w*(k+.12)+.25,y1);g.lineTo(x0+w*k+.25,y1);g.fill()}g.restore();return q},
// fara: qora hoshiya, yorug' shisha, ichida linzalar
lamp(a,r,L,s=1){const p=a.map(m),Y=p.map(v=>v[1]);q.poly(a,BK,r);const l=g.createLinearGradient(0,Math.min(...Y),0,Math.max(...Y));l.addColorStop(0,'#7c858b');l.addColorStop(.6,'#c2c9cd');l.addColorStop(1,'#e9edef');const cx=a.reduce((t,v)=>t+v[0],0)/a.length,cy=a.reduce((t,v)=>t+v[1],0)/a.length;q.poly(a.map(([x,y])=>[cx+(x-cx)*.93,cy+(y-cy)*.88]),l,r*.9);for(const[x,y,R]of L)q.circ(x*s,y,R,'#6d757b').circ(x*s,y,R*.86,'#aab2b7').circ(x*s,y,R*.6,'#fbfbf6').circ(x*s,y,R*.25,'#8f989e');return q},
plate(y,w=.52,h=.112){return q.box(0,y,w+.03,h+.03,BK,.01).box(0,y,w,h,'#f6f7f5',.012).line([[-w*.29,y-h/2],[-w*.29,y+h/2]],'#222',.005).text('60',-w*.39,y,h*.68,'#111',w*.17).text('A 777 AA',w*.05,y,h*.72,'#111',w*.56).box(w*.42,y+h*.13,w*.09,h*.1,'#1d8fc4').box(w*.42,y-h*.06,w*.09,h*.1,'#2c9a4c')},
bow(y,s=.13,c='#d9b04a'){const h=s*.36,k=s*.28;return q.poly([[-s/2-.01,y-h*.22],[-s*.17,y-h*.22],[-s*.17,y-h/2],[k,y-h/2],[k,y-h*.22],[s/2-.0,y-h*.22],[s/2+.02,y+h*.22],[s*.17,y+h*.22],[s*.17,y+h/2],[-k,y+h/2],[-k,y+h*.22],[-s/2+.01,y+h*.22]],c)}};return q};
// yengil mashinalar uchun umumiy yon ko'rinish
const sideCar=(q,o)=>{const{belt:b,A,B,C,D,roof:t,sill=.27,lines,st}=o;// A,D — eng old va orqa past nuqta; B,C — tepa
q.g.fillStyle=BK;q.poly([[o.x1,sill-.1],[o.x0,sill-.1],[o.x0,sill],[o.x1,sill]],BK);
for(const w of o.win)q.glass(w[0],w[1]??.04,w[2]??[]);for(const l of lines)q.line(l);for(const[x,y]of o.h)q.box(x,y,.17,.034,P(.5),.015).box(x,y+.008,.16,.018,P(1),.008);if(o.mold)q.line([[o.arch[0][0]-.36,o.mold],[o.arch[1][0]+.36,o.mold]],P(.45),.045)};
// ---- g'ildirak qopqoqlari (radius 1)
const RIM={
kolpak(g,n=9){g.fillStyle='#b9bfc3';g.beginPath();g.arc(0,0,1,0,7);g.fill();g.fillStyle='#d9dde0';g.beginPath();g.arc(0,0,.9,0,7);g.fill();g.fillStyle='#24272b';for(let i=0;i<n;i++){g.save();g.rotate(i/n*2*PI);g.beginPath();g.roundRect(.56,-.12,.24,.24,.09);g.fill();g.restore()}g.fillStyle='#aab0b5';g.beginPath();g.arc(0,0,.3,0,7);g.fill();g.fillStyle='#e4e7e9';g.beginPath();g.arc(0,0,.24,0,7);g.fill()},
spoke(g,n=5,c='#cfd4d8',w=.17){g.fillStyle='#101214';g.beginPath();g.arc(0,0,1,0,7);g.fill();g.strokeStyle=c;g.lineWidth=.1;g.beginPath();g.arc(0,0,.94,0,7);g.stroke();for(let i=0;i<n;i++){g.save();g.rotate(i/n*2*PI);g.fillStyle=c;g.beginPath();g.moveTo(.1,-w*1.25);g.lineTo(.95,-w*.75);g.lineTo(.95,w*.75);g.lineTo(.1,w*1.25);g.fill();g.fillStyle='#0003';g.fillRect(.2,-.02,.7,.04);g.restore()}g.fillStyle=c;g.beginPath();g.arc(0,0,.25,0,7);g.fill();g.fillStyle='#4b5157';g.beginPath();g.arc(0,0,.13,0,7);g.fill()},
yuk(g){g.fillStyle='#c3c7c9';g.beginPath();g.arc(0,0,1,0,7);g.fill();g.fillStyle='#8d9397';g.beginPath();g.arc(0,0,.86,0,7);g.fill();g.fillStyle='#d5d9db';g.beginPath();g.arc(0,0,.74,0,7);g.fill();g.fillStyle='#1b1e21';for(let i=0;i<8;i++){g.beginPath();g.arc(Math.cos(i*PI/4)*.62,Math.sin(i*PI/4)*.62,.085,0,7);g.fill()}g.fillStyle='#777d82';for(let i=0;i<10;i++){g.beginPath();g.arc(Math.cos(i*PI/5)*.4,Math.sin(i*PI/5)*.4,.045,0,7);g.fill()}g.fillStyle='#5b6166';g.beginPath();g.arc(0,0,.27,0,7);g.fill();g.fillStyle='#aeb4b8';g.beginPath();g.arc(0,0,.18,0,7);g.fill()}};
const oldChir=(q,y,h,w,c='#ee7a16')=>q.both(k=>q.box(k*w,y,.13,h,c,.015));
const wiper=(q,y,x=.1)=>{for(const k of[-.42,.12])q.line([[k+x,y+.02],[k+x+.36,y+.13]],'#08090a',.014)};
const oyna=(q,a,r=.07)=>{q.glass(a,r,[],.022);const y0=Math.min(...a.map(v=>v[1]));q.g.save();q.poly(a,'#0000',r);q.g.clip();q.both(k=>q.box(k*.33,y0+.0,.36,.34,'#080d13',.06));q.g.restore();return q};
// ---- modellar
export const MODEL={
// Chevrolet Damas (egasining surati bo'yicha): qora bamper, kulrang panjara, qo'sh fara, qizg'ish-sariq va qora chiziq
damas:{L:3.485,W:1.4,H:1.92,wh:.272,ax:[1,-.84],tw:.15,rim:'kolpak',R:.075,bow:[.09,.05],
f:[[1.64,.22],[1.735,.27],[1.742,.56],[1.725,.6],[1.715,.92],[1.66,1.02],[1.24,1.56],[1.14,1.68],[.9,1.82],[.45,1.9]],
r:[[-1.64,.25],[-1.735,.3],[-1.74,.52],[-1.72,.58],[-1.71,.98],[-1.6,1.6],[-1.5,1.78],[-1.2,1.88],[-.9,1.905]],
w:[[.22,.62],[.34,.685],[.85,.7],[1,.695],[1.58,.605],[1.72,.57],[1.92,.47]],
side(q){q.poly([[1.8,.1],[1.8,.6],[1.36,.58],[1.3,.4],[1.3,.1]],BK,.03).poly([[-1.8,.1],[-1.8,.52],[-1.2,.5],[-1.15,.36],[-1.15,.1]],BK,.03).poly([[.7,.1],[-.5,.1],[-.5,.27],[.7,.27]],BK);
q.line([[1.75,1.68],[1.02,1.69],[-1.7,1.69]],P(.55),.012);
q.glass([[1.42,1.05],[1.02,1.57],[.53,1.6],[.53,1.05]],.05,[.72]).line([[1.13,1.04],[1.13,1.46]],RUB,.03).glass([[.36,1.05],[.36,1.6],[-.42,1.6],[-.42,1.05]],.06,[-.1]).line([[-.03,1.05],[-.03,1.6]],RUB,.018).glass([[-.56,1.05],[-.56,1.6],[-1.4,1.58],[-1.49,1.05]],.07,[-1.02]);
q.line([[1.33,.62],[1.35,.98],[1.45,1.03]]).line([[.45,1.66],[.45,.3],[.66,.3]]).line([[1.02,1.64],[.44,1.66]]).line([[.42,1.66],[-.5,1.66],[-.5,.62],[-.46,.3],[.42,.3]]).line([[.4,.99],[-1.7,.99]],P(.42),.016).line([[1.3,.44],[.7,.36]],P(.6),.007);
q.box(.58,.9,.14,.05,BK,.015).box(.3,.86,.045,.15,BK,.015).box(-1.63,.86,.03,.12,BK,.01).box(.47,1.36,.04,.07,'#c8451f',.01);
q.poly([[-.02,.95],[-1.68,.95],[-1.68,.88],[-.3,.88],[-.47,.78],[-.33,.78]],'#e4551f').poly([[-.22,.85],[-1.68,.85],[-1.68,.8],[-.43,.8],[-.62,.7],[-.48,.7]],'#17181b');q.text('DAMAS',.95,.86,0,BK)},
front(q){q.box(0,.4,1.6,.42,BK).box(0,.31,.6,.09,'#07080a',.02).box(0,.47,.34,.12,'#202327',.01).both(k=>q.box(k*.42,.46,.18,.075,'#e86c17',.015).box(k*.6,.34,.12,.07,'#0a0b0c',.02));
q.poly([[-.68,.62],[.68,.62],[.66,.93],[-.66,.93]],'#9aa1a6',.03).poly([[-.67,.64],[.67,.64],[.655,.915],[-.655,.915]],'#b9bfc3',.03).box(0,.655,.72,.035,'#3a3f44',.01).bow(.8,.15);
q.both(k=>q.lamp([[k*.27,.67],[k*.63,.68],[k*.66,.78],[k*.62,.88],[k*.36,.87],[k*.27,.8]],.04,[[.41,.77,.075],[.55,.775,.07]],k));
q.line([[-.6,.97],[.6,.97]],P(.4),.012);oyna(q,[[-.6,1.06],[.6,1.06],[.53,1.53],[-.53,1.53]]);wiper(q,1.05);q.line([[-.55,1.63],[.55,1.63]],P(.6),.01)},
rear(q){q.box(0,.38,1.6,.34,BK).plate(.66,.5).line([[-.6,.57],[-.58,1.64],[.58,1.64],[.6,.57]]).glass([[-.5,1.07],[.5,1.07],[.45,1.52],[-.45,1.52]],.06).both(k=>q.poly([[k*.56,.62],[k*.68,.62],[k*.68,.93],[k*.56,.93]],'#a31515',.02).box(k*.62,.77,.11,.08,'#ee8a1d').box(k*.62,.68,.11,.07,'#e4e6e6')).box(0,.8,.3,.05,BK,.02).bow(.92,.12).text('DAMAS',-.36,.87,.05,BK)},
ext(b){b.both(k=>{b.box(.03,.05,.16,1.33,1.12,k*.76,'BK');b.box(.05,.27,.16,1.31,1.24,k*.86,'BK')})},glow:[.77,.48,.74,.62]},
// Mercedes-Benz Conecto, Toshkent-Andijon yashil bezagi (egasining surati bo'yicha)
bus:{L:12.13,W:2.55,H:3.1,wh:.48,ax:[3.33,-2.57],tw:.28,rim:'yuk',R:.1,bow:[.16,.05],two:1,size:2048,
f:[[5.94,.3],[6.04,.36],[6.065,.62],[6.06,1.05],[5.99,1.9],[5.87,2.6],[5.78,2.8],[5.6,2.93],[5.3,2.97]],
r:[[-5.95,.34],[-6.05,.4],[-6.065,1.2],[-6.03,2.6],[-5.97,2.82],[-5.8,2.93],[-5.5,2.97]],
w:[[.3,1.2],[.4,1.26],[1.3,1.275],[2.6,1.235],[2.8,1.2],[2.98,1.08]],
side(q,R){const DO=R?[[4.12,5.42],[-.62,.7],[-5.4,-4.1]]:[],g=q.g;q.box(0,.3,12.2,.18,'#23262a');q.poly([[-6.1,1.24],[5.6,1.24],[5.72,1.05],[6.1,1.05],[6.1,2.72],[-6.1,2.72]],'#0c0e11').line([[-6.1,2.8],[6,2.8]],P(.55),.02);
// oq qiya chiziqlar
q.poly([[-.72,1.24],[-1.15,1.24],[-1.02,.39],[-.72,.39]].map(([x,y])=>R?[x,y]:[x+1,y]),'#f3f5f3').poly([[-1.2,2.72],[-2.6,2.72],[-2.3,2.99],[-.9,2.99]],'#f3f5f3').poly([[4.9,2.72],[3.4,2.72],[3.7,2.99],[5.3,2.99]],'#f3f5f3');
const W=R?[[2.45,4],[.8,2.38],[-2.25,-.74],[-3.98,-2.33]]:[[4.3,5.35],[2.7,4.2],[1.05,2.6],[-.6,.95],[-2.25,-.7],[-3.9,-2.35],[-5.6,-4]];for(const[a,b]of W){const s=[];for(let x=a+.35;x<b-.2;x+=.75)s.push(x);q.glass([[a,1.3],[b,1.3],[b,2.45],[a,2.45]],.05,s,.01).line([[a+.05,2.08],[b-.05,2.08]],'#0a0c0e',.02)}
for(const[a,b]of DO){q.box((a+b)/2,1.4,b-a+.08,2.14,'#050607',.03);for(const[c,d]of[[a,(a+b)/2],[(a+b)/2,b]]){q.box((c+d)/2,1.4,d-c-.03,2.06,'#24282d',.03).glass([[c+.08,.52],[d-.08,.52],[d-.08,2.34],[c+.08,2.34]],.05,[],.005)}q.line([[(a+b)/2-.09,.9],[(a+b)/2-.09,1.75]],'#d8c02a',.03).line([[(a+b)/2+.09,.9],[(a+b)/2+.09,1.75]],'#d8c02a',.03)}
for(const x of[-5.2,-3.6,-1.6,1.3,2.35,4.3,5.35])if(!DO.some(([a,b])=>x>a-.05&&x<b+.05))q.line([[x,.42],[x,1.22]],P(.5),.012);q.line([[-6,.78],[-3.3,.78]],P(.6),.01);if(!R){for(let i=0;i<7;i++)q.box(-5.2,.55+i*.075,1,.03,'#1c1f22')}q.poly([[5.62,1.24],[5.72,1.05],[6.2,1.05],[6.2,.95],[5.7,.95]],P(.75));if(R)q.text('Mercedes-Benz',-3.1,2.59,.11,'#dfe3e5')},
front(q){q.box(0,.33,2.6,.12,'#1c1f22').poly([[-1.16,1.02],[1.16,1.02],[1.14,2.8],[-1.14,2.8]],'#0a0c0f',.12);q.glass([[-1.09,1.12],[1.09,1.12],[1.08,2.4],[-1.08,2.4]],.1,[],.01);
q.box(.55,1.25,.75,.4,'#070b10',.08).box(.62,1.7,.3,.34,'#0a1017',.1);for(const s of[-1,1])q.line([[s*.1-.05,1.1],[s*.75-.05,1.32]],'#050607',.028);
q.box(0,2.6,1.62,.25,'#f5f7f8',.02).text('8',-.62,2.6,.2,'#1b2a9a').text('YANGI BOZOR',.16,2.655,.09,'#1b2a9a',1.1).text('TEXNIKA INSTITUTI',.16,2.545,.085,'#1b2a9a',1.15);
q.poly([[-1.14,1],[1.14,1],[.72,.66],[-.72,.66]],'#f3f5f3',.02).poly([[-.6,1.01],[.6,1.01],[.42,.6],[-.42,.6]],P(1)).line([[-1.2,.62],[-.7,.62],[-.62,.56],[.62,.56],[.7,.62],[1.2,.62]],P(.4),.014);
q.circ(0,.83,.125,'#8b9297').circ(0,.83,.108,'#17191c');for(let i=0;i<3;i++){const a=PI/2+i*2*PI/3;q.line([[0,.83],[Math.cos(a)*.105,.83+Math.sin(a)*.105]],'#e6eaec',.024)}q.text('CONECTO',.72,.78,.05,'#30353a');
q.both(k=>q.lamp([[k*.72,.6],[k*1.2,.6],[k*1.22,.86],[k*.98,.84]],.05,[[.9,.68,.062],[1.06,.7,.072]],k).box(k*1.17,.8,.06,.07,'#ee8a1d',.015).circ(k*.93,.45,.055,'#aab2b7'));q.plate(.46,.6,.13)},
rear(q){q.box(0,.36,2.6,.14,'#1c1f22').glass([[-1.05,1.62],[1.05,1.62],[1.02,2.42],[-1.02,2.42]],.1).box(0,2.62,1.1,.22,'#0a0c0f',.02).text('8',0,2.62,.19,'#ffb01f').line([[-1,.55],[-1,1.5],[1,1.5],[1,.55],[-1,.55]],P(.4),.014);for(let i=0;i<6;i++)q.box(0,.95+i*.07,1.5,.032,'#1a1d20');q.both(k=>{for(const[y,c]of[[1.42,'#c01818'],[1.22,'#c01818'],[1.02,'#ee8a1d'],[.82,'#e4e6e6']])q.circ(k*1.13,y,.082,'#1a1d20').circ(k*1.13,y,.07,c)});q.plate(.68,.6,.13).poly([[-1.2,.44],[-.2,.44],[-.6,.6],[-1.2,.75]],'#f3f5f3')},
ext(b){b.box(3.3,.22,1.7,-.6,3.06,0,'WH',.05);b.box(1.6,.16,1.5,-4.4,3.02,0,'WH',.05);b.both(k=>{b.box(.3,.05,.05,6.02,2.62,k*1.24,'BK');b.box(.05,.62,.22,6.17,2.28,k*1.36,'BK',.02)})},glow:[.68,.95,1.42,1.13]},
// Chevrolet Matiz
matiz:{L:3.495,W:1.495,H:1.485,wh:.277,ax:[1.075,-1.265],tw:.16,rim:'kolpak',R:.085,bow:[.2,.12],
f:[[1.62,.19],[1.73,.26],[1.747,.46],[1.71,.6],[1.58,.76],[1.34,.87],[1.06,.95],[.94,1],[.34,1.34],[.14,1.42],[-.2,1.47]],
r:[[-1.64,.22],[-1.735,.28],[-1.747,.5],[-1.71,.62],[-1.68,.88],[-1.46,1.27],[-1.36,1.38],[-1.1,1.455],[-.8,1.475]],
w:[[.19,.66],[.32,.73],[.6,.7475],[.9,.725],[1.32,.6],[1.485,.47]],
side(q){sideCar(q,{x1:1.8,x0:-1.8,sill:.27,arch:[[1.075],[-1.265]],mold:.46,win:[[[[.86,.95],[.36,1.29],[.1,1.335],[-.12,1.34],[-.12,.95]],.04,[.02]],[[[-.22,.95],[-.22,1.34],[-.7,1.33],[-.98,1.24],[-1.02,.95]],.04,[-.72]],[[[-1.12,1],[-1.1,1.22],[-1.32,1.12],[-1.42,1]],.04]],
lines:[[[.98,.95],[.86,.8],[.84,.3],[-.16,.3],[-.17,1.38]],[[-.17,.3],[-.72,.32],[-1.03,.68],[-1.05,1.3]],[[1.6,.72],[.9,.9]],[[.84,.84],[-1.6,.86]]],h:[[-.04,.83],[-.92,.85]]});q.line([[1.75,.42],[1.42,.44]],P(.4)).line([[-1.75,.46],[-1.6,.48]],P(.4)).box(1.02,.62,.08,.035,'#ee8a1d',.01)},
front(q){q.poly([[-.42,.24],[.42,.24],[.5,.37],[-.5,.37]],'#0d0f11',.04).both(k=>q.circ(k*.58,.33,.055,BK).circ(k*.58,.33,.045,'#cfd5d8')).line([[-.75,.45],[.75,.45]],P(.4),.01).plate(.42,.46,.1).poly([[-.24,.55],[.24,.55],[.2,.64],[-.2,.64]],BK,.04).bow(.6,.13);
q.both(k=>q.circ(k*.52,.63,.142,BK,.15).circ(k*.52,.63,.13,'#9fa8ad',.138).circ(k*.52,.63,.095,'#dfe4e6').circ(k*.52,.64,.05,'#fff').circ(k*.67,.56,.045,'#ee8a1d',.06));q.line([[-.42,.7],[-.55,.92]],P(.45),.01).line([[.42,.7],[.55,.92]],P(.45),.01).line([[-.62,.74],[.62,.74]],P(.35),.008);oyna(q,[[-.64,.99],[.64,.99],[.5,1.35],[-.5,1.35]]);wiper(q,.985)},
rear(q){q.box(0,.26,1.2,.1,BK).line([[-.72,.52],[.72,.52]],P(.4),.01).plate(.65,.5).glass([[-.52,.92],[.52,.92],[.46,1.27],[-.46,1.27]],.07).both(k=>q.poly([[k*.56,.6],[k*.74,.6],[k*.7,.95],[k*.58,.95]],'#a31515',.05).circ(k*.645,.8,.05,'#e8e9e8').circ(k*.65,.69,.05,'#ee8a1d')).bow(.83,.12).line([[-.54,.53],[-.54,1.38],[.54,1.38],[.54,.53]]).text('Matiz',-.36,.82,.055,CHR)},
ext(b){b.both(k=>b.kz(.1,.11,.17,.78,1,k*.79,'P',.02))},glow:[.63,.52,.75,.64]},
// Daewoo / Chevrolet Nexia N150
nexia:{L:4.5,W:1.662,H:1.393,wh:.292,ax:[1.395,-1.125],tw:.175,rim:'spoke',R:.075,bow:[.15,.1],
f:[[2.12,.19],[2.23,.25],[2.25,.45],[2.22,.6],[2.14,.7],[1.8,.79],[1.24,.88],[1.1,.92],[.36,1.27],[.16,1.34],[-.15,1.385]],
r:[[-2.13,.25],[-2.23,.31],[-2.25,.5],[-2.23,.62],[-2.2,.84],[-2.12,.93],[-1.74,.965],[-1.6,.99],[-1.14,1.27],[-.98,1.335],[-.68,1.383]],
w:[[.19,.74],[.32,.81],[.6,.831],[.9,.8],[1.3,.6],[1.395,.5]],
side(q){sideCar(q,{x1:2.3,x0:-2.3,sill:.26,arch:[[1.395],[-1.125]],mold:.5,win:[[[[1,.92],[.34,1.235],[.05,1.275],[-.17,1.28],[-.17,.92]],.03,[.08]],[[[-.27,.92],[-.27,1.28],[-.78,1.265],[-.98,1.18],[-1.03,.92]],.03,[-.7]],[[[-1.1,.94],[-1.07,1.14],[-1.4,.98],[-1.42,.94]],.02]],
lines:[[[1.08,.9],[.98,.8],[.96,.3],[-.21,.3],[-.22,1.33]],[[-.22,.3],[-.72,.32],[-.83,.62],[-1.06,.8],[-1.08,1.2]],[[2.1,.7],[1.1,.85],[-2.2,.87]],[[-1.62,.96],[-1.7,.62],[-2.2,.6]]],h:[[-.05,.79],[-.92,.81]]});q.box(1.13,.62,.09,.03,'#ee8a1d',.01).line([[2.25,.42],[1.75,.45]],P(.4)).box(-2.12,.75,.24,.17,'#a31515',.03).line([[1.02,.9],[-1.45,.9]],BK,.02)},
front(q){q.poly([[-.56,.24],[.56,.24],[.5,.35],[-.5,.35]],'#0d0d0d',.03).box(0,.295,1,.018,P(.9)).both(k=>q.poly([[k*.6,.25],[k*.8,.27],[k*.81,.38],[k*.68,.38]],'#0d0d0d',.03).circ(k*.72,.32,.04,'#8f979c')).plate(.44,.5,.11).line([[-.8,.37],[-.6,.37],[-.52,.4],[.52,.4],[.6,.37],[.8,.37]],P(.55),.008);
q.poly([[-.36,.53],[.36,.53],[.43,.69],[-.43,.69]],'#dfe3e5',.035).poly([[-.335,.55],[.335,.55],[.4,.67],[-.4,.67]],'#0e0e0e',.025).line([[-.37,.612],[.37,.612]],'#e3e6e8',.02).bow(.612,.17);
q.both(k=>q.lamp([[k*.45,.56],[k*.7,.54],[k*.83,.6],[k*.83,.71],[k*.47,.68]],.03,[[.6,.62,.048],[.71,.625,.055]],k).box(k*.795,.65,.04,.08,'#ee8a1d',.012).line([[k*.46,.72],[k*.56,.9]],P(.5),.01));q.line([[-.78,.72],[.78,.72]],P(.35),.008);oyna(q,[[-.71,.95],[.71,.95],[.55,1.285],[-.55,1.285]]);wiper(q,.945)},
rear(q){q.box(0,.38,1.2,.07,BK).line([[-.82,.58],[.82,.58]],P(.4),.012).poly([[-.36,.62],[.36,.62],[.36,.8],[-.36,.8]],P(.7),.02).plate(.7,.5,.11).both(k=>q.poly([[k*.42,.63],[k*.83,.63],[k*.81,.86],[k*.44,.86]],'#a31515',.03).box(k*.52,.75,.14,.09,'#e6e8e8',.01).box(k*.7,.8,.18,.06,'#ee8a1d',.01)).bow(.87,.13).line([[-.66,.59],[-.66,.93]]).line([[.66,.59],[.66,.93]]).text('NEXIA',-.5,.9,.045,CHR);q.glass([[-.62,1.01],[.62,1.01],[.5,1.27],[-.5,1.27]],.06)},
ext(b){b.both(k=>b.kz(.1,.11,.18,.92,.97,k*.86,'BK',.02))},glow:[.61,.61,.74,.62]},
// Chevrolet Cobalt
cobalt:{L:4.479,W:1.735,H:1.514,wh:.308,ax:[1.37,-1.25],tw:.185,rim:'ten',R:.09,bow:[.2,.12],
f:[[2.1,.2],[2.21,.27],[2.239,.48],[2.215,.7],[2.13,.83],[1.8,.94],[1.3,1.02],[1.12,1.05],[.32,1.4],[.1,1.465],[-.2,1.508]],
r:[[-2.12,.27],[-2.215,.33],[-2.239,.55],[-2.215,.72],[-2.19,.95],[-2.1,1.05],[-1.76,1.085],[-1.62,1.11],[-1.14,1.39],[-.97,1.455],[-.68,1.505]],
w:[[.2,.77],[.34,.845],[.7,.8675],[1.02,.835],[1.42,.63],[1.514,.52]],
side(q){sideCar(q,{x1:2.3,x0:-2.3,sill:.29,arch:[[1.37],[-1.25]],win:[[[[1.02,1.02],[.3,1.35],[.02,1.395],[-.2,1.4],[-.2,1.04]],.04,[.06]],[[[-.31,1.04],[-.31,1.4],[-.8,1.385],[-1.02,1.3],[-1.12,1.06]],.04,[-.74]]],
lines:[[[1.12,1.02],[.98,.86],[.95,.33],[-.24,.33],[-.26,1.45]],[[-.25,.33],[-.76,.35],[-.93,.7],[-1.17,.95],[-1.14,1.32]],[[1.95,.74],[1,.86],[-2.1,.93]],[[.98,.45],[-.86,.47]]],h:[[-.07,.9],[-.98,.93]]});q.poly([[2.26,.56],[2.02,.6],[1.66,.93],[1.72,.96],[2.26,.86]],BK,.03).poly([[2.26,.6],[2.04,.63],[1.72,.92],[2.26,.83]],'#a9b2b7',.02).circ(2.06,.73,.05,'#eef1f2').line([[1.74,.915],[1.98,.84]],'#ee8a1d',.02).line([[1.2,1.03],[-1.2,1.05]],BK,.022).poly([[2.24,.3],[2.08,.31],[2.06,.42],[2.24,.44]],'#0d0d0d',.02).poly([[-2.25,.78],[-1.93,.8],[-1.98,.99],[-2.25,1]],'#a31515',.04).box(1.08,.72,.09,.03,'#ee8a1d',.01)},
front(q){q.poly([[-.5,.27],[.5,.27],[.54,.41],[-.54,.41]],'#0d0d0d',.03).box(0,.34,1.05,.018,P(.95));for(const h of[-.3,0,.3])q.box(h,.34,.02,.14,P(.95));q.both(k=>q.poly([[k*.62,.3],[k*.8,.31],[k*.82,.44],[k*.66,.42]],'#0d0d0d',.03).circ(k*.725,.37,.05,'#d5dadd').circ(k*.725,.37,.03,'#fbfbf6'));
q.poly([[-.44,.53],[.44,.53],[.5,.6],[.5,.675],[-.5,.675],[-.5,.6]],'#dfe3e5',.03).poly([[-.425,.54],[.425,.54],[.485,.603],[.485,.665],[-.485,.665],[-.485,.603]],'#0d0d0d',.03);for(let i=0;i<4;i++)q.line([[-.44,.56+i*.027],[.44,.56+i*.027]],'#2b2b2b',.006);
q.poly([[-.51,.705],[.51,.705],[.52,.775],[-.52,.775]],'#dfe3e5',.03).poly([[-.495,.717],[.495,.717],[.505,.764],[-.505,.764]],'#0d0d0d',.02).bow(.69,.23).plate(.47,.5,.11);
q.both(k=>q.lamp([[k*.55,.62],[k*.76,.58],[k*.87,.66],[k*.86,.97],[k*.76,.9],[k*.58,.76]],.03,[[.67,.7,.06],[.79,.74,.062]],k).line([[k*.5,.8],[k*.62,1.03]],P(.5),.012));q.line([[-.56,.79],[.56,.79]],P(.35),.008);oyna(q,[[-.73,1.08],[.73,1.08],[.58,1.41],[-.58,1.41]]);wiper(q,1.075)},
rear(q){q.box(0,.4,1.1,.08,BK).line([[-.86,.64],[.86,.64]],P(.4),.012).poly([[-.36,.68],[.36,.68],[.34,.85],[-.34,.85]],P(.7),.02).plate(.765,.5,.11).both(k=>q.poly([[k*.5,.72],[k*.86,.72],[k*.84,1],[k*.55,1]],'#a31515',.05).circ(k*.68,.92,.05,'#ee8a1d').circ(k*.67,.8,.05,'#e6e8e8')).bow(.94,.17).line([[-.62,.66],[-.6,1.05]]).line([[.62,.66],[.6,1.05]]).text('COBALT',-.42,.9,.045,CHR,.2);q.glass([[-.63,1.13],[.63,1.13],[.52,1.39],[-.52,1.39]],.06)},
ext(b){b.both(k=>b.kz(.11,.13,.19,.94,1.08,k*.9,'P',.03))},glow:[.74,.7,.87,.68]},
// Chevrolet Lacetti / Gentra
gentra:{L:4.515,W:1.725,H:1.445,wh:.305,ax:[1.35,-1.25],tw:.185,rim:'spoke',R:.085,bow:[.19,.12],
f:[[2.13,.19],[2.235,.26],[2.257,.46],[2.23,.64],[2.12,.74],[1.8,.83],[1.28,.92],[1.12,.96],[.34,1.32],[.12,1.39],[-.18,1.438]],
r:[[-2.14,.26],[-2.235,.32],[-2.257,.52],[-2.235,.66],[-2.2,.9],[-2.1,.99],[-1.76,1.02],[-1.62,1.04],[-1.14,1.32],[-.97,1.385],[-.68,1.436]],
w:[[.19,.77],[.33,.84],[.65,.8625],[.95,.83],[1.35,.62],[1.445,.52]],
side(q){sideCar(q,{x1:2.3,x0:-2.3,sill:.28,arch:[[1.35],[-1.25]],mold:.52,win:[[[[1.02,.95],[.32,1.28],[.04,1.325],[-.2,1.33],[-.2,.96]],.04,[.06]],[[[-.31,.96],[-.31,1.33],[-.82,1.315],[-1.08,1.2],[-1.15,.98]],.04,[-.74]],[[[-1.22,1],[-1.17,1.17],[-1.44,1.04],[-1.46,1]],.02]],
lines:[[[1.12,.94],[.98,.8],[.95,.31],[-.24,.31],[-.26,1.38]],[[-.25,.31],[-.76,.33],[-.93,.66],[-1.18,.88],[-1.18,1.25]],[[2,.72],[1,.86],[-2.15,.9]]],h:[[-.07,.83],[-1,.86]]});q.poly([[2.26,.6],[1.9,.68],[1.86,.76],[2.26,.76]],'#aeb6bb',.04).poly([[-2.26,.72],[-1.98,.73],[-2,.92],[-2.26,.93]],'#a31515',.04).line([[1.05,.94],[-1.5,.97]],CHR,.014)},
front(q){q.poly([[-.55,.23],[.55,.23],[.62,.38],[-.62,.38]],'#0d0f11',.04).both(k=>q.circ(k*.72,.32,.065,BK).circ(k*.72,.32,.052,'#d5dadd')).plate(.45,.5,.11);q.poly([[-.36,.55],[.36,.55],[.44,.71],[-.44,.71]],CHR,.04).poly([[-.34,.565],[.34,.565],[.415,.695],[-.415,.695]],'#0f1113',.03);for(let i=0;i<3;i++)q.line([[-.37,.6+i*.032],[.37,.6+i*.032]],'#565d63',.008);q.bow(.63,.19);
q.both(k=>q.lamp([[k*.46,.56],[k*.8,.57],[k*.86,.66],[k*.84,.76],[k*.54,.73]],.05,[[.59,.64,.06],[.73,.66,.058]],k).line([[k*.45,.75],[k*.58,.94]],P(.5),.01));q.line([[-.8,.755],[.8,.755]],P(.35),.008);oyna(q,[[-.73,.99],[.73,.99],[.57,1.335],[-.57,1.335]]);wiper(q,.985)},
rear(q){q.box(0,.39,1.1,.08,BK).line([[-.85,.6],[.85,.6]],P(.4),.012).poly([[-.36,.64],[.36,.64],[.34,.81],[-.34,.81]],P(.7),.02).plate(.725,.5,.11).both(k=>q.poly([[k*.44,.67],[k*.86,.67],[k*.83,.93],[k*.5,.93]],'#a31515',.05).circ(k*.7,.8,.07,'#d92a22').circ(k*.56,.8,.045,'#e6e8e8')).line([[-.4,.86],[.4,.86]],CHR,.022).bow(.92,.15).line([[-.64,.62],[-.62,.99]]).line([[.64,.62],[.62,.99]]);q.glass([[-.63,1.06],[.63,1.06],[.52,1.32],[-.52,1.32]],.06)},
ext(b){b.both(k=>b.kz(.1,.12,.19,.93,1.01,k*.9,'P',.03))},glow:[.65,.66,.8,.68]},
// Chevrolet Camaro
sport:{L:4.78,W:1.915,H:1.36,wh:.36,ax:[1.46,-1.39],tw:.25,rim:'sport',R:.08,bow:[.17,.1],
f:[[2.24,.16],[2.36,.22],[2.39,.44],[2.375,.64],[2.3,.74],[1.7,.87],[1.05,.93],[.9,.97],[.14,1.27],[-.08,1.33],[-.4,1.355]],
r:[[-2.24,.25],[-2.36,.32],[-2.39,.58],[-2.38,.9],[-2.32,1],[-1.9,1.02],[-1.72,1.04],[-1,1.28],[-.8,1.33],[-.6,1.35]],
w:[[.16,.86],[.3,.93],[.62,.9575],[.9,.915],[1.28,.64],[1.36,.54]],
side(q){sideCar(q,{x1:2.45,x0:-2.45,sill:.24,arch:[[1.46],[-1.39]],win:[[[[.8,.97],[.14,1.21],[-.12,1.25],[-.55,1.25],[-.62,.97]],.03,[-.25]],[[[-.7,.98],[-.64,1.22],[-.92,1.17],[-1.18,1.03],[-1.16,.98]],.03]],
lines:[[[.92,.92],[.88,.32],[-.66,.32],[-.72,.8],[-.68,.95]],[[2.2,.7],[.9,.78],[-.72,.74]],[[-.72,.74],[-1,.9],[-2.3,.93]]],h:[[-.5,.84]]});for(let i=0;i<3;i++)q.line([[-.86-i*.07,.86],[-.82-i*.07,.75]],BK,.022);q.box(1,.6,.1,.03,'#ee8a1d',.01).poly([[-2.39,.72],[-2.2,.74],[-2.22,.84],[-2.39,.85]],'#a31515',.02)},
front(q){q.poly([[-.66,.2],[.66,.2],[.6,.38],[-.6,.38]],'#0b0c0e',.03).poly([[-.86,.5],[.86,.5],[.78,.68],[0,.7],[-.78,.68]],'#0b0c0e',.03);for(let i=0;i<4;i++)q.line([[-.5,.53+i*.04],[.5,.53+i*.04]],'#30353a',.008);q.bow(.6,.2).both(k=>q.circ(k*.64,.595,.086,'#d5dadd').circ(k*.64,.595,.07,'#3b4248').circ(k*.64,.595,.048,'#fbfbf6').box(k*.75,.32,.16,.05,'#cfd4d8',.02));q.line([[-.9,.74],[.9,.74]],P(.35),.007).plate(.44,.5,.1);
q.both(k=>q.poly([[k*.12,.76],[k*.3,.76],[k*.27,.95],[k*.12,.95]],'#111316'));oyna(q,[[-.75,1],[.75,1],[.58,1.27],[-.58,1.27]]);wiper(q,.99)},
rear(q){q.poly([[-.7,.3],[.7,.3],[.62,.46],[-.62,.46]],BK,.03).both(k=>q.circ(k*.62,.33,.06,CHR).circ(k*.62,.33,.045,'#08090a').poly([[k*.4,.74],[k*.62,.74],[k*.62,.86],[k*.4,.86]],'#b31717',.03).poly([[k*.66,.74],[k*.87,.74],[k*.86,.86],[k*.66,.86]],'#b31717',.03)).plate(.58,.5,.11).box(0,.8,.7,.17,P(.75),.03).bow(.8,.18).both(k=>q.poly([[k*.12,1.01],[k*.3,1.01],[k*.3,.88],[k*.12,.88]],'#111316'));q.glass([[-.66,1.06],[.66,1.06],[.54,1.27],[-.54,1.27]],.05)},
ext(b){b.both(k=>{b.kz(.11,.11,.2,.78,1.02,k*.98,'P',.03);b.box(.1,.1,.05,-2.24,1.05,k*.7,'P')});b.box(.26,.035,1.62,-2.24,1.115,0,'P',.015)},glow:[.6,.64,.8,.62]},
// Isuzu NQR furgoni (Samarqandda yig'iladi)
yuk:{L:6.7,W:2.02,H:2.3,wh:.405,ax:[2.42,-1.72],tw:.22,rim:'yuk',R:.07,bow:[.12,.02],dual:1,
f:[[3.2,.36],[3.31,.42],[3.35,.62],[3.34,1.12],[3.29,1.28],[3.02,2],[2.92,2.15],[2.7,2.24],[2.5,2.26]],r:[[1.58,.62],[1.55,.7],[1.55,1.4],[1.57,2],[1.62,2.16],[1.75,2.24],[1.9,2.26]],
w:[[.36,.9],[.46,.985],[1.1,1.01],[1.3,1],[2,.9],[2.3,.74]],
side(q){q.poly([[3.5,.3],[3.5,.62],[2.95,.6],[2.9,.3]],'#d9dcdc').poly([[1.4,.3],[2,.3],[2,.72],[1.4,.72]],BK);q.glass([[2.98,1.3],[2.76,1.98],[1.98,2],[1.98,1.3]],.07,[2.25]).line([[2.7,1.3],[2.7,1.98]],RUB,.025).line([[3.06,1.24],[2.8,2.08],[1.88,2.08],[1.88,.95],[2.05,.86]]).line([[3.06,1.24],[3.05,.86]]).box(2.05,1.12,.17,.05,BK,.015).box(3.14,1.02,.12,.07,'#ee8a1d',.02).line([[3.3,1.18],[1.6,1.18]],P(.55),.01)},
front(q){q.box(0,.52,2.1,.3,'#e4e6e5').box(0,.52,.9,.13,BK,.02).both(k=>q.circ(k*.66,.52,.07,'#d5dadd').circ(k*.66,.52,.05,'#fff')).line([[-1,.68],[1,.68]],BK,.02);q.poly([[-.98,.74],[.98,.74],[.96,1.06],[-.96,1.06]],'#1b1e21',.03).both(k=>q.lamp([[k*.55,.77],[k*.95,.77],[k*.95,1.03],[k*.55,1.03]],.03,[[.67,.9,.085],[.84,.9,.075]],k)).box(0,.86,.98,.03,CHR).box(0,.95,.98,.03,CHR).text('ISUZU',0,1.13,.1,'#d3202a',.6,'900').line([[-.95,1.2],[.95,1.2]],P(.5),.01).both(k=>q.box(k*.9,1.14,.12,.07,'#ee8a1d',.02));oyna(q,[[-.89,1.3],[.89,1.3],[.8,1.98],[-.8,1.98]]);wiper(q,1.29);q.plate(.52,.52,.11)},
rear(q){q.box(0,1.3,2.1,2,P(.6)).glass([[-.5,1.5],[.5,1.5],[.5,1.9],[-.5,1.9]],.05)},
ext(b){b.box(6,.18,.8,-.25,.68,0,'BK');b.box(4.75,2.02,2.16,-.98,1.86,0,'P',.03);for(const y of[.87,2.85])b.box(4.78,.07,2.19,-.98,y,0,'CH');for(const x of[1.4,-3.34])b.both(k=>b.box(.07,2,.07,x,1.86,k*1.06,'CH'));b.box(.03,1.9,.03,-3.37,1.86,0,'BK');b.both(k=>{b.box(.03,1.8,.03,-3.38,1.86,k*.12,'CH');b.box(.06,.12,.36,-3.3,.66,k*.8,'RD');b.box(1.5,.35,.05,.2,.58,k*.95,'BK');b.box(.4,.03,.04,3.12,1.78,k*1.02,'BK');b.box(.05,.42,.2,3.3,1.68,k*1.08,'BK',.02)});b.box(.06,.12,.52,-3.32,.62,0,'WH')},glow:[.9,.75,.66,.8]}};
Object.assign(MODEL.bus,{kata:1,mark:[5.6,.26,2.76,-.4]});Object.assign(MODEL.yuk,{yuk:1,kata:1,mark:[3.9,.72,1.95,-.98,1.095],chiroq:[2.75,2.28]});MODEL.damas.mark=[2.86,.33,.8,-.22];
{const h={Q,P,BK,CHR,oyna,wiper};Object.assign(MODEL,AVTO(h),ISHM(h,MODEL));MODEL.eko=EKO}
RIM.besh=g=>{RIM.spoke(g,5,'#b7bec3',.24);g.strokeStyle='#17191c';g.lineWidth=.05;for(let i=0;i<5;i++){g.save();g.rotate((i+.5)/5*2*PI);g.beginPath();g.moveTo(.35,0);g.lineTo(.9,0);g.stroke();g.restore()}};
RIM.ten=g=>{RIM.spoke(g,10,'#cfd4d8',.075)};RIM.sport=g=>RIM.spoke(g,5,'#8f969c',.13);
// ---- rasm va shaklni yig'ish
const chaikin=L=>{const[u,v]=L.slice(-2);L=[...L.slice(0,-1),[u[0]*.5+v[0]*.5,u[1]*.26+v[1]*.74],v];for(let k=0;k<2;k++){const o=[L[0]];for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,d]=L[i];if(i>1)o.push([a*.75+c*.25,b*.75+d*.25]);else o.push([a*.5+c*.5,b*.5+d*.5]);if(i<L.length-1)o.push([a*.25+c*.75,b*.25+d*.75])}o.push(L.at(-1));L=o}return L};
const flip=L=>L.map(([x,y])=>[y,x]),SW=['P','BK','CH','WH','RD','TY','GR','SA','KO','OY','TU'],SWC={P:P(1),BK:'#1b1d20',CH:'#c4c9cc',WH:'#eef0ee',RD:'#b01616',TY:'#1a1b1d',GR:'#6f777d',SA:'#eaa91e',KO:'#2b5fa8',OY:'#0e181d',TU:'#7a6248'};
let small=false;const kesh={},mats={};export const setSmall=v=>small=v;
function build(k){const d=MODEL[k],F=chaikin(d.f),Rr=chaikin(d.r),fx=flip(F),rx=flip(Rr),top=Math.max(F.at(-1)[1],Rr.at(-1)[1]),low=Math.min(F[0][1],Rr[0][1]);
let ys=[...F,...Rr].map(p=>p[1]);for(let y=low;y<top;y+=.09)ys.push(y);ys=ys.sort((a,b)=>a-b).reduce((o,y)=>{if(!o.length||y-o.at(-1)>.005)o.push(y);return o},[]);if(top-ys.at(-1)<.002)ys.pop();ys.push(top);
const arc=(L)=>{let s=0;const o=[[ys[0],0]];for(let i=1;i<ys.length;i++){s+=Math.hypot(ys[i]-ys[i-1],at(L,ys[i])-at(L,ys[i-1]));o.push([ys[i],s])}return o},SF=arc(fx),SR=arc(rx),lf=SF.at(-1)[1],lr=SR.at(-1)[1];
// rasm: yon ko'rinish(lar), ostida old va orqa (yonboshlatilgan), pastda g'ildirak va ranglar
const CW=(d.size??2048)/(small?2:1),pad=6,len=d.L+.1,rows=d.two?2:1,p=Math.min((CW-pad*4)/Math.max(len,lf+lr),(1024/(small?2:1)*(d.two?1.5:1)-230/(small?2:1))/(d.H*rows+d.W)),rs=200/(small?2:1),CH=Math.ceil(d.H*p*rows+d.W*p+rs+pad*(rows+3));
const c=document.createElement('canvas');c.width=CW;c.height=CH;const g=c.getContext('2d');g.fillStyle=P(1);g.fillRect(0,0,CW,CH);const xm=-d.L/2-.05,sy=i=>pad+i*(d.H*p+pad),fy=sy(rows),ry=fy+d.W*p+pad*2,fo=pad,ro=pad*3+lf*p;
const clip=(x,y,w,h,f)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();f();g.restore();g.setTransform(1,0,0,1,0,0)};
for(let i=0;i<rows;i++)clip(0,sy(i)-3,CW,d.H*p+6,()=>{g.setTransform(p,0,0,-p,pad-xm*p,sy(i)+d.H*p);const l=g.createLinearGradient(0,.2,0,d.H);l.addColorStop(0,P(.72));l.addColorStop(.25,P(.96));l.addColorStop(1,P(1));g.fillStyle=l;g.fillRect(xm-1,0,d.L+3,d.H+1);d.side(Q(g,q=>q),i==0);
if(!d.ochiq)for(const a of d.ax){g.globalCompositeOperation='source-over';g.fillStyle=d.kata?'#141619':P(.3);g.beginPath();g.arc(a,d.wh,d.wh+.075,0,7);g.fill();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(a,d.wh,d.wh+.05,0,7);g.fill();g.fillRect(a-d.wh-.05,-1,d.wh*2+.1,1+d.wh);g.globalCompositeOperation='source-over'}});
const W=d.W/2;clip(fo-pad,fy-2,lf*p+pad*1.5,d.W*p+4,()=>{g.setTransform(0,p,p,0,fo,fy+W*p);d.front(Q(g,([h,y])=>[h,at(SF,y)]))});clip(ro-pad/2,fy-2,lr*p+pad*2,d.W*p+4,()=>{g.setTransform(0,p,p,0,ro,fy+W*p);d.rear(Q(g,([h,y])=>[h,at(SR,y)]))});
g.save();g.translate(pad+rs/2,ry+rs/2);g.fillStyle='#1a1b1d';g.fillRect(-rs/2-3,-rs/2-3,rs+6,rs+6);g.scale(rs/2-3,rs/2-3);RIM[d.rim](g);g.restore();const sw=i=>rs+pad*3+i*rs*.5;SW.forEach((n,i)=>{g.fillStyle=SWC[n];g.fillRect(sw(i),ry,rs*.45,rs*.45)});const swUV=n=>{const i=SW.indexOf(n);return[(sw(i)+rs*.22)/CW,1-(ry+rs*.22)/CH]};
const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=small?4:8;
// kuzov
const V=[],U=[],I=[],out=[...F,...Rr.slice().reverse()],dist=(x,y)=>{let b=9;for(let i=1;i<out.length;i++){const[a,e]=out[i-1],[u,v]=out[i],X=u-a,Y=v-e,t=Math.max(0,Math.min(1,((x-a)*X+(y-e)*Y)/(X*X+Y*Y||1)));b=Math.min(b,Math.hypot(a+X*t-x,e+Y*t-y))}return b};
const wd=d.w,Rd=d.R,front=F.reduce((m,q)=>Math.max(m,q[0]),-9),back=Rr.reduce((m,q)=>Math.min(m,q[0]),9),put=(x,y,z,u)=>{const f=Math.max(0,Math.min(1,(x-(front-.7))/.7)),b=Math.max(0,Math.min(1,((back+.6)-x)/.6)),k=(z/W)**2,h=Math.max(0,Math.min(1,(y-top+.25)/.25));V.push(x-f*f*(3-2*f)*d.bow[0]*k*Math.abs(z/W)+b*b*(3-2*b)*d.bow[1]*k*Math.abs(z/W),y-h*.035*k,z);U.push(...u);return V.length/3-1};
const quad=(a,b,e,f,s)=>s>0?I.push(a,b,f,a,f,e):I.push(a,f,b,a,e,f),NC=30,ts=[...Array(NC+1)].map((_,i)=>{const t=i/NC;return lerp(t,(1-Math.cos(t*PI))/2,.75)});
for(const s of[1,-1]){const o=V.length/3;for(const y of ys){const a=at(fx,y),b=at(rx,y),w=at(wd,y);for(const t of ts){const x=lerp(b,a,t),e=t==0||t==1?0:dist(x,y),z=w-Rd+(e<Rd?Math.sqrt(Rd*Rd-(Rd-e)**2):Rd),i=d.two&&s<0?1:0;put(x,y,s*z,[(pad+(x-xm)*p)/CW,1-(sy(i)+(d.H-y)*p)/CH])}}
for(let j=0;j<ys.length-1;j++)for(let i=0;i<NC;i++){const a=o+j*(NC+1)+i;quad(a,a+1,a+NC+1,a+NC+2,s)}}
const NZ=10,strip=(rows,s)=>{const o=V.length/3;rows.forEach(r=>{for(let i=0;i<=NZ;i++){const z=lerp(-1,1,i/NZ)*(at(wd,r.y)-Rd);put(r.x,r.y,z,r.u(z))}});for(let j=0;j<rows.length-1;j++)for(let i=0;i<NZ;i++){const a=o+j*(NZ+1)+i;quad(a,a+1,a+NZ+1,a+NZ+2,s)}},pu=swUV('P');
strip(ys.map(y=>({x:at(fx,y),y,u:z=>[(fo+at(SF,y)*p)/CW,1-(fy+(W-z)*p)/CH]})),-1);strip(ys.map(y=>({x:at(rx,y),y,u:z=>[(ro+at(SR,y)*p)/CW,1-(fy+(W+z)*p)/CH]})),1);strip(ts.map(t=>({x:lerp(at(fx,top),at(rx,top),t),y:top,u:()=>pu})),-1);
// silliq normallar: ustma-ust nuqtalar birga
const N=new Float32Array(V.length),key=i=>`${Math.round(V[i*3]*2e3)},${Math.round(V[i*3+1]*2e3)},${Math.round(V[i*3+2]*2e3)}`,acc=new Map,A=new T.Vector3,B=new T.Vector3,C=new T.Vector3,ids=[...Array(V.length/3).keys()].map(key);
for(let i=0;i<I.length;i+=3){const[a,b,e]=[I[i],I[i+1],I[i+2]];A.fromArray(V,a*3);B.fromArray(V,b*3).sub(A);C.fromArray(V,e*3).sub(A);B.cross(C);for(const q of new Set([ids[a],ids[b],ids[e]])){const v=acc.get(q)??acc.set(q,new T.Vector3).get(q);v.add(B)}}
ids.forEach((q,i)=>(acc.get(q)??B.set(0,1,0)).clone().normalize().toArray(N,i*3));const nn=[...N];
// oynacha, konditsioner, furgon kabi qo'shimchalar va g'ildirak uyasining qora ichi
const push=(geo,uv)=>{const g2=geo.index?geo.toNonIndexed():geo,P0=g2.attributes.position,o=V.length/3;for(let i=0;i<P0.count;i++){V.push(P0.getX(i),P0.getY(i),P0.getZ(i));nn.push(g2.attributes.normal.getX(i),g2.attributes.normal.getY(i),g2.attributes.normal.getZ(i));U.push(...uv);I.push(o+i)}},
b={box(w,h,e,x,y,z,c){push(new T.BoxGeometry(w,h,e).translate(x,y,z),swUV(c))},
// yon oyna: yumaloq kuzovcha, orqasida shisha, eshikka oyoqcha
kz(w,h,e,x,y,z,c){const s=Math.sign(z),q=new T.SphereGeometry(1,14,10),v=q.attributes.position,f=a=>Math.sign(a)*Math.abs(a)**.62;for(let i=0;i<v.count;i++)v.setXYZ(i,Math.max(-.35,f(v.getX(i)))*w*.72,f(v.getY(i))*h*.56,f(v.getZ(i))*e*.56);q.computeVertexNormals();push(q.translate(x,y,z+s*.02),swUV(c));push(new T.BoxGeometry(.004,h*.86,e*.86).translate(x-w*.255,y,z+s*.02),swUV('BK'));push(new T.BoxGeometry(w*.5,h*.28,.12).translate(x+.01,y-h*.42,z-s*e*.62),swUV('BK'))},geo(q,c){push(q,swUV(c))},cyl(r1,r2,h,x,y,z,a,c,n=16){const q=new T.CylinderGeometry(r1,r2,h,n);if(a=='x')q.rotateZ(-PI/2);if(a=='z')q.rotateX(PI/2);push(q.translate(x,y,z),swUV(c))},
// yon shakl a (x,y) dan qalinligi w, o'rtasi z bo'lgan taxta; lat — aylanma idish: [x,radius], og'ish burchagi bilan
pz(a,w,z,c){const s=new T.Shape(a.map(v=>new T.Vector2(...v)));push(new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:false}).translate(0,0,z-w/2),swUV(c))},lat(a,x,y,z,c,r=0){const q=new T.LatheGeometry(a.map(([h,R])=>new T.Vector2(R,h)),28).rotateZ(-PI/2);q.scale(-1,1,1);{const i=q.index.array;for(let j=0;j<i.length;j+=3){const t=i[j];i[j]=i[j+1];i[j+1]=t}q.computeVertexNormals()}push(q.rotateZ(-r).translate(x,y,z),swUV(c))},both(f){f(1);f(-1)}};const zi=at(wd,.4)-d.tw-.03,t1=d.wh*2+.065,ro2=d.wh+.055,x0=d.yuk?d.kx??1.75:d.ax[1]-ro2,x1=d.ax[0]+ro2;if(!d.ochiq)b.box(x1-x0,t1-.2,zi*2,(x0+x1)/2,(t1+.2)/2,0,'BK');d.ax.forEach((a,i)=>{if(d.ochiq||d.yuk&&i)return;b.box(ro2*2,.012,(at(wd,t1)-.035)*2,a,t1,0,'BK');for(const e of[-1,1])b.box(.012,t1-.24,(at(wd,.45)-.04)*2,a+e*ro2,(t1+.24)/2,0,'BK')});d.ext(b);
const geo=new T.BufferGeometry;geo.setAttribute('position',new T.Float32BufferAttribute(V,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nn,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));geo.setIndex(I);
// g'ildirak: o'qi z, tashqi tomoni +z
const r=d.wh,t=d.tw/2,rr=r*(k=='sport'?.74:d.kata?.62:.66),tyre=new T.LatheGeometry([[rr,-t],[r*.93,-t],[r,-t*.72],[r,t*.72],[r*.93,t],[rr,t],[rr*.97,t*.6]].map(q=>new T.Vector2(...q)),22).rotateX(PI/2),disc=new T.CircleGeometry(rr*1.01,22).translate(0,0,t*.62),tu=swUV('TY'),wg=new T.BufferGeometry,WP=[],WN=[],WU=[];
for(const[q,f]of[[tyre.toNonIndexed(),()=>tu],[disc.toNonIndexed(),(u,v)=>[(pad+u*rs)/CW,1-(ry+(1-v)*rs)/CH]]]){WP.push(...q.attributes.position.array);WN.push(...q.attributes.normal.array);const a=q.attributes.uv;for(let i=0;i<a.count;i++)WU.push(...f(a.getX(i),a.getY(i)))}wg.setAttribute('position',new T.Float32BufferAttribute(WP,3));wg.setAttribute('normal',new T.Float32BufferAttribute(WN,3));wg.setAttribute('uv',new T.Float32BufferAttribute(WU,2));
const wz0=at(wd,.42)-t-.015,wheels=[];d.ax.forEach((x,i)=>{const wz=d.wzs?.[i]??wz0,e=(d.whs?.[i]??d.wh)/d.wh,f=(d.tws?.[i]??d.tw)/d.tw;for(const s of[1,-1]){wheels.push([x,s*wz,s,i,e,f]);if(d.dual&&i)wheels.push([x,s*(wz-d.tw-.02),s,i,e,f])}});return{d,geo,wg,tx,wheels,half:y=>at(wd,y)}}
// kuzov uzunligining yarmi: to'qnashuv va masofa uchun
const OT={d:{L:2.2,W:.7,H:1.65}}; // ot (ot.js) ham «mashina» sifatida yuradi
export const yarim=k=>k=='ot'?1.1:(MODEL[k]??MODEL.nexia).L/2;
export const kata=k=>!!MODEL[k]?.kata;
export const get=k=>k=='ot'?OT:kesh[k]??=MODEL[k]?.qur?MODEL[k].qur(small):build(MODEL[k]?k:'nexia');
// pushti joy bo'yaladi, ko'kish qora — oyna (yaltiroq), qolgani plastik va rezina
const mat=(k,c)=>mats[k+c]??=(()=>{const lak=MODEL[k].lak??0,m=new T.MeshStandardMaterial({map:get(k).tx,color:c,alphaTest:.5,roughness:.3,metalness:.05,envMapIntensity:1.05});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec4 tx=texture2D(map,vMapUv);float pk=max(0.,min(tx.r,tx.b)-tx.g);tx.rgb-=vec3(pk,0.,pk);float gl=smoothstep(.0018,.0045,tx.b-tx.r)*(1.-step(.25,tx.b))*step(tx.r,.12)*(1.-smoothstep(0.,.05,pk))${lak?'*step(.309,vMapUv.y)':''};diffuseColor=vec4(tx.rgb*(1.+gl*2.)+pk*diffuse,tx.a);`)
.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.55,.2,smoothstep(.1,.6,pk)),.06,gl);').replace('#include <metalnessmap_fragment>',`float metalnessFactor=mix(${lak?`${lak}*smoothstep(.1,.6,pk)+.05`:'.08'},.7,gl);`)};m.customProgramCacheKey=()=>'mashina'+lak;return m})();
const M4=new T.Matrix4,E=new T.Euler,Vv=new T.Vector3,Qq=new T.Quaternion,ONE=new T.Vector3(1,1,1);
// mashina ostidagi yumshoq soya: g'ildirak yerga bosib turgandek ko'rinadi
let sm;const soya=d=>{sm??=(()=>{const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d'),I=g.createImageData(128,64),e=v=>{v=Math.min(1,v);return v*v*(3-2*v)};for(let y=0;y<64;y++)for(let x=0;x<128;x++)I.data[(y*128+x)*4+3]=255*e(Math.min(x,127-x)/18)*e(Math.min(y,63-y)/18);g.putImageData(I,0,0);return[new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0,transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})]})();const m=new T.Mesh(...sm);m.scale.set(d.L*1.1,1,d.W*1.3);m.position.y=.02;return m};
// kuzov + aylanadigan g'ildiraklar; g'ildirak mashinaning o'z siljishidan aylanadi, buriladi ham
// hech qaysi sahnada turmagan modellar xotiradan bo'shatiladi (rasmi katta), kerak bo'lsa qayta yasaladi
const EGA=new Map;export const tozala=(max=14)=>{const n=Object.keys(kesh);if(n.length<=max)return;const ildiz=o=>{while(o.parent)o=o.parent;return o.isScene};for(const k of n){const L=EGA.get(k);for(const o of L??[])if(!ildiz(o))L.delete(o);if(L?.size)continue;const a=kesh[k];a.geo.dispose();a.wg.dispose();a.tx.dispose();delete kesh[k];EGA.delete(k);for(const c of a.ranglar){mats[k+c]?.dispose();delete mats[k+c]}}};
export function mashina(k,c,p){if(!MODEL[k])k='nexia';const a=get(k);(a.ranglar??=new Set).add(c);EGA.has(k)?EGA.get(k).add(p):EGA.set(k,new Set([p]));const m=mat(MODEL[k]?k:'nexia',c),o=new T.Mesh(a.geo,m),w=new T.InstancedMesh(a.wg,m,a.wheels.length);o.castShadow=o.receiveShadow=w.castShadow=true;w.frustumCulled=false;let rot=0,st=0,px,pz,py;
const put=()=>{a.wheels.forEach(([x,z,s,i,e,f],n)=>{Qq.setFromEuler(E.set(0,(i?0:st)+(s<0?PI:0),-rot/e*s,'YXZ'));w.setMatrixAt(n,M4.compose(Vv.set(x,a.d.wh*e,z),Qq,ONE.set(e,e,f)))});w.instanceMatrix.needsUpdate=true};put();
o.onBeforeRender=()=>{const e=p.matrixWorld.elements,x=e[12],z=e[14],yaw=Math.atan2(-e[2],e[0]);if(px!==undefined){const D=(x-px)*e[0]+(z-pz)*e[2];if(Math.abs(D)>1e-4||st){const dy=Math.atan2(Math.sin(yaw-py),Math.cos(yaw-py));if(Math.abs(D)<4){rot=(rot+D/a.d.wh)%(200*PI);const q=Math.abs(D)>.004?Math.max(-.5,Math.min(.5,Math.atan(dy/D*(a.d.ax[0]-a.d.ax[1])))):st;st+=(q-st)*.2;if(Math.abs(st)<.004)st=0}put()}}px=x;pz=z;py=yaw};
p.add(o,w,soya(a.d));return a}
