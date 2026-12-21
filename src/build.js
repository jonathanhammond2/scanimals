// Builds ../index.html from original.html + symbols.js + wxdecks.js + app.js + app.css
const fs=require("fs"),path=require("path");const R=f=>fs.readFileSync(path.join(__dirname,f),"utf8");
const SYM=require("./symbols.js"),WX=require("./wxdecks.js");
let s=R("original.html");
const rep=(a,b)=>{const n=s.split(a).length-1;if(n!==1)throw new Error("expected 1 match, got "+n+": "+a.slice(0,60));s=s.replace(a,()=>b)};
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// 1. deck data
const m=s.match(/const DECKS=(\[.*?\]);\n/s);const ORIG=JSON.parse(m[1]);const CRAM=require("./cramdecks.js"),AIM=require("./aimdecks.js"),PRAC=require("./practicedecks.js");
for(const dk of ORIG)if(dk.group==="AIM Ch 7"){dk.group="AIM";dk.ch=7;dk.label=dk.label.replace("AIM · ","Ch 7 · ")}
const ALL=ORIG.concat(WX,CRAM,AIM,PRAC);
const ADD=require("./additions.js"),FIX=require("./fixes.js");
for(const f of FIX){let hit=0;for(const dk of ORIG)for(const c of dk.cards)if(c[1]===f.q){hit++;
 const oldHTML=`<summary><span>${esc(c[0])}</span>${esc(c[1])}</summary><p>${esc(c[2])} (${esc(dk.pre+c[0])})</p>`;
 if(f.cite)c[0]=f.cite;if(f.q2)c[1]=f.q2;c[2]=f.a;if(f.ref)c[4]=f.ref;
 rep(oldHTML,`<summary><span>${esc(c[0])}</span>${esc(c[1])}</summary><p>${esc(c[2]).replace(/\n/g,"<br>")} (${esc(c[4]||dk.pre+c[0])})</p>`)}
 if(hit!==1)throw new Error("fix matched "+hit+": "+f.q)}
for(const di in ADD)ALL[di].cards.push(...ADD[di]);
for(const dk of WX)for(const c of dk.cards)if(c[3]&&!SYM.get(c[3]))throw new Error("missing symbol "+c[3]);
const total=ALL.reduce((n,dk)=>n+dk.cards.length,0);
// 2. script: data + symbols + app logic
const a=s.indexOf("<script>\n{\nconst DECKS="),b=s.indexOf("}\n</script>",a)+"}\n</script>".length;
const symSrc=R("symbols.js").replace(/^if\(typeof module.*$/m,"");
s=s.slice(0,a)+"<script>\n{\nconst DECKS="+JSON.stringify(ALL)+";\n"+symSrc+"\n"+R("profile.js")+"\n"+R("app.js")+"\n"+R("calcengine.js").replace(/^if\(typeof module.*$/m,"")+"\n"+R("calc.js")+"\n"+R("wxengine.js").replace(/^if\(typeof module.*$/m,"")+"\n"+R("wxgen.js")+"}\n</script>"+s.slice(b);
// 3. markup
rep(`<div class="meta"><span id="pos">–</span><span id="score">–</span></div>`,
 `<div class="meta"><select id="setsel" aria-label="Choose a set" hidden></select><span id="pos">–</span><span id="score">–</span></div>`);
rep(`<button id="prev">◀ Prev</button>
<button id="bad" class="bad">Missed</button>
<button id="ok" class="ok">Got it</button>
<button id="next">Next ▶</button>`,
`<button id="prev" aria-label="Previous card">◀<span class="wide"> Prev</span></button>
<button id="bad" class="bad">✕ Don’t know</button>
<button id="ok" class="ok">✓ Know it</button>
<button id="next" aria-label="Next card"><span class="wide">Next </span>▶</button>`);
rep(`<button id="shuf" aria-pressed="false">Shuffle</button>`,`<button id="testbtn" class="tb">Multiple-choice test</button>
<button id="sets" aria-pressed="true">Sets of 10</button>
<button id="shuf" aria-pressed="false">Shuffle</button>`);
rep(`Scroll down to see all 580 cards`,`Scroll down to see all ${total} cards`);
rep(`<title>VFR Study Flashcards</title>`,`<title>Scanimals</title>`);
rep(`<h1>VFR study cards</h1>`,`<div class="top"><div class="brand"><h1>Scanimals</h1><button id="pfbtn" class="pfbtn" aria-label="Profiles and backup">👤</button></div><div class="mode" id="mode" role="tablist" aria-label="Section"><button role="tab" data-m="gk" aria-selected="true">GK</button><button role="tab" data-m="calc" aria-selected="false">Calculations</button><button role="tab" data-m="wx" aria-selected="false">METAR/TAF</button></div></div>`);
rep(`<nav class="dks" id="dks" aria-label="Decks"></nav>`,`<nav class="dks" id="dks" aria-label="Decks"></nav>\n<section class="calc" id="calc" aria-label="Calculations"></section>\n<section class="calc wxg" id="wxg" aria-label="METAR and TAF decoding"></section>`);
rep(`apple-mobile-web-app-title" content="SCAN"`,`apple-mobile-web-app-title" content="Scanimals"`);
// 4. CSS
rep(`.ctl{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px}`,R("app.css")+R("calc.css"));
rep(`@media(max-width:600px){.ctl{grid-template-columns:repeat(2,minmax(0,1fr))}.card{min-height:52vh}}`,``);
// 5. static (no-script) list: append the new decks
const st=WX.concat(CRAM,AIM,PRAC).map(dk=>`<h2>${esc(dk.title)}</h2>`+dk.cards.map(c=>`<details><summary><span>${esc(c[0])}</span>${c[3]?`<i class="lsym">${SYM.get(c[3])}</i>`:""}${esc(c[1])}</summary><p>${c[5]?`<b>${esc(c[5])}.</b> `:""}${esc(c[2]).replace(/\n/g,"<br>")} (${esc(c[4])})</p></details>`).join("")).join("");
const li=s.indexOf('<section class="list" id="list">'),le=s.indexOf("</section>",li);
// added cards go at the end of their deck's static list (before the next deck heading)
let heads=[...s.slice(li,le).matchAll(/<h2>/g)].map(x=>li+x.index);
for(const di of Object.keys(ADD).map(Number).sort((x,y)=>y-x)){const at=di+1<heads.length?heads[di+1]:le;
 const html=ADD[di].map(c=>`<details><summary><span>${esc(c[0])}</span>${esc(c[1])}</summary><p>${esc(c[2])} (${esc(c[4])})</p></details>`).join("");
 s=s.slice(0,at)+html+s.slice(at)}
const le2=s.indexOf("</section>",li);
s=s.slice(0,le2)+st+s.slice(le2);
fs.writeFileSync(path.join(__dirname,"..","index.html"),s);
console.log("built index.html:",s.length,"bytes,",ALL.length,"decks,",total,"cards");
