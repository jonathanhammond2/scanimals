const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const K="p91vfr_v1"+SFX;const GROUPS=[...new Set(DECKS.map(x=>x.group))];
const inGrp=g=>DECKS.map((x,i)=>i).filter(i=>DECKS[i].group===g).sort((p,q)=>(DECKS[p].ch||0)-(DECKS[q].ch||0)||p-q);
let st={};try{st=JSON.parse(localStorage.getItem(K)||"{}")}catch(e){st={}}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(st))}catch(e){}};
st.marks=st.marks||{};st.sess=st.sess||{};
let d=Number.isInteger(st.d)&&DECKS[st.d]?st.d:0,order=[],i=0,flip=false,shuf=!!st.shuf,missOnly=false,rev=false,search="",setOn=st.setMode!==false,busy=false;
const $=id=>document.getElementById(id);
const key=(di,ci)=>di+":"+ci;
const RM=matchMedia("(prefers-reduced-motion: reduce)");
const shuffled=a=>{a=a.slice();for(let j=a.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a};
const sym=c=>c[3]&&typeof SYM!=="undefined"?SYM.get(c[3]):"";
const refOf=(di,c)=>c[4]||DECKS[di].pre+c[0];
const nameOf=c=>c[5]||c[1];
// c[8] = optional figure [file in img/, caption, "q" (front and back) or "a" (back only)]
const figOf=(c,sm)=>c[8]?`<figure class="fig${sm?" sm":""}"><a class="figa" href="img/${c[8][0]}" aria-label="Enlarge figure"><img src="img/${c[8][0]}" alt="${esc(c[8][1])}" loading="lazy"></a><figcaption>${esc(c[8][1])}</figcaption></figure>`:"";
const figQ=c=>c[8]&&c[8][2]==="q";
// **text** in an answer line = bold label
const bold=x=>x.replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");
// answers with "\n": lines starting "• " become a bulleted list, other lines plain paragraphs
const fmtA=t=>{if(!t.includes("\n"))return `<p class="a">${bold(esc(t))}</p>`;let h="",ul=[];const flush=()=>{if(ul.length)h+=`<ul class="a">${ul.join("")}</ul>`;ul=[]};
 for(const l of t.split("\n")){if(l.startsWith("• ")){const x=esc(l.slice(2)),k=x.indexOf(": ");ul.push(`<li>${x.includes("**")?bold(x):k>0&&k<70?`<b>${x.slice(0,k)}</b>${x.slice(k)}`:x}</li>`)}else{flush();h+=`<p class="a">${bold(esc(l))}</p>`}}flush();return h};
const useSets=()=>setOn&&!search;
let test=null; // multiple-choice test state

/* ---------- whole-deck mode ---------- */
function pool(){
 if(search){const t=search.toLowerCase();const r=[];DECKS.forEach((dk,di)=>dk.cards.forEach((c,ci)=>{if((c[0]+" "+c[1]+" "+c[2]+" "+(c[5]||"")).toLowerCase().includes(t))r.push([di,ci])}));return r}
 let r=DECKS[d].cards.map((c,ci)=>[d,ci]);
 if(missOnly)r=r.filter(([a,b])=>st.marks[key(a,b)]===0);
 return r}

/* ---------- sets-of-10 mode ---------- */
// The deck (or its missed cards) is split into sets of about 10. Within a set, "Know it" retires a card;
// "Don't know" sends it back 3 cards later, so it repeats until you know it. Then move on to the next set.
function splitSets(idx){const n=idx.length;if(!n)return[];const k=Math.max(1,Math.round(n/10)),out=[];let p=0;
 for(let s=0;s<k;s++){const z=Math.floor(n/k)+(s<n%k?1:0);out.push(idx.slice(p,p+z));p+=z}return out}
function sess(){
 let s=st.sess[d];const n=DECKS[d].cards.length;
 if(!s||s.mo!==missOnly||s.n!==n||!Array.isArray(s.sets)){
  let idx=DECKS[d].cards.map((c,ci)=>ci);if(missOnly)idx=idx.filter(ci=>st.marks[key(d,ci)]===0);
  s=st.sess[d]={mo:missOnly,n,sets:splitSets(idx),k:0,q:[],miss:[],done:false};startSet(0,s)}
 return s}
function startSet(k,s=sess()){s.k=Math.max(0,Math.min(k,s.sets.length-1));const set=s.sets[s.k]||[];s.q=shuf?shuffled(set):set.slice();s.miss=[];s.done=!set.length;save()}

/* ---------- rendering ---------- */
function deckBtns(){
 const g=DECKS[d].group;
 $("grp").innerHTML=GROUPS.map(x=>`<button role="tab" data-g="${esc(x)}" aria-selected="${x===g&&!search}">${esc(x)}</button>`).join("");
 $("dks").innerHTML=inGrp(g).map(di=>{const dk=DECKS[di];const n=dk.cards.length,k=dk.cards.filter((c,ci)=>st.marks[key(di,ci)]===1).length;
  return `<button class="dk" data-d="${di}" aria-pressed="${di===d&&!search}"><b>${esc(dk.label)}</b><span>${esc(dk.short)}</span><i>${k}/${n} known</i></button>`}).join("")}

// turn citations into links to the official source (eCFR for regulations, faa.gov for the AIM and charts)
const AIMU="https://www.faa.gov/air_traffic/publications/atpubs/aim_html/";
const linkRefs=h=>h
 .replace(/(?:(14|49) CFR )?(§§?) ?(\d+)\.(\d+[a-z]?)((?:\([a-z0-9]+\))*)/g,(m,t,ss,pt,sec,par)=>{const title=t||(+pt===830||+pt===1552?"49":"14");
   const id=`${pt}.${sec}`;const a=par?`#p-${id}${par.replace(/\)\(/g,")(")}`:"";
   return `<a class="rl" href="https://www.ecfr.gov/current/title-${title}/section-${id}${a}" target="_blank" rel="noopener">${m}</a>`})
 .replace(/(?:(14|49) CFR )Part (\d+)/g,(m,t,pt)=>`<a class="rl" href="https://www.ecfr.gov/current/title-${t}/part-${pt}" target="_blank" rel="noopener">${m}</a>`)
 .replace(/AIM (?:Para(?:graph)?\.? )?(\d{1,2})-(\d{1,2})-(\d{1,2})/g,(m,c,sct,pp)=>`<a class="rl" href="${AIMU}chap${c}_section_${sct}.html#${c}-${sct}-${pp}" target="_blank" rel="noopener">${m}</a>`)
 .replace(/(FAA Chart Supplement|Chart Supplement legend)(?![^<]*<\/a>)/,m=>`<a class="rl" href="https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/dafd/" target="_blank" rel="noopener">${m}</a>`)
 .replace(/FAA-H-8083-28(?: Aviation Weather Handbook)?/,m=>`<a class="rl" href="https://www.faa.gov/regulationspolicies/handbooksmanuals/aviation/faa-h-8083-28b-aviation-weather-handbook" target="_blank" rel="noopener">${m}</a>`)
 .replace(/AIM Pilot\/Controller Glossary/,m=>`<a class="rl" href="https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/" target="_blank" rel="noopener">${m}</a>`)
 .replace(/FAA Aeronautical Chart User’s Guide/,m=>`<a class="rl" href="https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/aero_guide/" target="_blank" rel="noopener">${m}</a>`);
function cardHTML(di,ci){
 const c=DECKS[di].cards[ci],g=sym(c),tag=search?" · "+esc(DECKS[di].label):"";
 const stamps=`<span class="swp ok" aria-hidden="true">KNOW IT</span><span class="swp no" aria-hidden="true">DON’T KNOW</span>`;
 const ref=`<p class="a ref"><b>Reference:</b> ${linkRefs(esc(refOf(di,c)))}</p>`;
 let side,body;
 if(g){ // picture card: front = symbol (or, in answer-first mode, its name); back = symbol + answer
  if(!flip){side=rev?"Name → picture it":"Question";body=rev?`<p class="qs">Picture the symbol for:</p><p class="q">${esc(nameOf(c))}</p>`:`<div class="sym" role="img" aria-label="Weather chart symbol">${g}</div><p class="q">${esc(c[1])}</p>`}
  else{side="Answer";body=`<div class="sym sm" role="img" aria-label="${esc(nameOf(c))}">${g}</div><p class="qs">${esc(nameOf(c))}</p>${fmtA(c[2])}${ref}`}
 }else{
  const showBack=rev?!flip:flip;side=showBack?"Answer":"Question";
  body=showBack?`<p class="qs">${esc(c[1])}</p>${figOf(c,figQ(c))}${fmtA(c[2])}${ref}`:`${figQ(c)?figOf(c):""}<p class="q">${esc(c[1])}</p>`}
 return {cls:"card"+(flip?" back":""),html:`<span class="side">${side}${tag}</span><span class="cite">${esc(c[0])}</span>${stamps}${body}<p class="hint">Tap to flip · swipe right = know it · left = don’t know<span class="kb"> · Space flip · ←/→ move · K know · D don’t know</span></p>`}}
function current(){
 if(test)return null;
 if(useSets()){const s=sess();return s.done||!s.q.length?null:[d,s.q[0]]}
 return order.length?order[i]:null}
function render(){
 deckBtns();document.body.classList.toggle("testing",!!test);
 if(test){$("deckname").textContent=DECKS[d].title;$("setsel").hidden=true;return renderTest()}
 $("deckname").textContent=search?`Search results for “${search}” across all decks`:DECKS[d].title;
 const card=$("card");card.style.transform="";card.style.opacity="";card.removeAttribute("data-dir");
 const sets=useSets();$("setsel").hidden=!sets;
 const dk=DECKS[d],deckKnown=dk.cards.filter((c,ci)=>st.marks[key(d,ci)]===1).length;
 if(sets){
  const s=sess(),set=s.sets[s.k]||[];
  $("setsel").innerHTML=s.sets.map((x,k)=>`<option value="${k}"${k===s.k?" selected":""}>Set ${k+1} of ${s.sets.length} (${x.length})</option>`).join("");
  if(!s.sets.length){card.className="card";card.innerHTML=`<p class="empty">${missOnly?"No missed cards in this deck — nice work.":"No cards."}</p>`;$("pos").textContent="0 cards";$("score").textContent="";$("prog").style.width="0";setBtns(false);return renderList()}
  $("prog").style.width=((set.length-s.q.length)/set.length*100)+"%";
  $("score").textContent=`${deckKnown}/${dk.cards.length} known in deck`;
  if(s.done||!s.q.length){
   const last=s.k>=s.sets.length-1,first=set.length-s.miss.length;
   card.className="card done";
   card.innerHTML=`<span class="side">Set ${s.k+1} of ${s.sets.length} complete</span><p class="q">${last?"Deck finished! 🎉":"Set complete ✓"}</p><p class="a">${first} of ${set.length} known on the first try${s.miss.length?` · ${s.miss.length} needed another look`:""}.</p><div class="donebtns">${last?`<button data-act="restart">Start over at set 1</button>`:`<button data-act="next" class="ok">Next set ▶</button>`}<button data-act="again">Repeat this set</button>${s.miss.length?`<button data-act="missed">Drill the ${s.miss.length} I missed</button>`:""}</div>`;
   $("pos").textContent=`Set ${s.k+1} done`;setBtns(false);return renderList()}
  const [di,ci]=[d,s.q[0]],h=cardHTML(di,ci);card.className=h.cls;card.innerHTML=h.html;
  $("pos").textContent=`${s.q.length} left`;setBtns(true);return renderList()}
 if(!order.length){card.className="card";card.innerHTML=`<p class="empty">${missOnly?"No missed cards in this deck — nice work.":"No cards match."}</p>`;$("pos").textContent="0 cards";$("score").textContent="";$("prog").style.width="0";setBtns(false);return renderList()}
 const [di,ci]=order[i],h=cardHTML(di,ci);card.className=h.cls;card.innerHTML=h.html;
 const m=st.marks[key(di,ci)];
 $("pos").textContent=`Card ${i+1} of ${order.length}${m===1?" · known":m===0?" · missed":""}`;
 const all=order.length,known=order.filter(([a,b])=>st.marks[key(a,b)]===1).length,missed=order.filter(([a,b])=>st.marks[key(a,b)]===0).length;
 $("score").textContent=`${known} known · ${missed} missed`;
 $("prog").style.width=(known/all*100)+"%";setBtns(true);
 renderList()}
function setBtns(on){["prev","bad","ok","next"].forEach(id=>$(id).disabled=!on)}
let listKey="";
function renderList(){
 const dk=DECKS[d],k=d+"|"+dk.cards.length;if(k===listKey)return;listKey=k;
 $("list").innerHTML=`<h2>All cards in ${esc(dk.label)}</h2>`+dk.cards.map(c=>{const g=sym(c);
  return g?`<details><summary><span>${esc(c[0])}</span><i class="lsym">${g}</i>${esc(c[1])}</summary><div class="la"><p class="a"><b>${esc(nameOf(c))}.</b></p>${fmtA(c[2])}<p class="a ref"><b>Reference:</b> ${linkRefs(esc(refOf(d,c)))}</p></div></details>`
          :`<details><summary><span>${esc(c[0])}</span>${esc(c[1])}</summary><div class="la">${figOf(c,1)}${fmtA(c[2])}<p class="a ref"><b>Reference:</b> ${linkRefs(esc(refOf(d,c)))}</p></div></details>`}).join("")+
 `<p class="foot">${dk.group==="Practice"?"Practice reports are made up (not real observations) and written in the format of AIM 7-1-28 and 7-1-29. Runway condition codes: AIM 4-3-8, 4-3-9 (RCAM). Chart Supplement cards: FAA Chart Supplement A/FD Legend (NC edition, 29 Oct–24 Dec 2026). Always use the current edition. Each card cites its source.":dk.group==="AIM"&&dk.ch!==7?"Source: FAA Aeronautical Information Manual (Basic with Change 3, effective July 9, 2026), as published on faa.gov. Each card cites the AIM paragraph it tests, plus the 14 CFR rule where one applies.":dk.group==="AIM"?"Source: FAA Aeronautical Information Manual, Chapter 7 (Safety of Flight), as published on faa.gov in December 2026. IFR-only procedures (approach minimums, lowest usable flight levels, cold-temperature airport corrections) are omitted.":dk.group==="SCAN CRAM"?"Built from the SCAN CRAM key and the past SCAN general-knowledge questions (2012–2021), checked against 14 CFR, 49 CFR Part 830, the AIM, the Chart Supplement legend and the FAA Aeronautical Chart User’s Guide. Each card names the rule it comes from.":dk.group==="Wx symbols"?"Sources: FAA-H-8083-28 Aviation Weather Handbook, Chapter 25 (Figs. 25-6 and 25-12 to 25-16); NWS Weather Prediction Center surface fronts and station-plot legends; NWS Ocean Prediction Center terminology; WMO code tables 4677 (present weather), 0200 (pressure tendency), 0509/0513/0515 (cloud types). Symbols redrawn for this app.":"Source: 14 CFR Part 91 (eCFR), current as of December 2026. IFR-only, large/turbine-aircraft, fractional-ownership, and foreign-aircraft rules are intentionally omitted."} Always verify against the current source before a checkride.</p>`}
function build(keepPos){
 test=null;order=pool();
 if(shuf)order=shuffled(order);
 if(!keepPos)i=0;if(i>=order.length)i=0;flip=false;render()}

/* ---------- multiple-choice test ---------- */
const valOf=c=>c[3]?nameOf(c):c[2];
function distract(di,ci){const c=DECKS[di].cards[ci],pic=!!c[3],right=valOf(c);
 if(c[6]&&c[6].length>=3)return shuffled(c[6]).slice(0,3);
 let pool=DECKS[di].cards.filter((x,k)=>k!==ci&&valOf(x)!==right&&!!x[3]===pic);
 if(pool.length<6)pool=pool.concat(DECKS.filter(o=>o.group===DECKS[di].group&&o!==DECKS[di]).flatMap(o=>o.cards).filter(x=>valOf(x)!==right&&!!x[3]===pic));
 const sec=x=>pic?String(x[3]).replace(/\d.*$/,"").split("_")[0]:(String(x[0]).match(/\d+(\.\d+)?/)||[""])[0],L=right.length;
 const sc=pool.map(x=>({v:valOf(x),s:Math.abs(Math.log((valOf(x).length+30)/(L+30)))+(sec(x)===sec(c)?(pic?-1:-.35):0)+Math.random()*.7})).sort((a,b)=>a.s-b.s);
 const out=[];for(const {v} of sc){if(!out.includes(v))out.push(v);if(out.length===3)break}return out}
function startTest(n,missed){let idx=DECKS[d].cards.map((c,ci)=>ci);if(missed)idx=idx.filter(ci=>st.marks[key(d,ci)]===0);
 idx=shuffled(idx).slice(0,n||idx.length);if(!idx.length)return;test={qs:idx,k:0,right:0,miss:[]};nextQ()}
function nextQ(){const ci=test.qs[test.k];if(ci==null){test.k=test.qs.length;test.opts=null;return}const c=DECKS[d].cards[ci];
 const w=distract(d,ci),r=c[7]||valOf(c);
 test.full=r!==valOf(c);test.opts=shuffled([{t:r,ok:true}].concat(w.map(t=>({t,ok:false}))));test.pick=null}
function renderTest(){const card=$("card"),t=test,dk=DECKS[d];card.className="card test";card.style.transform="";
 if(t.setup){const n=dk.cards.length,m=dk.cards.filter((c,ci)=>st.marks[key(d,ci)]===0).length;
  $("pos").textContent="Multiple-choice test";$("score").textContent=`${n} cards in deck`;$("prog").style.width="0";
  card.innerHTML=`<span class="side">Test · ${esc(dk.label)}</span><p class="q">Multiple-choice test</p><p class="a">Each question has four choices. Right answers mark the card “know it”; wrong answers mark it “don’t know”.</p><div class="donebtns">${[10,20].filter(x=>x<n).map(x=>`<button data-t="${x}">${x} questions</button>`).join("")}<button data-t="all" class="ok">All ${n}</button>${m?`<button data-t="missed">My ${m} missed</button>`:""}<button data-t="cancel">Cancel</button></div>`;return}
 const n=t.qs.length;$("prog").style.width=(t.k/n*100)+"%";$("score").textContent=`${t.right} correct`;
 if(t.k>=n){const pct=Math.round(t.right/n*100);$("pos").textContent="Test complete";$("prog").style.width="100%";
  card.innerHTML=`<span class="side">Results · ${esc(dk.label)}</span><p class="q">${t.right} / ${n} correct (${pct}%)${pct>=90?" 🎉":""}</p>${t.miss.length?`<p class="qs">Review what you missed:</p><ol class="mcmiss">${t.miss.map(ci=>{const c=dk.cards[ci];return `<li><b>${esc(c[3]?nameOf(c):c[1])}</b><br>${esc(valOf(c)).replace(/\*\*/g,"").replace(/\n/g,"<br>")} <span class="mute">(${esc(c[0])})</span></li>`}).join("")}</ol>`:""}<div class="donebtns">${t.miss.length?`<button data-t="retest" class="ok">Retest the ${t.miss.length} I missed</button>`:""}<button data-t="new">New test</button><button data-t="cancel">Back to flashcards</button></div>`;return}
 const ci=t.qs[t.k],c=dk.cards[ci],g=sym(c);$("pos").textContent=`Question ${t.k+1} of ${n}`;
 const L="ABCD";
 card.innerHTML=`<span class="side">Question ${t.k+1} of ${n}</span><span class="cite">${t.pick==null?"?":esc(c[0])}</span>${g?`<div class="sym" role="img" aria-label="Weather chart symbol">${g}</div><p class="q">${esc(c[1])}</p><p class="qs">Which is it?</p>`:`${figQ(c)?figOf(c):""}<p class="q">${esc(c[1])}</p>`}
 <div class="mc" role="group" aria-label="Choices">${t.opts.map((o,k)=>{const cls=t.pick==null?"":o.ok?" right":k===t.pick?" wrong":" dim";return `<button data-opt="${k}" class="${cls}"${t.pick!=null?" disabled":""}><b>${L[k]}</b><span>${esc(o.t).replace(/\n/g,"<br>")}</span></button>`}).join("")}</div>
 ${t.pick==null?"":`<p class="mcfb ${t.opts[t.pick].ok?"ok":"no"}">${t.opts[t.pick].ok?"✓ Correct.":"✕ Not quite."}${t.full?`</p><p class="a mcfull">${esc(valOf(c)).replace(/\*\*/g,"").replace(/\n/g,"<br>")}</p><p class="mcfb">`:""} <span>Reference: ${esc(refOf(d,c))}</span></p><div class="donebtns"><button data-t="next" class="ok">${t.k+1<n?"Next question ▶":"See results"}</button></div>`}`}
function testAct(e){const b=e.target.closest("button");if(!b)return;const t=test;
 if(b.dataset.opt!=null&&t.pick==null){t.pick=+b.dataset.opt;const ok=t.opts[t.pick].ok,ci=t.qs[t.k];st.marks[key(d,ci)]=ok?1:0;if(ok)t.right++;else t.miss.push(ci);save();render();
  const nb=$("card").querySelector('[data-t="next"]');if(nb)nb.scrollIntoView({block:"nearest",behavior:RM.matches?"auto":"smooth"});return}
 const a=b.dataset.t;if(!a)return;
 if(a==="next"){t.k++;nextQ()}
 else if(a==="cancel"){test=null;return build(true)}
 else if(a==="new"){test={setup:true}}
 else if(a==="retest"){const m=t.miss;test={qs:shuffled(m),k:0,right:0,miss:[]};nextQ()}
 else if(a==="all")startTest(0);else if(a==="missed")startTest(0,true);else if(/^\d+$/.test(a))startTest(+a);
 render();$("card").scrollIntoView({block:"nearest"})}

/* ---------- actions ---------- */
const go=n=>{if(useSets()){const s=sess();if(s.done||s.q.length<2){flip=false;return render()}if(n>0)s.q.push(s.q.shift());else s.q.unshift(s.q.pop());save();flip=false;return render()}
 if(!order.length)return;i=(i+n+order.length)%order.length;flip=false;render()};
const mark=v=>{const cur=current();if(!cur)return;const [di,ci]=cur;st.marks[key(di,ci)]=v;
 if(useSets()){const s=sess();const c=s.q.shift();
  if(v===1){if(!s.q.length)s.done=true}
  else{if(!s.miss.includes(c))s.miss.push(c);s.q.splice(Math.min(3,s.q.length),0,c)}
  save();flip=false;return render()}
 save();
 if(missOnly&&v===1){order.splice(i,1);if(i>=order.length)i=0;flip=false;render()}else go(1)};
// animated mark: card flies off to the side it was swiped (or the button's side)
function fling(v,fromX=0){
 const card=$("card");if(busy||!current())return;
 if(RM.matches){mark(v);return}
 busy=true;const dir=v?1:-1,w=card.offsetWidth;
 card.classList.remove("drag");card.dataset.dir=v?"r":"l";card.style.setProperty("--p",1);
 card.style.transition="transform .24s ease-in, opacity .24s ease-in";
 card.style.transform=`translateX(${dir*(w*1.25)}px) rotate(${dir*16}deg)`;card.style.opacity="0";
 setTimeout(()=>{card.style.transition="none";mark(v);card.style.transform="scale(.96)";card.style.opacity="0";
  requestAnimationFrame(()=>requestAnimationFrame(()=>{card.style.transition="transform .18s ease-out, opacity .18s ease-out";card.style.transform="";card.style.opacity="";
   setTimeout(()=>{card.style.transition="";busy=false},190)}))},240)}

/* ---------- swipe ---------- */
(()=>{const card=$("card");let g=null,eat=false;
 const thr=()=>Math.min(110,card.offsetWidth*.28);
 card.addEventListener("pointerdown",e=>{eat=false;if(busy||(e.pointerType==="mouse"&&e.button!==0)||e.target.closest("button,select,a")||!current())return;
  g={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId,on:false,dx:0}});
 card.addEventListener("pointermove",e=>{if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.on){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.2){g.on=true;try{card.setPointerCapture(e.pointerId)}catch(_){}card.classList.add("drag")}else if(Math.abs(dy)>14)g=null;return}
  e.preventDefault();g.dx=dx;card.style.transform=`translateX(${dx}px) rotate(${dx/24}deg)`;card.dataset.dir=dx>0?"r":"l";card.style.setProperty("--p",Math.min(1,Math.abs(dx)/thr()))});
 const end=e=>{if(!g||e.pointerId!==g.id)return;const G=g;g=null;if(!G.on)return;eat=true;
  const v=Math.abs(G.dx)/Math.max(1,performance.now()-G.t);
  if(Math.abs(G.dx)>thr()||(v>.55&&Math.abs(G.dx)>45))fling(G.dx>0?1:0);
  else{card.classList.remove("drag");card.style.transition="transform .2s ease-out";card.style.transform="";card.style.setProperty("--p",0);setTimeout(()=>{card.style.transition="";card.removeAttribute("data-dir")},200)}};
 card.addEventListener("pointerup",end);card.addEventListener("pointercancel",end);
 card.addEventListener("click",e=>{if(test)return testAct(e);const b=e.target.closest("button[data-act]");
  if(b){const s=sess(),a=b.dataset.act;
   if(a==="next")startSet(s.k+1,s);else if(a==="again")startSet(s.k,s);else if(a==="restart")startSet(0,s);
   else if(a==="missed"){s.q=shuf?shuffled(s.miss):s.miss.slice();s.miss=[];s.done=false;save()}
   flip=false;return render()}
  if(e.target.closest("a"))return;
  if(eat){eat=false;return}if(!current())return;flip=!flip;render()});
})();

/* ---------- controls ---------- */
/* ---------- figure lightbox ---------- */
document.addEventListener("click",e=>{const a=e.target.closest("a.figa");if(!a)return;e.preventDefault();e.stopPropagation();
 const lb=document.createElement("div");lb.className="lb";lb.setAttribute("role","dialog");lb.setAttribute("aria-label","Figure");
 const im=a.querySelector("img"),cap=a.parentNode.querySelector("figcaption");
 lb.innerHTML=`<img src="${a.getAttribute("href")}" alt="${esc(im?im.alt:"")}"><p>${cap?esc(cap.textContent):""}</p><button type="button">Close ✕</button>`;
 const close=()=>{lb.remove();document.removeEventListener("keydown",k,true)},k=ev=>{if(ev.key==="Escape"){ev.stopPropagation();close()}};
 lb.addEventListener("click",close);document.addEventListener("keydown",k,true);document.body.appendChild(lb);lb.querySelector("button").focus()},true);
$("card").addEventListener("keydown",e=>{if(test)return;if((e.key===" "||e.key==="Enter")&&e.target===$("card")){e.preventDefault();if(current()){flip=!flip;render()}}});
document.addEventListener("keydown",e=>{if(/calc|wx/.test(document.body.dataset.mode||"")||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey)return;
 if(test){if(test.opts&&test.pick==null){const k="1234abcd".indexOf(e.key.toLowerCase())%4;if(k>=0&&"1234abcdABCD".includes(e.key)&&test.opts[k]){e.preventDefault();$("card").querySelector(`[data-opt="${k}"]`).click()}}
  else if((e.key==="Enter"||e.key==="ArrowRight")&&$("card").querySelector('[data-t="next"]')){e.preventDefault();$("card").querySelector('[data-t="next"]').click()}return}
 if(e.key==="ArrowRight")go(1);else if(e.key==="ArrowLeft")go(-1);
 else if(e.key==="k"||e.key==="K")fling(1);else if(e.key==="d"||e.key==="D")fling(0);
 else if(e.key===" "&&e.target===document.body){e.preventDefault();if(current()){flip=!flip;render()}}});
$("testbtn").onclick=()=>{search="";$("q").value="";test={setup:true};render();$("card").scrollIntoView({block:"nearest"})};
$("prev").onclick=()=>go(-1);$("next").onclick=()=>go(1);
$("ok").onclick=()=>fling(1);$("bad").onclick=()=>fling(0);
$("setsel").onchange=e=>{startSet(+e.target.value);flip=false;render()};
$("grp").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const di=inGrp(b.dataset.g)[0];if(di==null)return;d=di;st.d=d;save();search="";$("q").value="";build()});
$("dks").addEventListener("click",e=>{const b=e.target.closest(".dk");if(!b)return;d=+b.dataset.d;st.d=d;save();search="";$("q").value="";build()});
const tog=(id,f)=>{$(id).onclick=()=>{const v=f();$(id).setAttribute("aria-pressed",v);build()};};
$("sets").setAttribute("aria-pressed",setOn);$("shuf").setAttribute("aria-pressed",shuf);
tog("sets",()=>{setOn=!setOn;st.setMode=setOn;save();$("msg").textContent=setOn?"Studying in sets of about 10. Cards you don’t know come back until you know them.":"Studying the whole deck in one pass.";return setOn});
tog("shuf",()=>{shuf=!shuf;st.shuf=shuf;if(setOn&&!search){const s=sess();if(!s.done){s.q=shuf?shuffled(s.q):(s.sets[s.k]||[]).filter(ci=>s.q.includes(ci));save()}}return shuf});
tog("miss",()=>missOnly=!missOnly);tog("rev",()=>rev=!rev);
$("reset").onclick=()=>{DECKS[d].cards.forEach((c,ci)=>delete st.marks[key(d,ci)]);delete st.sess[d];save();listKey="";$("msg").textContent=`Progress cleared for ${DECKS[d].label}.`;build()};
$("q").addEventListener("input",e=>{search=e.target.value.trim();build()});
$("copy").onclick=async()=>{const dk=DECKS[d],pic=dk.cards.some(c=>c[3]);
 const t=dk.cards.map(c=>[c[3]?sym(c).replace(/\s+/g," "):c[1],(c[3]?nameOf(c)+" — ":"")+c[2]+" ("+refOf(d,c)+")",c[0]].map(x=>x.replace(/\n/g,"<br>").replace(/\t/g," ")).join("\t")).join("\n");
 try{await navigator.clipboard.writeText(t);$("msg").textContent=`Copied ${dk.cards.length} cards as tab-separated text (Front ⇥ Back ⇥ Tag). `+(pic?"Picture cards copy the drawing as SVG: in Anki tick “Allow HTML in fields”. Quizlet can’t import the pictures.":"Paste into Quizlet Import or a .txt for Anki.")}
 catch(e){$("msg").textContent="Copy was blocked here — open the page in a browser tab and try again."}};
build(true);

// Keep the deck name from running under the citation badge on narrow screens
(()=>{const card=document.getElementById("card");if(!card)return;
const fit=()=>{const s=card.querySelector(":scope>.side"),t=card.querySelector(":scope>.cite");if(!s)return;s.style.maxWidth="";if(!t)return;
 const sr=s.getBoundingClientRect(),tr=t.getBoundingClientRect();if(sr.width&&tr.width&&sr.right>tr.left-8)s.style.maxWidth=Math.max(60,tr.left-sr.left-10)+"px"};
new MutationObserver(fit).observe(card,{childList:true});addEventListener("resize",fit);fit()})();
