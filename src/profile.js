/* ---------- profiles (separate progress per person) + backup / restore ---------- */
const PFK="scan_profiles";
const PF=(()=>{let L=null;try{L=JSON.parse(localStorage.getItem(PFK)||"null")}catch(e){}
 if(!L||!Array.isArray(L.list)||!L.list.length)L={cur:"",list:[{id:"",name:"Me"}]};
 if(!L.list.some(p=>p.id===L.cur))L.cur=L.list[0].id;return L})();
const SFX=PF.cur?"@"+PF.cur:"";   // the first profile keeps the original storage keys, so existing progress stays
const PKEYS=["p91vfr_v1","scan_calc_v1","scan_wx_v1"];
// ask the browser not to evict this site's storage (helps on iOS / when space is low)
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}
(()=>{
const pfsave=()=>{try{localStorage.setItem(PFK,JSON.stringify(PF))}catch(e){}};
const cur=()=>PF.list.find(p=>p.id===PF.cur);
const E=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const btn=document.getElementById("pfbtn");if(!btn)return;
btn.textContent="👤 "+cur().name;
const dlg=document.createElement("dialog");dlg.className="pfdlg";document.body.appendChild(dlg);
function backup(){const o={app:"scanimals",v:1,name:cur().name,date:new Date().toISOString(),data:{}};
 for(const k of PKEYS){const v=localStorage.getItem(k+SFX);if(v)o.data[k]=JSON.parse(v)}
 return "SCANIMALS1:"+btoa(unescape(encodeURIComponent(JSON.stringify(o))))}
function restore(txt){txt=String(txt||"").trim();let o;
 try{const b=txt.startsWith("SCANIMALS1:")?txt.slice(11):txt;o=JSON.parse(decodeURIComponent(escape(atob(b.replace(/\s+/g,"")))))}catch(e){try{o=JSON.parse(txt)}catch(e2){return "That isn't a Scanimals backup code."}}
 if(!o||o.app!=="scanimals"||!o.data)return "That isn't a Scanimals backup code.";
 for(const k of PKEYS){if(o.data[k])localStorage.setItem(k+SFX,JSON.stringify(o.data[k]));else localStorage.removeItem(k+SFX)}
 return ""}
function known(){try{const s=JSON.parse(localStorage.getItem(PKEYS[0]+SFX)||"{}");return Object.values(s.marks||{}).filter(x=>x===1).length}catch(e){return 0}}
function view(msg=""){
 dlg.innerHTML=`<form method="dialog" class="pfx"><button aria-label="Close">✕</button></form>
 <h2>Who's studying?</h2>
 <p class="pfn">Each profile keeps its own progress on this device. Progress is saved on this device only, so make a backup before you switch phones or delete the Home Screen app.</p>
 <div class="pfl">${PF.list.map(p=>`<button data-sw="${E(p.id)}" aria-pressed="${p.id===PF.cur}">${p.id===PF.cur?"✓ ":""}${E(p.name)}</button>`).join("")}<button data-a="add">＋ Add person</button></div>
 <div class="pfr"><button data-a="ren">Rename “${E(cur().name)}”</button>${PF.list.length>1?`<button data-a="del" class="bad">Delete “${E(cur().name)}”</button>`:""}</div>
 <h3>Backup for ${E(cur().name)} <small>(${known()} cards known)</small></h3>
 <div class="pfr"><button data-a="copy" class="ok">Copy backup code</button><button data-a="file">Save backup file</button></div>
 <h3>Restore</h3>
 <textarea id="pftxt" rows="3" placeholder="Paste a backup code here" autocomplete="off" spellcheck="false"></textarea>
 <div class="pfr"><button data-a="rest">Restore code</button><label class="pff">Open backup file<input type="file" id="pffile" accept=".txt,text/plain"></label></div>
 <p class="pfm" role="status">${E(msg)}</p>`;
 if(!dlg.open)(dlg.showModal?dlg.showModal():dlg.setAttribute("open",""))}
btn.addEventListener("click",()=>view());
dlg.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.sw!=null){if(b.dataset.sw!==PF.cur){PF.cur=b.dataset.sw;pfsave();location.reload()}return}
 const a=b.dataset.a;
 if(a==="add"){const n=(prompt("Name for the new profile:")||"").trim().slice(0,24);if(!n)return;const id="p"+Date.now().toString(36);PF.list.push({id,name:n});PF.cur=id;pfsave();location.reload()}
 else if(a==="ren"){const n=(prompt("New name:",cur().name)||"").trim().slice(0,24);if(!n)return;cur().name=n;pfsave();btn.textContent="👤 "+n;view("Renamed.")}
 else if(a==="del"){if(!confirm(`Delete “${cur().name}” and all of its progress on this device? This can't be undone.`))return;for(const k of PKEYS)localStorage.removeItem(k+SFX);
  PF.list=PF.list.filter(p=>p.id!==PF.cur);PF.cur=PF.list[0].id;pfsave();location.reload()}
 else if(a==="copy"){const c=backup();try{await navigator.clipboard.writeText(c);view("Backup code copied. Paste it somewhere safe (Notes, an email to yourself).")}
  catch(err){view("Copy was blocked. Select and copy the code below.");document.getElementById("pftxt").value=c;document.getElementById("pftxt").select()}}
 else if(a==="file"){const c=backup(),u=URL.createObjectURL(new Blob([c],{type:"text/plain"})),l=document.createElement("a");
  l.href=u;l.download=`scanimals-${cur().name.replace(/[^\w-]+/g,"_")}-${new Date().toISOString().slice(0,10)}.txt`;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);view("Backup file saved.")}
 else if(a==="rest"){const t=document.getElementById("pftxt").value;if(!t.trim())return view("Paste a backup code first.");
  if(!confirm(`Replace ${cur().name}'s progress on this device with this backup?`))return;const err=restore(t);if(err)return view(err);location.reload()}});
dlg.addEventListener("change",e=>{if(e.target.id!=="pffile"||!e.target.files[0])return;const r=new FileReader();
 r.onload=()=>{if(!confirm(`Replace ${cur().name}'s progress on this device with this backup?`))return;const err=restore(r.result);if(err)return view(err);location.reload()};r.readAsText(e.target.files[0])});
})();
