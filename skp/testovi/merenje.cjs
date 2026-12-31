// Uzimanje mera i spajanje zidova i prostorija: prostorije sa poznatim merama, pa poređenje (30.12.).
// Pokretanje: python3 -m http.server 8123 u korenu, pa: node testovi/merenje.cjs [deo 1-4]
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),g=await b.newPage();g.on('pageerror',e=>console.log('ERR',e.message));
await g.goto('http://localhost:8123/merenje/index.html#motor');await g.waitForFunction(()=>window.MIST&&MIST.motor);
const R=await g.evaluate(async DEO=>{const Mer=await import('/merenje.js');const M=MIST.motor;let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647,ri=(a,b)=>Math.round(a+rn()*(b-a)),rad=Math.PI/180;
const nov=()=>{const s=JSON.parse(JSON.stringify(M.S()));MIST.ucitaj(null,{});M.novo&&M.novo();return s};
const prazno=JSON.stringify(M.S());const start=()=>{MIST.ucitaj(JSON.parse(prazno),{})};
const up=(p,v)=>{const r=M.upisi(p,String(v).replace('.',','),'laser',{silom:1});if(!r.ok)throw new Error('upis '+p+' '+v+JSON.stringify(r));return r};
const hod=(L,T)=>{let u=[1,0],P=[0,0],o=[];L.forEach((l,i)=>{if(i){const t=T[i-1]*rad,n=[u[1],-u[0]];u=[-Math.cos(t)*u[0]+Math.sin(t)*n[0],-Math.cos(t)*u[1]+Math.sin(t)*n[1]]}const Q=[P[0]+u[0]*l,P[1]+u[1]*l];o.push({a:P,b:Q,u});P=Q});return o};
// zatvoreni poligoni: pravougaoni oblici i kosi
const obl=[()=>{const a=ri(1500,5000),c=ri(1500,5000);return[[a,c,a,c],[90,90,90,90]]},
()=>{const a=ri(3000,6000),c=ri(3000,6000),x=ri(500,2000),y=ri(500,2000);return[[a,y,x,c-y,a-x,c],[90,90,270,90,90,90]]},
()=>{const a=ri(4000,7000),c=ri(3000,5000),x=ri(500,1500),y=ri(500,1500),z=ri(300,1200);return[[a,c,x,y,a-x-z,y,z,c],[90,90,90,270,270,90,90,90]]},
()=>{const a=ri(2500,5000),c=ri(2500,5000),k=ri(300,1200);return[[a,c-k,k*Math.SQRT2,a-k,c],[90,135,135,90,90]]},
()=>{const a=ri(3000,6000),c=ri(2000,4000),x=ri(700,2000);return[[x,a-x,c,a,c],[180,90,90,90,90]]},
()=>{const a=ri(3000,6000),c=ri(2500,4000),d=ri(-400,400);const t=Math.atan2(c,d)/rad;return[[a,Math.hypot(c,d),a-0+d*0,0].slice(0,2),[t]]}];
const out=[];let br=0;const los=(k,x)=>{out.push(k+': '+x)};
const gradi=(L,T,op={})=>{start();up('zid.A.sirina',op.m?op.m(L[0],0):L[0]);up('zid.A.visina',2600);let w='A',ws=['A'];for(let i=1;i<L.length;i++){const t=T[i-1];const ug=[90,180,270].includes(t)?String(t):'kosi';w=M.dodajZid(w,'R',ug,ug==='kosi'?{smer:t<180?'ka':'od',st:op.mk?null:t}:{});up('zid.'+w+'.sirina',op.m?op.m(L[i],i):L[i]);ws.push(w);if(op.mk&&t!==180){const u=ws[i-1]+w,x=M.km('ug.'+u),B=M.baza(u);const d=2*B*Math.sin((t>180?360-t:t)*rad/2);if(B)up('ug.'+u,Math.round(d*10)/10)}}return ws};
const upor=(k,ws,L,T,tol)=>{const p=M.prostor(),h=hod(L,T);ws.forEach((w,i)=>{const z=p.zidovi[w],e=[z.pocetak[0]+z.pravac[0]*z.sirina_goli_zid,z.pocetak[1]+z.pravac[1]*z.sirina_goli_zid],d=Math.max(Math.hypot(z.pocetak[0]-h[i].a[0],z.pocetak[1]-h[i].a[1]),Math.hypot(e[0]-h[i].b[0],e[1]-h[i].b[1]));br++;if(d>tol)los(k,`zid ${w}(${i}) mesto ${d.toFixed(1)} L=${L.map(x=>Math.round(x))} T=${T.map(x=>x.toFixed?x.toFixed(1):x)}`)})};
const Z=(k,f)=>{try{f()}catch(e){los(k,'PAD '+e.stack.split('\n').slice(0,3).join('|'))}};
const pos=(ws)=>{const p=M.prostor();return Object.fromEntries((ws||Object.keys(p.zidovi)).map(w=>{const z=p.zidovi[w];return[w,[z.pocetak[0],z.pocetak[1],z.pocetak[0]+z.pravac[0]*z.sirina_goli_zid,z.pocetak[1]+z.pravac[1]*z.sirina_goli_zid]]}))};
const raz=(k,a,b,tol,bez=[])=>{for(const w in a){if(bez.includes(w))continue;br++;if(!b[w]){los(k,'nema zida '+w);continue}const d=Math.max(Math.hypot(a[w][0]-b[w][0],a[w][1]-b[w][1]),Math.hypot(a[w][2]-b[w][2],a[w][3]-b[w][3]));if(d>tol)los(k,`zid ${w} pomeren ${d.toFixed(1)}`)}};
const mere=()=>{const p=M.prostor(),o={};for(const k in p.mere)if(p.mere[k].stanje==='potvrdjeno')o[k]=p.mere[k].vrednost;return o};

if(!DEO||DEO===1){
for(let n=0;n<30;n++)for(let o=0;o<5;o++){const [L0,T]=obl[o](),L=L0.map(x=>Math.round(x*10)/10);
 Z('tacno'+o,()=>{const ws=gradi(L,T);upor('tacno'+o,ws,L,T,.5);});
 Z('dijag'+o,()=>{const ws=gradi(L,T,{mk:1});upor('dijag'+o,ws,L,T,8);const p=M.prostor();ws.slice(1).forEach((w,i)=>{const u=ws[i]+w,g=p.uglovi[u];br++;if(g!=null&&Math.abs(g-T[i])>.3)los('dijag'+o,`ugao ${u} ${g} umesto ${T[i]}`)})});
 Z('zatv'+o,()=>{const ws=gradi(L,T);const r=M.zatvoriOdmah('A');br++;if(!r.ok&&!r.vec)los('zatv'+o,JSON.stringify(r));upor('zatv'+o,ws,L,T,1.5);const q=M.prostorije()[0];let P=0;const h=hod(L,T);h.forEach(s=>P+=s.a[0]*s.b[1]-s.b[0]*s.a[1]);P=Math.abs(P/2)/1e6;if(!q.zatvoren||Math.abs(q.povrsina-P)>.05)los('zatv'+o,`povrsina ${q.povrsina} umesto ${P}`)});
 Z('zatv1'+o,()=>{const k=L.length-1,ws=gradi(L.slice(0,k),T);const r=M.zatvoriOdmah('A',true);br++;const w=r.zid;if(!w||Math.abs(r.sada-L[k])>2)los('zatv1'+o,JSON.stringify(r)+' treba '+L[k]);else upor('zatv1'+o,[...ws,w],L,T,1.5)});
 Z('gres'+o,()=>{const m=L.map(x=>Math.round(x+(rn()-.5)*16)),ws=gradi(L,T,{m:(x,i)=>m[i]});const r=M.zatvoriOdmah('A',false,true);const p=M.prostor();ws.forEach((w,i)=>{br++;if(Math.abs(p.zidovi[w].sirina_goli_zid-m[i])>.05)los('gres'+o,`zid ${w} izmeren ${m[i]}, kuhinja dobija ${p.zidovi[w].sirina_goli_zid}`)})});
}

}

if(!DEO||DEO===2){
for(let n=0;n<12;n++)for(let o=0;o<5;o++){const [L0,T]=obl[o](),L=L0.map(x=>Math.round(x*10)/10),h=hod(L,T);
 // nizanje ulevo: kreće od poslednjeg
 Z('levo'+o,()=>{start();const k=L.length-1;up('zid.A.sirina',L[k]);up('zid.A.visina',2600);let w='A',m={[k]:'A'};for(let i=k-1;i>=0;i--){const t=T[i],ug=[90,180,270].includes(t)?String(t):'kosi';w=M.dodajZid(w,'L',ug,ug==='kosi'?{smer:t<180?'ka':'od',st:t}:{});up('zid.'+w+'.sirina',L[i]);m[i]=w}
  const p=pos(),f=p.A,c=h[k],a1=Math.atan2(f[3]-f[1],f[2]-f[0])-Math.atan2(c.b[1]-c.a[1],c.b[0]-c.a[0]),r=q=>{const x=q[0]-c.a[0],y=q[1]-c.a[1];return[f[0]+x*Math.cos(a1)-y*Math.sin(a1),f[1]+x*Math.sin(a1)+y*Math.cos(a1)]};const cilj={},ima={};for(let i=0;i<=k;i++){cilj[m[i]]=[...r(h[i].a),...r(h[i].b)];ima[m[i]]=p[m[i]]}raz('levo'+o,cilj,ima,.6)});
 // elementi: od levog i od desnog ugla ista stvar
 Z('elem'+o,()=>{const ws=gradi(L,T);for(const w of ws){const W=L[ws.indexOf(w)];if(W<900)continue;const a=ri(50,W-700),s=ri(300,600);for(const tip of ['vrata','prozor','uticnica','voda','stub','nisa']){const e=M.postavi(tip,w,{x:W/2});if(M.jedna(e))M.obe(e);const l=()=>{e.od='levi';};up('el.'+e.id+'.L',a);up('el.'+e.id+'.R',a+s);const b=M.el(e);br++;if(Math.abs(b.x1-a)>.05||Math.abs(b.x2-a-s)>.05)los('elem'+o,`${tip} levo ${b.x1}-${b.x2} treba ${a}-${a+s}`);M.prebaci(e,()=>{e.od='desni'});up('el.'+e.id+'.L',W-a);up('el.'+e.id+'.R',W-a-s);const c=M.el(e);br++;if(Math.abs(c.x1-a)>.11||Math.abs(c.x2-a-s)>.11)los('elem'+o,`${tip} desno ${c.x1}-${c.x2} treba ${a}-${a+s} W${W}`);const pe=M.prostor().elementi.find(q=>q.oznaka===e.oz);br++;if(Math.abs(pe.x1-c.x1)>.06)los('elem'+o,'zapis '+tip);M.brisiEl(e.id)}}});
 // elementi od desnog ugla posle zatvaranja sa greskom
 Z('elemz'+o,()=>{const mm=L.map(x=>Math.round(x+(rn()-.5)*16)),ws=gradi(L,T,{m:(x,i)=>mm[i]}),k=ws.length-1,w=ws[k];if(mm[k]<1200)return;const e=M.postavi('vrata',w,{x:600});M.prebaci(e,()=>{e.od='desni'});up('el.'+e.id+'.L',mm[k]-100);up('el.'+e.id+'.R',mm[k]-900);M.zatvoriOdmah('A',false,true);const x=M.prostor().elementi[0];br++;if(Math.abs(x.x1-100)>.1)los('elemz'+o,`vrata ${x.x1} od levog umesto 100, zid ${mm[k]}`)});
 // druga prostorija kroz vrata
 Z('vrata'+o,()=>{const ws=gradi(L,T),k=ws.findIndex((w,i)=>L[i]>1300);const w=ws[k],a=ri(50,L[k]-950),deb=ri(80,300),e=M.postavi('vrata',w,{x:600});up('el.'+e.id+'.L',a);up('el.'+e.id+'.R',a+800);const pre=pos(),id=M.novaSoba(e.id),q=M.soba(1),f=M.nadji(q.el),l=ri(100,900),W=ri(2000,4000);up('sob.1',deb);up('el.'+f.id+'.L',l);up('zid.'+id+'.sirina',W);up('zid.'+id+'.visina',2500);raz('vrata'+o,pre,pos(ws),.01);
  const p=M.prostor(),A=p.zidovi[w],B=p.zidovi[id],T2=(z,x,d)=>[z.pocetak[0]+z.pravac[0]*x+z.normala[0]*d,z.pocetak[1]+z.pravac[1]*x+z.normala[1]*d],s1=T2(A,a+800,-deb),s2=T2(B,l,0);br++;const d=Math.hypot(s1[0]-s2[0],s1[1]-s2[1]);if(d>.3)los('vrata'+o,`ivica vrata promasuje ${d}`);const g=M.el(f);br++;if(Math.abs(g.x2-g.x1-800)>.1)los('vrata'+o,'sirina vrata');
  // dodaj ostala tri zida druge sobe i zatvori
  let x=id;const D=ri(2000,3500);for(const v of [D,W]){x=M.dodajZid(x,'R','90');up('zid.'+x+'.sirina',v)}const r=M.zatvoriOdmah(id,true);br++;if(!r.zid||Math.abs(r.sada-D)>1)los('vrata'+o,'zatvaranje '+JSON.stringify(r));raz('vrata'+o,pre,pos(ws),.01);const S2=M.prostorije()[1];br++;if(!S2||!S2.zatvoren||Math.abs(S2.povrsina-W*D/1e6)>.02)los('vrata'+o,'povrsina 2 '+JSON.stringify(S2&&S2.povrsina));if(M.visina){}const vv=M.prostor().zidovi;br++;if(vv[r.zid].visina!==2500||vv.A.visina!==2600)los('vrata'+o,'visine '+vv[r.zid].visina+' '+vv.A.visina)});
 // zid iz ugla
 Z('ugao'+o,()=>{const ws=gradi(L,T),pre=pos(),m0=mere();for(let i=0;i<ws.length-1;i++){const t=T[i];for(const k of (t===180?['z']:['a','b'])){const id=M.dodajGr(ws[i],ws[i+1],k);const W=ri(800,3000);if(M.km('sob.'+M.sobaZida(id).id))up('sob.'+M.sobaZida(id).id,150);up('zid.'+id+'.sirina',W);raz('ugao'+o,pre,pos(ws),.01);M.obrisiZid(id);raz('ugao'+o,pre,pos(ws),.05)}}const m1=mere();for(const q in m0){br++;if(m0[q]!==m1[q])los('ugao'+o,`mera ${q} ${m0[q]}→${m1[q]}`)}});
 // brisanje svakog zida: ostali stoje, mere iste
 Z('bris'+o,()=>{for(let i=0;i<L.length;i++){const ws=gradi(L,T);if(n%2)M.zatvoriOdmah('A');const pre=pos(),m0=mere(),g=M.obrisiZid(ws[i]);br++;if(g){los('bris'+o,g);continue}raz('bris'+o,pre,pos(),1.2,[ws[i]]);const m1=mere();for(const q in m0)if(q.indexOf('ZID-'+ws[i]+'/')&&q.startsWith('ZID')){br++;if(m0[q]!==m1[q])los('bris'+o,`mera ${q} ${m0[q]}→${m1[q]}`)}
   // pa se vrati novim zidom između dva kraja
   const p=pos(),w1=ws[(i-1+ws.length)%ws.length],w2=ws[(i+1)%ws.length];const r=M.spojiOdmah({w:w1,s:'R'},{w:w2,s:'L'});br++;if(r.greska)los('bris'+o,'spoji '+r.greska);else{raz('bris-spoj'+o,p,pos(),1.5);if(!r.novi)los('bris-spoj'+o,'menja izmeren zid '+JSON.stringify(r));else if(Math.abs(r.sada-L[i])>2)los('bris-spoj'+o,JSON.stringify(r)+' treba '+L[i])}}});
 // plusevi: izmeren zid sa greskom
 Z('plus'+o,()=>{const k=L.length-1,g=ri(-150,150),ws=gradi(L,T,{m:(x,i)=>i===k?Math.round(x+g):x});if(L[k]+g<200)return;const w=ws[k],m0=mere(),r=M.spojiOdmah({w,s:'R'},{w:'A',s:'L'});br++;if(r.greska&&Math.abs(g)<100)return;const m1=mere();for(const q in m0)if(q.startsWith('ZID')){br++;if(m0[q]!==m1[q])los('plus'+o,`izmerena mera ${q} ${m0[q]}→${m1[q]}`)}});
 // korak nazad
 Z('nazad'+o,()=>{const ws=gradi(L,T),s0=JSON.stringify(M.prostor().zidovi);let r=M.zatvoriOdmah('A');if(r.ok)M.ponisti();br++;if(JSON.stringify(M.prostor().zidovi)!==s0)los('nazad'+o,'zatvaranje');M.obrisiZid(ws[1]);M.ponisti();br++;if(JSON.stringify(M.prostor().zidovi)!==s0)los('nazad'+o,'brisanje');
  const z=M.zapis(),s1=JSON.stringify(M.prostor().zidovi);MIST.ucitaj(JSON.parse(z),{});br++;if(JSON.stringify(M.prostor().zidovi)!==s1)los('nazad'+o,'ucitavanje')});
}

}

if(!DEO||DEO===3){
for(let n=0;n<60;n++){
 // pravougaonik: zid A..; donji zid iz 1-3 dela, jedan bocni sa zubicem; sve mere sa malim greskama, zatvoreno ili ne
 for(const zat of [0,1]) Z('prenos'+zat,()=>{const W=ri(3000,6000),D=ri(2500,4500),del=ri(1,3),zub=n%3===0?ri(30,300)*(n%2?1:-1):0,g=()=>Math.round((rn()-.5)*12);
  let L=[W,D],T=[90];let r=W;for(let i=0;i<del;i++){const l=i===del-1?r:ri(400,Math.floor(r/2));L.push(l);T.push(i?180:90);r-=l}T.push(90);
  if(zub){const y=ri(700,1500);L.push(y);T.push(zub>0?90:270);L.push(Math.abs(zub));T.push(zub>0?270:90);L.push(D-y);/* zatvara se samo priblizno */}else L.push(D);
  const m=L.map(x=>x<400?x:x+g()),ws=gradi(L,T,{m:(x,i)=>m[i]});
  // vrata na svakom delu zida C, od desnog ugla
  const E=[];ws.forEach((w,i)=>{if(m[i]<1000)return;const od=n%2?'levi':'desni',a=ri(50,m[i]-900),e=M.postavi('vrata',w,{x:500});if(od==='desni')M.prebaci(e,()=>{e.od='desni'});up('el.'+e.id+'.L',od==='levi'?a:m[i]-a);up('el.'+e.id+'.R',od==='levi'?a+800:m[i]-a-800);E.push([e.oz,i,a])});
  if(zat&&!zub){const q=M.zatvoriOdmah('A',false,true);br++;if(!q.ok&&!q.vec)los('prenos'+zat,'nije zatvoreno '+JSON.stringify(q))}
  const p=JSON.parse(JSON.stringify(M.prostor())),s=Mer.spojZubice(p),k=ws[2],z=s.zidovi[k],zb=m.slice(2,2+del).reduce((a,b)=>a+b,0);br++;
  if(!z||Math.abs(z.sirina_goli_zid-zb)>.2)los('prenos'+zat,`zid u ${del} dela: ${z&&z.sirina_goli_zid} treba ${zb} (zub ${zub})`);
  br++;if(Math.abs(z.slobodna_sirina-zb)>.2)los('prenos'+zat,`slobodna ${z.slobodna_sirina} treba ${zb}`);
  const dz0=ws.slice(2,2+del);for(const [oz,i,a] of E){const e=s.elementi.find(q=>q.oznaka===oz);br++;if(!e){los('prenos'+zat,'nema '+oz);continue}if(i<2+del){const x=a+(i>2?m.slice(2,i).reduce((p,q)=>p+q,0):0);if(Math.abs(e.x1-x)>.2||Math.abs(e.x2-x-800)>.2)los('prenos'+zat,`vrata ${oz} ${e.x1} treba ${x}`)}}
  // jedan zid u mere
  const nz=Mer.nizZidova(s,[k]);br++;if(nz.greska)los('prenos'+zat,nz.greska);else{const u=Mer.uMere(s,nz.niz||[k],{}).mere;br++;if(Math.abs(u.duzina*10-zb)>.6)los('prenos'+zat,`duzina ${u.duzina*10} treba ${zb}`);br++;if(Math.abs(u.visina-260)>.05)los('prenos'+zat,'visina '+u.visina)}
  // L preko ugla
  const l2=[ws[1],k],n2=Mer.nizZidova(s,l2);br++;if(n2.greska)los('prenos'+zat,'L '+n2.greska);else{const u=Mer.uMere(s,n2.niz,{}).mere,d=[u.duzina*10,(u.duzina2||0)*10],c=[m[1],zb];br++;if(Math.abs(d[0]-c[0])>.6||Math.abs(d[1]-c[1])>.6)los('prenos'+zat,`L ${d} treba ${c}`)}
 });
}
Z('unos',()=>{start();for(const [t,v] of [['3554',3554],['3.554',3554],['3,554',3554],['355,4cm',3554],['355.4 cm',3554],['3,55m',3550],['3,5',3500],['3500+54',3554],['3.500+54',3554],['3600-46',3554],['3554mm',3554],['3,554m',3554],['3554,5',3554.5]]){const r=M.upisi('zid.A.sirina',t,'ručno');br++;if(r.v!==v)los('unos',`"${t}" → ${JSON.stringify(r)} treba ${v}`)}
 M.upisi('zid.A.sirina','3000','laser');M.upisi('zid.A.sirina','2996','laser',{jos:1});br++;const w=M.prostor().zidovi.A.sirina_goli_zid;if(w!==2996)los('unos','najmanja od dve '+w)});
Z('dozvoljeno',()=>{for(const [d,sme] of [[0,1],[4,1],[10,1],[11,0],[15,0],[40,0]])for(const zn of [1,-1]){gradi([4000,3000,4000,3000+d*zn],[90,90,90]);const q=M.zatvoriOdmah('A');br++;if(!!(q.ok||q.vec)!==!!sme)los('dozvoljeno',d*zn+' '+JSON.stringify(q));if(!sme){br++;if(!q.moze)los('dozvoljeno','nema „ipak“ '+d);const r=M.zatvoriOdmah('A',false,true);br++;if(!r.ok)los('dozvoljeno','ipak '+JSON.stringify(r))}const up2=M.provere().filter(x=>/ne slažu/.test(x.t));br++;if(!!up2.length===!!sme)los('dozvoljeno','upozorenje '+d*zn+' '+JSON.stringify(up2))}});
Z('laser',()=>{start();M.podesi(p=>{p.laser={podesen:'prednja',naslonjen:'zadnja',duzina:110}});M.upisi('zid.A.sirina','3000','laser');const w=M.prostor().zidovi.A.sirina_goli_zid;M.podesi(p=>{p.laser={podesen:'zadnja',naslonjen:'zadnja',duzina:0}});br++;if(w!==3110)los('laser','ispravka '+w)});
Z('plocice',()=>{for(const od of ['levi','desni']){start();M.prom(()=>{const z=M.S().zidovi.A;z.boc.L.on=true;z.boc.R.on=true});up('zid.A.boc.L',12);up('zid.A.boc.R',15);up('zid.A.sirina',3000);const p=M.prostor().zidovi.A;br++;if(p.sirina_goli_zid!==3027||p.slobodna_sirina!==3000)los('plocice',`goli ${p.sirina_goli_zid} slobodna ${p.slobodna_sirina}`);const e=M.postavi('uticnica','A',{x:1000});e.ref='plocica';if(od==='desni')M.prebaci(e,()=>{e.od='desni'});up('el.'+e.id+(od==='desni'?'.R':'.L'),500);const b=M.el(e);br++;const t=od==='levi'?512:3027-515;if(Math.abs((od==='levi'?b.x1:b.x2)-t)>.1)los('plocice',od+' '+JSON.stringify(b)+' treba '+t)}});

}

if(!DEO||DEO===4){
for(let n=0;n<40;n++)for(let o=0;o<5;o++){const [L0,T]=obl[o](),L=L0.map(x=>Math.round(x*10)/10),h=hod(L,T),N=L.length;
 // ćošak: iz kraja zida A i početka A izmereno do nepoznatog ćoška
 if(o===0||o===3)Z('cosak'+o,()=>{const ws=gradi(L.slice(0,2),T),P=h[2].b,E=h[1].b,A=[0,0],da=Math.hypot(P[0]-E[0],P[1]-E[1]),db=Math.hypot(P[0],P[1]);const q=M.nadjiCosak({w:ws[1],s:'R'},{w:'A',s:'L'},da,db,1);br++;if(q.greska){los('cosak'+o,q.greska);return}const d=Math.hypot(q.P[0]-P[0],q.P[1]-P[1]);if(d>1){los('cosak'+o,'ćošak promašen '+d);return}
  const m0=mere(),pr=pos(),r=M.dodajCosak({w:ws[1],s:'R'},{w:'A',s:'L'},Math.round(da),Math.round(db),1,'oba');br++;if(r.greska){los('cosak'+o,r.greska);return}raz('cosak'+o,pr,pos(ws),.05);const p=pos();const v=Object.values(p).filter(x=>Math.min(Math.hypot(x[0]-P[0],x[1]-P[1]),Math.hypot(x[2]-P[0],x[3]-P[1]))<3);br++;if(v.length<2)los('cosak'+o,'zidovi nisu u ćošku');const m1=mere();for(const q in m0){br++;if(m0[q]!==m1[q])los('cosak'+o,q)}});
 // naspramni zidovi: soba nakošena, razmak u tri tačke
 if(o===0)Z('razmak',()=>{const ws=gradi(L,T),st=ri(-20,20)/10,k=Math.tan(st*rad),W=L[0],r=M.razmak3('A',ws[2]);br++;if(!r){los('razmak','nema para');return}const d=r.x.map(x=>L[1]+k*(x-r.x[0]));const m0=mere(),q=M.postaviRazmak('A',ws[2],d);br++;if(q.greska){los('razmak',q.greska);return}const r2=M.razmak3('A',ws[2]);const p=M.prostor(),g=Math.acos(-(p.zidovi.A.pravac[0]*p.zidovi[ws[2]].pravac[0]+p.zidovi.A.pravac[1]*p.zidovi[ws[2]].pravac[1]))/rad;br++;if(Math.abs(g-Math.abs(st))>.05)los('razmak',`nagib ${g} treba ${st}`);const m1=mere();for(const q in m0){br++;if(m0[q]!==m1[q])los('razmak',q+' '+m0[q]+'→'+m1[q])}const pp=M.prostor();ws.forEach((w,i)=>{br++;if(Math.abs(pp.zidovi[w].sirina_goli_zid-L[i])>.05)los('razmak','sirina '+w)})});
 // debljina zida između dve sobe
 if(o===0)Z('debljina',()=>{const ws=gradi(L,T),e=M.postavi('vrata',ws[1],{x:600});up('el.'+e.id+'.L',200);up('el.'+e.id+'.R',1000);const id=M.novaSoba(e.id),f=M.soba(1).el;up('sob.1',120);up('el.'+f+'.L',300);up('zid.'+id+'.sirina',L[1]);const pr=pos(ws);br++;if(Math.abs(M.debljina(ws[1]).t-120)>.01)los('debljina','pre '+M.debljina(ws[1]).t);const r=M.postaviDeb(ws[1],250);br++;if(r.greska)los('debljina',r.greska);br++;const t=M.debljina(id).t;if(Math.abs(t-250)>.2)los('debljina','posle '+t);raz('debljina',pr,pos(ws),.05)});
 // obrisan zid u sredini, pa nov izmeren zid sa ispravnom merom: obe strane moraju da se sklope
 Z('niz2'+o,()=>{const ws=gradi(L,T);const i=1+Math.floor(rn()*(N-2));const pr=pos();M.obrisiZid(ws[i]);const r=M.spojiOdmah({w:ws[i-1],s:'R'},{w:ws[i+1],s:'L'});br++;if(r.greska){los('niz2'+o,r.greska);return}if(!r.novi)return los('niz2'+o,'nije nov');
  // ponovo izmeren
  up('zid.'+r.zid+'.sirina',L[i]);raz('niz2'+o,pr,pos(),2.2,[ws[i]]);const l=M.lanac(ws[0]);br++;if(l.length!==N)los('niz2'+o,'niz ima '+l.length+' umesto '+N);const q=M.zatvoriOdmah(ws[0]);br++;if(!q.ok&&!q.vec)los('niz2'+o,'ne zatvara '+JSON.stringify(q));const S2=Mer.spojZubice(JSON.parse(JSON.stringify(M.prostor())));br++;if(!S2)los('niz2'+o,'')});
 // ponovno merenje zida posle zatvaranja: mera važi, plan se menja, upozorenje postoji
 Z('ponovo'+o,()=>{const ws=gradi(L,T);M.zatvoriOdmah('A');const w=ws[N-1];up('zid.'+w+'.sirina',L[N-1]+80);const p=M.prostor();br++;if(Math.abs(p.zidovi[w].sirina_goli_zid-L[N-1]-80)>.05)los('ponovo'+o,'mera');br++;if(!M.krugovi().length&&!M.provere().some(q=>/zatvara|izmeren/.test(q.t)))los('ponovo'+o,'nema upozorenja, 80 mm')});
}

}
const br2={};out.forEach(x=>{const k=x.split(':')[0];(br2[k]=br2[k]||[]).push(x)});return{br,r:Object.entries(br2).map(([k,v])=>[k,v.length,...v.slice(0,2)])}},+process.argv[2]||0);
console.log('provera',R.br);R.r.forEach(x=>console.log(x.join('\n   ')));await b.close();process.exit(R.r.length?1:0)})();
