// Prüft die Spielregeln direkt an der Logik aus hof-spielen.html. Aufruf: npm test
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../hof-spielen.html',import.meta.url),'utf8').match(/<script id="logik">([\s\S]*?)<\/script>/)[1];
const S=new Function(src+';return {R,neuesSpiel,saeen,giessen,ernten,feldKaufen,gewaechshausKaufen,maschineKaufen,verkaufen,vergehen,nachtVergeht,warnungen,reif,imLager,uhrzeit,spritzen,kaeferAussetzen,feldRaeumen,staatErfuellt,tageBisStaat,verkaufswert}')();const {R}=S;
const ok=(n,b)=>{console.log(b?'ok   ':'FEHLER',n);if(!b)process.exitCode=1};
{const z=S.neuesSpiel(1);z.geld=500;S.feldKaufen(z,0);S.feldKaufen(z,1);const u=[S.uhrzeit(z)];S.saeen(z,0,'Kartoffeln');u.push(S.uhrzeit(z));S.saeen(z,1,'Kartoffeln');u.push(S.uhrzeit(z));ok('zwei Felder säen: '+u,u.join()==='06:00,12:00,18:00'&&z.felder[1].sorte==='Kartoffeln')}
{const z=S.neuesSpiel(1);z.geld=500;S.feldKaufen(z,0);z.felder[0].wasser=20;S.giessen(z,0);const a=S.uhrzeit(z);z.felder[0].wasser=20;S.giessen(z,0);const b=S.uhrzeit(z);S.saeen(z,0,'Salat');ok('zweimal giessen, einmal säen: '+[a,b,S.uhrzeit(z)],S.uhrzeit(z)==='18:00'&&z.felder[0].sorte==='Salat')}
let regen=0,ohne=0,minW=999,summe=0,duerr=0;
for(let seed=1;seed<=200;seed++){const z0=S.neuesSpiel(seed);z0.plan.forEach((p,i)=>{for(const so of Object.keys(R.sorten))for(const w of [5,40,100]){const z=S.neuesSpiel(seed);z.geld=99;S.feldKaufen(z,0);const f=z.felder[0];f.sorte=so;f.wasser=w;z.tag=i+1;S.vergehen(z,12);if(z.stunden!==0)throw 1;const su=Object.values(f.schaeden).reduce((a,b)=>a+b);if(f.sorte&&su+f.gesundheit!==100)summe++;if(f.schaeden.trocken>25)duerr++;if(p.echt.mm){regen++;if(su)ohne++;minW=Math.min(minW,f.wasser)}}})}
ok(`Regentag ohne Giessen schadet nie (${regen} geprüft), tiefstes Wasser ${minW.toFixed(0)}`,!ohne&&minW>=20);ok('Schäden und Gesundheit ergeben 100',!summe);ok('am Tag höchstens einmal Dürreschaden',!duerr);
{let g=0;for(let s=1;s<50;s++){const z=S.neuesSpiel(s);while(!z.ende){S.vergehen(z,12);S.nachtVergeht(z)}g+=z.geld!==100||z.ende!=='fertig'}ok('wer nichts tut, behält 100 Fr.',!g)}
{const z=S.neuesSpiel(2);S.nachtVergeht(z);ok('Nacht erst nach Feierabend',z.tag===1)}
const nacht=z=>{S.vergehen(z,12);S.nachtVergeht(z)},bau=(sorten)=>{const z=S.neuesSpiel(9);z.lausTage={};z.geld=500;sorten.forEach((so,i)=>{S.feldKaufen(z,i);const f=z.felder[i];f.sorte=so;f.alter=1;f.wasser=100});return z},feucht=z=>z.felder.forEach(f=>f.wasser=100);
{const z=bau(['Tomaten','Tomaten','Kartoffeln','Tomaten','Salat']);z.plan.forEach(p=>{p.echt={typ:'bewölkt',max:20,min:12,mm:0}});z.felder[0].laeuse=10;const w=[10];for(let i=0;i<4;i++){feucht(z);nacht(z);w.push(z.felder[0].laeuse)}console.log('Verlauf',w,'Felder',z.felder.slice(0,5).map(f=>f.laeuse),'Gesundheit Feld 1',z.felder[0].gesundheit);ok('springt nur zur gleichen Sorte',z.felder[1].laeuse>0&&z.felder[3].laeuse>0&&!z.felder[2].laeuse&&!z.felder[4].laeuse)}
for(const b of [10,20,36,62]){const z=bau(['Tomaten']);z.plan.forEach(p=>{p.echt={typ:'bewölkt',max:20,min:12,mm:0}});z.felder[0].laeuse=b;S.kaeferAussetzen(z,0);let n=0;while(z.felder[0].laeuse&&n<9){feucht(z);nacht(z);n++}console.log('Käfer bei',b,'% : Nächte',n,'Gesundheit',z.felder[0].gesundheit)}
{const z=bau(['Tomaten']);const f=z.felder[0];f.laeuse=50;f.kaefer=5;S.spritzen(z,0);ok('Pestizid tötet beides sofort',!f.laeuse&&!f.kaefer&&f.gespritzt);f.alter=16;const v=S.verkaufswert(z,'Tomaten',10,false);S.ernten(z,0);const g=S.verkaufswert(z,'Tomaten',10);ok(`gespritzt bringt 20 % weniger: ${v.toFixed(1)} → ${g.toFixed(1)}`,Math.abs(g/v-.8)<.001);ok('nächste Saat ist wieder frei',!f.gespritzt)}
{const z=bau(['Salat']);z.felder[0].laeuse=50;S.feldRaeumen(z,0);ok('Räumen leert das Feld und braucht 3 Std.',!z.felder[0].sorte&&!z.felder[0].laeuse&&z.stunden===9)}
{const z=bau(['Salat']);const g=z.geld;S.giessen(z,0);ok('bestehende Regeln laufen',z.geld<=g)}

{const z=bau(['Salat','Salat']);z.felder.forEach(f=>f.alter=9);S.ernten(z,0);ok('Ernten von Hand: bis '+S.uhrzeit(z),S.uhrzeit(z)==='15:00'&&!z.felder[0].sorte);S.ernten(z,1);ok('zweite Ernte passt nicht mehr',z.felder[1].sorte==='Salat');S.saeen(z,0,'Salat');ok('säen nach der Ernte passt auch nicht',!z.felder[0].sorte&&S.uhrzeit(z)==='15:00')}
{const z=bau(['Salat','Salat']);z.felder.forEach(f=>f.alter=9);const g=z.geld;S.maschineKaufen(z,'traktor');ok('Traktor kostet 25',g-z.geld===25);const h=z.geld;S.ernten(z,0);S.ernten(z,1);ok('Traktor: zwei Ernten bis '+S.uhrzeit(z)+', ohne Diesel',S.uhrzeit(z)==='12:00'&&z.geld===h);S.saeen(z,0,'Salat');S.saeen(z,1,'Salat');ok('und beide neu gesät bis '+S.uhrzeit(z),S.uhrzeit(z)==='18:00'&&z.felder[1].sorte==='Salat')}
{const z=S.neuesSpiel(1);z.geld=500;S.maschineKaufen(z,'traktor');const g=z.geld;S.maschineKaufen(z,'traktor');ok('zweiter Traktor geht nicht',z.traktor===1&&z.geld===g)}

{const ruhig=z=>z.plan.forEach(p=>{p.echt={typ:'bewölkt',max:20,min:12,mm:0}});const lauf=(z,n,je)=>{for(let i=0;i<n;i++){z.felder.forEach(f=>{f.wasser=90;if(f.sorte)f.alter=1});je?.(z);nacht(z)}};const briefe=z=>z.log.filter(l=>/^Direkt/.test(l.text)).map(l=>l.text.match(/\d+/g).join());
const neu=s=>{const z=bau(s);ruhig(z);return z};
let z=neu(['Salat','Kartoffeln','Tomaten']);S.feldKaufen(z,3);const g=z.geld;lauf(z,19);ok('vor Tag 20 kein Brief',!briefe(z).length&&z.geld===g&&z.tag===20);lauf(z,1);ok('Tag 20: alles erfüllt, 80 Fr.: '+briefe(z),briefe(z).join()==='30,10,40'&&z.geld===g+80);
lauf(z,1,z=>S.spritzen(z,0));lauf(z,19);ok('Pestizid streicht Natur: '+briefe(z)[1],briefe(z)[1]==='30,0,40');lauf(z,20);ok('danach zählt Natur wieder: '+briefe(z)[2],briefe(z)[2]==='30,10,40');
z=neu(['Salat','Salat']);lauf(z,20);ok('eine Sorte, kein leeres Feld: '+briefe(z),briefe(z)[0]==='0,10,0');
for(const [n,soll] of [[9,'0'],[10,'40']]){z=neu(['Salat']);S.feldKaufen(z,1);lauf(z,n);S.saeen(z,1,'Salat');lauf(z,20-n);ok(`${n} Nächte leer → Ruhe ${soll}`,briefe(z)[0].split(',')[2]===soll)}
z=neu(['Salat']);S.feldKaufen(z,1);lauf(z,20);S.saeen(z,1,'Salat');lauf(z,20);ok('Ruhe zählt nur seit dem letzten Besuch: '+briefe(z),briefe(z)[1]==='0,10,0');
z=S.neuesSpiel(3);z.geld=200;S.feldKaufen(z,0);z.tag=20;nacht(z);ok('leerer Hof bekommt nichts: '+briefe(z),briefe(z)[0]==='0,0,0');
z=neu(['Salat']);lauf(z,100);ok('fünf Besuche, der letzte an Tag 100',briefe(z).length===5&&z.ende==='fertig')}
