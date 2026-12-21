/* ---------- METAR / TAF generator engine (pure; no DOM) ----------
   Format and meanings: AIM 7-1-28 (Key to TAF and METAR), AIM 7-1-29 (METAR/TAF elements),
   flight categories: AIM 7-1-7. Reports are made up; they are not real observations. */
const WXE=(()=>{
const MT="AIM 7-1-28; AIM 7-1-29",CAT="AIM 7-1-7";
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function tools(R){const ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pick=a=>a[Math.floor(R()*a.length)],ch=p=>R()<p;
 const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};return{ri,pick,ch,shuf}}
const p2=n=>String(n).padStart(2,"0"),p3=n=>String(n).padStart(3,"0"),p4=n=>String(n).padStart(4,"0");
const STNS=["KCOS","KDEN","KAPA","KPUB","KFNL","KBJC","KGJT","KCYS","KABQ","KSLC","KOKC","KDFW","KSEA","KBOS","KATL","KORD","KPHX","KMCI"];
const COLD=["KCOS","KDEN","KAPA","KPUB","KFNL","KBJC","KGJT","KCYS","KSLC","KSEA","KBOS","KORD","KMCI"];
const ORD=n=>n+(n%100>=11&&n%100<=13?"th":["th","st","nd","rd"][n%10]||"th");
// ---- visibility ----
const VIS=[[.25,"1/4"],[.5,"1/2"],[.75,"3/4"],[1,"1"],[1.25,"1 1/4"],[1.5,"1 1/2"],[1.75,"1 3/4"],[2,"2"],[2.5,"2 1/2"],[3,"3"],[4,"4"],[5,"5"],[6,"6"],[7,"7"],[8,"8"],[9,"9"],[10,"10"]];
const vTok=(v,taf)=>taf&&v>6?"P6SM":VIS.find(x=>x[0]===v)[1]+"SM";
const vTxt=(v,taf)=>taf&&v>6?"more than 6 statute miles":`${VIS.find(x=>x[0]===v)[1]} statute mile${v>1?"s":""}`;
const visIn=(R,a,b)=>{const L=VIS.filter(x=>x[0]>=a&&x[0]<=b);return L[Math.floor(R()*L.length)][0]};
// ---- wind ----
function wTok(w){if(w.calm)return "00000KT";return (w.vrb?"VRB":p3(w.d))+p2(w.s)+(w.g?"G"+w.g:"")+"KT"}
function wTxt(w,taf){if(w.calm)return taf?"Calm (3 kt or less)":"Calm";if(w.vrb)return `Variable in direction at ${w.s} kt`;
 return `From ${p3(w.d)}° true at ${w.s} kt${w.g?`, gusts to ${w.g} kt`:""}`}
// ---- weather groups ----
const PH={RA:"rain",DZ:"drizzle",SN:"snow",GR:"hail",GS:"small hail/snow pellets",PL:"ice pellets",SG:"snow grains",IC:"ice crystals",UP:"unknown precipitation"};
const OB={BR:"mist (visibility 5/8–6 SM)",FG:"fog (visibility less than 5/8 SM)",HZ:"haze",FU:"smoke",DU:"widespread dust",SA:"sand",PY:"spray",VA:"volcanic ash"};
function wxTxt(t){if(t==="NSW")return "no significant weather (the forecast weather ends)";
 let s=t,int="",vc=false;if(s[0]==="-"){int="light";s=s.slice(1)}else if(s[0]==="+"){int="heavy";s=s.slice(1)}if(s.startsWith("VC")){vc=true;s=s.slice(2)}
 let ds=[];while(/^(TS|SH|FZ|BL|DR|MI|BC|PR)/.test(s)){ds.push(s.slice(0,2));s=s.slice(2)}
 const ps=[];while(s.length>=2){ps.push(s.slice(0,2));s=s.slice(2)}
 const pr=ps.filter(x=>PH[x]).map(x=>PH[x]),ob=ps.filter(x=>OB[x]).map(x=>OB[x]);
 if(pr.length&&!int&&!vc)int="moderate";
 const prs=pr.length?`${int?int+" ":""}${pr.join(" and ")}`:"";
 let out;
 if(ds.includes("TS"))out="thunderstorm"+(prs?" with "+prs:"");
 else if(ds.includes("SH"))out=(prs||"showers")+(prs?" showers":"");
 else if(ds.includes("FZ"))out=prs?prs.replace(/(rain|drizzle)/,"freezing $1"):"freezing fog (fog at below 0 °C)";
 else if(ds.includes("BL"))out="blowing "+(prs||ob.join(" and "));
 else out=prs||ob.join(" and ");
 if(vc)out=(out==="showers"?"showers":out)+" in the vicinity (5–10 SM from the airport, not at it)";
 return out.charAt(0).toUpperCase()+out.slice(1)}
// ---- sky ----
const AMT={FEW:"few (1/8–2/8)",SCT:"scattered (3/8–4/8)",BKN:"broken (5/8–7/8)",OVC:"overcast (8/8)"};
const sTok=l=>l.a==="VV"?"VV"+p3(l.h):l.a+p3(l.h)+(l.t||"");
const ft=h=>(h*100).toLocaleString("en-US")+" ft";
function sTxt(l){if(l.a==="VV")return `Sky obscured, vertical visibility ${ft(l.h)} (indefinite ceiling ${ft(l.h)})`;
 return `${AMT[l.a].replace(/^./,c=>c.toUpperCase())} at ${ft(l.h)} AGL${l.t==="CB"?", cumulonimbus":l.t==="TCU"?", towering cumulus":""}`}
const ceilOf=sky=>{const l=(sky||[]).find(x=>x.a==="BKN"||x.a==="OVC"||x.a==="VV");return l?l.h:null};
function ceilTxt(sky,clr){const l=(sky||[]).find(x=>x.a==="BKN"||x.a==="OVC"||x.a==="VV");
 if(!l)return `No ceiling (no broken, overcast or obscured layer${clr?"":""})`;
 return l.a==="VV"?`${ft(l.h)} AGL (VV${p3(l.h)}, indefinite ceiling)`:`${ft(l.h)} AGL (${l.a}${p3(l.h)})`}
function cat(c,v){c=c==null?1e9:c*100;
 if(c<500||v<1)return "LIFR";if(c<1000||v<3)return "IFR";if(c<=3000||v<=5)return "MVFR";return "VFR"}
const CATW={VFR:"VFR: ceiling greater than 3,000 ft and visibility greater than 5 SM",MVFR:"MVFR: ceiling 1,000–3,000 ft and/or visibility 3–5 SM",IFR:"IFR: ceiling 500 to below 1,000 ft and/or visibility 1 to below 3 SM",LIFR:"LIFR: ceiling below 500 ft and/or visibility below 1 SM"};
function catWhy(c,v,taf){const k=cat(c,v);return `${k}. Ceiling ${c==null?"none":ft(c)}, visibility ${taf&&v>6?"more than 6 SM":VIS.find(x=>x[0]===v)[1]+" SM"}. ${CATW[k]}. The worse of the two decides.`}
// ---- temperature ----
const tTok=t=>(t<0?"M":"")+p2(Math.abs(t));
const tTxt=t=>(t<0?"−":"")+Math.abs(t)+" °C";
// ---- multiple choice helper ----
function mcq(T,q,a,wrong,why,cite){const w=[...new Set(wrong.filter(x=>x&&x!==a))].slice(0,3);if(w.length<3)return null;
 const opts=T.shuf([a,...w]);return{q,opts,ans:opts.indexOf(a),why,cite}}

/* ================= METAR ================= */
function genMetar(seed){const R=rng(seed*2+1),T=tools(R),{ri,pick,ch}=T;
 const sc=pick(["vfr","vfr","mvfr","mvfr","ifr","lifr","ts","snow","wind"]),st=pick(sc==="snow"?COLD:STNS),day=ri(1,28);
 const auto=sc==="ts"?ch(.25):ch(.45),speci=(sc==="ts"&&ch(.5))||ch(.07);
 const hh=ri(0,23),mm=speci?ri(5,48):pick([51,52,53,54,55,56]);
 // station type: AUTO -> AO2; manned: augmented (AO2 in remarks, no AUTO) or fully manual (no AO2)
 const ao2=auto||ch(.55),manual=!ao2;
 // wind
 let w;const cr=R();
 if(sc!=="wind"&&sc!=="ts"&&cr<.1)w={calm:true,s:0};
 else if(sc!=="wind"&&sc!=="ts"&&cr<.2)w={vrb:true,s:ri(2,5)};
 else{w={d:ri(1,36)*10,s:sc==="wind"?ri(18,30):sc==="ts"?ri(10,22):ri(4,14)};
  if(w.s>=10&&(sc==="wind"||sc==="ts"||ch(.3)))w.g=w.s+ri(9,18);
  if(w.s>6&&ch(.25)){const sp=ri(6,10)*10,lo=w.d-ri(2,sp/10-2)*10;const n=x=>((x-10+720)%360)+10;w.v=[n(lo),n(lo+sp)]}}
 // weather, visibility, sky, temperature
 let vis=10,wx=[],sky=[],t,dw,rmkB=null;const hiCap=auto?120:250;
 const hi=()=>ri(35,auto?120:250);
 const layersAbove=(base,n)=>{const out=[];let h=base;for(let i=0;i<n;i++){h+=ri(8,40);if(h>hiCap)break;out.push(h)}return out};
 if(sc==="vfr"){vis=ch(.8)?10:ri(7,9);const k=R();
  if(k<.3)sky=[];else if(k<.6)sky=[{a:pick(["FEW","SCT"]),h:hi()}];else{const b=ri(40,90);sky=[{a:"SCT",h:b-ri(5,15)},{a:"BKN",h:b}].filter(l=>l.h>=35)}
  t=ri(8,32);dw=t-ri(5,20)}
 else if(sc==="mvfr"){if(ch(.5)){vis=visIn(R,3,5);const hz=ch(.5);t=ri(5,28);dw=hz?t-ri(8,16):t-ri(1,3);wx=[hz?"HZ":"BR"];sky=ch(.5)?[]:[{a:"SCT",h:ri(40,90)}]}
  else{const c=ri(10,30);vis=ch(.5)?10:visIn(R,6,9);sky=[{a:pick(["BKN","OVC"]),h:c}];if(ch(.6)&&c<25)sky=[{a:"SCT",h:c-ri(2,5)},sky[0]].filter(l=>l.h>=5);
   t=ri(2,24);dw=t-ri(2,8);if(vis<=6)wx=["BR"]}}
 else if(sc==="ifr"){vis=visIn(R,1,2.5);t=ri(2,20);dw=t-ri(0,2);const p=manual?pick(["-RA","RA","-DZ"]):pick(["-RA","RA"]);wx=[p,"BR"];
  const c=ri(5,9);sky=[{a:pick(["BKN","OVC"]),h:c}];if(sky[0].a==="BKN")sky.push({a:"OVC",h:c+ri(5,15)});if(ch(.4))sky.unshift({a:"FEW",h:ri(2,4)});
  if(ch(.5))rmkB=p.replace(/^[-+]/,"")+"B"+p2(ri(2,mm-3))}
 else if(sc==="lifr"){vis=pick([.25,.5]);t=ri(1,15);dw=t-ri(0,1);wx=["FG"];sky=ch(.5)?[{a:"VV",h:ri(1,4)}]:[{a:"OVC",h:ri(2,4)}]}
 else if(sc==="ts"){t=ri(16,32);dw=t-ri(2,8);
  if(!auto&&ch(.25)){wx=["VCTS"];vis=10;sky=[{a:"SCT",h:ri(40,60),t:"CB"}]}
  else{const i=pick(["-","","+"]);wx=[i+"TSRA"];vis=i==="+"?visIn(R,.5,1.5):i==="-"?visIn(R,3,7):visIn(R,1.5,4);if(vis<=6&&vis>=.75&&i!=="-"&&ch(.5))wx.push("BR");
   const c=ri(25,50);sky=[{a:"SCT",h:c-ri(8,15)},{a:"BKN",h:c,t:auto?"":"CB"},{a:"OVC",h:c+ri(20,50)}].filter(l=>l.h>=8&&l.h<=hiCap);
   rmkB="TSRAB"+p2(ri(2,mm-3))}}
 else if(sc==="snow"){t=ri(-12,0);dw=t-ri(1,4);const i=pick(["-","","+"]);
  vis=i==="+"?.25:i===""?.5:visIn(R,.75,3);wx=[i+"SN"];if(vis<=6&&vis>=.75&&ch(.4))wx.push("BR");
  sky=i==="+"&&ch(.6)?[{a:"VV",h:ri(3,8)}]:[{a:pick(["BKN","OVC"]),h:i==="-"?ri(10,25):ri(5,12)}];if(sky[0].a==="BKN")sky.push({a:"OVC",h:sky[0].h+ri(10,30)});
  if(ch(.5))rmkB="SNB"+p2(ri(2,mm-3))}
 else{ // wind
  vis=10;t=ri(10,30);dw=t-ri(10,25);sky=ch(.5)?[]:[{a:pick(["FEW","SCT"]),h:ri(60,120)}]}
 if(dw>t)dw=t;
 // clouds above the first layer for a fuller report
 if(sky.length===1&&sky[0].a!=="VV"&&sky[0].a!=="OVC"&&ch(.4)){const up=layersAbove(sky[0].h,1);if(up.length)sky.push({a:pick(["SCT","BKN"]),h:up[0]})}
 // RVR when visibility 1 SM or less
 let rvr=null;if(vis<=1&&ch(.65)){const rw=w.d?Math.round(w.d/10)||36:ri(1,36),side=ch(.5)?pick(["L","R"]):"";
  const base={.25:[10,16],.5:[18,30],.75:[28,40],1:[40,55]}[vis];const lo=ri(...base)*100;
  rvr={rwy:p2(rw)+side,lo,hi:ch(.3)?lo+ri(4,10)*100:null};if(rvr.hi>6000)rvr.hi=null}
 const alt=sc==="ts"?ri(2955,2998):ri(2950,3040);
 // remarks
 const rmk=[];if(ao2)rmk.push({k:"AO2",tx:auto?"Automated station with a precipitation discriminator (can tell rain from snow)":"Automated station type AO2 (has a precipitation discriminator). No AUTO in the body, so an observer augmented or backed up this report"});
 if(w.g&&w.g>25&&ch(.7)){const pk=w.g+ri(0,6),pm=p2(ri(0,mm-1));const pd=w.d;rmk.push({k:`PK WND ${p3(pd)}${pk}/${pm}`,tx:`Peak wind ${p3(pd)}° at ${pk} kt occurred at ${pm} minutes past the hour (shown when the peak wind exceeds 25 kt)`})}
 if(rmkB){const m=rmkB.match(/^([A-Z]+)B(\d\d)$/);const what={RA:"Rain",DZ:"Drizzle",SN:"Snow",TSRA:"Thunderstorm and rain"}[m[1]];rmk.push({k:rmkB,tx:`${what} began at ${m[2]} minutes past the hour`})}
 const hpa=Math.round(alt/100*33.8639*10);rmk.push({k:"SLP"+p3(hpa%1000),tx:`Sea-level pressure ${(hpa/10).toFixed(1)} hPa (add 10 in front if the 3 digits are below 500, 9 if 500 or above; last digit is tenths)`});
 const tenth=(x)=>{let r=ri(-4,4);if(x===0)r=Math.abs(r);if(x<0&&r>0)r=-r;if(x>0&&r<0&&x*10+r<5)r=0;return x*10+r};
 let tt=tenth(t),dd=tenth(dw);if(dd>tt)dd=tt;
 const tg=x=>(x<0?"1":"0")+p3(Math.abs(x));rmk.push({k:`T${tg(tt)}${tg(dd)}`,tx:`Temperature ${(tt/10).toFixed(1)} °C, dew point ${(dd/10).toFixed(1)} °C (to tenths; a 1 after the T or in the middle means below zero)`});
 // assemble
 const parts=[],dec=[];const P=(tok,tx)=>{parts.push(tok);dec.push([tok,tx])};
 P(speci?"SPECI":"METAR",speci?"Special (unscheduled) weather report":"Routine hourly weather report");
 P(st,"Station's ICAO identifier (K + the 3-letter FAA identifier in the lower 48)");
 P(`${p2(day)}${p2(hh)}${p2(mm)}Z`,`Observed on the ${ORD(day)} at ${p2(hh)}${p2(mm)}Z (UTC)`);
 if(auto)P("AUTO","Fully automated report, no human intervention");
 P(wTok(w),wTxt(w));
 if(w.v)P(`${p3(w.v[0])}V${p3(w.v[1])}`,`Wind direction varying between ${p3(w.v[0])}° and ${p3(w.v[1])}° (shown when it varies 60° or more and speed is over 6 kt)`);
 P(vTok(vis),"Prevailing visibility "+vTxt(vis));
 if(rvr)P(`R${rvr.rwy}/${p4(rvr.lo)}${rvr.hi?"V"+p4(rvr.hi):""}FT`,`Runway ${rvr.rwy} visual range ${rvr.hi?`variable from ${rvr.lo.toLocaleString("en-US")} to ${rvr.hi.toLocaleString("en-US")}`:rvr.lo.toLocaleString("en-US")} ft`);
 for(const x of wx)P(x,wxTxt(x));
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
 const wq=w.calm?["Calm",["Variable at less than 5 kt","From 000° (north) at 0–9 kt","Wind sensor inoperative"]]
  :w.vrb?[wTxt(w),[`From ${p3(w.s*10)}° true at ${w.s} kt`,"Calm",`Variable between 0° and ${w.s*10}°, calm gusts`]]
  :[wTxt(w),[wTxt(w).replace("true","magnetic"),`From ${p3(w.d)}° true at ${w.g||w.s+10} kt${w.g?`, gusts to ${w.s} kt`:""}`,`Toward ${p3(w.d)}° true at ${w.s} kt${w.g?`, gusts to ${w.g} kt`:""}`,`From ${p3(w.d)}° true at ${w.s} kt, peak wind ${w.s+10} kt in the past hour`]];
 add(mcq(T,`Decode the wind: ${wTok(w)}${w.v?" "+parts.find(x=>/^\d{3}V\d{3}$/.test(x)):""}`,wq[0],wq[1],"METAR wind: 3-digit direction it blows FROM, true north, then speed in knots; G = gusts; 00000KT = calm; VRB = variable. (ATIS and tower winds are magnetic.)",MT));
 const vo=VIS.filter(x=>x[0]!==vis&&x[0]<=10).map(x=>x[0]);
 add(mcq(T,`Visibility: ${vTok(vis)}?`,vTxt(vis),[vTxt(vis).replace("statute","nautical"),...T.shuf(vo).slice(0,2).map(v=>vTxt(v)),rvr?"The runway visual range":null],"Prevailing visibility in statute miles (SM) and fractions.",MT));
 if(wx.length){const x=T.pick(wx),pool=["-RA","+RA","RA","-SHRA","+TSRA","TSRA","VCTS","VCSH","BR","FG","HZ","-SN","+SN","SN","FZRA","-FZDZ","-DZ","BLSN","FU"].filter(y=>y!==x);
  add(mcq(T,`What does ${x} mean?`,wxTxt(x),T.shuf(pool).map(wxTxt),"Order: intensity or VC, descriptor, precipitation, obscuration. − light, no sign moderate, + heavy; VC = 5–10 SM. BR is 5/8–6 SM, FG below 5/8 SM.",MT))}
 add(mcq(T,`Temperature and dew point: ${tTok(t)}/${tTok(dw)}?`,`${tTxt(t)} and ${tTxt(dw)}`,[`${tTxt(-t||5)} and ${tTxt(-dw||3)}`,`${tTxt(dw)} and ${tTxt(t)}`,`${Math.round(t*9/5+32)} °F and ${Math.round(dw*9/5+32)} °F`,`${tTxt(t)} and a ${Math.abs(t-dw)} °C spread below`].filter(x=>x!==`${tTxt(t)} and ${tTxt(dw)}`),"Degrees Celsius, temperature / dew point. M = minus (below zero).",MT));
 const r=T.pick(rmk);
 if(r.k==="AO2")add(mcq(T,"What does AO2 in the remarks mean?","Automated station with a precipitation discriminator",["Automated station without a precipitation discriminator","Augmented by observer, level 2","Altimeter setting from 2 sensors"],"AO1 = no precipitation discriminator; AO2 = has one (it can tell liquid from frozen precipitation).","AIM 7-1-29; AIM 7-1-10"));
 else if(r.k.startsWith("SLP")){const v=(hpa/10).toFixed(1);add(mcq(T,`${r.k} in the remarks means?`,`Sea-level pressure ${v} hPa`,[`Altimeter ${r.k.slice(3,5)}.${r.k.slice(5)} inHg`,`Sea-level pressure ${(+v-100>900?+v-100:+v+100).toFixed(1)} hPa`,`Station pressure ${r.k.slice(3)} ft`],"SLP: hectopascals and tenths. Put 10 in front of values below 500 and 9 in front of 500 and above. Example in AIM key: SLP045 = 1004.5 hPa.",MT))}
 else if(/^T[01]\d{7}$/.test(r.k)){add(mcq(T,`${r.k} in the remarks means?`,`Temperature ${(tt/10).toFixed(1)} °C, dew point ${(dd/10).toFixed(1)} °C`,[`Temperature ${(-tt/10).toFixed(1)} °C, dew point ${(-dd/10).toFixed(1)} °C`,`Temperature ${(dd/10).toFixed(1)} °C, dew point ${(tt/10).toFixed(1)} °C`,`Thunderstorm began at ${r.k.slice(1,3)} and ended at ${r.k.slice(5,7)}`],"Hourly temperature/dew point to tenths of °C. Leading digit 0 = positive, 1 = negative. Example in AIM key: T01820159 = 18.2 °C / 15.9 °C.",MT))}
 else if(r.k.startsWith("PK")){const m=r.k.match(/PK WND (\d{3})(\d+)\/(\d\d)/);add(mcq(T,`${r.k} means?`,`Peak wind ${m[1]}° at ${m[2]} kt at ${m[3]} minutes past the hour`,[`Peak wind ${m[1]}° at ${m[2]} kt forecast for the next hour`,`Peak gust ${m[2]} kt lasting ${m[3]} minutes`,`Wind shift to ${m[1]}° at ${m[3]} past the hour`],"PK WND is in remarks whenever the peak wind exceeds 25 kt: direction, speed / time it occurred.",MT))}
 else add(mcq(T,`${r.k} in the remarks means?`,rmk.find(x=>x.k===r.k).tx,["Rain ended at "+r.k.slice(-2)+" minutes past the hour","Rain bands within "+r.k.slice(-2)+" SM","Runway braking report "+r.k.slice(-2)],"B = began, E = ended, followed by the minutes (or hour and minutes).",MT));
 if(auto||speci)add(mcq(T,auto?"What does AUTO mean?":"What is a SPECI?",auto?"A fully automated report with no human intervention":"A special (unscheduled) report issued when conditions change significantly",auto?["The report was automatically corrected","Augmented by an observer","Automated sky condition only"]:["A special VFR clearance report","A report from a non-US station","A corrected report"],auto?"AUTO = no human intervention. Absence of AUTO means a manual report or an automated report with human augmentation/backup.":"Report type: METAR = routine; SPECI = special (nonroutine).",MT));
 return{kind:"metar",seed,rep,dec,qs:Q.slice(0,7),cat:k,ceil:c,vis}}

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
  if(k==="vfr"){c.vis=10;c.wx=[];c.sky=ch(.3)?[]:[{a:pick(["FEW","SCT"]),h:ri(40,80)}];if(ch(.4))c.sky.push({a:"BKN",h:ri(90,250)})}
  else if(k==="mvfr"){c.vis=ch(.5)?10:visIn(R,4,6);c.wx=c.vis<=6?[winter?"-SN":pick(["HZ","BR"])]:[];c.sky=[{a:pick(["BKN","OVC"]),h:ri(15,30)}]}
  else if(k==="ifr"){c.vis=visIn(R,1,2.5);c.wx=winter?["-SN","BR"]:[pick(["-RA","RA","-DZ"]),"BR"];c.sky=[{a:"OVC",h:ri(5,9)}]}
  else{c.vis=visIn(R,3,6);c.wx=winter?["-SN"]:[pick(["-RA","-SHRA","RA"])];c.sky=[{a:"BKN",h:ri(20,40)},{a:"OVC",h:ri(50,80)}]}
  if(ch(.12)&&!c.w.calm){const h=ri(5,20);c.ws={h,d:ri(18,32)*10,s:(c.w.s||5)+ri(25,35)}}
  return c}
 const groups=[{t:t0,c:cond()}];let t=t0;
 const nFM=ri(1,3);for(let i=0;i<nFM;i++){t+=ri(4,8);if(t>tEnd-3)break;groups.push({t,c:cond()})}
 // TEMPO inside one group's period (not at the very start)
 let tempo=null,prob=null;
 const gEnd=i=>i+1<groups.length?groups[i+1].t:tEnd;
 if(ch(.7)){const cand=groups.map((g,i)=>i).filter(i=>gEnd(i)-groups[i].t>=4);if(cand.length){const i=pick(cand),a=groups[i].t+ri(1,gEnd(i)-groups[i].t-3),b=a+ri(2,Math.min(4,gEnd(i)-a));
  const tc=pick(winter?["sn"]:["ts","shra","br"]);
  tempo={a,b,i,c:tc==="ts"?{vis:visIn(R,1,3),wx:["TSRA","BR"],sky:[{a:"BKN",h:ri(20,35),t:"CB"}]}:tc==="shra"?{vis:visIn(R,2,4),wx:["-SHRA","BR"],sky:[{a:"BKN",h:ri(12,25)}]}:tc==="sn"?{vis:visIn(R,.75,2),wx:["-SN","BR"],sky:[{a:"OVC",h:ri(6,12)}]}:{vis:visIn(R,1,2.5),wx:["BR"],sky:[{a:"BKN",h:ri(6,12)}]}}}}
 if(!amd&&ch(.5)){const lo=t0+9;if(tEnd-lo>=4){const a=ri(lo,tEnd-3),b=Math.min(tEnd,a+ri(3,6));
  if(!tempo||b<=tempo.a||a>=tempo.b)prob={a,b,c:winter?{vis:visIn(R,1,2),wx:["-SN","BR"],sky:[{a:"OVC",h:ri(6,10)}]}:{vis:visIn(R,1.5,3),wx:["TSRA","BR"],sky:[{a:"BKN",h:ri(25,40),t:"CB"}]}}}}
 const cTok=c=>[c.w?wTok(c.w):null,vTok(c.vis,true),...c.wx,...(c.sky.length?c.sky.map(sTok):c.w?["SKC"]:[]),c.ws?`WS${p3(c.ws.h)}/${p3(c.ws.d)}${c.ws.s}KT`:null].filter(Boolean).join(" ");
 const cSum=c=>`${c.w?wTxt(c.w,true)+", ":""}visibility ${vTxt(c.vis,true)}${c.wx.length?", "+c.wx.map(x=>{const t=wxTxt(x);return t.charAt(0).toLowerCase()+t.slice(1)}).join(", "):""}, ceiling ${ceilOf(c.sky)==null?"none":ft(ceilOf(c.sky))}`;
 // lines
 const head=`TAF${amd?" AMD":""} ${st} ${p2(Math.floor(iss/24))}${p2(iss%24)}${p2(issM)}Z ${dh(t0)}/${dh(tEnd)}`;
 const lines=[];const dec=[];
 dec.push([amd?"TAF AMD":"TAF",amd?"Amended terminal aerodrome forecast":"Routine terminal aerodrome forecast (TAF)"]);
 dec.push([st,"Station's ICAO identifier"]);
 dec.push([`${p2(Math.floor(iss/24))}${p2(iss%24)}${p2(issM)}Z`,`Issued on the ${ORD(Math.floor(iss/24))} at ${p2(iss%24)}${p2(issM)}Z`]);
 dec.push([`${dh(t0)}/${dh(tEnd)}`,`Valid from ${when(t0)} to ${whenE(tEnd)} (${tEnd-t0} hours)`]);
 const cDec=(c,pre)=>{if(c.w)dec.push([wTok(c.w),pre+wTxt(c.w,true)]);dec.push([vTok(c.vis,true),"Visibility "+vTxt(c.vis,true)]);for(const x of c.wx)dec.push([x,wxTxt(x)]);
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
 add(mcq(T,`Valid period ${dh(t0)}/${dh(tEnd)}?`,`${when(t0)} to ${whenE(tEnd)}`,[`${p2(t0%24)}${p2(Math.floor(t0/24))}Z to ${p2(tEnd%24)}${p2(Math.floor(tEnd/24))}Z (hour first, then date)`,`${when(t0).replace("Z"," local")} to ${whenE(tEnd).replace("Z"," local")}`,`${p2(iss%24)}${p2(issM)}Z to ${p2(iss%24)}${p2(issM)}Z the next day`],"Valid period: two 4-digit groups, each a 2-digit date and 2-digit hour (UTC). Most TAFs cover 24 hours, some 30. An amended TAF can be shorter.","AIM 7-1-29"));
 if(groups.length>1){const g=T.pick(groups.slice(1)),d=Math.floor(g.t/24),h=g.t%24;
  add(mcq(T,`When does FM${dhm(g.t)} take effect?`,`At ${when(g.t)}`,[`At ${p2(d)}00Z on the ${ORD(h||1)}`,`Gradually between ${when(g.t)} and ${when(g.t+2)}`,`At ${p2(h)}00 local on the ${ORD(d)}`],"FM + 6 digits = date, hour, minute (UTC) when a rapid change to new prevailing conditions begins. AIM caution: confirm the date and time — FM100000 is 0000Z on the 10th, not 1000Z.",MT))}
 // conditions at a time (not inside TEMPO/PROB windows)
 const okT=[];for(let x=t0;x<tEnd;x++){if(tempo&&x>=tempo.a&&x<tempo.b)continue;if(prob&&x>=prob.a&&x<prob.b)continue;okT.push(x)}
 const qt=T.pick(okT),gi=groups.reduce((a,g,i)=>g.t<=qt?i:a,0),gc=groups[gi].c;
 const others=[...groups.filter((g,i)=>i!==gi).map(g=>cSum(g.c)),tempo?cSum({...gc,...tempo.c}):null,prob?cSum({...gc,...prob.c}):null,cSum({...gc,vis:gc.vis>6?3:10,wx:gc.vis>6?["BR"]:[]}),cSum({...gc,sky:[{a:"OVC",h:Math.max(3,(ceilOf(gc.sky)||40)-15)}]})];
 add(mcq(T,`Prevailing conditions forecast at ${when(qt)}?`,cSum(gc).replace(/^./,c=>c.toUpperCase()),others.filter(Boolean).map(x=>x.replace(/^./,c=>c.toUpperCase())),`At ${when(qt)} the ${gi?"FM"+dhm(groups[gi].t):"first (base)"} group is in effect. Each FM group replaces all prior conditions.`,MT));
 const fc=cat(ceilOf(gc.sky),gc.vis);
 const qt2=T.pick(okT),gi2=groups.reduce((a,g,i)=>g.t<=qt2?i:a,0),gc2=groups[gi2].c,fc2=cat(ceilOf(gc2.sky),gc2.vis);
 add(mcq(T,`Forecast flight category at ${when(qt2)} (prevailing)?`,fc2,["VFR","MVFR","IFR","LIFR"],`Group in effect: ${gi2?"FM"+dhm(groups[gi2].t):"base group"}. `+catWhy(ceilOf(gc2.sky),gc2.vis,true),CAT));
 if(tempo)add(mcq(T,`What does TEMPO ${dh(tempo.a)}/${dh(tempo.b)} ${cTok(tempo.c)} mean?`,`Occasionally ${cSum(tempo.c).replace(/^visibility/,"visibility")} between ${when(tempo.a)} and ${whenE(tempo.b)}, each time for less than an hour, in total less than half the period`,
  [`Conditions change to ${cTok(tempo.c)} at ${when(tempo.a)} and stay until ${whenE(tempo.b)}`,`A 30–39% chance of ${cTok(tempo.c)} between ${when(tempo.a)} and ${whenE(tempo.b)}`,`A gradual change to ${cTok(tempo.c)} between ${when(tempo.a)} and ${whenE(tempo.b)}`],"TEMPO = temporary fluctuations, generally less than an hour at a time and less than half the period. Elements not listed carry over.",MT));
 if(prob)add(mcq(T,`What does PROB30 ${dh(prob.a)}/${dh(prob.b)} mean?`,`A 30–39% chance of ${cTok(prob.c)} between ${when(prob.a)} and ${whenE(prob.b)}`,[`${cTok(prob.c)} expected 30% of the time from ${when(prob.a)} to ${whenE(prob.b)}`,`${cTok(prob.c)} forecast for 30 minutes starting ${when(prob.a)}`,`A 30–39% chance that the conditions improve between ${when(prob.a)} and ${whenE(prob.b)}`],"PROB30 = 30–39% probability of thunderstorms or precipitation (with their conditions) in the period. NWS does not use PROB40 and doesn't show PROB30 in the first 9 hours.","AIM 7-1-29"));
 const wsG=[...groups.map(g=>g.c)].find(c=>c.ws);
 if(wsG){const s=wsG.ws;add(mcq(T,`What does WS${p3(s.h)}/${p3(s.d)}${s.s}KT mean?`,`Low-level wind shear at ${ft(s.h)} AGL; wind ${p3(s.d)}° at ${s.s} kt at that height`,[`Wind shear at ${ft(s.h)} MSL; surface wind ${p3(s.d)}° at ${s.s} kt`,`Convective wind shear (thunderstorm) within ${s.h} NM`,`Wind shear for ${s.h} minutes; gusts to ${s.s} kt`],"WS group: non-convective low-level wind shear up to 2,000 ft AGL: height in hundreds of feet, then the wind at that height.",MT))}
 if(Q.length<6)add(mcq(T,"Which change group does the NWS NOT use in its TAFs?","BECMG",["FM","TEMPO","PROB30"],"AIM 7-1-29: the NWS does not use BECMG (or PROB40) in TAFs. Military TAFs may.","AIM 7-1-29"));
 return{kind:"taf",seed,rep,dec,qs:Q.slice(0,7)}}

return{genMetar,genTaf,wxTxt,cat,rng};
})();
if(typeof module!=="undefined")module.exports=WXE;
