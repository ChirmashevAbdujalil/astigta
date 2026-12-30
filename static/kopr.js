// Bobur shoh ko'chasidagi yo'l o'tkazgich (2026-yil sentabrda ochilgan): balandlik hisobi, to'siqlar va ko'rinishi.
// O'yin tekis, faqat shu yerda ikki qavat bor. Har bir odam va mashinada kp (ustida=1), y (balandligi) turadi: qavat() har qadamda yangilaydi.
// O'qi va tagidagi yo'llar OpenStreetMap'dan. Uzunligi 796 m, eni 25,9 m, balandligi 5–12 m: matbuotdan; ko'rinishi 2026-yil sentabr suratlaridan. Ustunlar oralig'i taxminiy.
const PI=Math.PI,C=[[1186,48.5],[1592.5,48.5],[1733,55],[1813.5,62],[1919,82],[2074,116]];
export const X0=1189,X1=2073,A=1235,B=2031,BAL=9.4,YON=12.95;const QIYA=225,TIRGAK=4;// TIRGAK: shundan past joyda tirgak devor, balandroqda ustunlar
export const bal=s=>{const u=Math.max(0,Math.min(1,Math.min(s-A,B-s)/QIYA));return BAL*u*u*(3-2*u)};
const DEV=(()=>{let s=A;while(bal(s)<TIRGAK)s+=.5;return s-A})(),D0=A+DEV,D1=B-DEV;
// o'q bo'ylab joy: [s, o'qdan masofa (+ janub), yo'nalish]
const at=s=>{let i=1;while(i<C.length-1&&C[i][0]<s)i++;const a=C[i-1],b=C[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[s,a[1]+(b[1]-a[1])*(s-a[0])/(b[0]-a[0]),(b[0]-a[0])/l,(b[1]-a[1])/l]};
const top=(x,z)=>{if(x<X0||x>X1||z<20||z>140)return null;let[,Z,dx,dz]=at(x);const o=(z-Z)*dx,s=x+(z-Z)*dz*dx;return[s,o,dx,dz]};
// ustining balandligi: nuqta o'qqa tushiriladi (ko'ndalang kesim gorizontal)
export const baland=(x,z)=>{const q=top(x,z);return q?bal(q[0]):0};
export const ustida=(x,z,m=0)=>{const q=top(x,z);return!!q&&Math.abs(q[1])<YON+m};
// o — {x,z}; r — yarim eni. Balandligini qo'yadi va to'siqdan chiqaradi. Ustiga faqat ikki uchidan chiqiladi
export function qavat(o,r=.35){if(o.pkk){const h=piyoda(o,r);if(h!=null)return h}const q=top(o.x,o.z);if(!q||Math.abs(q[1])>=YON+r){o.kp=0;o.y=0;o.ki=0;return 0}
let[s,e,dx,dz]=q,h=bal(s),hit=0;const yangi=!o.ki||Math.hypot(o.x-o.kx,o.z-o.kz)>25;if(yangi)o.kp=h<.25&&Math.abs(e)<YON?1:0;else if(h<.02)o.kp=1;
const qoy=(s1,e1)=>{const[X,Z,a,b]=at(s1);o.x=X-b*e1;o.z=Z+a*e1;s=s1;hit=1};
if(o.kp){if(h>.05){const m=11.25-r;if(Math.abs(e)>m)qoy(o.x+dz*e,Math.sign(e)*m);else if(Math.abs(e)<.55+r)qoy(o.x+dz*e,(e<0?-1:1)*(.55+r))}}
else if(h<TIRGAK){const yon=YON+r-Math.abs(e),uch=s<(A+B)/2?D0+r-s:s-D1+r;if(!yangi&&uch<yon)qoy(s<(A+B)/2?D0+r:D1-r,e);else qoy(o.x+dz*e,(e<0?-1:1)*(YON+r))}
o.ki=1;o.kx=o.x;o.kz=o.z;o.y=o.kp?bal(top(o.x,o.z)?.[0]??0):0;return hit}
// ---- eski shahardagi piyodalar ko'prigi: faqat odam chiqadi (pkk=1). Ikki uchida zina, o'rtada yo'l ustidagi yo'lak.
// O'lchamlar eskishahar.js dagi ko'rinish bilan bir xil: mahalliy o'qda yo'lak x bo'ylab, zinalar +z tomonga tushadi. pk — hozir ko'prikda
export const PK={x:-580.5,z:-1555,yaw:-.741,h:5.5,uch:[19.4,-20.4],boshi:2.2,oxiri:15.2};
const PC=Math.cos(PK.yaw),PS=Math.sin(PK.yaw),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
export const pkBal=b=>PK.h*cl((PK.oxiri-b)/(PK.oxiri-PK.boshi),0,1);
function piyoda(o,r){const X=o.x-PK.x,Z=o.z-PK.z;if(Math.abs(X)>40||Math.abs(Z)>40){o.pk=0;return null}
let a=X*PC-Z*PS,b=X*PS+Z*PC;const zina=PK.uch.find(u=>Math.abs(a-u)<2.6);
if(o.pk&&Math.hypot(o.x-o.px,o.z-o.pz)>4)o.pk=0;
if(!o.pk){if(zina==null||b<13.9||b>PK.oxiri||Math.abs(a-zina)>2.1)return null;o.pk=1}
if(b>PK.oxiri){o.pk=0;return null}
const e=2.1-r,A=a,D=b;if(zina!=null&&b>-e)a=b>e?cl(a,zina-e,zina+e):cl(a,PK.uch[1]-e,PK.uch[0]+e);else{a=cl(a,PK.uch[1]-e,PK.uch[0]+e);b=cl(b,-e,e)}
o.x=PK.x+a*PC+b*PS;o.z=PK.z-a*PS+b*PC;o.px=o.x;o.pz=o.z;o.kp=o.ki=0;o.y=pkBal(b);return a!=A||b!=D?1:0}
// bir qavatda turibdimi (biri ustida, biri tagida bo'lsa to'qnashmaydi)
export const birga=(a,b)=>Math.abs((a.y||0)-(b.y||0))<2.4;
export const kochir=(a,b)=>{a.kp=b.kp;a.ki=b.ki;a.kx=b.kx;a.kz=b.kz;a.y=b.y};
// mashina oldi-orqasining qiyaligi
export const qiya=o=>o.y||o.kp?Math.atan2(bal(o.x+2)-bal(o.x-2),4)*Math.sin(o.yaw):0;
// kamera ko'prik ichiga kirib qolmasin: tagidagi eng baland joy
export const shift=(x,z)=>{const q=top(x,z);return q&&Math.abs(q[1])<YON+.5?Math.max(.5,bal(q[0])-2):99};
// joyga borish nuqtasi ko'prik tagiga yoki devoriga tushib qolsa, chetiga suriladi
export const chetga=(p,tomon)=>{const q=top(...p);if(!q||Math.abs(q[1])>YON+1||bal(q[0])<.02)return p;const g=(top(...tomon)?.[1]??tomon[1]-60)<0?-1:1,[X,Z,a,b]=at(p[0]);return[X-b*g*(YON+2),Z+a*g*(YON+2)]};
const USTUN=[1366,1398,1436,1468,1500,1532,1564,1598,1656,1690,1722,1745,1786,1818,1850,1882,1912].filter(s=>s>D0+8&&s<D1-8);
const OCHIQ=[[1412,1422],[1577,1586],[1602,1655],[1753,1778]];// tagidagi yo'l va temir yo'l
const kes=(a,b,G)=>{let L=[[a,b]];for(const[p,q]of G)L=L.flatMap(([u,v])=>q<=u||p>=v?[[u,v]]:[[u,p],[q,v]]);return L.filter(q=>q[1]-q[0]>.5)};
export function kopr({SUVOQ,METAL,YOL,TOSH,NUR,MAYSA}){const n=9,D=(X1-X0)/n,out=[];
for(let i=0;i<n;i++){const s0=X0+D*i,s1=s0+D,m=(s0+s1)/2,[X,Z,DX,DZ]=at(m),yaw=Math.atan2(-DZ,DX),c=Math.cos(yaw),e=Math.sin(yaw),L=(x,z)=>{x-=X;z-=Z;return[x*c-z*e,x*e+z*c]},
P=(s,o)=>{const[x,z,dx,dz]=at(s);return L(x-dz*o,z+dx*o)},R=s=>{const[,,dx,dz]=at(s);return Math.atan2(-dz,dx)-yaw},har=(st,fn,b=0)=>{for(let k=Math.ceil((s0-b)/st);k*st+b<s1;k++)fn(k*st+b,k)},ichi=s=>s>=s0&&s<s1;
out.push({n:`Bobur yo‘l o‘tkazgichi ${i+1}`,x:X,z:Z,yaw,r:D/2+18,d:[],kocha:1,kop:[s0,s1],old:[[0,0,D/2+1,YON+.6]],c:USTUN.filter(ichi).flatMap(s=>[-5.4,5.4].map(o=>[...P(s,o),1.5,1.8,4,R(s)])),
make(b){
// kesim bo'ylab tortilgan sirt: Q — [o'qdan masofa, balandlik]; past=1 bo'lsa ikkinchisi yerdan hisoblanadi
const QAD=6,sirt=(a,z,Q,k,col,ust)=>{const V=[],U=[],S=[a];for(let q=(Math.floor(a/QAD)+1)*QAD;q<z-.01;q+=QAD)S.push(q);S.push(z);let l=0;for(let j=1;j<Q.length;j++){const[o0,y0,g0]=Q[j-1],[o1,y1,g1]=Q[j],w=Math.hypot(o1-o0,y1-y0)||1;for(let i=1;i<S.length;i++){const p=S[i-1],q=S[i],N=(s,o,y,g)=>{const[x,z]=P(s,o);return[x,g?y:bal(s)+y,z]},K=[[N(p,o0,y0,g0),p,l],[N(p,o1,y1,g1),p,l+w],[N(q,o1,y1,g1),q,l+w],[N(q,o0,y0,g0),q,l]];for(const t of[0,1,2,0,2,3]){V.push(...K[t][0]);U.push(K[t][1],K[t][2])}}l+=w}b.yuz(V,U,k,col,ust)},
AT=(s,o,fn,y=bal(s))=>{const[x,z]=P(s,o);b.at(x,y,z,R(s),fn)},BET=0xb9b8b2,BET2=0xa5a49f,TEM=0xa9b0b4;
// ust plita va chetlari
const a0=Math.max(s0,A-6),a1=Math.min(s1,B+6);
if(a1>a0){sirt(a0,a1,[[-YON,-.02],[YON,-.02]],SUVOQ,0x9b9a95);
for(const g of[-1,1]){const T=Q=>g>0?Q.map(([o,...r])=>[o,...r]):Q.map(([o,...r])=>[-o,...r]).reverse();
sirt(a0,a1,T([[11.5,-.02],[11.5,.2],[12.6,.2],[12.6,.34],[YON,.34],[YON,-.02]]),SUVOQ,BET);
// tirgak devor yoki plita qirrasi va to'sinlar
for(const[u,v]of[[a0,Math.min(a1,D0)],[Math.max(a0,D1),a1]])if(v>u)sirt(u,v,T([[YON,-.02],[YON,-.12,1]]),SUVOQ,BET);
const u=Math.max(a0,D0),v=Math.min(a1,D1);if(v>u)sirt(u,v,T([[YON,-.02],[YON,-.5],[9.3,-.68],[9,-1.75],[7.6,-1.75],[7.3,-.72],[3.4,-.72],[3.1,-1.75],[1.7,-1.75],[1.4,-.72],[0,-.72]]),SUVOQ,BET2);
// chet to'siq: metall tasma, gul tuvagi, qora panjara
const tasma=(o,y)=>{const h=.3;sirt(a0,a1,T([[o-.05,y],[o-.09,y+h*.25],[o-.03,y+h*.5],[o-.09,y+h*.75],[o-.05,y+h],[o+.03,y+h],[o+.03,y],[o-.05,y]].reverse()),METAL,TEM)};
tasma(11.62,.62);sirt(a0,a1,T([[11.8,.62],[11.8,.9],[12.25,.9],[12.25,.62]]),SUVOQ,0xe6e7e4);sirt(a0,a1,T([[12.27,.86],[12.27,.95],[12.33,.95],[12.33,.86]]),NUR,0xe6f2ff);
for(const y of[1.28,.42])sirt(a0,a1,T([[12.76,y],[12.76,y+.05],[12.82,y+.05],[12.82,y],[12.76,y]]),METAL,0x25292d)}
// o'rta ajratuvchi: past beton va ikki yonga qaragan tasma
sirt(a0,a1,[[-.5,-.02],[-.5,.16],[.5,.16],[.5,-.02]],SUVOQ,BET);
for(const g of[-1,1]){const Q=[[.3,.6],[.36,.68],[.28,.75],[.36,.82],[.3,.9],[.22,.9],[.22,.6],[.3,.6]];sirt(a0,a1,g>0?[...Q].reverse():Q.map(([o,y])=>[-o,y]),METAL,TEM);
sirt(a0,a1,[[g*1.05-.08,.045],[g*1.05+.08,.045]],SUVOQ,0xe0a11c)}
har(3,s=>{if(s>a0&&s<a1){AT(s,0,()=>b.box(.1,.75,.44,METAL,0x8d9498,0,.16,0));for(const g of[-1,1])AT(s,g*11.72,()=>{b.box(.1,.72,.12,METAL,0x8d9498,0,.2,0);b.box(.05,1.15,.05,METAL,0x25292d,0,.2,g*1.07)})}});
har(.42,(s,k)=>{if(s>a0&&s<a1)for(const g of[-1,1])AT(s,g*12.79,()=>b.box(.02,.84,.02,METAL,0x25292d,0,.46,0))});
har(.36,(s,k)=>{if(s>a0&&s<a1)for(const g of[-1,1]){const v=(k*7919+(g>0?3:0))%11;AT(s,g*(12.02+(v%3-1)*.09),()=>b.box(.2,.1+v%4*.03,.2,SUVOQ,[0x3f7a34,0x7a5bb5,0xf0ecf4,0x4a8038,0xd8c14a,0x8a6cc4][v%6],0,.88,0,0,v))}});
// yo'l chiroqlari: egilgan qo'li yo'lga, kichigi yo'lakka
har(34,(s,k)=>{if(s>a0&&s<a1)for(const g of[-1,1])AT(s,g*12.5,()=>b.at(0,0,0,g>0?0:PI,()=>{const c=0xc3c8ca;b.cyl(.07,.12,8.6,METAL,c,0,.2,0,8);let y=8.8,z=0;for(const[h,w]of[[.75,-.2],[.55,-.5],[.25,-.75],[0,-.7]]){const l=Math.hypot(h,w);b.box(.08,.08,l+.05,METAL,c,0,y+h/2-.04,z+w/2,Math.atan2(h,-w));y+=h;z+=w}b.box(.3,.1,.75,METAL,0x7e8588,0,y-.05,z-.3);b.box(.24,.03,.6,NUR,0xf4f8ff,0,y-.08,z-.3);b.nuqta(0,y-.2,z-.3)}))},12);
}
// tagidagi ustunlar
for(const s of USTUN)if(ichi(s)){const h=bal(s)-1.75;for(const o of[-5.4,5.4])AT(s,o,()=>{b.cyl(.95,.95,h-1.9,SUVOQ,BET2,0,0,0,4,{ry:PI/4,u:7});b.cyl(2.5,.95,1.9,SUVOQ,BET2,0,h-1.9,0,4,{ry:PI/4,u:9});b.box(2.1,.35,2.1,SUVOQ,0x8f8e8a,0,0,0)},0)}
for(const[s,g]of[[D0,1],[D1,-1]])if(ichi(s))AT(s,0,()=>b.box(.5,bal(s)-.05,YON*2-.1,SUVOQ,BET,g*-.25,0,0),0);
// tagidagi maydon: kulrang plita; chorraha yonidagi ustunlar atrofida ko'kat
for(const[a,z]of kes(Math.max(s0,D0),Math.min(s1,D1),OCHIQ))if(z>a)sirt(a,z,[[-YON-.5,0,1],[YON+.5,0,1]],YOL,0x9c9a94,1);
for(const s of[1745,1786])if(ichi(s))for(const o of[-5.4,5.4]){const[x,z]=P(s,o);sirt(s-3.4,s+3.4,[[o-3.6,.02,1],[o+3.6,.02,1]],MAYSA,0x626f36,0);for(const[a,q]of[[-2.4,-2.6],[2.4,2.6],[-2.4,2.6],[2.4,-2.6]])b.daraxt('archa',...P(s+a,o+q),.22)}
// ikki uchidagi tekis qism: yo'lka va ajratuvchi maysa
for(const[a,z]of[[s0,Math.min(s1,A-6)],[Math.max(s0,B+6),s1]])if(z>a){for(const g of[-1,1]){const w=g>0?[10.9,YON]:[-YON,-10.9];sirt(a,z,[[w[0],0,1],[w[1],0,1]],YOL,0xb4aea5,1)}sirt(a,z,[[-1.1,0,1],[1.1,0,1]],MAYSA,0x626f36,1)}
for(const[s,q]of[[A-8,-1],[B+8,1]])if(ichi(s))AT(s,0,()=>b.at(0,0,0,PI/2,()=>{for(let i=0;i<6;i++)b.box(.4,.22,.12,SUVOQ,i%2?0xf2f2ee:0xc3262a,0,i*.22,0);b.cyl(.34,.34,.05,SUVOQ,0x1450a0,0,1.72,q*.02,16,{rx:PI/2});for(const z of[-.035,.035])b.box(.09,.38,.02,SUVOQ,0xf4f5f3,0,1.54,z,0,.75)}))
}})}return out}
