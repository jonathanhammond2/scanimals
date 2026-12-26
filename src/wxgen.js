// explanation markup: **bold**, `code`, \n = new line
const whyH=t=>esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\n/g,"<br>");
/* ---------- METAR/TAF decode section (UI) ---------- */
(()=>{
const KEY="scan_wx_v1"+SFX;let ws={};try{ws=JSON.parse(localStorage.getItem(KEY)||"{}")}catch(e){ws={}}
const wsave=()=>{try{localStorage.setItem(KEY,JSON.stringify(ws))}catch(e){}};
const ns=()=>10000+Math.floor(Math.random()*89999);
ws.kind=ws.kind==="taf"?"taf":"metar";ws.seed=ws.seed||{};if(!ws.seed.metar)ws.seed.metar=ns();if(!ws.seed.taf)ws.seed.taf=ns();
ws.ans=ws.ans||{};ws.tot=ws.tot||{n:0,ok:0};
const root=$("wxg");let showDec=false,cur=null;
const id=()=>ws.kind+ws.seed[ws.kind];
function gen(){cur=ws.kind==="taf"?WXE.genTaf(ws.seed.taf):WXE.genMetar(ws.seed.metar)}
function draw(){if(!cur||cur.seed!==ws.seed[ws.kind]||cur.kind!==ws.kind)gen();
 const A=ws.ans[id()]||{},n=cur.qs.length,done=Object.keys(A).length,right=cur.qs.filter((q,i)=>A[i]===q.ans).length;
 root.innerHTML=`<div class="ctabs" role="tablist">${[["metar","METAR"],["taf","TAF"]].map(([k,t])=>`<button role="tab" data-k="${k}" aria-selected="${k===ws.kind}">${t}</button>`).join("")}</div>
 <div class="sc-bar"><span>Practice ${ws.kind.toUpperCase()} <b>#${ws.seed[ws.kind]}</b></span><button data-c="new">New ${ws.kind.toUpperCase()}</button></div>
 <pre class="wx-rep" aria-label="Report to decode">${esc(cur.rep)}</pre>
 <p class="sc-sub">Decode it in your head or on paper first, then answer. Tap an option; the explanation shows after you pick.</p>
 <ol class="wx-qs">${cur.qs.map((q,i)=>{const p=A[i];return `<li><p class="wq">${esc(q.q)}</p><div class="wo">${q.opts.map((o,j)=>`<button data-q="${i}" data-o="${j}" class="${p==null?"":j===q.ans?"ok":j===p?"bad":"dim"}"${p!=null?" disabled":""}>${esc(o)}</button>`).join("")}</div>${p!=null?`<p class="wy ${p===q.ans?"ok":"bad"}">${p===q.ans?"✓ Correct.":"✕ Not quite."} ${whyH(q.why)} <span class="wc">${linkRefs(esc(q.cite))}</span></p>`:""}</li>`}).join("")}</ol>
 <p class="sc-msg">${done?`${right} of ${done} answered correct${done===n?(right===n?" 🎉":""):` · ${n-done} to go`}.`:""} All-time: ${ws.tot.ok} / ${ws.tot.n}.</p>
 <div class="sc-act"><button data-c="dec" class="${showDec?"on":""}">${showDec?"Hide full decode":"Show full decode"}</button><button data-c="new" class="ok">New ${ws.kind.toUpperCase()} ▶</button></div>
 ${showDec?`<div class="sc-tw"><table class="sc-t wx-dec"><thead><tr><th>Code</th><th>Meaning</th></tr></thead><tbody>${cur.dec.map(([t,x])=>`<tr><td><code>${esc(t)}</code></td><td>${esc(x)}</td></tr>`).join("")}</tbody></table></div>
 ${cur.kind==="metar"?`<p class="sc-sub">Flight category: <b>${cur.cat}</b> (AIM 7-1-7).</p>`:""}`:""}
 <p class="sc-note">Made-up reports, not real weather. Written in the format of AIM 7-1-28 (Key to TAF and METAR) and AIM 7-1-29; flight categories per AIM 7-1-7. ${ws.kind==="taf"?"Follows NWS TAF rules: no BECMG, no PROB40, no PROB30 in the first 9 hours, SKC not CLR, P6SM for over 6 miles.":"METAR winds are true; ATIS and tower winds are magnetic."}</p>`}
root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.k){ws.kind=b.dataset.k;showDec=false;wsave();return draw()}
 if(b.dataset.q!=null){const A=ws.ans[id()]=ws.ans[id()]||{},i=+b.dataset.q;if(A[i]!=null)return;A[i]=+b.dataset.o;ws.tot.n++;if(A[i]===cur.qs[i].ans)ws.tot.ok++;
  const keys=Object.keys(ws.ans);if(keys.length>60)delete ws.ans[keys[0]];wsave();return draw()}
 const c=b.dataset.c;if(c==="new"){ws.seed[ws.kind]=ns();showDec=false;wsave();draw();return root.scrollIntoView({block:"start"})}
 if(c==="dec"){showDec=!showDec;draw()}});
document.addEventListener("modechange",()=>{if(document.body.dataset.mode==="wx")draw()});
if(document.body.dataset.mode==="wx")draw();
})();
