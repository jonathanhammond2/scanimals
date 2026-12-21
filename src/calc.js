/* ---------- Calculations part: Scanimations emulator, 3-leg practice, calculator, W&B / winds ---------- */
(()=>{
const CK="scan_calc_v1"+SFX;let cs={};try{cs=JSON.parse(localStorage.getItem(CK)||"{}")}catch(e){cs={}}
const csave=()=>{try{localStorage.setItem(CK,JSON.stringify(cs))}catch(e){}};
if(!Number.isInteger(cs.seed))cs.seed=newSeed();cs.page=cs.page||0;cs.tab=cs.tab||"scan";cs.inp=cs.inp||{};cs.calc=cs.calc||null;cs.wb=cs.wb||null;
function newSeed(){return 10000+Math.floor(Math.random()*89999)}
let P=CE.gen(cs.seed),showAns=false,checked=false;
const f0=x=>Math.round(x).toLocaleString("en-US"),f1=x=>(Math.round(x*10)/10).toFixed(1),f2=x=>(Math.round(x*100)/100).toFixed(2);
const dg=x=>String(CE.hdg(x)).padStart(3,"0")+"°";
const varTxt=v=>`${Math.abs(v)}° ${v<0?"E":"W"}`;
const PH=[["climb","Climb"],["cruise","Cruise"],["descent","Descent"]];
const COLS=[["dist","Dist","NM",f1],["min","Time","min",f1],["fuel","Fuel","gal",f1],["gs","GS","kt",f0],["mh","MH","°",x=>dg(x)]];
const root=$("calc");

function setMode(m){document.body.dataset.mode=m;st.mode=m;save();
 document.querySelectorAll("#mode button").forEach(b=>b.setAttribute("aria-selected",b.dataset.m===m));
 if(m==="calc")draw();document.dispatchEvent(new Event("modechange"))}
$("mode").addEventListener("click",e=>{const b=e.target.closest("button[data-m]");if(b)setMode(b.dataset.m)});

/* ---------- emulator pages ---------- */
function pgLegs(){return `<p class="sc-date">Today is ${P.date.dow}, ${P.date.month} ${P.date.day}, ${P.date.year}.</p><p class="sc-sub">Magnetic variation for the whole route: <b>${varTxt(P.vari)}</b></p>`+
 P.legs.map((l,k)=>`<div class="sc-blk"><h4>Leg ${k+1} <span>${l.from} → ${l.to}</span></h4><dl>
 <dt>True course</dt><dd>${dg(l.tc)}</dd><dt>Distance</dt><dd>${l.dist} NM</dd>
 <dt>Cruise altitude</dt><dd>${f0(l.alt)} ft MSL</dd><dt>Winds aloft (true)</dt><dd>${dg(l.wd)} @ ${l.ws} kt</dd></dl></div>`).join("")}
function pgApts(){return P.apts.map(a=>`<div class="sc-blk"><h4>${a.id} <span>Elevation ${f0(a.elev)} ft</span></h4><dl>
 <dt>Runway</dt><dd>${a.rwy} · ${f0(a.len)} ft</dd><dt>ATIS</dt><dd>${a.atis}</dd><dt>Tower</dt><dd>${a.twr}</dd><dt>Ground</dt><dd>${a.gnd}</dd>
 <dt>Fuel</dt><dd>100LL ${a.ll} · Jet-A ${a.jet}</dd></dl>
 <p class="sc-atis">ATIS information ${a.info}: wind ${dg(a.wd)} at ${a.ws}${a.g?` gust ${a.g}`:""}, visibility ${a.vis}, ${a.sky==="CLR"?"sky clear":a.sky}, temperature ${a.temp}, dew point ${a.dew}, altimeter ${f2(a.altim)}.</p></div>`).join("")+
 `<p class="sc-note">ATIS and tower winds are magnetic. Winds aloft are true.</p>`}
function tblHTML(tb){return `<div class="sc-tw"><table class="sc-t"><caption>${tb.name} (${tb.unit})</caption><thead><tr><th>Weight (lb) \\ PA (ft)</th>${tb.alts.map(a=>`<th>${a?f0(a):"SL"}</th>`).join("")}</tr></thead><tbody>${tb.vals.map((r,j)=>`<tr><th>${f0(tb.weights[j])}</th>${r.map(v=>`<td>${PERF_DEC(tb)?f1(v):v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`}
const PERF_DEC=tb=>CE.PERF[tb.ix][2]===1;
function pgPerf(){const items=CE.PERF.map((p,ix)=>P.tidx.includes(ix)?`<li>${p[0]}: <i>see table</i></li>`:`<li>${p[0]}: <b>${p[2]?f1(P.perf[ix]):P.perf[ix]} ${p[1]}</b></li>`).join("");
 return `<ul class="sc-perf">${items}<li>Takeoff weight: <b>${f0(P.tow)} lb</b></li><li>Taxi/run-up fuel: <b>${P.runup} gal</b> each departure</li><li>Usable fuel at start: <b>${P.usable} gal</b> (6 lb/gal)</li></ul>`+P.tables.map(tblHTML).join("")+
 `<details class="sc-rules"><summary>Problem rules</summary><ul><li>Each leg is climb → cruise → descent. Climb from the departure field elevation to cruise altitude; descend from cruise to the arrival field elevation.</li><li>Climb uses the departure airport's wind and altimeter; descent uses the arrival airport's. Convert those magnetic winds to true (true = magnetic − variation, with E negative and W positive). Cruise uses the winds aloft and the departure altimeter.</li><li>Read the tables at pressure altitude, PA = (29.92 − altimeter) × 1000 + altitude. Climb: the departure field's PA; cruise: the cruise PA; descent: the arrival field's PA. Use the airplane's weight at the start of each leg, which is takeoff weight minus 6 lb per gallon already burned. Interpolate linearly in both directions; round rates and TAS to whole numbers and fuel burn to 0.1 GPH.</li><li>Cruise distance = leg distance − climb distance − descent distance.</li><li>Magnetic heading = true heading + variation.</li><li>Leg fuel = climb + cruise + descent + taxi/run-up fuel.</li></ul></details>`}
function ansHTML(){return P.res.map((o,k)=>{const l=P.legs[k];
 return `<div class="sc-blk"><h4>Leg ${k+1} <span>${l.from} → ${l.to}</span></h4>${o.look.length?`<p class="sc-sub">From tables: ${o.look.map(x=>`${x.name} ${x.unit==="GPH"?f1(x.v):x.v} ${x.unit} (PA ${f0(x.pa)} ft, ${f0(x.wt)} lb)`).join("; ")}</p>`:""}
 <div class="sc-tw"><table class="sc-t ans"><thead><tr><th></th>${COLS.map(c=>`<th>${c[1]}<small> ${c[2]}</small></th>`).join("")}</tr></thead><tbody>${PH.map(([p,n])=>`<tr><th>${n}</th>${COLS.map(c=>`<td>${c[3](o[p][c[0]])}</td>`).join("")}</tr>`).join("")}
 <tr class="tot"><th>Leg</th><td>${l.dist}</td><td>${f1(o.min)}</td><td>${f1(o.fuel)}<small> incl. taxi</small></td><td></td><td></td></tr></tbody></table></div></div>`}).join("")+
 `<div class="sc-blk"><h4>Trip totals</h4><dl><dt>Total time</dt><dd>${f1(P.tot.min)} min (${Math.floor(P.tot.min/60)} h ${f1(P.tot.min%60)} min)</dd><dt>Total fuel</dt><dd>${f1(P.tot.fuel)} gal = ${f0(P.tot.lbs)} lb</dd><dt>Landing weight</dt><dd>${f0(P.tot.land)} lb</dd><dt>Fuel remaining</dt><dd>${f1(P.tot.left)} gal</dd></dl></div>`}
const PAGES=[["Legs",pgLegs],["Airports",pgApts],["Aircraft",pgPerf]];

function vScan(){const n=PAGES.length,pg=Math.min(cs.page,n-1);
 return `<div class="sc-bar"><span>Problem <b>#${P.seed}</b></span><button data-c="new">New problem</button><button data-c="seed">Open #…</button></div>
 <div class="scr" id="scr" tabindex="0" aria-live="polite"><div class="scr-h"><b>SCANimations</b><span>${showAns?"Answers":`Page ${pg+1} of ${n}: ${PAGES[pg][0]}`}</span></div><div class="scr-b">${showAns?ansHTML():PAGES[pg][1]()}</div></div>
 <div class="sc-nav"><button data-c="prev" aria-label="Previous page"${showAns||pg===0?" disabled":""}>◀</button><div class="sc-dots">${PAGES.map((p,k)=>`<button data-pg="${k}" aria-pressed="${!showAns&&k===pg}">${p[0]}</button>`).join("")}</div><button data-c="next" aria-label="Next page"${showAns||pg===n-1?" disabled":""}>▶</button></div>
 <div class="sc-act"><button data-c="ans" class="${showAns?"on":""}">${showAns?"Hide answers":"Show answers"}</button><button data-c="go3">Work it in 3-leg practice ▶</button></div>
 <p class="sc-note">Swipe the screen or use ←/→ to change pages. Enter shows the answers.</p>`}

/* ---------- 3-leg practice ---------- */
const TOL={dist:[.5,.03],min:[.5,.03],fuel:[.2,.05],gs:[2,0],mh:[2,0],ltime:[1,.03],lfuel:[.3,.04],ttime:[1.5,.03],tfuel:[.4,.04],tland:[5,0]};
function within(k,got,want){const [a,r]=TOL[k];if(k==="mh"){const d=Math.abs(((got-want)%360+540)%360-180);return d<=a}return Math.abs(got-want)<=Math.max(a,Math.abs(want)*r)}
function answerOf(id){const m=id.split("_");
 if(m[0]==="t")return m[1]==="time"?P.tot.min:m[1]==="fuel"?P.tot.fuel:P.tot.land;
 const o=P.res[+m[1]];if(m[0]==="l")return m[2]==="time"?o.min:o.fuel;return o[m[2]][m[3]]}
const tolKey=id=>{const m=id.split("_");return m[0]==="t"?{time:"ttime",fuel:"tfuel",land:"tland"}[m[1]]:m[0]==="l"?(m[2]==="time"?"ltime":"lfuel"):m[3]};
const fmtAns=id=>{const k=tolKey(id),v=answerOf(id);return k==="mh"?dg(v):k==="gs"||k==="tland"?f0(v):f1(v)};
function cell(id,lab){const v=(cs.inp[P.seed]||{})[id]??"";let cls="",ans="";
 if(checked&&v!==""){const g=parseFloat(v);const ok=isFinite(g)&&within(tolKey(id),g,answerOf(id));cls=ok?" ok":" bad";ans=`<small class="cv">${ok?"✓":fmtAns(id)}</small>`}
 else if(checked)ans=`<small class="cv mute">${fmtAns(id)}</small>`;
 return `<td><input class="wi${cls}" data-id="${id}" inputmode="decimal" autocomplete="off" aria-label="${lab}" value="${esc(v)}">${ans}</td>`}
function vPrac(){
 const legs=P.res.map((o,k)=>{const l=P.legs[k];
  return `<div class="ws"><h4>Leg ${k+1}: ${l.from} → ${l.to} <span>${l.dist} NM · TC ${dg(l.tc)} · ${f0(l.alt)} ft</span></h4><div class="sc-tw"><table class="wt"><thead><tr><th></th>${COLS.map(c=>`<th>${c[1]}<small> ${c[2]}</small></th>`).join("")}</tr></thead><tbody>
  ${PH.map(([p,n])=>`<tr><th>${n}</th>${COLS.map(c=>cell(`p_${k}_${p}_${c[0]}`,`Leg ${k+1} ${n} ${c[1]}`)).join("")}</tr>`).join("")}</tbody></table></div>
  <div class="wrow"><label>Leg time <small>min</small><span>${cell(`l_${k}_time`,`Leg ${k+1} total time`).slice(4,-5)}</span></label><label>Leg fuel <small>gal incl. taxi</small><span>${cell(`l_${k}_fuel`,`Leg ${k+1} total fuel`).slice(4,-5)}</span></label></div>
  ${checked?`<details class="work"><summary>Show work for leg ${k+1}</summary>${workHTML(k)}</details>`:""}</div>`}).join("");
 return `<p class="sc-sub">Problem <b>#${P.seed}</b>. Work it on paper or an E6B using the Scanimations pages, then enter your answers. Leave a box blank to skip it.</p>
 <details class="pdata"><summary>Problem data</summary><div class="scr mini"><div class="scr-b">${pgLegs()}${pgApts()}${pgPerf()}</div></div></details>
 ${legs}<div class="ws"><h4>Trip totals</h4><div class="wrow">
 <label>Total time <small>min</small><span>${cell("t_time","Total time").slice(4,-5)}</span></label><label>Total fuel <small>gal</small><span>${cell("t_fuel","Total fuel").slice(4,-5)}</span></label><label>Landing weight <small>lb</small><span>${cell("t_land","Landing weight").slice(4,-5)}</span></label></div></div>
 <div class="sc-act"><button data-c="check" class="ok">Check answers</button>${checked?`<button data-c="uncheck">Hide answers</button>`:""}<button data-c="clear">Clear</button><button data-c="new">New problem</button></div>
 <p class="sc-msg" id="wmsg">${checked?scoreTxt():""}</p>
 <p class="sc-note">Counted correct within: distance ±0.5 NM or 3%, time ±0.5 min or 3%, fuel ±0.2 gal or 5%, groundspeed ±2 kt, heading ±2°.</p>`}
function scoreTxt(){const I=cs.inp[P.seed]||{};let n=0,ok=0;for(const id in I){if(I[id]==="")continue;const g=parseFloat(I[id]);n++;if(isFinite(g)&&within(tolKey(id),g,answerOf(id)))ok++}
 return n?`${ok} of ${n} answered boxes correct.${ok===n&&n>=45?" Perfect leg work 🎉":""}`:"Enter some answers first; the correct values are shown in grey."}
function workHTML(k){const o=P.res[k],l=P.legs[k],I=o.inp,A=P.apts[k],B=P.apts[(k+1)%3],v=P.vari;
 const lk=o.look.map(x=>`<li>${x.name}: table at PA ${f0(x.pa)} ft and ${f0(x.wt)} lb → ${x.unit==="GPH"?f1(x.raw):f1(x.raw)} → use <b>${x.unit==="GPH"?f1(x.v):x.v} ${x.unit}</b></li>`).join("");
 const wl=(n,p,wdM,ws,tas)=>`<li>${n} wind: ${wdM!=null?`${dg(wdM)} mag − (${v}) = <b>${dg(p.wdT)} true</b>`:`${dg(p.wdT)} true (winds aloft)`} at ${ws} kt. WCA = ${f1(p.wca)}°, true heading ${dg(p.th)}, MH = ${dg(p.th)} + (${v}) = <b>${dg(p.mh)}</b>, GS = <b>${f0(p.gs)} kt</b> (${f1(p.gs)}).</li>`;
 return `<ol class="wk">${lk}
 <li>Climb: field PA = (29.92 − ${f2(A.altim)}) × 1000 + ${f0(A.elev)} = ${f0(o.climb.paF)} ft; cruise PA = ${f0(o.climb.paC)} ft. Time = ${f0(o.climb.paC-o.climb.paF)} ÷ ${I.climb.roc} fpm = <b>${f1(o.climb.min)} min</b>.</li>
 ${wl("Climb",o.climb,A.wd,A.ws)}<li>Climb distance = ${f1(o.climb.gs)} × ${f1(o.climb.min)}/60 = <b>${f1(o.climb.dist)} NM</b>; fuel = ${f1(I.climb.gph)} × ${f1(o.climb.min)}/60 = <b>${f1(o.climb.fuel)} gal</b>.</li>
 <li>Descent: cruise PA ${f0(o.descent.paC)} − field PA ${f0(o.descent.paF)} (altimeter ${f2(B.altim)}) = ${f0(o.descent.paC-o.descent.paF)} ft ÷ ${I.descent.rod} fpm = <b>${f1(o.descent.min)} min</b>.</li>
 ${wl("Descent",o.descent,B.wd,B.ws)}<li>Descent distance = <b>${f1(o.descent.dist)} NM</b>; fuel = ${f1(I.descent.gph)} × ${f1(o.descent.min)}/60 = <b>${f1(o.descent.fuel)} gal</b>.</li>
 ${wl("Cruise",o.cruise,null,l.ws)}<li>Cruise distance = ${l.dist} − ${f1(o.climb.dist)} − ${f1(o.descent.dist)} = <b>${f1(o.cruise.dist)} NM</b>; time = ${f1(o.cruise.dist)} ÷ ${f1(o.cruise.gs)} × 60 = <b>${f1(o.cruise.min)} min</b>; fuel = ${f1(I.cruise.gph)} × ${f1(o.cruise.min)}/60 = <b>${f1(o.cruise.fuel)} gal</b>.</li>
 <li>Leg: ${f1(o.min)} min; fuel ${f1(o.climb.fuel)} + ${f1(o.cruise.fuel)} + ${f1(o.descent.fuel)} + ${P.runup} taxi = <b>${f1(o.fuel)} gal</b>. Weight after landing = ${f0(o.wt0)} − ${f1(o.fuel)} × 6 = <b>${f0(o.wt1)} lb</b>.</li></ol>`}

/* ---------- single-leg calculator (Cook spreadsheet) ---------- */
const CF=[["g","Leg",[["dist","Distance (NM)",158],["tc","True course (°)",241],["vari","Variation (−E / +W)",-8],["runup","Taxi/run-up fuel (gal)",0],["elevD","Departure elevation (ft)",6576],["alt","Cruise altitude (ft MSL)",10500],["elevA","Arrival elevation (ft)",9070],["cost","Fuel cost ($/gal)",0]]],
 ["climb","Climb",[["altim","Altimeter (inHg)",29.72],["roc","Rate of climb (fpm)",200],["gph","Fuel burn (GPH)",11.4],["tas","TAS (kt)",90],["wd","Wind dir (° magnetic)",150],["ws","Wind speed (kt)",10]]],
 ["cruise","Cruise",[["altim","Altimeter (inHg)",29.92],["gph","Fuel burn (GPH)",9],["tas","TAS (kt)",120],["wd","Wind dir (° true)",260],["ws","Wind speed (kt)",20]]],
 ["descent","Descent",[["altim","Altimeter (inHg)",29.92],["rod","Rate of descent (fpm)",600],["gph","Fuel burn (GPH)",6.9],["tas","TAS (kt)",138],["wd","Wind dir (° magnetic)",240],["ws","Wind speed (kt)",6]]]];
function cdef(){const o={};for(const [g,,fs] of CF){o[g]={};for(const [k,,v] of fs)o[g][k]=String(v)}return o}
if(!cs.calc)cs.calc=cdef();
function calcRun(){const c=cs.calc,n=(g,k)=>parseFloat(c[g][k]);
 const p={dist:n("g","dist"),tc:n("g","tc"),vari:n("g","vari"),runup:n("g","runup")||0,
  climb:{elev:n("g","elevD"),alt:n("g","alt"),altim:n("climb","altim"),roc:n("climb","roc"),gph:n("climb","gph"),tas:n("climb","tas"),wd:n("climb","wd"),ws:n("climb","ws")},
  cruise:{altim:n("cruise","altim"),gph:n("cruise","gph"),tas:n("cruise","tas"),wd:n("cruise","wd"),ws:n("cruise","ws")},
  descent:{elev:n("g","elevA"),alt:n("g","alt"),altim:n("descent","altim"),rod:n("descent","rod"),gph:n("descent","gph"),tas:n("descent","tas"),wd:n("descent","wd"),ws:n("descent","ws")}};
 const bad=JSON.stringify(p).includes("null");if(bad)return null;return CE.leg(p)}
function calcOut(){const o=calcRun();if(!o)return `<p class="sc-msg bad">Fill every box with a number (wind too strong for the TAS also stops the calculation).</p>`;
 const cost=parseFloat(cs.calc.g.cost)||0;
 return `<div class="sc-tw"><table class="sc-t ans"><thead><tr><th></th>${COLS.map(c=>`<th>${c[1]}<small> ${c[2]}</small></th>`).join("")}</tr></thead><tbody>${PH.map(([p,n])=>`<tr><th>${n}</th>${COLS.map(c=>`<td>${c[3](o[p][c[0]])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
 <dl class="sc-dl"><dt>Total time</dt><dd>${f1(o.min)} min (${(o.min/60).toFixed(4)} hr)</dd><dt>Total fuel</dt><dd>${o.fuel.toFixed(2)} gal = ${f1(o.fuel*6)} lb</dd>${cost?`<dt>Fuel cost</dt><dd>$${(o.fuel*cost).toFixed(2)}</dd>`:""}
 <dt>Climb PA</dt><dd>field ${f0(o.climb.paF)} → cruise ${f0(o.climb.paC)} ft</dd><dt>True headings</dt><dd>climb ${dg(o.climb.th)} · cruise ${dg(o.cruise.th)} · descent ${dg(o.descent.th)}</dd></dl>`}
function vCalc(){return `<p class="sc-sub">Same method as Dick Cook’s three-leg calculator spreadsheet. Change any box; results update as you type. Climb and descent winds are airport (magnetic) winds; cruise winds aloft are true.</p>
 <div class="sc-act"><span class="mute">Load problem #${P.seed}:</span>${P.legs.map((l,k)=>`<button data-load="${k}">Leg ${k+1}</button>`).join("")}<button data-c="cdef">Spreadsheet example</button></div>
 <div class="cf">${CF.map(([g,n,fs])=>`<fieldset><legend>${n}</legend>${fs.map(([k,lab])=>`<label>${lab}<input data-cg="${g}" data-ck="${k}" inputmode="${k==="vari"?"text":"decimal"}" value="${esc(cs.calc[g][k])}"></label>`).join("")}</fieldset>`).join("")}</div>
 <div id="cout">${calcOut()}</div>`}
function loadLeg(k){const o=P.res[k],I=o.inp,c=cs.calc;
 Object.assign(c.g,{dist:I.dist,tc:I.tc,vari:I.vari,runup:I.runup,elevD:I.climb.elev,alt:I.climb.alt,elevA:I.descent.elev});
 Object.assign(c.climb,{altim:I.climb.altim,roc:I.climb.roc,gph:I.climb.gph,tas:I.climb.tas,wd:I.climb.wd,ws:I.climb.ws});
 Object.assign(c.cruise,{altim:I.cruise.altim,gph:I.cruise.gph,tas:I.cruise.tas,wd:I.cruise.wd,ws:I.cruise.ws});
 Object.assign(c.descent,{altim:I.descent.altim,rod:I.descent.rod,gph:I.descent.gph,tas:I.descent.tas,wd:I.descent.wd,ws:I.descent.ws});
 for(const g in c)for(const k in c[g])c[g][k]=String(c[g][k]);csave()}

/* ---------- W&B and winds ---------- */
const WBROWS=["Empty weight","Pilot","Front passenger","Rear passenger","Rear passenger","Baggage 1","Baggage 2","Fuel (gal)"];
function wbdef(){return{mom:false,rows:WBROWS.map((n,k)=>({n,w:k===0?"1500":"",a:k===0?"35.22":"",m:""})),burn:"",wi:{a0:"3000",d0:"170",s0:"18",a1:"9000",d1:"230",s1:"23",a:"6000"}}}
if(!cs.wb)cs.wb=wbdef();
function wbCalc(){const W=cs.wb;let tw=0,tm=0,fuelArm=null,ok=true;
 const rows=W.rows.map((r,k)=>{let w=parseFloat(r.w);const isF=k===W.rows.length-1;if(isF&&isFinite(w))w*=6;if(!isFinite(w)||w===0)return{w:0,m:0};
  let m;if(W.mom){m=parseFloat(r.m)*1000;if(!isFinite(m)){ok=false;return{w,m:0}}}else{const a=parseFloat(r.a);if(!isFinite(a)){ok=false;return{w,m:0}}m=w*a}
  if(isF)fuelArm=m/w;tw+=w;tm+=m;return{w,m,arm:m/w}});
 const b=parseFloat(W.burn);let after=null;if(isFinite(b)&&b>0&&fuelArm!=null){const bw=b*6;after={w:tw-bw,cg:(tm-bw*fuelArm)/(tw-bw),bw}}
 return{rows,tw,tm,cg:tw?tm/tw:0,ok,after,fuelArm}}
function wbOut(){const r=wbCalc();if(!r.tw)return `<p class="sc-note">Enter weights to see the totals.</p>`;
 return `<dl class="sc-dl"><dt>Total weight</dt><dd>${f1(r.tw)} lb</dd><dt>Total moment</dt><dd>${f1(r.tm)} lb-in${cs.wb.mom?` (${f2(r.tm/1000)} /1000)`:""}</dd><dt>CG</dt><dd><b>${f2(r.cg)} in</b></dd>
 ${r.after?`<dt>After burning ${cs.wb.burn} gal</dt><dd>${f1(r.after.w)} lb, CG <b>${f2(r.after.cg)} in</b> (fuel removed at ${f2(r.fuelArm)} in)</dd>`:""}</dl>${r.ok?"":`<p class="sc-msg bad">Some rows have a weight but no ${cs.wb.mom?"moment":"arm"}.</p>`}`}
function wiOut(){const w=cs.wb.wi,n=k=>parseFloat(w[k]);const v=["a0","d0","s0","a1","d1","s1","a"].map(n);if(v.some(x=>!isFinite(x)))return "Fill every box.";
 const r=CE.interpWind(...v);return `Wind at ${f0(v[6])} ft: <b>${dg(r.dir)} @ ${f1(r.spd)} kt</b>`}
function vWB(){const W=cs.wb;
 return `<h3 class="ch">Winds aloft interpolator</h3><div class="cf wi">${[["a0","Lower altitude"],["d0","Direction"],["s0","Speed"],["a1","Upper altitude"],["d1","Direction"],["s1","Speed"],["a","Your altitude"]].map(([k,l])=>`<label>${l}<input data-wi="${k}" inputmode="decimal" value="${esc(W.wi[k])}"></label>`).join("")}</div><p class="sc-msg" id="wiout">${wiOut()}</p>
 <h3 class="ch">Weight and balance</h3><div class="sc-act"><button data-c="wbmode" aria-pressed="${W.mom}">${W.mom?"Moment given (÷1000)":"Arm given"}</button><button data-c="wbclear">Clear</button></div>
 <div class="sc-tw"><table class="wt wb"><thead><tr><th>Item</th><th>Weight<small> lb</small></th><th>${W.mom?"Moment<small> /1000</small>":"Arm<small> in</small>"}</th></tr></thead><tbody>
 ${W.rows.map((r,k)=>`<tr><th>${esc(r.n)}${k===W.rows.length-1?"<small> ×6 lb</small>":""}</th><td><input data-wb="${k}" data-f="w" inputmode="decimal" value="${esc(r.w)}"></td><td><input data-wb="${k}" data-f="${W.mom?"m":"a"}" inputmode="decimal" value="${esc(W.mom?r.m:r.a)}"></td></tr>`).join("")}
 <tr><th>Fuel burned (gal)</th><td><input data-wbb="1" inputmode="decimal" value="${esc(W.burn)}"></td><td class="mute">at fuel arm</td></tr></tbody></table></div>
 <div id="wbout">${wbOut()}</div>
 <p class="sc-note">Arm given: moment = weight × arm, CG = total moment ÷ total weight. Moment given: enter the chart’s moment/1000 (the index); CG = moment × 1000 ÷ weight. Burned fuel comes off at the fuel arm, so you get the landing weight and CG.</p>`}

/* ---------- shell ---------- */
const TABS=[["scan","Scanimations"],["prac","3-leg practice"],["calc","Calculator"],["wb","W&B · Winds"]];
function draw(){const t=cs.tab;
 root.innerHTML=`<div class="ctabs" role="tablist">${TABS.map(([k,n])=>`<button role="tab" data-t="${k}" aria-selected="${k===t}">${n}</button>`).join("")}</div><div id="cv">${t==="scan"?vScan():t==="prac"?vPrac():t==="calc"?vCalc():vWB()}</div>`}
function newProblem(seed){cs.seed=seed||newSeed();cs.page=0;showAns=false;checked=false;P=CE.gen(cs.seed);csave();draw()}
root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.t){cs.tab=b.dataset.t;csave();return draw()}
 if(b.dataset.pg){cs.page=+b.dataset.pg;showAns=false;csave();return draw()}
 if(b.dataset.load){loadLeg(+b.dataset.load);return draw()}
 const c=b.dataset.c;if(!c)return;
 if(c==="new")return newProblem();
 if(c==="seed"){const s=prompt("Problem number (10000–99999):",cs.seed);if(s&&/^\d{1,6}$/.test(s.trim()))newProblem(+s.trim());return}
 if(c==="prev"||c==="next"){page(c==="next"?1:-1);return}
 if(c==="ans"){showAns=!showAns;return draw()}
 if(c==="go3"){cs.tab="prac";csave();draw();return root.scrollIntoView({block:"start"})}
 if(c==="check"){checked=true;draw();const m=$("wmsg");m&&m.scrollIntoView({block:"nearest"});return}
 if(c==="uncheck"){checked=false;return draw()}
 if(c==="clear"){delete cs.inp[P.seed];checked=false;csave();return draw()}
 if(c==="cdef"){cs.calc=cdef();csave();return draw()}
 if(c==="wbmode"){cs.wb.mom=!cs.wb.mom;csave();return draw()}
 if(c==="wbclear"){cs.wb=wbdef();csave();return draw()}});
root.addEventListener("input",e=>{const t=e.target,d=t.dataset;
 if(d.id){(cs.inp[P.seed]=cs.inp[P.seed]||{})[d.id]=t.value.trim();csave();if(checked){t.classList.remove("ok","bad")}}
 else if(d.cg){cs.calc[d.cg][d.ck]=t.value.trim();csave();$("cout").innerHTML=calcOut()}
 else if(d.wi){cs.wb.wi[d.wi]=t.value.trim();csave();$("wiout").innerHTML=wiOut()}
 else if(d.wb){cs.wb.rows[+d.wb][d.f]=t.value.trim();csave();$("wbout").innerHTML=wbOut()}
 else if(d.wbb){cs.wb.burn=t.value.trim();csave();$("wbout").innerHTML=wbOut()}});
function page(n){if(showAns)return;const k=cs.page+n;if(k<0||k>=PAGES.length)return;cs.page=k;csave();draw()}
// swipe between emulator pages
(()=>{let g=null;
 root.addEventListener("pointerdown",e=>{const s=e.target.closest("#scr");if(!s||e.target.closest("button,input,summary,select"))return;g={x:e.clientX,y:e.clientY,t:performance.now()}});
 root.addEventListener("pointerup",e=>{if(!g)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;g=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)page(dx<0?1:-1)});
 root.addEventListener("pointercancel",()=>{g=null})})();
document.addEventListener("keydown",e=>{if(document.body.dataset.mode!=="calc"||cs.tab!=="scan"||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==="ArrowRight"){e.stopImmediatePropagation();page(1)}else if(e.key==="ArrowLeft"){e.stopImmediatePropagation();page(-1)}
 else if(e.key==="Enter"&&!e.target.closest("button")){e.preventDefault();showAns=!showAns;draw()}},true);
setMode(st.mode==="calc"||st.mode==="wx"?st.mode:"gk");
})();
