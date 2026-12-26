/* ---------- METAR / TAF generator engine (pure; no DOM) ----------
   Format and meanings: AIM 7-1-28 (Key to TAF and METAR), AIM 7-1-29 (METAR/TAF elements),
   flight categories: AIM 7-1-7; remark details: FAA-H-8083-28. Reports are made up; they are not real observations.
   Explanations ("why") may use **bold**, `code` and line breaks (\n); wxgen.js renders them. */
const WXE=(()=>{
const MT="AIM 7-1-28; AIM 7-1-29",CAT="AIM 7-1-7",RMKC="AIM 7-1-29; FAA-H-8083-28";
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function tools(R){const ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pick=a=>a[Math.floor(R()*a.length)],ch=p=>R()<p;
 const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};return{ri,pick,ch,shuf}}
const p2=n=>String(n).padStart(2,"0"),p3=n=>String(n).padStart(3,"0"),p4=n=>String(n).padStart(4,"0");
const STNS=["KCOS","KDEN","KAPA","KPUB","KFNL","KBJC","KGJT","KCYS","KABQ","KSLC","KOKC","KDFW","KSEA","KBOS","KATL","KORD","KPHX","KMCI"];
const COLD=["KCOS","KDEN","KAPA","KPUB","KFNL","KBJC","KGJT","KCYS","KSLC","KSEA","KBOS","KORD","KMCI"];
const MTN=["KCOS","KDEN","KAPA","KPUB","KFNL","KBJC","KGJT","KABQ","KSLC"];
const ORD=n=>n+(n%100>=11&&n%100<=13?"th":["th","st","nd","rd"][n%10]||"th");
const DIRS=["N","NE","E","SE","S","SW","W","NW"],DIRW={N:"north",NE:"northeast",E:"east",SE:"southeast",S:"south",SW:"southwest",W:"west",NW:"northwest"};
// ---- visibility ----
const VIS=[[.25,"1/4"],[.5,"1/2"],[.75,"3/4"],[1,"1"],[1.25,"1 1/4"],[1.5,"1 1/2"],[1.75,"1 3/4"],[2,"2"],[2.5,"2 1/2"],[3,"3"],[4,"4"],[5,"5"],[6,"6"],[7,"7"],[8,"8"],[9,"9"],[10,"10"]];
const vStr=v=>VIS.find(x=>x[0]===v)[1];
const vTok=(v,taf)=>taf&&v>6?"P6SM":vStr(v)+"SM";
const vTxt=(v,taf)=>taf&&v>6?"more than 6 statute miles":`${vStr(v)} statute mile${v>1?"s":""}`;
const visIn=(R,a,b)=>{const L=VIS.filter(x=>x[0]>=a&&x[0]<=b);return L[Math.floor(R()*L.length)][0]};
// ---- wind ----
function wTok(w){if(w.calm)return "00000KT";return (w.vrb?"VRB":p3(w.d))+p2(w.s)+(w.g?"G"+w.g:"")+"KT"}
const vary=w=>w.v?`, direction varying between ${p3(w.v[0])}° and ${p3(w.v[1])}°`:"";
// long = decode table (definitions allowed); answer options use the short form
function wTxt(w,long){if(w.calm)return long?"Calm (3 kt or less)":"Calm";if(w.vrb)return `Variable in direction at ${w.s} kt`;
 return `From ${p3(w.d)}° true at ${w.s} kt${w.g?`, gusts to ${w.g} kt`:""}${vary(w)}`}
const TRUEMAG="**True or magnetic?** Read it = true (METAR, TAF, winds aloft). Hear it = magnetic (tower, ATIS).\n**Why:** Runway numbers are magnetic, so spoken airport winds are magnetic to compare directly with the runway. Written weather products cover wide areas, so they use true north.";
// ---- weather groups ----
const PH={RA:"rain",DZ:"drizzle",SN:"snow",GR:"hail",GS:"small hail/snow pellets",PL:"ice pellets",SG:"snow grains",IC:"ice crystals",UP:"unknown precipitation"};
const OB={BR:"mist",FG:"fog",HZ:"haze",FU:"smoke",DU:"widespread dust",SA:"sand",PY:"spray",VA:"volcanic ash"};
const OTH={SQ:"squall",SS:"sandstorm",DS:"duststorm",PO:"dust/sand whirls",FC:"funnel cloud"};
// one-line definitions, used in explanations and the decode table (never in answer options)
const DEF={BR:"BR = mist, used when visibility is 5/8 to 6 SM",FG:"FG = fog, used when visibility is less than 5/8 SM",
 VC:"VC = in the vicinity: 5 to 10 SM from the airport, not at it",FZFG:"FZFG = freezing fog: fog when the temperature is below 0 °C",
 MI:"MI = shallow",BC:"BC = patches",PR:"PR = partial (covering part of the airport)",DR:"DR = low drifting (raised less than 6 ft)",BL:"BL = blowing (raised 6 ft or more)",
 UP:"UP = unknown precipitation, reported only by automated stations that can't identify the type",GR:"GR = hail, 1/4 inch or larger",GS:"GS = small hail or snow pellets",
 SQ:"SQ = squall: a sudden wind increase of at least 16 kt, reaching 22 kt or more, lasting at least 1 minute",FC:"FC = funnel cloud; +FC = tornado or waterspout",
 FZ:"FZ = freezing: liquid precipitation that freezes on contact",TS:"TS = thunderstorm",SH:"SH = showers",HZ:"HZ = haze",FU:"FU = smoke",
 RA:"RA = rain",DZ:"DZ = drizzle",SN:"SN = snow",PL:"PL = ice pellets",SG:"SG = snow grains"};
function wxCodes(t){let s=t.replace(/^[-+]/,"");const out=[];if(s.startsWith("VC")){out.push("VC");s=s.slice(2)}
 while(/^(TS|SH|FZ|BL|DR|MI|BC|PR)/.test(s)){out.push(s.slice(0,2));s=s.slice(2)}while(s.length>=2){out.push(s.slice(0,2));s=s.slice(2)}return out}
function wxDef(t){if(t==="NSW")return "NSW = no significant weather: the forecast weather (rain, snow and so on) ends. Wind, visibility and clouds not listed carry over";
 const c=wxCodes(t),L=[];if(t.startsWith("-"))L.push("− = light");if(t.startsWith("+"))L.push(t.endsWith("FC")?"+FC = tornado or waterspout":"+ = heavy");
 if(c.includes("FZ")&&c.includes("FG"))L.push(DEF.FZFG);else for(const k of c)if(DEF[k]&&!(k==="FC"&&t.startsWith("+")))L.push(DEF[k]);
 return [...new Set(L)].join("; ")}
function wxTxt(t,long){if(t==="NSW")return long?"No significant weather (the forecast weather ends)":"No significant weather";
 if(t==="+FC")return "Tornado or waterspout";
 let s=t,int="",vc=false;if(s[0]==="-"){int="light";s=s.slice(1)}else if(s[0]==="+"){int="heavy";s=s.slice(1)}if(s.startsWith("VC")){vc=true;s=s.slice(2)}
 let ds=[];while(/^(TS|SH|FZ|BL|DR|MI|BC|PR)/.test(s)){ds.push(s.slice(0,2));s=s.slice(2)}
 const ps=[];while(s.length>=2){ps.push(s.slice(0,2));s=s.slice(2)}
 const pr=ps.filter(x=>PH[x]).map(x=>PH[x]),ob=ps.filter(x=>OB[x]).map(x=>OB[x]),ot=ps.filter(x=>OTH[x]).map(x=>OTH[x]);
 if(pr.length&&!int&&!vc&&!(ps.length===1&&ps[0]==="UP"))int="moderate";
 const prs=pr.length?`${int?int+" ":""}${pr.join(" and ")}`:"";
 let out;
 if(ot.length)out=ot.join(" and ");
 else if(ds.includes("TS"))out="thunderstorm"+(prs?" with "+prs:"");
 else if(ds.includes("SH"))out=(prs||"showers")+(prs?" showers":"");
 else if(ds.includes("FZ"))out=prs?prs.replace(/(rain|drizzle)/,"freezing $1"):"freezing fog";
 else if(ds.includes("BL"))out="blowing "+(prs||ob.join(" and "));
 else if(ds.includes("DR"))out="low drifting "+(prs||ob.join(" and "));
 else if(ds.includes("MI"))out="shallow "+ob.join(" and ");
 else if(ds.includes("BC"))out="patches of "+ob.join(" and ");
 else if(ds.includes("PR"))out="partial "+ob.join(" and ");
 else out=prs||ob.join(" and ");
 if(vc)out=out+(long?" in the vicinity (5–10 SM from the airport, not at it)":" in the vicinity");
 if(long&&ps.includes("BR"))out+=" (visibility 5/8–6 SM)";if(long&&ps.includes("FG")&&!ds.length)out+=" (visibility less than 5/8 SM)";
 return out.charAt(0).toUpperCase()+out.slice(1)}
// ---- sky ----
const AMT={FEW:"few (1/8–2/8)",SCT:"scattered (3/8–4/8)",BKN:"broken (5/8–7/8)",OVC:"overcast (8/8)"};
const sTok=l=>l.a==="VV"?"VV"+p3(l.h):l.a+p3(l.h)+(l.t||"");
const ft=h=>(h*100).toLocaleString("en-US")+" ft";
function sTxt(l){if(l.a==="VV")return `Sky obscured, vertical visibility ${ft(l.h)} (indefinite ceiling ${ft(l.h)})`;
 return `${AMT[l.a].replace(/^./,c=>c.toUpperCase())} at ${ft(l.h)} AGL${l.t==="CB"?", cumulonimbus":l.t==="TCU"?", towering cumulus":""}`}
const ceilOf=sky=>{const l=(sky||[]).find(x=>x.a==="BKN"||x.a==="OVC"||x.a==="VV");return l?l.h:null};
function ceilTxt(sky){const l=(sky||[]).find(x=>x.a==="BKN"||x.a==="OVC"||x.a==="VV");
 if(!l)return "No ceiling (no broken, overcast or obscured layer)";
 return l.a==="VV"?`${ft(l.h)} AGL (VV${p3(l.h)}, indefinite ceiling)`:`${ft(l.h)} AGL (${sTok(l)})`}
function cat(c,v){c=c==null?1e9:c*100;
 if(c<500||v<1)return "LIFR";if(c<1000||v<3)return "IFR";if(c<=3000||v<=5)return "MVFR";return "VFR"}
const CATW={VFR:"VFR: ceiling greater than 3,000 ft and visibility greater than 5 SM",MVFR:"MVFR: ceiling 1,000–3,000 ft and/or visibility 3–5 SM",IFR:"IFR: ceiling 500 to below 1,000 ft and/or visibility 1 to below 3 SM",LIFR:"LIFR: ceiling below 500 ft and/or visibility below 1 SM"};
function catWhy(c,v,taf){const k=cat(c,v);return `${k}. Ceiling ${c==null?"none":ft(c)}, visibility ${taf&&v>6?"more than 6 SM":vStr(v)+" SM"}. ${CATW[k]}. The worse of the two decides.`}
// ---- temperature ----
const tTok=t=>(t<0?"M":"")+p2(Math.abs(t));
const tTxt=t=>(t<0?"−":"")+Math.abs(t)+" °C";
const tdTxt=(t,d,u="°C")=>`Temperature ${(t<0?"−":"")+Math.abs(t)} ${u}, dew point ${(d<0?"−":"")+Math.abs(d)} ${u}`;
function tdQ(T,t,dw){const a=tdTxt(t,dw),W=[];
 if(t!==dw)W.push(tdTxt(dw,t));
 if(t!==0)W.push(tdTxt(-t,dw));if(dw!==0)W.push(tdTxt(t,-dw));if(t!==0&&dw!==0)W.push(tdTxt(-t,-dw));
 W.push(tdTxt(t,dw,"°F"));
 const sp=t-dw,last=sp===0?"Here the spread is 0, so the air is saturated.":sp<=3?`Here the spread is ${sp} °C, so fog or low cloud is possible.`:`Here the spread is ${sp} °C, so the air is not close to saturation.`;
 return mcq(T,`Temperature and dew point: ${tTok(t)}/${tTok(dw)}?`,a,[W[0],...T.shuf(W.slice(1))],`Format is temperature/dew point in whole °C. M means minus. A small spread (about 3 °C or less) means fog or low cloud is possible. ${last}`,MT)}
// ---- multiple choice helper ----
function mcq(T,q,a,wrong,why,cite){const w=[...new Set(wrong.filter(x=>x&&x!==a))].slice(0,3);if(w.length<3)return null;
 const opts=T.shuf([a,...w]);return{q,opts,ans:opts.indexOf(a),why,cite}}
function genMetar(seed){const R=rng(seed*2+1),T=tools(R),{ri,pick,ch}=T;
 const sc=pick(["vfr","vfr","mvfr","mvfr","ifr","lifr","ts","snow","wind"]),st=pick(sc==="snow"?COLD:STNS),day=ri(1,28);
 const auto=sc==="ts"?ch(.25):ch(.45),speci=(sc==="ts"&&ch(.5))||ch(.07),cor=!auto&&!speci&&ch(.06);
 const hh=ri(0,23),mm=speci?ri(5,48):pick([51,52,53,54,55,56]);
 const ao2=auto||ch(.55),manual=!ao2;
 const X=[];const addX=x=>x&&X.push(x); // questions about the less common groups (always asked)
 // wind
 let w;const cr=R();
 if(sc!=="wind"&&sc!=="ts"&&cr<.1)w={calm:true,s:0};
 else if(sc!=="wind"&&sc!=="ts"&&cr<.2)w={vrb:true,s:ri(2,5)};
 else{w={d:ri(1,36)*10,s:sc==="wind"?ri(18,30):sc==="ts"?ri(10,22):ri(4,14)};
  if(w.s>=10&&(sc==="wind"||sc==="ts"||ch(.3)))w.g=w.s+ri(9,18);
  if(w.s>6&&ch(.3)){const sp=ri(6,10)*10,lo=w.d-ri(2,sp/10-2)*10;const n=x=>((x-10+720)%360)+10;w.v=[n(lo),n(lo+sp)]}}
 let vis=10,visM=false,wx=[],sky=[],t,dw,rmkB=null;const hiCap=auto?120:250;
 const hi=()=>ri(35,auto?120:250);
 const layersAbove=(base,n)=>{const out=[];let h=base;for(let i=0;i<n;i++){h+=ri(8,40);if(h>hiCap)break;out.push(h)}return out};
 const cold=COLD.includes(st);
 if(sc==="vfr"){vis=ch(.8)?10:ri(7,9);const k=R();
  if(k<.3)sky=[];else if(k<.6)sky=[{a:pick(["FEW","SCT"]),h:hi()}];else{const b=ri(40,90);sky=[{a:"SCT",h:b-ri(5,15)},{a:"BKN",h:b}].filter(l=>l.h>=35)}
  t=ri(8,32);dw=t-ri(5,20);
  if(manual&&ch(.12)){wx=[pick(["BCFG","MIFG"])];t=ri(4,14);dw=t-ri(0,1);if(sky.length&&sky[0].h<50)sky=[]}
  else if(manual&&sky.length&&sky[0].a!=="FEW"&&ch(.2)){sky[0].t="TCU"}}
 else if(sc==="mvfr"){if(ch(.5)){vis=visIn(R,3,5);const hz=ch(.5);t=ri(5,28);dw=hz?t-ri(8,16):t-ri(1,3);wx=[hz?"HZ":"BR"];sky=ch(.5)?[]:[{a:"SCT",h:ri(40,90)}];
   if(ch(.2))wx.unshift("VCSH")}
  else{const c=ri(10,30);vis=ch(.5)?10:visIn(R,6,9);sky=[{a:pick(["BKN","OVC"]),h:c}];if(ch(.6)&&c<25)sky=[{a:"SCT",h:c-ri(2,5)},sky[0]].filter(l=>l.h>=5);
   t=ri(2,24);dw=t-ri(2,8);if(vis<=6)wx=["BR"]}}
 else if(sc==="ifr"){vis=visIn(R,1,2.5);t=ri(2,20);dw=t-ri(0,2);
  let p=manual?pick(["-RA","RA","-DZ"]):pick(["-RA","RA"]);
  if(cold&&ch(.3)){t=ri(-4,0);dw=t-ri(0,2);p=manual?pick(["-FZDZ","-FZRA"]):"-FZRA"}
  else if(auto&&ch(.12))p="UP";
  wx=[p,"BR"];
  const c=ri(5,9);sky=[{a:pick(["BKN","OVC"]),h:c}];if(sky[0].a==="BKN")sky.push({a:"OVC",h:c+ri(5,15)});if(ch(.4))sky.unshift({a:"FEW",h:ri(2,4)});
  if(ch(.5)&&p!=="UP")rmkB=p.replace(/^[-+]/,"")+"B"+p2(ri(2,mm-3))}
 else if(sc==="lifr"){vis=pick([.25,.5]);t=ri(1,15);dw=t-ri(0,1);wx=["FG"];
  if(cold&&ch(.3)){t=ri(-6,-1);dw=t-ri(0,1);wx=["FZFG"]}
  if(auto&&vis===.25&&ch(.35))visM=true;
  sky=ch(.5)?[{a:"VV",h:ri(1,4)}]:[{a:"OVC",h:ri(2,4)}]}
 else if(sc==="ts"){t=ri(16,32);dw=t-ri(2,8);
  if(!auto&&ch(.25)){wx=["VCTS"];vis=10;sky=[{a:"SCT",h:ri(40,60),t:"CB"}]}
  else{const i=pick(["-","","+"]);wx=[i+"TSRA"+(!auto&&i!=="-"&&ch(.2)?"GR":"")];vis=i==="+"?visIn(R,.5,1.5):i==="-"?visIn(R,3,7):visIn(R,1.5,4);if(vis<=6&&vis>=.75&&i!=="-"&&ch(.5))wx.push("BR");
   if(!auto&&ch(.08))wx.push("FC");
   const c=ri(25,50);sky=[{a:"SCT",h:c-ri(8,15)},{a:"BKN",h:c,t:auto?"":"CB"},{a:"OVC",h:c+ri(20,50)}].filter(l=>l.h>=8&&l.h<=hiCap);
   rmkB="TSRAB"+p2(ri(2,mm-3))}}
 else if(sc==="snow"){t=ri(-12,-1);dw=t-ri(1,4);const i=pick(["-","","+"]);
  vis=i==="+"?.25:i===""?.5:visIn(R,.75,3);wx=[i+"SN"];if(vis<=6&&vis>=.75&&ch(.4))wx.push("BR");else if(i!=="-"&&w.s>=12&&ch(.5))wx.push("BLSN");
  sky=i==="+"&&ch(.6)?[{a:"VV",h:ri(3,8)}]:[{a:pick(["BKN","OVC"]),h:i==="-"?ri(10,25):ri(5,12)}];if(sky[0].a==="BKN")sky.push({a:"OVC",h:sky[0].h+ri(10,30)});
  if(ch(.5))rmkB=(manual&&mm>15&&ch(.4))?"RAESNB":"SNB"+p2(ri(2,mm-3))}
 else{ // wind
  vis=10;t=ri(10,30);dw=t-ri(10,25);sky=ch(.5)?[]:[{a:pick(["FEW","SCT"]),h:ri(60,120)}];
  if(manual&&w.s>=22&&ch(.3))wx=["SQ"]}
 if(dw>t)dw=t;if(t===0&&dw===0)dw=-1;
 if(sky.length===1&&sky[0].a!=="VV"&&sky[0].a!=="OVC"&&ch(.4)){const up=layersAbove(sky[0].h,1);if(up.length)sky.push({a:pick(["SCT","BKN"]),h:up[0]})}
 // RVR when visibility 1 SM or less
 let rvr=null;if(vis<=1&&ch(.65)){const rw=w.d?Math.round(w.d/10)||36:ri(1,36),side=ch(.5)?pick(["L","R"]):"";
  const base={.25:[10,16],.5:[18,30],.75:[28,40],1:[40,55]}[vis];const lo=ri(...base)*100;
  rvr={rwy:p2(rw)+side,lo,hi:ch(.3)?lo+ri(4,10)*100:null};if(rvr.hi>6000)rvr.hi=null;
  if(vis===.25&&ch(.3)){rvr.lo=600;rvr.m=true;rvr.hi=null}else if(vis===1&&ch(.3)){rvr.hi=6000;rvr.p=true}}
 const alt=sc==="ts"?ri(2955,2998):ri(2950,3040);
 // ---- remarks ----
 const rmk=[];if(ao2)rmk.push({k:"AO2",tx:auto?"Automated station with a precipitation discriminator (can tell rain from snow)":"Automated station type AO2 (has a precipitation discriminator). No AUTO in the body, so an observer augmented or backed up this report"});
 if(w.g&&w.g>25&&ch(.7)){const pk=w.g+ri(0,6),pm=p2(ri(0,mm-1));rmk.push({k:`PK WND ${p3(w.d)}${pk}/${pm}`,tx:`Peak wind ${p3(w.d)}° at ${pk} kt occurred at ${pm} minutes past the hour (shown when the peak wind exceeds 25 kt)`})}
 const rare=[]; // [weight-free list of candidate rare remarks]
 const ceilH=ceilOf(sky);
 if(!w.calm&&!w.vrb&&(sc==="wind"||sc==="ts"||sc==="mvfr")&&ch(.18)){const m=p2(ri(5,mm-2));
  rare.push({k:`WSHFT ${m} FROPA`,tx:`Wind shift began at ${m} minutes past the hour, caused by a frontal passage`,
   q:[`WSHFT ${m} FROPA in the remarks means?`,`Wind shift began at ${m} minutes past the hour, caused by a frontal passage`,[`Wind shear at ${(+m*100).toLocaleString("en-US")} ft from a frontal passage`,`A wind shift is forecast in ${+m} minutes as a front approaches`,`The wind shifted ${+m}° after a frontal passage`],"WSHFT = wind shift, followed by the time it began (minutes past the hour, or hour and minutes). FROPA = frontal passage. A wind shift is a change of 45° or more in less than 15 minutes with sustained winds of 10 kt or more.",RMKC]})}
 if(ch(.1)){const up=sc==="vfr"||sc==="wind"?ch(.5):ch(.3);const k=up?"PRESRR":"PRESFR";
  rare.push({k,tx:up?"Pressure rising rapidly":"Pressure falling rapidly",q:[`${k} in the remarks means?`,up?"Pressure rising rapidly":"Pressure falling rapidly",[up?"Pressure falling rapidly":"Pressure rising rapidly","Precipitation rate rising","Pressure reading restored after an outage"],"PRESRR = pressure rising rapidly; PRESFR = pressure falling rapidly (a change of 0.06 inHg or more per hour, totaling 0.02 inHg or more at the time of the report).",RMKC]})}
 if(!auto&&vis>=.75&&vis<=2.5&&ch(.3)){const L=VIS.map(x=>x[0]);const i=L.indexOf(vis);const lo=L[Math.max(0,i-ri(1,2))],hv=L[Math.min(L.indexOf(3)-1,i+ri(1,2))];
  if(hv-lo>=.5&&lo<vis&&hv>vis)rare.push({k:`VIS ${vStr(lo)}V${vStr(hv)}`,tx:`Visibility variable between ${vStr(lo)} and ${vStr(hv)} SM`,q:[`VIS ${vStr(lo)}V${vStr(hv)} in the remarks means?`,`Visibility variable between ${vStr(lo)} and ${vStr(hv)} statute miles`,[`Runway visual range from ${vStr(lo)} to ${vStr(hv)} thousand ft`,`Visibility ${vStr(lo)} SM toward the ${vStr(hv)} o'clock position`,`Visibility forecast to improve from ${vStr(lo)} to ${vStr(hv)} SM`],"VIS with a V = variable visibility. It is reported when the visibility rises and falls rapidly by 1/2 SM or more and the average prevailing visibility is less than 3 SM.",MT]})}
 if(ceilH!=null&&ceilH>=4&&ceilH<30&&sky.find(l=>l.h===ceilH).a!=="VV"&&ch(.18)){const lo=ceilH-ri(1,Math.min(3,ceilH-2)),h2=ceilH+ri(2,6);
  rare.push({k:`CIG ${p3(lo)}V${p3(h2)}`,tx:`Ceiling variable between ${ft(lo)} and ${ft(h2)}`,q:[`CIG ${p3(lo)}V${p3(h2)} in the remarks means?`,`Ceiling variable between ${ft(lo)} and ${ft(h2)} AGL`,[`Ceiling ${ft(lo)} at a second sensor; ${ft(h2)} at the main site`,`Clouds between ${ft(lo)} and ${ft(h2)} MSL`,`Ceiling forecast to rise from ${ft(lo)} to ${ft(h2)}`],"CIG with a V = variable ceiling: lowest and highest heights in hundreds of feet AGL. It is reported when the ceiling is below 3,000 ft and variable.",MT]})}
 if(auto&&(sc==="vfr"||sc==="mvfr"||sc==="wind")&&ch(.15)){const d=pick(DIRS),all=ch(.2);const tok=all?"LTG DSNT ALQDS":`LTG DSNT ${d}`;const where=all?"in all quadrants":`to the ${DIRW[d]}`;
  rare.push({k:tok,tx:`Lightning detected more than 10 but less than 30 NM ${where} (automated lightning detection)`,q:[`${tok} in the remarks means?`,`Lightning more than 10 but less than 30 NM ${where}`,[`Lightning within 5 NM ${where}`,`A thunderstorm 5 to 10 SM ${where}`,`The lightning sensor is out of service ${all?"":"for the "+DIRW[d]+" sector"}`.trim()],"Automated lightning detection: within 5 NM = TS in the body; 5–10 NM = VCTS in the body; beyond 10 but less than 30 NM = LTG DSNT and the direction in remarks. ALQDS = all quadrants. (Automated lightning distances are in nautical miles.)",MT]})}
 if(!auto&&(sc==="ts"||sc==="vfr")&&!wx.includes("VCTS")&&ch(.25)){const d=pick(DIRS),m=pick(DIRS.filter(x=>x!==d));
  const isCB=sc==="ts";const tok=isCB?`CB ${d} MOV ${m}`:(sky.some(l=>l.t==="TCU")?`TCU ${d}`:`VIRGA ${d}`);
  const tx=isCB?`Cumulonimbus ${DIRW[d]} of the station, moving toward the ${DIRW[m]}`:tok.startsWith("TCU")?`Towering cumulus ${DIRW[d]} of the station`:`Virga (precipitation falling but evaporating before it reaches the ground) ${DIRW[d]} of the station`;
  rare.push({k:tok,tx,q:isCB?[`${tok} in the remarks means?`,`Cumulonimbus ${DIRW[d]} of the station, moving toward the ${DIRW[m]}`,[`Cumulonimbus ${DIRW[m]} of the station, moving toward the ${DIRW[d]}`,`Ceiling broken ${DIRW[d]}, improving to the ${DIRW[m]}`,`Cloud bases ${DIRW[d]}, measured by a second sensor ${DIRW[m]}`],"Significant clouds go in remarks with their direction from the station and MOV = the direction they are moving toward. CB = cumulonimbus. Beyond 10 SM, DSNT is added.",MT]
   :tok.startsWith("TCU")?[`${tok} in the remarks means?`,`Towering cumulus ${DIRW[d]} of the station`,[`Thunderstorm ${DIRW[d]} of the station`,`Turbulence ${DIRW[d]} of the station`,`Towering cumulus moving toward the ${DIRW[d]}`],"TCU = towering cumulus, with its location or direction from the station (OHD = overhead).",MT]
   :[`${tok} in the remarks means?`,`Precipitation falling from clouds ${DIRW[d]} of the station but not reaching the ground`,[`Heavy rain ${DIRW[d]} of the station`,`Visibility reduced ${DIRW[d]} of the station`,`A virtual (estimated) ceiling ${DIRW[d]}`],"VIRGA = precipitation that evaporates before reaching the ground, with its direction from the station.",RMKC]})}
 if(!auto&&sc==="wind"&&MTN.includes(st)&&ch(.35)){const d=pick(["W","SW","NW"]),d2=pick(DIRS.filter(x=>x!==d));
  rare.push({k:`ACSL ${d}-${d2}`,tx:`Standing lenticular altocumulus ${DIRW[d]} through ${DIRW[d2]}`,q:[`ACSL ${d}-${d2} in the remarks means?`,`Standing lenticular altocumulus clouds from ${DIRW[d]} through ${DIRW[d2]}`,[`Altocumulus castellanus ${DIRW[d]} through ${DIRW[d2]}`,`Altimeter setting low from ${DIRW[d]} through ${DIRW[d2]}`,`A squall line from ${DIRW[d]} through ${DIRW[d2]}`],"ACSL = altocumulus standing lenticular. These lens-shaped clouds form in mountain waves, a sign of strong winds and possible severe turbulence downwind of mountains. (ACC = altocumulus castellanus.)",MT]})}
 if(!auto&&sc==="snow"&&wx[0]==="+SN"&&ch(.5)){const inc=ri(1,3),tot=ri(4,18);
  rare.push({k:`SNINCR ${inc}/${tot}`,tx:`Snow increasing rapidly: depth up ${inc} inch${inc>1?"es":""} in the past hour, ${tot} inches on the ground`,q:[`SNINCR ${inc}/${tot} in the remarks means?`,`Snow depth increased ${inc} inch${inc>1?"es":""} in the past hour; ${tot} inches now on the ground`,[`Snow forecast to increase ${inc} to ${tot} inches`,`Snowfall rate ${inc}/${tot} inch per hour`,`Snow increased visibility from ${inc}/${tot} SM`],"SNINCR = snow increasing rapidly: the increase in snow depth in the past hour / total depth on the ground, in inches. It is reported when snow depth rises 1 inch or more in an hour.",RMKC]})}
 if(!auto&&vis<4&&ch(.15)){const tv=VIS.map(x=>x[0]).filter(x=>x>vis&&x<=Math.max(vis+2,1));if(tv.length){const v2=pick(tv);
  rare.push({k:`TWR VIS ${vStr(v2)}`,tx:`Visibility from the control tower is ${vStr(v2)} SM (higher than the surface visibility in the body)`,q:[`TWR VIS ${vStr(v2)} in the remarks means?`,`Tower visibility ${vStr(v2)} SM; the lower surface visibility is in the body`,[`Tower visibility ${vStr(v2)} SM replaces the visibility in the body`,`The tower is closed; visibility estimated ${vStr(v2)} SM`,`Visibility ${vStr(v2)} SM toward the tower`],"If either tower or surface visibility is below 4 SM, the lower one goes in the body and the higher one in remarks (TWR VIS or SFC VIS).",MT]})}}
 if(ao2&&wx.some(x=>/RA|DZ|SN/.test(x))&&!wx.includes("VCSH")&&ch(.3)){const a=ri(1,sc==="ts"?60:20);
  rare.push({k:`P${p4(a)}`,tx:`${(a/100).toFixed(2)} inch of precipitation in the past hour`,q:[`P${p4(a)} in the remarks means?`,`${(a/100).toFixed(2)} inch of precipitation in the past hour`,[`${(a/10).toFixed(1)} inches of precipitation in the past hour`,`Peak wind ${a} kt`,`Pressure ${1000+a} hPa`],"Pnnnn = hourly precipitation amount in hundredths of an inch. P0009 = 0.09 inch.",RMKC]})}
 const is6=[23,5,11,17].includes(hh)&&mm>=51;
 if(is6&&ch(.5)){const mx=t*10+ri(5,40),mn=t*10-ri(5,60);const g6=(p,x)=>`${p}${x<0?1:0}${p3(Math.abs(x))}`,f=x=>(x/10).toFixed(1);
  rare.push({k:`${g6(1,mx)} ${g6(2,mn)}`,tx:`6-hour maximum temperature ${f(mx)} °C; 6-hour minimum ${f(mn)} °C`,q:[`${g6(1,mx)} ${g6(2,mn)} in the remarks means?`,`6-hour maximum temperature ${f(mx)} °C, 6-hour minimum ${f(mn)} °C`,[`24-hour maximum ${f(mx)} °C, minimum ${f(mn)} °C`,`6-hour precipitation ${(Math.abs(mx)/100).toFixed(2)} inch`,`Temperature ${f(mx)} °C, dew point ${f(mn)} °C now`],"In 6-hourly reports (0000, 0600, 1200, 1800 UTC): 1snTTT = 6-hour maximum, 2snTTT = 6-hour minimum, in tenths of °C. sn = 0 for positive, 1 for negative.",RMKC]})}
 if(auto){const outs=[["TSNO","Thunderstorm (lightning) information is not available",["No thunderstorms were observed","The thunderstorm has ended","Thunderstorms are not forecast"]],
   ["PNO","The precipitation amount gauge is not working",["No precipitation is occurring","Precipitation not forecast","No pilot reports available"]],
   ["PWINO","The precipitation type identifier is not working",["No present weather","Pilot weather report not available","Present weather is in remarks"]],
   ...(cold?[["FZRANO","The freezing rain sensor is not working",["No freezing rain is occurring","Freezing rain forecast but not observed","Freezing rain has ended"]]]:[]),
   ...(vis<=1&&!rvr?[["RVRNO","Runway visual range should be reported but is missing",["Runway visual range is above 6,000 ft","No runway has RVR equipment","RVR is not required at this visibility"]]]:[])];
  const hasP=rare.some(r=>/^P\d/.test(r.k)),pcp=wx.some(x=>/RA|DZ|SN|UP/.test(x));
  const ok=outs.filter(o=>!(o[0]==="TSNO"&&wx.some(x=>x.includes("TS")))&&!(o[0]==="PNO"&&hasP)&&!(o[0]==="PWINO"&&pcp)&&!(o[0]==="FZRANO"&&wx.some(x=>x.includes("FZRA"))));
  if(ok.length&&ch(.3)){const o=pick(ok);rare.push({k:o[0],tx:o[1],q:[`${o[0]} in the remarks means?`,o[1],o[2],"Sensor status remarks: TSNO lightning info not available, PNO precipitation gauge not available, PWINO precipitation identifier not available, FZRANO freezing rain sensor not available, RVRNO RVR missing, VISNO visibility at a second location not available.",RMKC]})}
  if(ch(.15))rare.push({k:"$",tx:"Maintenance is needed on the station",q:["What does the $ at the end of the report mean?","The automated station needs maintenance",["Fees apply for the weather service","A corrected report","The report is estimated"],"$ = maintenance check indicator: the automated system has detected that it needs maintenance. The data may still be good, but use caution.",RMKC]})}
 // add up to 2 rare remarks
 const chosen=T.shuf(rare).slice(0,2);
 if(rmkB){const m=rmkB.match(/^([A-Z]+)B(\d\d)$/);
  if(rmkB==="RAESNB"){const m2=p2(ri(5,mm-5));rmkB=`RAE${m2}SNB${m2}`;rmk.push({k:rmkB,tx:`Rain ended and snow began at ${m2} minutes past the hour`,q:[`${rmkB} in the remarks means?`,`Rain ended and snow began at ${m2} minutes past the hour`,[`Rain and snow both began at ${m2} minutes past`,`Rain ended ${m2} minutes ago; snow expected`,`Rain and snow mixed, ${m2}% snow`],"B = began, E = ended, each followed by the minutes past the hour (or hour and minutes).",MT]})}
  else{const what={RA:"Rain",DZ:"Drizzle",SN:"Snow",TSRA:"Thunderstorm and rain",FZDZ:"Freezing drizzle",FZRA:"Freezing rain"}[m[1]];rmk.push({k:rmkB,tx:`${what} began at ${m[2]} minutes past the hour`})}}
 const hpa=Math.round(alt/100*33.8639*10);
 const slpNo=auto&&ch(.05);
 if(slpNo)rmk.push({k:"SLPNO",tx:"Sea-level pressure is not available",q:["SLPNO in the remarks means?","Sea-level pressure is not available",["Sea-level pressure is normal","No altimeter setting available","Sea-level pressure not corrected for temperature"],"SLPNO = sea-level pressure not available. The altimeter setting in the body (A....) is still the one to use.",RMKC]});
 else rmk.push({k:"SLP"+p3(hpa%1000),tx:`Sea-level pressure ${(hpa/10).toFixed(1)} hPa (add 10 in front if the 3 digits are below 500, 9 if 500 or above; last digit is tenths)`});
 const tenth=(x)=>{let r=ri(-4,4);if(x===0)r=Math.abs(r);if(x<0&&r>0)r=-r;if(x>0&&r<0&&x*10+r<5)r=0;return x*10+r};
 let tt=tenth(t),dd=tenth(dw);if(dd>tt)dd=tt;
 const tg=x=>(x<0?"1":"0")+p3(Math.abs(x));rmk.push({k:`T${tg(tt)}${tg(dd)}`,tx:`Temperature ${(tt/10).toFixed(1)} °C, dew point ${(dd/10).toFixed(1)} °C (to tenths; a 1 after the T or in the middle means below zero)`});
 for(const r of chosen)rmk.push(r);
 // remark order (FMH-1 / FAA-H-8083-28): AO2, PK WND, WSHFT, TWR VIS, VIS, LTG, begin/end, clouds, CIG, PRES, SLP, SNINCR, P, T, 1/2, sensor status, $
 const RO=k=>k==="AO2"?1:k.startsWith("PK")?2:k.startsWith("WSHFT")?3:k.startsWith("TWR")?4:k.startsWith("VIS")?5:k.startsWith("LTG")?6:/^[A-Z]+[BE]\d\d/.test(k)?7:/^(CB|TCU|VIRGA)/.test(k)?8:k.startsWith("CIG")?9:k.startsWith("ACSL")?10:k.startsWith("PRES")?11:k.startsWith("SLP")?12:k.startsWith("SNINCR")?13:/^P\d/.test(k)?14:/^T[01]/.test(k)?15:/^1[01]\d{3} /.test(k)?16:/NO$/.test(k)?17:18;
 rmk.sort((x,y)=>RO(x.k)-RO(y.k));
 // ---- assemble ----
 const parts=[],dec=[];const P=(tok,tx)=>{parts.push(tok);dec.push([tok,tx])};
 P(speci?"SPECI":"METAR",speci?"Special (unscheduled) weather report":"Routine hourly weather report");
 P(st,"Station's ICAO identifier (K + the 3-letter FAA identifier in the lower 48)");
 P(`${p2(day)}${p2(hh)}${p2(mm)}Z`,`Observed on the ${ORD(day)} at ${p2(hh)}${p2(mm)}Z (UTC)`);
 if(auto)P("AUTO","Fully automated report, no human intervention");
 if(cor)P("COR","Corrected report: it replaces an earlier report with an error");
 P(wTok(w),wTxt(w,true).replace(vary(w),""));
 if(w.v)P(`${p3(w.v[0])}V${p3(w.v[1])}`,`Wind direction varying between ${p3(w.v[0])}° and ${p3(w.v[1])}° (shown when it varies 60° or more and speed is over 6 kt)`);
 P(visM?"M1/4SM":vTok(vis),visM?"Prevailing visibility less than 1/4 statute mile (M = less than)":"Prevailing visibility "+vTxt(vis));
 const rvrTok=rvr?`R${rvr.rwy}/${rvr.m?"M":""}${p4(rvr.lo)}${rvr.hi?"V"+(rvr.p?"P":"")+p4(rvr.hi):""}FT`:null;
 if(rvr)P(rvrTok,`Runway ${rvr.rwy} visual range ${rvr.hi?`variable from ${rvr.m?"less than ":""}${rvr.lo.toLocaleString("en-US")} to ${rvr.p?"more than ":""}${rvr.hi.toLocaleString("en-US")}`:(rvr.m?"less than ":"")+rvr.lo.toLocaleString("en-US")} ft`);
 for(const x of wx)P(x,wxTxt(x,true));
 if(!sky.length)P(manual?"SKC":"CLR",manual?"Sky clear (manual station)":"No clouds detected below 12,000 ft (automated stations)");
 for(const l of sky)P(sTok(l),sTxt(l)+(ceilOf(sky)===l.h&&l===sky.find(x=>x.a==="BKN"||x.a==="OVC"||x.a==="VV")?" — this is the ceiling":""));
 P(`${tTok(t)}/${tTok(dw)}`,`Temperature ${tTxt(t)}, dew point ${tTxt(dw)}`);
 P(`A${alt}`,`Altimeter ${(alt/100).toFixed(2)} inHg`);
 P("RMK","Remarks follow");for(const r of rmk)P(r.k,r.tx);
 const c=ceilOf(sky),k=cat(c,vis);
 const rep=parts.join(" ");
 // ---- questions ----
 const Q=[];const add=x=>x&&Q.push(x);
 add(mcq(T,"Flight category?",k,["VFR","MVFR","IFR","LIFR"],catWhy(c,vis),CAT));
 add(mcq(T,"What is the ceiling?",ceilTxt(sky),[ceilTxt([]),...sky.map(l=>`${ft(l.h)} AGL (${sTok(l)})`),...sky.map(l=>`${ft(l.h)} MSL (${sTok(l)})`),"12,000 ft AGL (clear below 12,000)","Unlimited (above 10,000 ft)","3,000 ft AGL (VFR minimum)"],"Ceiling = the lowest broken or overcast layer, or the vertical visibility into an obscuration. Few and scattered layers are not ceilings. Heights are in hundreds of feet AGL.",MT));
 const vtok=w.v?`${p3(w.v[0])}V${p3(w.v[1])}`:"";
 const wq=w.calm?["Calm",["Variable at less than 5 kt","From 000° (north) at 0–9 kt","Wind sensor inoperative"]]
  :w.vrb?[wTxt(w),[`From ${p3(w.s*10)}° true at ${w.s} kt`,"Calm",`Variable between 0° and ${w.s*10}°, calm gusts`]]
  :[wTxt(w),[wTxt(w).replace("true","magnetic"),
     w.v?`From ${p3(w.d)}° true at ${w.s} kt${w.g?`, gusts to ${w.g} kt`:""}, gusts between ${p3(w.v[0])} and ${p3(w.v[1])} kt`:`From ${p3(w.d)}° true at ${w.g||w.s+10} kt${w.g?`, gusts to ${w.s} kt`:""}`,
     `Toward ${p3(w.d)}° true at ${w.s} kt${w.g?`, gusts to ${w.g} kt`:""}${vary(w)}`,
     w.v?`From ${p3(w.d)}° true at ${w.s} kt${w.g?`, gusts to ${w.g} kt`:""}, wind shift from ${p3(w.v[0])}° to ${p3(w.v[1])}° during the hour`:`From ${p3(w.d)}° true at ${w.s} kt, peak wind ${w.s+10} kt in the past hour`]];
 const wWhy="METAR wind: 3-digit direction it blows FROM, true north, then speed in knots; G = gusts; 00000KT = calm; VRB = variable."+
  (w.v?`\n\`${vtok}\` = wind direction is varying between ${p3(w.v[0])}° and ${p3(w.v[1])}° true. It is added when direction varies by 60° or more and speed is above 6 kt. VRB replaces the direction itself; a dddVddd group follows a normal wind group.`:"")+"\n"+TRUEMAG;
 add(mcq(T,`Decode the wind: ${wTok(w)}${w.v?" "+vtok:""}`,wq[0],wq[1],wWhy,MT));
 const vo=VIS.filter(x=>x[0]!==vis&&x[0]<=10).map(x=>x[0]);
 if(visM)add(mcq(T,"Visibility: M1/4SM?","Less than 1/4 statute mile",["1/4 statute mile or more","Minimum 1/4 SM in one sector","1/4 nautical mile"],"M = less than. Automated stations report visibility below 1/4 SM as M1/4SM.",MT));
 else add(mcq(T,`Visibility: ${vTok(vis)}?`,vTxt(vis),[vTxt(vis).replace("statute","nautical"),...T.shuf(vo).slice(0,2).map(v=>vTxt(v)),rvr?"The runway visual range":null],"Prevailing visibility in statute miles (SM) and fractions.",MT));
 if(wx.length){const x=T.pick(wx),pool=["-RA","+RA","RA","-SHRA","+TSRA","TSRA","VCTS","VCSH","BR","FG","HZ","-SN","+SN","SN","FZRA","-FZDZ","-DZ","BLSN","FU","BCFG","MIFG","FZFG","SQ","FC","UP","TSRAGR"].filter(y=>y!==x&&wxTxt(y)!==wxTxt(x));
  const vn=visM?"less than 1/4":vStr(vis);
  add(mcq(T,`What does ${x} mean?`,wxTxt(x),T.shuf(pool).map(y=>wxTxt(y)),`${wxDef(x)}. The reported visibility here is ${vn} SM.\nOrder: intensity or VC, descriptor, precipitation, obscuration. − light, no sign moderate, + heavy.`,MT))}
 add(tdQ(T,t,dw));
 // rare and special groups: always asked
 for(const r of rmk)if(r.q)addX(mcq(T,...r.q));
 if(rvr){const lo=rvr.lo.toLocaleString("en-US"),hi=rvr.hi&&rvr.hi.toLocaleString("en-US");
  const a=rvr.hi?`Runway ${rvr.rwy} visual range varies from ${rvr.m?"less than ":""}${lo} to ${rvr.p?"more than ":""}${hi} ft`:`Runway ${rvr.rwy} visual range ${rvr.m?"less than ":""}${lo} ft`;
  addX(mcq(T,`What does ${rvrTok} mean?`,a,[a.replace("visual range","visibility in statute miles,").replace(" ft",""),rvr.hi?`Runway ${rvr.rwy} visual range ${lo} ft, visibility ${hi} ft`:`Runway ${rvr.rwy} is ${lo} ft long`,`Runway ${rvr.rwy} visual range ${rvr.m?"more than":"less than"} ${lo} ft${rvr.hi?` to ${hi} ft`:""}`,`Runway ${rvr.rwy} closed for ${lo} ft`],"RVR (runway visual range): R + runway / value in feet + FT. V = variable between two values; M = less than the lowest the system can measure; P = more than the highest.",MT))}
 const vv=sky.find(l=>l.a==="VV");if(vv)addX(mcq(T,`What does VV${p3(vv.h)} mean?`,`Sky obscured; vertical visibility ${ft(vv.h)}, an indefinite ceiling`,[`Visibility variable ${ft(vv.h)}`,`Very low visibility of ${vv.h/100} SM`,`Clouds ${ft(vv.h)} with variable coverage`],"VV = vertical visibility into a total obscuration (fog, snow) in hundreds of feet. It counts as the ceiling.",MT));
 const cbl=sky.find(l=>l.t);if(cbl)addX(mcq(T,`What does ${sTok(cbl)} mean?`,`${cbl.a==="SCT"?"Scattered":cbl.a==="BKN"?"Broken":cbl.a==="FEW"?"Few":"Overcast"} ${cbl.t==="CB"?"cumulonimbus":"towering cumulus"} clouds based at ${ft(cbl.h)} AGL`,[`${cbl.t==="CB"?"Ceiling and visibility below basic minimums":"Turbulence reported"} at ${ft(cbl.h)}`,`${cbl.t==="CB"?"Towering cumulus":"Cumulonimbus"} based at ${ft(cbl.h)} AGL`,`Clouds at ${ft(cbl.h)} MSL, tops unknown`],"CB = cumulonimbus (thunderstorm cloud); TCU = towering cumulus. Only a manual observer can report them, after the height of the cloud base.",MT));
 if(!sky.length)addX(mcq(T,manual?"What does SKC mean?":"What does CLR mean?",manual?"Sky clear (reported by a human observer)":"No clouds detected below 12,000 ft (automated station)",manual?["No clouds below 12,000 ft (automated)","Sky condition not reported","Scattered clouds"]:["Sky completely clear to any height","Clear of clouds within 5 SM","Ceiling and visibility OK (CAVOK)"],"CLR is used only by automated stations: no clouds below 12,000 ft (the ceilometer can't see higher). SKC is used by manual stations.",MT));
 if(cor)addX(mcq(T,"What does COR mean?","A corrected report that replaces an earlier one with an error",["A report from a correlated (backup) sensor","Conditions are changing (correction to forecast)","The report is incomplete"],"COR follows the date/time when a report is corrected.",RMKC));
 if(auto||speci)addX(mcq(T,auto?"What does AUTO mean?":"What is a SPECI?",auto?"A fully automated report with no human intervention":"A special (unscheduled) report issued when conditions change significantly",auto?["The report was automatically corrected","Augmented by an observer","Automated sky condition only"]:["A special VFR clearance report","A report from a non-US station","A corrected report"],auto?"AUTO = no human intervention. Absence of AUTO means a manual report or an automated report with human augmentation/backup.":"Report type: METAR = routine; SPECI = special (nonroutine).",MT));
 // one of the routine remarks
 const r=T.pick(rmk.filter(x=>!x.q));
 if(r){if(r.k==="AO2")add(mcq(T,"What does AO2 in the remarks mean?","Automated station with a precipitation discriminator",["Automated station without a precipitation discriminator","Augmented by observer, level 2","Altimeter setting from 2 sensors"],"AO1 = no precipitation discriminator; AO2 = has one (it can tell liquid from frozen precipitation).","AIM 7-1-29; AIM 7-1-10"));
 else if(r.k.startsWith("SLP")){const v=(hpa/10).toFixed(1);add(mcq(T,`${r.k} in the remarks means?`,`Sea-level pressure ${v} hPa`,[`Altimeter ${r.k.slice(3,5)}.${r.k.slice(5)} inHg`,`Sea-level pressure ${(+v-100>900?+v-100:+v+100).toFixed(1)} hPa`,`Station pressure ${r.k.slice(3)} ft`],"SLP: hectopascals and tenths. Put 10 in front of values below 500 and 9 in front of 500 and above. Example in AIM key: SLP045 = 1004.5 hPa.",MT))}
 else if(/^T[01]\d{7}$/.test(r.k)){add(mcq(T,`${r.k} in the remarks means?`,`Temperature ${(tt/10).toFixed(1)} °C, dew point ${(dd/10).toFixed(1)} °C`,[`Temperature ${(-tt/10).toFixed(1)} °C, dew point ${(-dd/10).toFixed(1)} °C`,`Temperature ${(dd/10).toFixed(1)} °C, dew point ${(tt/10).toFixed(1)} °C`,`Thunderstorm began at ${r.k.slice(1,3)} and ended at ${r.k.slice(5,7)}`],"Hourly temperature/dew point to tenths of °C. Leading digit 0 = positive, 1 = negative. Example in AIM key: T01820159 = 18.2 °C / 15.9 °C.",MT))}
 else if(r.k.startsWith("PK")){const m=r.k.match(/PK WND (\d{3})(\d+)\/(\d\d)/);add(mcq(T,`${r.k} means?`,`Peak wind ${m[1]}° at ${m[2]} kt at ${m[3]} minutes past the hour`,[`Peak wind ${m[1]}° at ${m[2]} kt forecast for the next hour`,`Peak gust ${m[2]} kt lasting ${m[3]} minutes`,`Wind shift to ${m[1]}° at ${m[3]} past the hour`],"PK WND is in remarks whenever the peak wind exceeds 25 kt: direction, speed / time it occurred.",MT))}
 else add(mcq(T,`${r.k} in the remarks means?`,r.tx,[`${r.tx.split(" ")[0]} ended at ${r.k.slice(-2)} minutes past the hour`,`${r.tx.split(" ")[0]} bands within ${r.k.slice(-2)} SM`,`Runway braking report ${r.k.slice(-2)}`],"B = began, E = ended, followed by the minutes (or hour and minutes).",MT))}
 return{kind:"metar",seed,rep,dec,qs:Q.slice(0,6).concat(X).slice(0,11),cat:k,ceil:c,vis}}

/* ================= TAF ================= */
function genTaf(seed){const R=rng(seed*2+2),T=tools(R),{ri,pick,ch}=T;
 const winter=ch(.25),st=pick(winter?COLD:STNS),d0=ri(1,25),amd=ch(.15);let start=pick([6,12,18]);const len=ch(.3)?30:24;
 let t0=d0*24+start;const tEnd=t0+len;let iss=t0-1,issM=pick([20,25,30,40]);
 if(amd){iss=t0+ri(1,4);issM=ri(5,50);t0=iss+1}
 const dh=t=>{const d=Math.floor(t/24),h=t%24;return h===0?p2(d-1)+"24":p2(d)+p2(h)};
 const dhm=t=>p2(Math.floor(t/24))+p2(t%24)+"00";
 const when=t=>{const d=Math.floor(t/24),h=t%24;return `${p2(h)}00Z on the ${ORD(d)}`};
 const whenE=t=>{const d=Math.floor(t/24),h=t%24;return h===0?`2400Z on the ${ORD(d-1)}`:`${p2(h)}00Z on the ${ORD(d)}`};
 function cond(kind){const c={};const k=kind||pick(["vfr","vfr","mvfr","ifr","rain"]);
  c.w=ch(.1)?{calm:true}:ch(.1)?{vrb:true,s:ri(4,6)}:{d:ri(1,36)*10,s:ri(5,18)};if(c.w.s>=12&&ch(.4))c.w.g=c.w.s+ri(8,15);
  if(k==="vfr"){c.vis=10;c.wx=ch(.12)?["VCSH"]:[];c.sky=ch(.3)?[]:[{a:pick(["FEW","SCT"]),h:ri(40,80)}];if(ch(.4))c.sky.push({a:"BKN",h:ri(90,250)})}
  else if(k==="mvfr"){c.vis=ch(.5)?10:visIn(R,4,6);c.wx=c.vis<=6?[winter?"-SN":pick(["HZ","BR"])]:[];c.sky=[{a:pick(["BKN","OVC"]),h:ri(15,30)}]}
  else if(k==="ifr"){c.vis=visIn(R,1,2.5);c.wx=winter?["-SN","BR"]:[pick(["-RA","RA","-DZ"]),"BR"];c.sky=[{a:"OVC",h:ri(5,9)}];if(ch(.15)){c.vis=pick([.25,.5]);c.wx=winter?["SN","FG"]:["FG"];c.sky=[{a:"VV",h:ri(2,5)}]}}
  else{c.vis=visIn(R,3,6);c.wx=winter?["-SN"]:[pick(["-RA","-SHRA","RA"])];c.sky=[{a:"BKN",h:ri(20,40)},{a:"OVC",h:ri(50,80)}]}
  if(ch(.12)&&!c.w.calm){const h=ri(5,20);c.ws={h,d:ri(18,32)*10,s:(c.w.s||5)+ri(25,35)}}
  return c}
 const groups=[{t:t0,c:cond()}];let t=t0;
 const nFM=ri(1,3);for(let i=0;i<nFM;i++){t+=ri(4,8);if(t>tEnd-3)break;groups.push({t,c:cond()})}
 // TEMPO inside one group's period (not at the very start)
 let tempo=null,prob=null;
 const gEnd=i=>i+1<groups.length?groups[i+1].t:tEnd;
 if(ch(.7)){const cand=groups.map((g,i)=>i).filter(i=>gEnd(i)-groups[i].t>=4);if(cand.length){const i=pick(cand),a=groups[i].t+ri(1,gEnd(i)-groups[i].t-3),b=a+ri(2,Math.min(4,gEnd(i)-a));
  const gw=groups[i].c.wx.some(x=>/RA|DZ|SN/.test(x)&&!x.startsWith("VC"));const tc=gw&&ch(.35)?"nsw":pick(winter?["sn"]:["ts","shra","br"]);
  tempo={a,b,i,c:tc==="nsw"?{vis:Math.min(10,Math.max(groups[i].c.vis+2,6)),wx:["NSW"],sky:[]}:tc==="ts"?{vis:visIn(R,1,3),wx:["TSRA","BR"],sky:[{a:"BKN",h:ri(20,35),t:"CB"}]}:tc==="shra"?{vis:visIn(R,2,4),wx:["-SHRA","BR"],sky:[{a:"BKN",h:ri(12,25)}]}:tc==="sn"?{vis:visIn(R,.75,2),wx:["-SN","BR"],sky:[{a:"OVC",h:ri(6,12)}]}:{vis:visIn(R,1,2.5),wx:["BR"],sky:[{a:"BKN",h:ri(6,12)}]}}}}
 if(!amd&&ch(.5)){const lo=t0+9;if(tEnd-lo>=4){const a=ri(lo,tEnd-3),b=Math.min(tEnd,a+ri(3,6));
  if(!tempo||b<=tempo.a||a>=tempo.b)prob={a,b,c:winter?{vis:visIn(R,1,2),wx:["-SN","BR"],sky:[{a:"OVC",h:ri(6,10)}]}:{vis:visIn(R,1.5,3),wx:["TSRA","BR"],sky:[{a:"BKN",h:ri(25,40),t:"CB"}]}}}}
 const cTok=c=>[c.w?wTok(c.w):null,vTok(c.vis,true),...c.wx,...(c.sky.length?c.sky.map(sTok):c.w?["SKC"]:[]),c.ws?`WS${p3(c.ws.h)}/${p3(c.ws.d)}${c.ws.s}KT`:null].filter(Boolean).join(" ");
 const cSum=c=>`${c.w?wTxt(c.w)+", ":""}visibility ${vTxt(c.vis,true)}${c.wx.length?", "+c.wx.map(x=>{const t=wxTxt(x);return t.charAt(0).toLowerCase()+t.slice(1)}).join(", "):""}${c.sky.length||c.w?`, ceiling ${ceilOf(c.sky)==null?"none":ft(ceilOf(c.sky))}`:""}`;
 const defsOf=c=>{const D=[...new Set(c.wx.map(wxDef).filter(Boolean))];return D.length?D.join(". ")+`. The forecast visibility here is ${c.vis>6?"more than 6":vStr(c.vis)} SM.`:""};
 // lines
 const head=`TAF${amd?" AMD":""} ${st} ${p2(Math.floor(iss/24))}${p2(iss%24)}${p2(issM)}Z ${dh(t0)}/${dh(tEnd)}`;
 const lines=[];const dec=[];
 dec.push([amd?"TAF AMD":"TAF",amd?"Amended terminal aerodrome forecast":"Routine terminal aerodrome forecast (TAF)"]);
 dec.push([st,"Station's ICAO identifier"]);
 dec.push([`${p2(Math.floor(iss/24))}${p2(iss%24)}${p2(issM)}Z`,`Issued on the ${ORD(Math.floor(iss/24))} at ${p2(iss%24)}${p2(issM)}Z`]);
 dec.push([`${dh(t0)}/${dh(tEnd)}`,`Valid from ${when(t0)} to ${whenE(tEnd)} (${tEnd-t0} hours)`]);
 const cDec=(c,pre)=>{if(c.w)dec.push([wTok(c.w),pre+wTxt(c.w,true)]);dec.push([vTok(c.vis,true),"Visibility "+vTxt(c.vis,true)]);for(const x of c.wx)dec.push([x,wxTxt(x,true)]);
  if(!c.sky.length&&c.w)dec.push(["SKC","Sky clear (TAFs use SKC, never CLR)"]);for(const l of c.sky)dec.push([sTok(l),sTxt(l)]);
  if(c.ws)dec.push([`WS${p3(c.ws.h)}/${p3(c.ws.d)}${c.ws.s}KT`,`Non-convective low-level wind shear at ${ft(c.ws.h)} AGL; wind at that height ${p3(c.ws.d)}° true at ${c.ws.s} kt`])};
 lines.push(head+" "+cTok(groups[0].c));cDec(groups[0].c,"");
 const extras=[];
 groups.forEach((g,i)=>{if(i){lines.push("     FM"+dhm(g.t)+" "+cTok(g.c));dec.push(["FM"+dhm(g.t),`FROM ${when(g.t)}: a rapid change to an entirely new set of prevailing conditions`]);cDec(g.c,"")}
  if(tempo&&tempo.i===i){lines.push(`     TEMPO ${dh(tempo.a)}/${dh(tempo.b)} ${cTok(tempo.c)}`);dec.push([`TEMPO ${dh(tempo.a)}/${dh(tempo.b)}`,`Temporary: between ${when(tempo.a)} and ${whenE(tempo.b)}, occasional changes that last less than an hour at a time and in total less than half the period. Only the elements that change are listed`]);cDec(tempo.c,"")}
  if(prob&&prob.a>=g.t&&prob.a<gEnd(i)){lines.push(`     PROB30 ${dh(prob.a)}/${dh(prob.b)} ${cTok(prob.c)}`);dec.push([`PROB30 ${dh(prob.a)}/${dh(prob.b)}`,`30–39% chance between ${when(prob.a)} and ${whenE(prob.b)} of`]);cDec(prob.c,"")}});
 const rep=lines.join("\n");
 // ---- questions ----
 const Q=[];const add=x=>x&&Q.push(x);
 const issTok=`${p2(Math.floor(iss/24))}${p2(iss%24)}${p2(issM)}Z`,issD=Math.floor(iss/24),issH=iss%24;
 const issWhy=`\`${issTok}\` is when the TAF was issued: the ${ORD(issD)} at ${p2(issH)}${p2(issM)}Z. It is not the start of the forecast. \`${dh(t0)}/${dh(tEnd)}\` is the valid period: ${when(t0)} to ${whenE(tEnd)}.`;
 add(mcq(T,`Valid period ${dh(t0)}/${dh(tEnd)}?`,`${when(t0)} to ${whenE(tEnd)}`,[`${p2(t0%24)}${p2(Math.floor(t0/24))}Z to ${p2(tEnd%24)}${p2(Math.floor(tEnd/24))}Z (hour first, then date)`,`${when(t0).replace("Z"," local")} to ${whenE(tEnd).replace("Z"," local")}`,`${p2(iss%24)}${p2(issM)}Z to ${p2(iss%24)}${p2(issM)}Z the next day`],issWhy+"\nValid period: two 4-digit groups, each a 2-digit date and 2-digit hour (UTC). Most TAFs cover 24 hours, some 30. An amended TAF can be shorter.","AIM 7-1-28; AIM 7-1-29"));
 add(mcq(T,`What does ${issTok} mean?`,`Issued on the ${ORD(issD)} at ${p2(issH)}${p2(issM)}Z`,[`Valid starting ${p2(issH)}${p2(issM)}Z on the ${ORD(issD)}`,`Issued on the ${ORD(issH||24)} at ${p2(issD)}${p2(issM)}Z`,`Issued on the ${ORD(issD)} at ${p2(issH)}${p2(issM)} local`,`Valid until ${p2(issH)}${p2(issM)}Z on the ${ORD(issD)}`],issWhy+"\nFormat: 2-digit date, then hour and minutes, in UTC (Z).","AIM 7-1-28"));
 if(groups.length>1){const g=T.pick(groups.slice(1)),d=Math.floor(g.t/24),h=g.t%24;
  add(mcq(T,`When does FM${dhm(g.t)} take effect?`,`At ${when(g.t)}`,[`At ${p2(d)}00Z on the ${ORD(h||1)}`,`Gradually between ${when(g.t)} and ${when(g.t+2)}`,`At ${p2(h)}00 local on the ${ORD(d)}`],"FM + 6 digits = date, hour, minute (UTC) when a rapid change to new prevailing conditions begins. AIM caution: confirm the date and time — FM100000 is 0000Z on the 10th, not 1000Z.",MT))}
 // conditions at a time (not inside TEMPO/PROB windows)
 const okT=[];for(let x=t0;x<tEnd;x++){if(tempo&&x>=tempo.a&&x<tempo.b)continue;if(prob&&x>=prob.a&&x<prob.b)continue;okT.push(x)}
 const qt=T.pick(okT),gi=groups.reduce((a,g,i)=>g.t<=qt?i:a,0),gc=groups[gi].c;
 const others=[...groups.filter((g,i)=>i!==gi).map(g=>cSum(g.c)),tempo?cSum({...gc,...tempo.c}):null,prob?cSum({...gc,...prob.c}):null,cSum({...gc,vis:gc.vis>6?3:10,wx:gc.vis>6?["BR"]:[]}),cSum({...gc,sky:[{a:"OVC",h:Math.max(3,(ceilOf(gc.sky)||40)-15)}]})];
 add(mcq(T,`Prevailing conditions forecast at ${when(qt)}?`,cSum(gc).replace(/^./,c=>c.toUpperCase()),others.filter(Boolean).map(x=>x.replace(/^./,c=>c.toUpperCase())),`At ${when(qt)} the ${gi?"FM"+dhm(groups[gi].t):"first (base)"} group is in effect. Each FM group replaces all prior conditions.`+(defsOf(gc)?"\n"+defsOf(gc):""),MT));
 const fc=cat(ceilOf(gc.sky),gc.vis);
 const qt2=T.pick(okT),gi2=groups.reduce((a,g,i)=>g.t<=qt2?i:a,0),gc2=groups[gi2].c,fc2=cat(ceilOf(gc2.sky),gc2.vis);
 add(mcq(T,`Forecast flight category at ${when(qt2)} (prevailing)?`,fc2,["VFR","MVFR","IFR","LIFR"],`Group in effect: ${gi2?"FM"+dhm(groups[gi2].t):"base group"}. `+catWhy(ceilOf(gc2.sky),gc2.vis,true),CAT));
 if(tempo)add(mcq(T,`What does TEMPO ${dh(tempo.a)}/${dh(tempo.b)} ${cTok(tempo.c)} mean?`,`Occasionally ${cSum(tempo.c).replace(/^visibility/,"visibility")} between ${when(tempo.a)} and ${whenE(tempo.b)}, each time for less than an hour, in total less than half the period`,
  [`Conditions change to ${cTok(tempo.c)} at ${when(tempo.a)} and stay until ${whenE(tempo.b)}`,`A 30–39% chance of ${cTok(tempo.c)} between ${when(tempo.a)} and ${whenE(tempo.b)}`,`A gradual change to ${cTok(tempo.c)} between ${when(tempo.a)} and ${whenE(tempo.b)}`],"TEMPO = temporary fluctuations, generally less than an hour at a time and less than half the period. Elements not listed carry over."+(defsOf(tempo.c)?"\n"+defsOf(tempo.c):""),MT));
 if(prob)add(mcq(T,`What does PROB30 ${dh(prob.a)}/${dh(prob.b)} mean?`,`A 30–39% chance of ${cTok(prob.c)} between ${when(prob.a)} and ${whenE(prob.b)}`,[`${cTok(prob.c)} expected 30% of the time from ${when(prob.a)} to ${whenE(prob.b)}`,`${cTok(prob.c)} forecast for 30 minutes starting ${when(prob.a)}`,`A 30–39% chance that the conditions improve between ${when(prob.a)} and ${whenE(prob.b)}`],"PROB30 = 30–39% probability of thunderstorms or precipitation (with their conditions) in the period. NWS does not use PROB40 and doesn't show PROB30 in the first 9 hours.","AIM 7-1-29"));
 const wsG=[...groups.map(g=>g.c)].find(c=>c.ws);
 if(wsG){const s=wsG.ws;add(mcq(T,`What does WS${p3(s.h)}/${p3(s.d)}${s.s}KT mean?`,`Low-level wind shear at ${ft(s.h)} AGL; wind ${p3(s.d)}° at ${s.s} kt at that height`,[`Wind shear at ${ft(s.h)} MSL; surface wind ${p3(s.d)}° at ${s.s} kt`,`Convective wind shear (thunderstorm) within ${s.h} NM`,`Wind shear for ${s.h} minutes; gusts to ${s.s} kt`],"WS group: non-convective low-level wind shear up to 2,000 ft AGL: height in hundreds of feet, then the wind at that height.",MT))}
 const X=[];const addX=x=>x&&X.push(x);
 if(amd)addX(mcq(T,"What does TAF AMD mean?","An amended forecast that replaces the current TAF",["An automated forecast with no forecaster","A TAF for a military (AMD) airport","A forecast for after midnight"],"AMD = amended: issued when the current TAF no longer represents the expected conditions. It can cover less than 24 hours.",MT));
 const allC=[...groups.map(g=>g.c),tempo&&tempo.c,prob&&prob.c].filter(Boolean);
 if(tempo&&tempo.c.wx[0]==="NSW")addX(mcq(T,`In TEMPO ${dh(tempo.a)}/${dh(tempo.b)} ${cTok(tempo.c)}, what does NSW mean?`,"No significant weather: the rain or snow temporarily stops; unlisted elements carry over",["No sky condition reported","Nil significant wind","Not since the last weather report"],wxDef("NSW")+". NSW only refers to weather such as rain, snow or drizzle.",MT));
 if(allC.some(c=>c.wx.includes("VCSH")))addX(mcq(T,"What does VCSH mean in a TAF?","Showers in the vicinity: 5 to 10 SM from the center of the runway complex",["Very cold showers","Showers at the airport","Visibility changing in showers"],"VC = vicinity. In a U.S. TAF, 5 to 10 SM from the center of the runway complex; in a METAR, 5 to 10 SM from the observation point.",MT));
 const vvc=allC.find(c=>c.sky.some(l=>l.a==="VV"));if(vvc){const l=vvc.sky.find(l=>l.a==="VV");addX(mcq(T,`What does VV${p3(l.h)} mean in this TAF?`,`Sky obscured; vertical visibility ${ft(l.h)}, an indefinite ceiling`,[`Visibility variable, ${ft(l.h)}`,`Volcanic ash at ${ft(l.h)}`,`Clouds variable at ${ft(l.h)} MSL`],"VV = vertical visibility into an obscured sky (fog, snow), in hundreds of feet. It is the ceiling.",MT))}
 if(allC.some(c=>c.vis>6))addX(mcq(T,"What does P6SM mean?","Visibility more than 6 statute miles",["Visibility 6 SM in precipitation","Visibility at least 6 SM, possibly less","Prevailing visibility 6 SM"],"In a U.S. TAF, P6SM = plus 6 SM: more than 6 statute miles.",MT));
 if(allC.some(c=>!c.sky.length&&c.w))addX(mcq(T,"Why does the TAF say SKC, not CLR?","TAFs always use SKC (sky clear); CLR is only used by automated METAR stations",["SKC means the sky is clear below 12,000 ft","CLR means a forecaster checked the sky","SKC means sky condition not forecast"],"When clear skies are forecast, SKC is always used. CLR is never used in a TAF.",MT));
 const cbC=allC.find(c=>c.sky.some(l=>l.t==="CB"));if(cbC){const l=cbC.sky.find(l=>l.t==="CB");addX(mcq(T,`What does ${sTok(l)} mean in this TAF?`,`${l.a==="BKN"?"Broken":"Scattered"} cumulonimbus clouds based at ${ft(l.h)} AGL`,[`Towering cumulus at ${ft(l.h)}`,`Cloud base ${ft(l.h)} MSL, ceiling unknown`,`Broken clouds with a ceiling of ${ft(l.h)} below a CB layer`],"CB (cumulonimbus) is the only cloud type forecast in TAFs.",MT))}
 if(Q.length<6)add(mcq(T,"Which change group does the NWS NOT use in its TAFs?","BECMG",["FM","TEMPO","PROB30"],"AIM 7-1-29: the NWS does not use BECMG (or PROB40) in TAFs. Military TAFs may.","AIM 7-1-29"));
 return{kind:"taf",seed,rep,dec,qs:Q.slice(0,8).concat(X).slice(0,12)}}

return{genMetar,genTaf,wxTxt,wxDef,cat,rng};
})();
if(typeof module!=="undefined")module.exports=WXE;
