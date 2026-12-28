// darvoza turi va rangi: s — tasodifiy butun son
const DT=['yogoch','temir','panelli','zamon','temir','yogoch','temir','zamon'],DR={yogoch:[0x9a6a42,0x7d5030,0xb07c4c,0x6a4630],temir:[0xf2f2ee,0x9fc2cc,0x5f9a86,0xe9e2cf,0x8d9aa2],panelli:[0xf4f2ec,0xb7cdd6,0x9ec4ae,0xe0c9a0],zamon:[0x7a5442,0x5a6068,0x46765f,0x86483e]};
// s o'rniga [tur, rang] ham bo'ladi: o'yinchi o'z uyi uchun tanlagani (uy.js)
const TN=['yogoch','temir','panelli','zamon'];export const darvoza=(s,x,y,z,ry,w,h)=>{const o=Array.isArray(s),n=o?TN[s[0]]:DT[(s*7+(s>>3))%8],c=DR[n];return[n,x,y,z,ry,[w/2.66,h/2.5,1],c[(o?s[1]:s>>2)%c.length]]};
