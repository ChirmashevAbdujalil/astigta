// Shoh ko'chalar kesimi: ajratuvchi maysazor va panjara, yo'l bo'yi maysasi, bruschatkali xiyobon, daraxt qatori, chiroqlar, svetofor, bekat.
// Alisher Navoiy va Bobur shoh ko'chalari. O'qi, eni va chorrahalari OpenStreetMap'dan o'lchab olingan; ko'rinishi 2016 va 2023-yil suratlariga qarab.
// Yangi ko'cha qo'shish: KOCHA ro'yxatiga xuddi shunday yozuv kiritiladi.
const PI=Math.PI;
// C — o'q nuqtalari [x, z, ikki qatnov qismi orasi]; w — qatnov qismining yarim eni; s — x bo'yicha o'lchanadi
// uz — uzilishlar: o'rta (ajratuvchi yo'lak), a (+z tomon), b (-z tomon); a2, b2 — faqat yo'ldan uzoqdagi qatorda
const KOCHA=[{n:/Navoiy shoh/,nom:'Navoiy shoh ko‘chasi',w:4.6,x0:74,x1:2318,bolak:98,yulduz:[-1556,300],
C:[[60,-1531.5,32],[81.8,-1523.3,24.3],[100.2,-1517,19.2],[119.6,-1511.6,16.3],[159.4,-1503.1,16.2],[199.1,-1494.3,15.6],[239.1,-1485.7,15.1],[279.1,-1478.3,14.9],[359.1,-1463.3,14.2],[419.1,-1452.2,13.9],[499.2,-1437.6,13.9],[599.3,-1419.6,13.8],[699.5,-1401.7,13.6],[759.6,-1391,13.9],[799.7,-1384.2,14.4],[839.7,-1377.1,14.9],[879.7,-1369.6,14.3],[979.9,-1351.7,14.3],[1060,-1337.6,14.9],[1140.2,-1323.5,15.4],[1220.3,-1309.1,15],[1300.4,-1294.6,14.9],[1360.4,-1283.7,14.5],[1420.5,-1273,14.5],[1460.6,-1266,14.6],[1520.7,-1255.1,14],[1600.7,-1240.5,13.5],[1660.8,-1229.7,13.1],[1741,-1215.7,13.4],[1821.1,-1201.8,13.8],[1901.3,-1187.8,14.1],[1921.4,-1183.8,14.4],[1961.3,-1175.7,13.9],[2041.1,-1159.5,12.8],[2120.9,-1143.7,13.2],[2200.7,-1128,13.5],[2260.7,-1116.9,13.2],[2340,-1102.2,13]],
orta:[[199,213],[497,516],[734,740],[809,822],[829,843],[973,986],[1130,1142],[1220,1234],[1651,1656],[1900,1920],[2030,2042],[2318,2340]],
tor:0,a:[[195,205],[339,343],[397,402],[497,519],[735,741],[926,932],[1130,1141],[1225,1229],[1303,1307],[1341,1345],[1404,1411],[1505,1511],[1583,1587],[1647,1655],[1692,1696],[1900,1921],[2035,2042],[2194,2201],[2321,2340]],a2:[[60,122],[805,809],[868,872]],
b:[[60,122],[154,159],[266,271],[361,366],[404,407],[498,504],[652,656],[726,740],[822,826],[882,885],[982,986],[1108,1112],[1243,1247],[1284,1289],[1379,1393],[1451,1455],[1651,1657],[1724,1728],[1786,1789],[1900,1920],[2048,2054],[2187,2191],[2320,2340]],b2:[[60,205]],
kopir:[1414,1436],svet:[[497,519],[734,741],[1130,1142],[1379,1393],[1647,1657],[1900,1921],[2030,2042]],bekat:[[620,1],[1185,1],[1760,1],[2105,1],[690,-1],[1205,-1],[1560,-1],[2235,-1]],
panjara:[[1440,1890]],garland:[300,440,590,780,920,1060,1270,1480,1620,1780,1990,2130]},
// Bobur shoh ko'chasi: yo'l o'tkazgichdan sharq va g'arb. Ikki tomoni bir xil, torroq (tor:1)
{n:/Bobur shoh/,tor:1,nom:'Bobur shoh ko‘chasi (g‘arb)',w:4.6,x0:-3098,x1:-590,bolak:70,
C:[[-3100,-2452.2,12.8],[-3020,-2371.0,14.2],[-2900,-2247.7,14.3],[-2820,-2164.3,14.1],[-2700,-2038.0,14.5],[-2580,-1912.8,15.2],[-2540,-1870.9,15.6],[-2500,-1830.0,16.1],[-2460,-1788.4,16.3],[-2340,-1662.1,14.9],[-2260,-1578.2,13.6],[-2140,-1451.9,12.9],[-1980,-1285.5,13.6],[-1940,-1243.5,13.8],[-1900,-1200.9,15.4],[-1860,-1160.2,14.4],[-1820,-1120.0,14.1],[-1780,-1079.9,14.5],[-1700,-1001.0,14.0],[-1660,-962.7,13.9],[-1420,-739.7,12.9],[-1300,-628.1,13.0],[-1140,-480.4,14.1],[-1100,-443.9,13.8],[-1060,-406.7,14.0],[-1020,-370.3,14.5],[-980,-333.2,14.0],[-860,-220.6,14.9],[-740,-106.6,13.7],[-660,-33.4,12.4],[-580,39.7,12.4]],
orta:[[-2746,-2737],[-2694,-2685],[-2541,-2538],[-2295,-2289],[-2169,-2164],[-1909,-1892],[-1396,-1374],[-1366,-1360],[-1201,-1191],[-1061,-1044],[-726,-723]],a:[[-3099,-3082],[-3008,-3006],[-2911,-2909],[-2824,-2820],[-2743,-2741],[-2690,-2688],[-2539,-2536],[-2488,-2484],[-2406,-2404],[-2354,-2351],[-2184,-2182],[-2110,-2108],[-2098,-2095],[-1934,-1932],[-1900,-1892],[-1815,-1812],[-1787,-1783],[-1681,-1677],[-1446,-1445],[-1396,-1387],[-1344,-1340],[-1244,-1242],[-1198,-1194],[-1171,-1169],[-1126,-1123],[-1061,-1055],[-1031,-1010],[-1000,-994],[-953,-951],[-917,-914],[-875,-873],[-726,-724],[-632,-629]],a2:[[-3100,-3100],[-2535,-2535],[-2107,-2099],[-1788,-1788],[-1676,-1676],[-1444,-1444],[-1036,-1032],[-1001,-1001]],
b:[[-3072,-3015],[-2921,-2917],[-2902,-2899],[-2823,-2820],[-2781,-2780],[-2744,-2735],[-2666,-2664],[-2632,-2628],[-2486,-2482],[-2464,-2462],[-2367,-2365],[-2301,-2297],[-2259,-2257],[-2222,-2218],[-2169,-2164],[-2054,-2052],[-2004,-2000],[-1851,-1849],[-1787,-1784],[-1748,-1746],[-1685,-1681],[-1649,-1646],[-1556,-1553],[-1446,-1444],[-1396,-1394],[-1387,-1360],[-1242,-1239],[-1197,-1195],[-1116,-1113],[-1060,-1055],[-1018,-1015],[-938,-931],[-890,-886],[-850,-848],[-726,-723],[-672,-667]],b2:[[-3090,-3073],[-2912,-2906],[-2898,-2897],[-2734,-2653],[-2561,-2560],[-2502,-2502],[-2481,-2296],[-2288,-2253],[-2170,-2170],[-2055,-2055],[-1862,-1755],[-1687,-1686],[-1447,-1447],[-1198,-1198],[-1117,-1117],[-939,-939],[-930,-930],[-722,-722],[-666,-666]],
kopir:[-9e4,-9e4],svet:[[-2746,-2737],[-2694,-2685],[-2169,-2164],[-1900,-1892],[-1396,-1374],[-1366,-1360],[-1201,-1191],[-1061,-1055]],bekat:[[-2600,1],[-2010,1],[-1500,1],[-820,1],[-2420,-1],[-1900,-1],[-1300,-1],[-780,-1]],panjara:[],garland:[]},
{n:/Bobur shoh/,tor:1,nom:'Bobur shoh ko‘chasi (sharq)',w:4.6,x0:2084,x1:3400,bolak:98,
C:[[2090,119.3,14.0],[2170,135.1,16.1],[2250,150.9,16.6],[2490,202.2,15.4],[2570,219.3,14.6],[2650,236.7,15.7],[2770,263.4,18.1],[2850,280.5,17.8],[2970,306.0,16.7],[3010,315.0,17.2],[3050,323.0,17.1],[3090,331.4,15.6],[3130,344.6,14.2],[3170,362.2,13.7],[3210,382.0,13.3],[3290,423.1,12.6],[3370,464.0,13.5],[3410,485.5,15.5],[3450,506.0,23.3]],
orta:[[2174,2194],[2427,2446],[2782,2790],[3008,3019]],a:[[2196,2203],[2251,2261],[2304,2307],[2425,2442],[2586,2596],[2670,2672],[2776,2786],[3008,3024],[3115,3121],[3165,3168],[3247,3250],[3274,3277],[3340,3343],[3373,3376],[3390,3394]],a2:[[2204,2207],[2248,2250],[2424,2424],[2436,2436],[2583,2585],[2774,2775],[3007,3007],[3016,3016],[3025,3034],[3114,3114],[3372,3372],[3388,3389]],
b:[[2165,2181],[2429,2448],[2579,2583],[2613,2616],[2782,2791],[2998,3002],[3075,3097],[3273,3279],[3385,3388]],b2:[[2161,2164],[2437,2437],[2449,2449],[2617,2617]],
kopir:[-9e4,-9e4],svet:[[2174,2194],[2427,2446],[2782,2790],[3008,3019]],bekat:[[2350,1],[2720,1],[3070,1],[2340,-1],[2700,-1],[3220,-1]],panjara:[],garland:[]}];
for(const K of KOCHA)K.at=s=>{const C=K.C;let i=1;while(i<C.length-1&&C[i][0]<s)i++;const a=C[i-1],b=C[i],t=(s-a[0])/(b[0]-a[0]),l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[s,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/l,(b[1]-a[1])/l,a[2]+(b[2]-a[2])*t]};
// nuqta ko'cha yo'lagida bo'lsa: o'qdan masofa (+ -z tomonga emas, +z tomonga), aks holda null
const top=(x,z)=>{for(const K of KOCHA)if(x>K.x0&&x<K.x1){const[,Z,dx,dz]=K.at(x),o=(z-Z)*dx;if(Math.abs(o)<30)return[K,o]}return null};
const kocha=r=>r.k>5&&r.one&&!r.kop?KOCHA.find(K=>{const x=r.p[0];return K.n.test(r.n)&&Math.abs(r.w-K.w)<.1&&x>K.x0-90&&x<K.x1+20&&Math.abs(r.p[1]-K.at(x)[1])<45}):null;export const xiyobonda=r=>!!kocha(r);
// OSM'dagi xiyobon so'qmog'i o'rniga bruschatka chiziladi
export const soqmoq=(x,z,X,Z)=>{const a=top(x,z),b=top(X,Z);return!!(a&&b&&a[1]*b[1]>0&&((D,l)=>Math.abs((X-x)*D[2]+(Z-z)*D[3])>l*.9)(a[0].at(x),Math.hypot(X-x,Z-z)))};
// piyoda yuradigan chiziq: xiyobon o'rtasi yoki torroq yo'lka
export const yolka=(r,dx)=>{const K=kocha(r);return K?r.w+(dx>0&&!K.tor?7.7:4.7):0};
const kes=(a,b,G)=>{let L=[[a,b]];for(const[p,q]of G)L=L.flatMap(([u,v])=>q<=u||p>=v?[[u,v]]:[[u,p],[q,v]]);return L.filter(q=>q[1]-q[0]>1.2)};
export function xiyobon({SUVOQ,GISHT,METAL,YOL,TOSH,NUR,MAYSA,SIGNAL}){const out=[];for(const K of KOCHA){const n=Math.round((K.x1-K.x0)/K.bolak),D=(K.x1-K.x0)/n,keng=(G,m)=>G.map(([a,b])=>[a-m,b+m]),
O=keng(K.orta,.6),A=keng(K.a,1.4),B=keng(K.b,1.4),A2=[...A,...keng(K.a2,1)],B2=[...B,...keng(K.b2,1)],kop=[K.kopir];
for(let i=0;i<n;i++){const s0=K.x0+D*i,s1=s0+D,m=(s0+s1)/2,[X,Z,DX,DZ]=K.at(m),yaw=Math.atan2(-DZ,DX),c=Math.cos(yaw),e=Math.sin(yaw),L=(x,z)=>{x-=X;z-=Z;return[x*c-z*e,x*e+z*c]};
// s joyida, o'qdan o metr narida; g — ikki qatnov orasi
const P=(s,o)=>{const[x,z,dx,dz]=K.at(s);return L(x-dz*o,z+dx*o)},E=s=>K.at(s)[4]/2+K.w,M=s=>Math.max(.3,K.at(s)[4]/2-K.w),R=s=>{const[,,dx,dz]=K.at(s);return Math.atan2(-dz,dx)-yaw},ichi=s=>s>=s0&&s<s1,har=(st,fn,o=0)=>{for(let k=Math.ceil((s0-o)/st);k*st+o<s1;k++)fn(k*st+o,k)},bosh=(s,G,r)=>!G.some(q=>s>q[0]-r&&s<q[1]+r);
const tosiq=[];// panjaralar: [s boshi, s oxiri, o'qdan masofa]
for(const[a,b]of kes(s0,s1,keng(O,.8)))if(!K.tor&&M((a+b)/2)>1)tosiq.push([a,b,()=>0]);
const temir=[];for(const[a,b]of K.panjara)for(let q=a;q<b;q+=30)for(const[u,v]of kes(Math.max(q,s0),Math.min(q+27,b,s1),[...A2,K.kopir]))if(v>u)temir.push([u,v,s=>E(s)+14.4]);
const j={n:`${K.nom} ${i+1}`,x:X,z:Z,yaw,r:D/DX/2+16,d:[],kocha:1,old:[[0,K.tor?0:2,D/DX/2+(K.tor?0:3),K.tor?18:24]],c:[...tosiq,...temir].map(([a,b,o])=>{const s=(a+b)/2,q=P(s,o(s));return[...q,(b-a)/DX,.16,1,R(s)]}),
make(b){// bir qatlamli tasma: o0..o1 oralig'i
const tasma=(a,z,o0,o1,k,c0)=>{const V=[],U=[],S=[a];for(const q of K.C)if(q[0]>a+1&&q[0]<z-1)S.push(q[0]);S.push(z);for(let i=1;i<S.length;i++){const p=S[i-1],q=S[i],w=[[p,o0(p)],[p,o1(p)],[q,o1(q)],[q,o0(q)]];for(const t of[0,1,2,0,2,3]){const[s,o]=w[t],[x,y]=P(s,o);V.push(x,0,y);U.push(s,o)}}b.yuz(V,U,k,c0,1)};
const maysa=(a,z,p,q)=>tasma(a,z,p,q,MAYSA,0x626f36),paver=(a,z,p,q)=>tasma(a,z,p,q,YOL,0xb4aea5);
// ajratuvchi yo'lak
for(const[a,z]of kes(s0,s1,O))maysa(a,z,s=>-M(s)+.22,s=>M(s)-.22);
if(!K.tor)for(const[a,z]of kes(s0,s1,A)){maysa(a,z,s=>E(s)+.22,s=>E(s)+5.3)}
if(!K.tor)for(const[a,z]of kes(s0,s1,A2)){paver(a,z,s=>E(s)+5.3,s=>E(s)+10.1);maysa(a,z,s=>E(s)+10.1,s=>E(s)+14.6)}
for(const[a,z]of kes(s0,s1,B))maysa(a,z,s=>-E(s)-3.3,s=>-E(s)-.22);
for(const[a,z]of kes(s0,s1,B2)){paver(a,z,s=>-E(s)-6.2,s=>-E(s)-3.3);if(!K.tor)maysa(a,z,s=>-E(s)-9.5,s=>-E(s)-6.2)}
// tor ko'cha: ikki tomoni bir xil
if(K.tor){for(const[a,z]of kes(s0,s1,A))maysa(a,z,s=>E(s)+.22,s=>E(s)+3.3);for(const[a,z]of kes(s0,s1,A2)){paver(a,z,s=>E(s)+3.3,s=>E(s)+6.2);tasma(a,z,s=>E(s)+3.26,s=>E(s)+3.42,SUVOQ,0xd9d6cc)}}
// xiyobon cheti: oq bordyur
if(!K.tor)for(const[a,z]of kes(s0,s1,A2))for(const d of[5.2,10.1])tasma(a,z,s=>E(s)+d,s=>E(s)+d+.16,SUVOQ,0xd9d6cc);
for(const[a,z]of kes(s0,s1,B2))tasma(a,z,s=>-E(s)-3.42,s=>-E(s)-3.26,SUVOQ,0xd9d6cc);
const AT=(s,o,fn,q=0)=>{const[x,z]=P(s,o);b.at(x,0,z,R(s)+q,fn)};
// ajratuvchidagi oq panjara: ustun, ikki band, tik simlar
for(const[a,z]of tosiq){const k=Math.max(1,Math.round((z-a)/2.4)),l=(z-a)/k;for(let i=0;i<k;i++)AT(a+l*(i+.5),0,()=>{const w=l/DX;b.box(.07,1,.07,METAL,0xe9ebea,-w/2,0,0);for(const y of[.2,.84])b.box(w,.05,.035,METAL,0xe9ebea,0,y,0);for(let q=1;q<8;q++)b.box(.022,.64,.022,METAL,0xe2e5e4,-w/2+w*q/8,.22,0)})}
// past qora panjara va g'isht ustunlar
for(const[a,z]of temir){const k=Math.max(1,Math.round((z-a)/3)),l=(z-a)/k;for(let i=0;i<=k;i++)AT(a+l*i,E(a+l*i)+14.4,()=>{b.box(.38,1.05,.38,GISHT,0xb4553a,0,0,0);b.box(.48,.1,.48,TOSH,0xd2cabb,0,1.05,0);if(i<k){const w=l/DX;for(const y of[.16,.8])b.box(w,.05,.04,METAL,0x22262a,w/2,y,0);for(let q=1;q<12;q++)b.box(.025,.78,.025,METAL,0x22262a,w*q/12,.12,0)}})}
// gul va buta
har(9,(s,k)=>{if(bosh(s,O,3)&&bosh(s,kop,2)&&M(s)>1.2)for(const o of[-1.25,1.25]){if(k%2)b.daraxt('archa',...P(s+o,o),.24+.1*(k%3));else{const c=[0xc8364a,0xe8b53a,0xd86a9a,0xf0e8da][(k>>1)%4];for(let i=0;i<18;i++){const[x,z]=P(s-1.8+i*.21,o-.3+(i*7%5)*.15);b.sph(.1,.1,.1,SUVOQ,i%3?c:0x3f6a30,x,.1+i%4*.03,z,[0,0,0],3)}}}});
// daraxtlar: yosh daraxt va qarag'ay yo'l bo'yida, zich qarag'ay va qayrag'och qatori xiyobon ortida
har(8,(s,k)=>{const v=(k*7919%13)/13,bek=K.bekat.some(q=>Math.abs(q[0]-s)<6&&q[1]>0);if(!bosh(s,kop,3))return;
if(K.tor){if(bosh(s,A,3)&&!bek)b.daraxt(k%6==2?'archa':k%4==1?'tut':'chinor',...P(s,E(s)+1.9),k%6==2?.6:.85+v*.45);if(bosh(s+4,B,3)&&!K.bekat.some(q=>Math.abs(q[0]-s-4)<6&&q[1]<0))b.daraxt(k%6==4?'archa':k%4==2?'tut':'chinor',...P(s+4,-E(s)-1.9),k%6==4?.6:.85+v*.45);return}
if(bosh(s,A,3)&&!bek)b.daraxt(k%5==1?'archa':k%3?'chinor':'oqqaragay',...P(s,E(s)+2.9+v*.8),k%5==1?.55:k%3?.62+v*.3:.55+v*.3);
if(bosh(s+3,A2,2.5))b.daraxt(k%4==3?'tut':'oqqaragay',...P(s+3,E(s)+11.7+v*1.4),k%4==3?1:.72+v*.28);
if(bosh(s+4,B,3)&&!K.bekat.some(q=>Math.abs(q[0]-s-4)<6&&q[1]<0))b.daraxt(k%4==1?'tut':'chinor',...P(s+4,-E(s)-1.9),.95+v*.4);
if(k%2&&bosh(s,B2,2.5))b.daraxt(k%3?'chinor':'oqqaragay',...P(s,-E(s)-7.9),.8+v*.35)});
if(!K.tor)har(8,(s,k)=>{if(bosh(s+2,A,2)&&bosh(s,kop,2)&&k%2)b.daraxt('archa',...P(s+2,E(s)+4.5),.2+.05*(k%3))});
// baland ikki shoxli chiroq
const chiroq=(s,o,d)=>AT(s,o,()=>{const c=0xb9bec1;b.cyl(.075,.13,9.4,METAL,c,0,0,0,8);b.cyl(.17,.2,.5,METAL,0x9ea4a7,0,0,0,8);for(const q of[1,-1]){let y=9.3,z=0;for(const[h,w]of[[.55,.5],[.35,.7],[.12,.85]]){const l=Math.hypot(h,w);b.box(.07,.07,l+.04,METAL,c,0,y+h/2-.035,q*(z+w/2),-q*Math.atan2(h,w));y+=h;z+=w}b.box(.26,.1,.7,METAL,0x7e8588,0,y-.03,q*(z+.3));b.box(.2,.03,.54,NUR,0xfff0d0,0,y-.06,q*(z+.32));if(q==d)b.nuqta(0,y-.15,q*(z+.3))}});
har(36,(s,k)=>{if(!bosh(s,kop,3))s+=12;if(bosh(s,A,1.2))chiroq(s,E(s)+1,-1);if(bosh(s+18,B,1.2)&&bosh(s+18,kop,3)&&s+18<K.x1)chiroq(s+18,-E(s+18)-1,1)},9);
// o'rindiq va qizil chiqindi qutisi
har(K.tor?60:34,s=>{if(bosh(s,A2,3)&&bosh(s,kop,3))AT(s,E(s)+(K.tor?5.7:9.5),()=>{for(const x of[-.75,.75])b.box(.07,.44,.44,METAL,0x2b2f33,x,0,0);for(const z of[-.15,0,.15])b.box(1.8,.045,.12,SUVOQ,0x8a5a34,0,.44,z);for(const y of[.62,.8])b.box(1.8,.11,.04,SUVOQ,0x8a5a34,0,y,.24);b.cyl(.2,.17,.7,SUVOQ,0xb3261e,1.6,0,0,10);b.cyl(.21,.21,.06,METAL,0x7e1a15,1.6,.7,0,10)})},14);
// bekat
for(const[s,d]of K.bekat)if(ichi(s))AT(s,d*(E(s)+2.1),()=>{const c=0x3f4a55;b.box(5,.06,2.4,YOL,0xb4aea5,0,0,.1);for(const x of[-2.1,2.1])for(const z of[-.6,.6])b.box(.09,2.5,.09,METAL,c,x,0,z);b.box(4.8,.12,1.9,METAL,0x1f6fa8,0,2.5,.05);b.box(4.8,.24,.06,SUVOQ,0xf2f4f4,0,2.44,1.02);b.box(4.1,1.75,.04,METAL,0x9fb9c4,0,.5,-.62);b.box(3.4,.07,.42,SUVOQ,0x9a6b3f,0,.45,-.32);for(const x of[-1.4,1.4])b.box(.08,.45,.36,METAL,c,x,0,-.32);b.cyl(.04,.04,3,METAL,0x9aa0a3,3.1,0,.8,6);b.box(.62,.9,.05,SUVOQ,0x1450a0,3.1,2.2,.8);for(const z of[.77,.83])b.box(.44,.44,.02,SUVOQ,0xf3f4f2,3.1,2.4,z)},d>0?PI:0);
// svetofor: ustundan yo'l ustiga chiqqan qo'l, haydovchiga qaragan boshlar
const bosha=(x,y,z,q)=>{b.box(.36,1.05,.24,METAL,0x17191b,x,y,z);for(const[i,c]of[[0,0x5a1512],[1,0xffa81a],[2,0x123c1e]])b.cyl(.12,.12,.04,i==1?SIGNAL:SUVOQ,c,x,y+.86-i*.33,z+q*.13,12,{rx:PI/2,ry:0})};
for(const[u,v]of K.svet)for(const d of[1,-1]){const s=d>0?u-3.4:v+3.4;if(!ichi(s)||s>K.x1-1)continue;AT(s,d*(E(s)+.75),()=>{const c=0xdfe2e1;b.cyl(.09,.13,6.2,METAL,c,0,0,0,10);b.box(.12,.12,6.6,METAL,c,0,5.7,3.3);b.box(.05,.05,3.4,METAL,c,0,6.25,1.7,.3);b.at(0,0,0,-PI/2,()=>{bosha(3.2,5.1,0,1);bosha(6.2,5.1,0,1);bosha(0,2.5,.02,1);b.box(.42,.42,.05,SUVOQ,0x1450a0,.0,3.75,.1);b.box(.2,.26,.06,SUVOQ,0xf3f4f2,.0,3.83,.1)})},d>0?PI:0)}
// ajratuvchi boshidagi yo'naltirish belgisi
for(const[u,v]of K.orta)for(const[s,q]of[[u-1.6,-1],[v+1.6,1]])if(ichi(s)&&M(s)>1&&s<K.x1-3)AT(s,0,()=>{for(let i=0;i<6;i++)b.box(.4,.22,.12,SUVOQ,i%2?0xf2f2ee:0xc3262a,0,i*.22,0);b.cyl(.34,.34,.05,SUVOQ,0x1450a0,0,1.72,q*.02,16,{rx:PI/2});for(const z of[-.035,.035])b.box(.09,.38,.02,SUVOQ,0xf4f5f3,0,1.54,z,0,.75)},PI/2);
// bayram chiroqlari: ko'cha ustidagi sim panjara va o'rtasida halqa
for(const s of K.garland)if(ichi(s)&&bosh(s,A,2)&&bosh(s,B,2))AT(s,0,()=>{const w=E(s)+1.4,c=0xe4e2da;for(const z of[-w,w])b.cyl(.06,.09,8.6,METAL,0xb9bec1,0,0,z,8);for(const y of[7,7.55,8.1,8.5])for(const q of[-1,1])b.box(.035,.035,w-1.3,NUR,c,0,y,q*(w+1.3)/2);for(let i=0;i<=22;i++){const z=-w+i*w/11;if(Math.abs(z)>1.3)b.box(.025,1.5,.025,NUR,c,0,7,z)}for(const r of[1.3,.85,.4])for(let i=0;i<12;i++){const a=(i+.5)*PI/6;b.box(.035,.035,r*.53,NUR,c,0,7.76+Math.sin(a)*r,Math.cos(a)*r,-(a+PI/2))}})
}};out.push(j)}}return out}
