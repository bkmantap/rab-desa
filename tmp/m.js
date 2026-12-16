const fs=require('fs'),S=require('../src/standar.js');
const STD=JSON.parse(fs.readFileSync('data/standar_harga.json','utf8'));
const names=require('child_process').execSync('node /tmp/keys.js').toString().split('\n').filter(Boolean);
for(const l of names){const [a,b,c]=l.split('|');const [j,sat]=a.trim().split(/\s+/);const d=b.trim();
 const it=S.cocok(STD,j,d);console.log(j.padEnd(7),d.slice(0,42).padEnd(42),'=>',it?it.id+' '+(it.h?it.h[0]:it.jam):'-');}
