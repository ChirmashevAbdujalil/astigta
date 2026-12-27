// Bobur shoh ko'chasi bo'yidagi joylar: yangi favvorali maydon va yo'l o'tkazgich yonidagi do'konlar qatori.
// Maydon va qatorning umumiy ko'rinishi 2026-yil sentabr suratidan, joylari OpenStreetMap'dan. Bino bezaklari va lavhalar taxminiy (haqiqiy do'kon nomlari yo'q).
const PI=Math.PI,F=[[1801,92.5],[1813,94.5],[1919,115],[2062,147]];
const QURISH=(rnd,n)=>{const L=[];let q=0;while(q<n-6){let w=8+rnd()*8;if(n-q-w<7)w=n-q;L.push([q,w]);q+=w}return L};
export function bobur({SUVOQ,SHISHA,METAL,YOL,TOSH,NUR,MAYSA,YOGOCH}){const out=[{n:'Favvorali maydon',x:1836.6,z:2,yaw:-PI/2,r:62,d:[],old:[[0,0,28,34]],c:[[0,0,17,17,.8]],make(b){
// pushti-qizil doiralar
b.disc(9.4,YOL,0xb7aea2,0,0,8);for(let i=0;i<7;i++)b.disc(11+i*1.6,YOL,i%2?0xc9a79c:0x94524a,0,0,9.4+i*1.6,56);
b.lathe([[9,0],[9,.55],[8.7,.7],[8.1,.7],[8,.5],[8,.1]],TOSH,0xd8d5cc,0,0,0,48);b.cyl(8,8,.02,SUVOQ,0x5fb0d6,0,.42,0,48);
for(const[r,n,h]of[[6.2,16,1.5],[3.4,8,2.4]])for(let i=0;i<n;i++){const a=i/n*PI*2;b.cyl(.02,.09,h,NUR,0xdcecf2,Math.sin(a)*r,.4,Math.cos(a)*r,5)}b.cyl(.04,.16,4.2,NUR,0xe6f2f6,0,.4,0,6);
// yo'laklar va maysa
for(const s of[-1,1]){b.flat(12,5,YOL,0xb98f86,s*26,2);b.flat(5,14,YOL,0xb98f86,0,s*27)}
for(const[x,z,w,d]of[[-17,24,24,13],[17,24,24,13],[-19,-24,24,13],[19,-24,24,13]])b.flat(w,d,MAYSA,0x626f36,x,z);
for(const s of[-1,1]){for(let i=0;i<7;i++){b.daraxt('archa',s*(5+i*3.7),32.5,.5+i%3*.14);b.daraxt(i%3?'archa':'oqqaragay',s*(7+i*3.6),-29-i%2,.55+i%3*.12)}b.daraxt('chinor',s*24,21,.7);b.daraxt('oqqaragay',s*13,22,.55)}
// sariq bezakli chiroqlar
for(const s of[-1,1])for(const z of[-22,33.8])b.at(s*13,0,z,0,()=>{const c=0xd9a520;b.cyl(.08,.14,7,METAL,c,0,0,0,8);b.cyl(.2,.24,.5,METAL,c,0,0,0,8);b.cyl(1.25,1.25,.07,METAL,c,0,7,0,18,{open:1});b.cyl(.75,.75,.07,METAL,c,0,7.25,0,14,{open:1});for(let i=0;i<6;i++){const a=i*PI/3;b.box(1.2,.05,.05,METAL,c,Math.cos(a)*.62,6.98,Math.sin(a)*.62,0,0);b.sph(.13,.13,.13,NUR,0xfff0d0,Math.cos(a)*1.25,6.95,Math.sin(a)*1.25,[0,0,0],5)}b.nuqta(0,6.9,0)});
for(let i=0;i<8;i++){const a=i*PI/4+.39,x=Math.sin(a)*18.8,z=Math.cos(a)*18.8;b.at(x,0,z,a,()=>{for(const q of[-.7,.7])b.box(.08,.44,.44,METAL,0x2b2f33,q,0,0);b.box(1.8,.06,.46,YOGOCH,0x8a5a34,0,.44,0);b.box(1.8,.3,.05,YOGOCH,0x8a5a34,0,.62,.22)})}}}];
// do'konlar qatori: 2–3 qavatli, oq, sutrang va to'q rangli old devorlar
const NOM=['KIYIM','MEBEL','RESTORAN','DORIXONA','TELEFON','GILAM','MEHMONXONA','POYABZAL','KAFE','OPTIKA','GO‘ZALLIK','PARDA'],RANG=[0xf1eee6,0xe9dfc8,0xf4f3f0,0x4a4c50,0xe3d9e4,0xefe6d2,0xd9cdb6,0xf0efea,0x5b4a40,0xe8e4da],QATOR=[];let no=0;
for(const[i0,i1,p0,p1]of[[0,1,.0,1],[1,2,0,.5],[1,2,.5,1],[2,3,0,.5],[2,3,.5,1]]){const[A,B]=[F[i0],F[i1]],P=t=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t];QATOR.push([P(p0),P(p1),'Bobur ko‘chasi'])}
// Amir Temur ko'chasida: kafelar orqasidagi qator (g'arb) va ko'prikdan janubdagi qator (sharq)
for(let i=0;i<3;i++)QATOR.push([[1688,-486+i*105],[1688,-381+i*105],'Amir Temur ko‘chasi']);QATOR.push([[1800,213],[1800,120],'Amir Temur ko‘chasi']);
for(const[a,z,KOCHA]of QATOR){const l=Math.hypot(z[0]-a[0],z[1]-a[1]),dx=(z[0]-a[0])/l,dz=(z[1]-a[1])/l,D=13,X=(a[0]+z[0])/2-dz*D/2,Z=(a[1]+z[1])/2+dx*D/2,N=++no;
out.push({n:`${KOCHA} do‘konlari ${N}`,x:X,z:Z,yaw:Math.atan2(dz,-dx),r:l/2+14,kocha:1,d:[[0,-1,l/2+1,D/2+2]],old:[[0,D/2+3,l/2,3]],c:[[0,0,l,D,9]],make(b){let sd=N*7919;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,f=D/2;
b.flat(l+.4,6.2,YOL,0xb4aea5,0,f+3.1);
if(N==1){// burchakdagi ko'k oynali bino
b.box(l,8.4,D-2,SUVOQ,0xf2f1ec,0,0,-1);b.box(l-1.4,5.2,.3,SHISHA,0x2f62a8,0,2.9,f-1.95);b.cyl(4.4,4.4,7.6,SHISHA,0x2f62a8,l/2-3.4,.5,f-4.4,28);b.cyl(4.6,4.6,.9,SUVOQ,0xf2f1ec,l/2-3.4,8.1,f-4.4,28);b.box(l+.2,.5,D-1.8,SUVOQ,0xdcdad2,0,8.4,-1);b.text('SAVDO MARKAZI',.7,'#ffffff',-2,8,f-1.6,0,l-4);return}
QURISH(rnd,l).forEach(([q,w],k)=>{const x=q+w/2-l/2,n=rnd()<.35?3:2,H=4.1+(n-1)*3.3+.7,c=RANG[(N*3+k)%RANG.length],tuq=c==0x4a4c50||c==0x5b4a40,oq=tuq?0xc9c4b8:0xffffff,g=Math.max(2,Math.round(w/3)),ravoq=rnd()<.4,o=rnd()*.5;
b.at(x,0,-o/2,0,()=>{const y=f-o/2;b.box(w-.06,H,D-o,SUVOQ,c,0,0,0);b.box(w,.3,.5,SUVOQ,oq,0,H,y-.1);b.box(w-.1,.7,.25,SUVOQ,c,0,H+.3,y-.25);b.box(w,.18,.35,SUVOQ,oq,0,4,y);b.box(w-.06,.5,.12,TOSH,0x6d5a50,0,0,y);
for(let i=0;i<=g;i++)b.box(.34,H-4.1,.16,SUVOQ,oq,(i/g-.5)*(w-.5),4.1,y+.04);
// birinchi qavat: vitrinalar, eshik, lavha
const e=(k*5+N)%g;for(let i=0;i<g;i++){const u=(i+.5-g/2)*(w-.6)/g,s=(w-.6)/g;b.box(s-.3,i==e?2.7:2.2,.08,SHISHA,0x55707e,u,i==e?.12:.55,y+.02);if(i==e){b.box(.06,2.6,.1,METAL,0xdfe2e1,u,.12,y+.03);b.box(s,.14,1.1,TOSH,0xb7b0a4,u,0,y+.55)}}
b.box(w-.5,.85,.14,SUVOQ,[0x1d4f91,0xb3261e,0x23262a,0x1f7a52,0x7a2f6a][(k+N)%5],0,3.02,y+.08);b.text(NOM[(k*5+N*3)%NOM.length],.52,'#ffffff',0,3.18,y+.17,0,w-1);
// yuqori qavatlar
for(let j=0;j<n-1;j++)for(let i=0;i<g;i++){const u=(i+.5-g/2)*(w-.6)/g,h=4.75+j*3.3;if(ravoq)b.hoshiya({x:0,y:0,w:1.2,h:2,a:1},.16,.1,SUVOQ,oq,u,h,y);else{b.box(1.56,.14,.16,SUVOQ,oq,u,h+1.92,y);b.box(1.56,.12,.2,SUVOQ,oq,u,h-.12,y)}b.win(1.2,ravoq?2:1.9,u,h,y+.03,0,ravoq?1:0)}
if(rnd()<.5){const s=w*.5;b.box(s,.12,1,SUVOQ,oq,0,4.25,y+.5);for(const h of[.35,.95])b.box(s,.05,.05,METAL,0x22262a,0,4.3+h,y+.97);for(let i=0;i<=s/.28;i++)b.box(.025,.95,.025,METAL,0x22262a,-s/2+i*.28,4.35,y+.97)}
b.box(w-.4,.04,.05,NUR,0xffe2b4,0,H-.12,y+.17)})})}})}
return out}
