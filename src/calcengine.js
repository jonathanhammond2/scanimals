/* SCAN calculations engine: scenario generator (after magicSCAN.py) + Dick Cook three-leg method.
   Sign conventions: variation is -E / +W.  Magnetic = True + variation.  True = Magnetic - variation. */
const CE=(()=>{
const rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI;
const norm=h=>{h=((h%360)+360)%360;return h};
const hdg=h=>{h=Math.round(norm(h));return h===0?360:h};
const r1=x=>Math.round(x*10)/10,r2=x=>Math.round(x*100)/100;
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}

// Wind triangle exactly as the spreadsheet: WTA = TC - (WDtrue+180); WCA = asin(ws/tas*sin WTA)
function tri(tc,tas,wdTrue,ws){
 const wta=rad(tc-norm(wdTrue+180)),s=ws/tas*Math.sin(wta);
 if(Math.abs(s)>1)return null;
 const wca=Math.asin(s);return{wca:deg(wca),th:norm(tc+deg(wca)),gs:tas*Math.cos(wca)+ws*Math.cos(wta)}}
const pa=(alt,altim)=>(29.92-altim)*1000+alt;

/* One leg = climb + cruise + descent (Cook "Three Leg Totals" sheet).
   p={dist,tc,vari,runup, climb:{elev,alt,altim,roc,gph,tas,wd(mag),ws}, cruise:{altim,gph,tas,wd(true),ws}, descent:{elev,alt,altim,rod,gph,tas,wd(mag),ws}} */
function leg(p){
 const out={},steps=[];
 const C=p.climb,D=p.descent,K=p.cruise;
 // climb
 {const f=pa(C.elev,C.altim),c=pa(C.alt,C.altim),hr=Math.max(0,(c-f)/C.roc/60),wdT=norm(C.wd-p.vari),t=tri(p.tc,C.tas,wdT,C.ws);
  if(!t)return null;
  out.climb={hr,min:hr*60,fuel:hr*C.gph,gs:t.gs,dist:t.gs*hr,th:t.th,mh:norm(t.th+p.vari),wca:t.wca,wdT,paF:f,paC:c}}
 {const f=pa(D.elev,D.altim),c=pa(D.alt,D.altim),hr=Math.max(0,(c-f)/D.rod/60),wdT=norm(D.wd-p.vari),t=tri(p.tc,D.tas,wdT,D.ws);
  if(!t)return null;
  out.descent={hr,min:hr*60,fuel:hr*D.gph,gs:t.gs,dist:t.gs*hr,th:t.th,mh:norm(t.th+p.vari),wca:t.wca,wdT,paF:f,paC:c}}
 {const t=tri(p.tc,K.tas,K.wd,K.ws);if(!t)return null;
  const dist=p.dist-out.climb.dist-out.descent.dist,hr=dist/t.gs;
  out.cruise={hr,min:hr*60,fuel:hr*K.gph,gs:t.gs,dist,th:t.th,mh:norm(t.th+p.vari),wca:t.wca,wdT:K.wd,pa:pa(C.alt,K.altim)}}
 out.min=out.climb.min+out.cruise.min+out.descent.min;
 out.fuel=out.climb.fuel+out.cruise.fuel+out.descent.fuel+(p.runup||0);
 return out}

/* winds interpolator (Cook sheet, with the wrap-around fix done properly) */
function interpWind(a0,d0,s0,a1,d1,s1,a){const f=a1===a0?0:(a-a0)/(a1-a0);let dd=((d1-d0+540)%360)-180;return{dir:hdg(d0+dd*f),spd:s0+(s1-s0)*f}}
const lerp=(x,x0,x1,y0,y1)=>x1===x0?y0:y0+(x-x0)*(y1-y0)/(x1-x0);
function interp2d(tb,alt,wt){
 const A=tb.alts,W=tb.weights,V=tb.vals;
 alt=Math.max(A[0],Math.min(A[A.length-1],alt));wt=Math.max(W[0],Math.min(W[W.length-1],wt));
 let i=0;while(i<A.length-2&&alt>A[i+1])i++;let j=0;while(j<W.length-2&&wt>W[j+1])j++;
 const r0=lerp(alt,A[i],A[i+1],V[j][i],V[j][i+1]),r1_=lerp(alt,A[i],A[i+1],V[j+1][i],V[j+1][i+1]);
 return{v:lerp(wt,W[j],W[j+1],r0,r1_),i,j,r0,r1:r1_}}

/* ---------- scenario generator ---------- */
const PERF=[["Climb rate","FPM",0],["Climb fuel burn","GPH",1],["Climb TAS","KTAS",0],["Cruise fuel burn","GPH",1],["Cruise TAS","KTAS",0],["Descent rate","FPM",0],["Descent fuel burn","GPH",1],["Descent TAS","KTAS",0]];
const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"],DAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
function gen(seed){
 for(let tries=0;tries<200;tries++){const s=attempt(seed,tries);if(s)return s}
 return attempt(seed,0,true)}
function attempt(seed,tries,force){
 const R=rng(seed*7919+tries),ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pick=a=>a[Math.floor(R()*a.length)];
 const year=2027,dt=new Date(Date.UTC(year,ri(0,11),1));dt.setUTCDate(ri(1,new Date(Date.UTC(year,dt.getUTCMonth()+1,0)).getUTCDate()));
 const date={dow:DAYS[dt.getUTCDay()],month:MONTHS[dt.getUTCMonth()],day:dt.getUTCDate(),year};
 const vari=pick([-1,1])*ri(1,15);
 const used=new Set(),freq=()=>(118+ri(0,719)*0.025).toFixed(3);
 const apts=[];for(let k=0;k<3;k++){let id;do{id="K"+String.fromCharCode(ri(65,90),ri(65,90),ri(65,90))}while(used.has(id));used.add(id);
  const elev=R()<.7?ri(50,1800):ri(10,4200),rw=ri(1,18),rws=[rw,rw+18].map(x=>String(x).padStart(2,"0")).join("/");
  const temp=ri(-8,30),dew=temp-ri(1,14);
  apts.push({id,elev,rwy:rws,len:R()<.6?ri(30,79)*100:ri(25,110)*100,atis:freq(),twr:freq(),gnd:freq(),
   wd:ri(1,36)*10,ws:ri(3,20),gust:R()<.2,vis:pick(["10","10","10","7","5","3"]),sky:pick(["CLR","FEW030","SCT045","BKN070","SCT035 BKN100","FEW120"]),
   temp,dew,altim:r2(29.6+ri(0,80)/100),ll:R()<.85?"YES":"NO",jet:R()<.5?"YES":"NO",info:String.fromCharCode(ri(65,90))})}
 for(const a of apts)if(a.gust)a.g=a.ws+ri(5,10);
 const perf=[ri(65,100)*10,r1(9+R()*4),ri(75,92),r1(7+R()*3.5),ri(108,135),ri(40,80)*10,r1(4+R()*3),ri(110,140)];
 const tow=ri(200,245)*10,runup=pick([0.5,1,1,1.5]),usable=pick([40,48,50,53]);
 const tidx=[];while(tidx.length<2){const x=ri(0,7);if(!tidx.includes(x))tidx.push(x)}
 const tables=tidx.map(ix=>{const alts=[0,3000,6000,10000],weights=[1900,2200,2550],b=perf[ix],nm=PERF[ix][0];
  const vals=weights.map(w=>alts.map(a=>{let v=b;
   if(/rate/.test(nm))v=Math.round(b-a/1000*35-(w-1900)*0.12);
   else if(/fuel/.test(nm))v=r1(b+a/1000*0.12+(w-1900)*0.0008);
   else v=Math.round(b+(/Cruise/.test(nm)?a/1000*1.5:a/1000*0.6)-(w-1900)*0.004);return v}));
  return{ix,name:nm,unit:PERF[ix][1],alts,weights,vals}});
 const legs=[],res=[];let wt=tow,fuelUsed=0;
 for(let k=0;k<3;k++){const A=apts[k],B=apts[(k+1)%3];
  const dist=ri(22,60),tc=ri(1,360),mc=hdg(tc+vari);
  const lo=Math.max(A.elev,B.elev)+1500,east=mc<180;
  let alts=(east?[3500,5500,7500,9500]:[4500,6500,8500]).filter(x=>x>=lo);
  if(!alts.length){if(!force)return null;alts=[east?11500:10500]}
  const alt=pick(alts.slice(0,2)),cw=ri(1,36)*10,cs=ri(8,40);
  legs.push({from:A.id,to:B.id,dist,tc,alt,wd:cw,ws:cs});
  // performance values for this leg (tables looked up at pressure altitude and the weight at the start of the leg)
  const lk={},look=[];
  for(const tb of tables){const ph=/Climb/.test(tb.name)?"climb":/Descent/.test(tb.name)?"descent":"cruise";
   const p=ph==="climb"?pa(A.elev,A.altim):ph==="descent"?pa(B.elev,B.altim):pa(alt,A.altim);
   const r=interp2d(tb,p,wt);const v=PERF[tb.ix][2]?r1(r.v):Math.round(r.v);lk[tb.ix]=v;look.push({name:tb.name,unit:tb.unit,ph,pa:p,wt,raw:r.v,v})}
  const P=ix=>ix in lk?lk[ix]:perf[ix];
  const inp={dist,tc,vari,runup,
   climb:{elev:A.elev,alt,altim:A.altim,roc:P(0),gph:P(1),tas:P(2),wd:A.wd,ws:A.ws},
   cruise:{altim:A.altim,gph:P(3),tas:P(4),wd:cw,ws:cs},
   descent:{elev:B.elev,alt,altim:B.altim,rod:P(5),gph:P(6),tas:P(7),wd:B.wd,ws:B.ws}};
  const o=leg(inp);if(!o)return null;
  if(!force&&(o.cruise.dist<Math.max(6,dist*.25)))return null;
  o.inp=inp;o.look=look;o.wt0=wt;fuelUsed+=o.fuel;wt=tow-fuelUsed*6;o.wt1=wt;res.push(o)}
 const tot={min:res.reduce((s,o)=>s+o.min,0),fuel:fuelUsed};tot.lbs=tot.fuel*6;tot.land=tow-tot.lbs;tot.left=usable-tot.fuel;
 return{seed,date,vari,apts,legs,perf,tables,tidx,tow,runup,usable,res,tot}}

return{gen,leg,tri,pa,interpWind,interp2d,hdg,norm,r1,r2,PERF,rng}})();
if(typeof module!=="undefined")module.exports=CE;
