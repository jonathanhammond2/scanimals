// Weather chart symbol drawings (SVG strings). Shapes follow WMO code 4677 / CL-CM-CH tables,
// NWS WPC & OPC legends and FAA-H-8083-28 Ch 25. Drawn on a light "chart" tile.
const SYM=(()=>{
const INK="#10202f",BLUE="#1537d6",RED="#e0141e",PURP="#9a28d0",BRN="#b5651d",ORG="#e57a00",YEL="#d8b400";
const f=n=>+n.toFixed(1);
const L=(x1,y1,x2,y2,c=INK,w=3.6)=>`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const P=(d,c=INK,w=3.6,fill="none")=>`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const F=(d,c=INK)=>`<path d="${d}" fill="${c}"/>`;
const C=(x,y,r,c=INK,w=3.6,fill="none")=>`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`;
const dot=(x,y,r=5.6,c=INK)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c}"/>`;
const T=(x,y,s,sz=22,c=INK,anchor="middle",wt=700)=>`<text x="${x}" y="${y}" font-family="Inter,Arial,sans-serif" font-size="${sz}" font-weight="${wt}" fill="${c}" text-anchor="${anchor}">${s}</text>`;
// comma (drizzle): round head with a tail curling down-left
const comma=(x,y,s=1)=>dot(x,y,5.4*s)+F(`M${f(x+5.3*s)},${f(y)} C${f(x+5.6*s)},${f(y+8*s)} ${f(x+1*s)},${f(y+13*s)} ${f(x-5*s)},${f(y+15.5*s)} C${f(x-1.5*s)},${f(y+11*s)} ${f(x-0.5*s)},${f(y+7*s)} ${f(x-1*s)},${f(y+4.8*s)} Z`);
// six-armed snow star
const star=(x,y,r=7,w=3.2,c=INK)=>[90,30,150].map(a=>{const t=a*Math.PI/180,dx=Math.cos(t)*r,dy=Math.sin(t)*r;return L(x-dx,y-dy,x+dx,y+dy,c,w)}).join("");
const head=(x,y,dx,dy,s=9,c=INK)=>{const m=Math.hypot(dx,dy),ux=dx/m,uy=dy/m,px=-uy,py=ux;
 return F(`M${f(x)},${f(y)} L${f(x-ux*s+px*s*.5)},${f(y-uy*s+py*s*.5)} L${f(x-ux*s-px*s*.5)},${f(y-uy*s-py*s*.5)} Z`,c)};
const arrow=(x1,y1,x2,y2,c=INK,w=3.4)=>{const dx=x2-x1,dy=y2-y1,m=Math.hypot(dx,dy);return L(x1,y1,x2-dx/m*5,y2-dy/m*5,c,w)+head(x2,y2,dx,dy,10,c)};
// shower triangle (point down) — open, optional bar, optional fill
const vtri=(x,y,w,h,bar=false)=>P(`M${f(x-w/2)},${f(y)} L${f(x+w/2)},${f(y)} L${f(x)},${f(y+h)} Z`)+(bar?L(x-w*.34,y+h*.32,x+w*.34,y+h*.32):"");
const utri=(x,y,w,h,fill=false)=>P(`M${f(x-w/2)},${f(y+h)} L${f(x+w/2)},${f(y+h)} L${f(x)},${f(y)} Z`,INK,3.4,fill?INK:"none");
// thunderstorm glyph: top bar, stem, lightning zig ending in an arrowhead. heavy = extra zig
const ts=(x,y,s=1,heavy=false)=>{const X=v=>x+v*s,Y=v=>y+v*s;
 let o=L(X(0),Y(0),X(30),Y(0))+L(X(6),Y(0),X(6),Y(46));
 if(!heavy)o+=P(`M${X(27)},${Y(0)} L${X(14)},${Y(22)} L${X(30)},${Y(42)}`)+head(X(33),Y(46),16,20,10);
 else o+=P(`M${X(27)},${Y(0)} L${X(15)},${Y(14)} L${X(28)},${Y(24)} L${X(17)},${Y(40)}`)+head(X(14),Y(46),-11,16,10);
 return o};
const svg=(w,h,body,cls="")=>`<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"${cls?` class="${cls}"`:""}>${body}</svg>`;
const G=b=>svg(100,100,b);

// ---------- present weather (WMO ww) ----------
const freezeLoop=(inner)=>P("M42,42 C36,31 17,35 17,50 C17,64 35,68 44,57 C52,45 62,37 72,43 C81,49 81,60 73,64")+inner;
const W={
 ww04:G(L(28,78,28,38)+P("M28,38 C33,28 39,28 44,38 C49,48 55,48 60,38 C65,28 71,28 76,38")),
 ww05:G(P("M50,50 C42,36 20,36 20,50 C20,64 42,64 50,50 C58,36 80,36 80,50 C80,64 58,64 50,50")),
 ww06:G(P("M62,30 C56,22 38,24 40,37 C42,49 62,49 62,63 C62,76 44,78 37,70")),
 ww07:G(P("M62,30 C56,22 38,24 40,37 C42,49 62,49 62,63 C62,76 44,78 37,70")+arrow(50,86,50,14)),
 ww09:G(P("M14,22 C4,38 4,62 14,78")+P("M86,22 C96,38 96,62 86,78")+P("M56,32 C51,25 36,27 38,38 C40,48 56,48 56,60 C56,71 41,73 35,66")+arrow(26,50,80,50)),
 ww10:G(L(18,42,82,42)+L(18,58,82,58)),
 ww13:G(P("M64,20 L36,50 L60,74")+head(66,82,7,9,11)),
 ww17:G(ts(32,26,1.15)),
 ww18:G(P("M28,24 L50,36 L72,24 L50,82 Z")),
 ww19:G(P("M38,18 C52,36 52,64 38,82")+P("M62,18 C48,36 48,64 62,82")),
 ww25:G(dot(40,30)+vtri(40,44,32,36)+P("M70,22 L78,22 L78,82 L70,82")),
 ww36:G(arrow(14,50,86,50)+arrow(50,16,50,84)),
 ww38:G(arrow(14,50,86,50)+arrow(50,84,50,16)),
 ww45:G(L(18,34,82,34)+L(18,50,82,50)+L(18,66,82,66)),
 ww49:G(L(14,30,86,30)+L(14,50,86,50)+L(14,70,86,70)+P("M30,30 L50,70 L70,30")+F("M40,50 L60,50 L50,70 Z")),
 ww51:G(comma(36,44)+comma(64,44)),
 ww53:G(comma(50,28)+comma(34,54)+comma(66,54)),
 ww55:G(comma(50,18)+comma(30,42)+comma(70,42)+comma(50,64)),
 ww56:G(freezeLoop(comma(30,46,.9))),
 ww58:G(comma(50,26)+dot(50,66)),
 ww60:G(dot(50,50,7)),
 ww61:G(dot(34,50,7)+dot(66,50,7)),
 ww63:G(dot(50,34,7)+dot(34,62,7)+dot(66,62,7)),
 ww65:G(dot(50,24,7)+dot(30,50,7)+dot(70,50,7)+dot(50,76,7)),
 ww66:G(freezeLoop(dot(31,50,6))),
 ww68:G(dot(50,32,7)+star(50,66,9)),
 ww71:G(star(32,50,10)+star(68,50,10)),
 ww73:G(star(50,30,10)+star(31,64,10)+star(69,64,10)),
 ww75:G(star(50,20,10)+star(28,50,10)+star(72,50,10)+star(50,80,10)),
 ww76:G(L(26,50,74,50)+head(16,50,-1,0,12)+head(84,50,1,0,12)),
 ww77:G(L(14,58,86,58)+P("M38,60 L62,60 L50,38 Z")),
 ww79:G(utri(50,24,52,48)+dot(50,58,5)),
 ww80:G(dot(50,24,7)+vtri(50,40,40,44)),
 ww81:G(dot(50,24,7)+vtri(50,40,40,44,true)),
 ww85:G(star(50,24,10)+vtri(50,40,40,44)),
 ww87:G(utri(50,12,30,24)+vtri(50,42,40,44)),
 ww89:G(utri(50,12,30,24,true)+vtri(50,42,40,44)),
 ww95r:G(dot(40,20,6.4)+ts(32,36,1.08)),
 ww95s:G(star(40,20,9)+ts(32,36,1.08)),
 ww96:G(utri(40,10,22,18)+ts(32,36,1.08)),
 ww97:G(dot(34,20,6)+L(41,27,51,13,INK,3)+star(58,20,8)+ts(32,36,1.08,true)),
 ww99:G(utri(40,10,22,18)+ts(32,36,1.08,true)),
};

// ---------- station model ----------
const SC=(x,y,r=15,k="clear")=>{const o=C(x,y,r);
 const q=(a0,a1)=>{const t0=(a0-90)*Math.PI/180,t1=(a1-90)*Math.PI/180;return `M${x},${y} L${f(x+r*Math.cos(t0))},${f(y+r*Math.sin(t0))} A${r},${r} 0 ${a1-a0>180?1:0} 1 ${f(x+r*Math.cos(t1))},${f(y+r*Math.sin(t1))} Z`};
 switch(k){
  case"few":return o+L(x,y-r,x,y+r);
  case"sct":return o+F(q(0,90));
  case"bkn50":return o+F(q(0,180));
  case"bkn75":return o+F(q(0,270));
  case"ovc":return C(x,y,r,INK,3.6,INK);
  case"obsc":{const d=r*.707;return o+L(x-d,y-d,x+d,y+d)+L(x-d,y+d,x+d,y-d)}
  case"miss":return o+P(`M${x-r*.55},${y+r*.8} L${x-r*.55},${y-r*.75} L${x},${y+r*.15} L${x+r*.55},${y-r*.75} L${x+r*.55},${y+r*.8}`,INK,3);
  default:return o}};
// wind barb: from = direction wind blows FROM (deg true); kt rounded to 5
const barb=(x,y,from,kt,r=11,len=62)=>{
 const t=from*Math.PI/180,ux=Math.sin(t),uy=-Math.cos(t),px=-uy,py=ux; // outward unit; right-hand perpendicular
 const sx=x+ux*r,sy=y+uy*r,ex=x+ux*(r+len),ey=y+uy*(r+len);
 let o=L(sx,sy,ex,ey);let pos=0,k=Math.round(kt/5)*5;const B=22,step=8.5;
 const at=d=>[ex-ux*d,ey-uy*d];
 while(k>=50){const[a,b]=at(pos),[c,d]=at(pos+10);o+=F(`M${f(a)},${f(b)} L${f(a+px*B+ux*3)},${f(b+py*B+uy*3)} L${f(c)},${f(d)} Z`);pos+=13;k-=50}
 while(k>=10){const[a,b]=at(pos);o+=L(a,b,a+px*B+ux*7,b+py*B+uy*7);pos+=step;k-=10}
 if(k>=5){if(pos===0)pos=step;const[a,b]=at(pos);o+=L(a,b,a+px*B*.5+ux*3.5,b+py*B*.5+uy*3.5)}
 return o};
const tend={ // pressure tendency glyphs in a 0..30 box (x,y offset)
 a0:"M0,22 L12,4 L24,16",   // rising then falling (net same/higher)
 a1:"M0,22 L12,6 L26,6",    // rising then steady
 a2:"M2,24 L24,2",          // rising steadily
 a3:"M0,10 L8,22 L26,2",    // falling before greater rise
 a4:"M0,13 L26,13",         // steady
 a5:"M0,4 L14,22 L24,12",   // falling before lesser rise
 a6:"M0,4 L12,20 L26,20",   // falling then steady
 a7:"M2,2 L24,24",          // falling steadily
 a8:"M0,16 L8,4 L26,24"};   // rising before greater fall
const TG=(k,x,y,s=1,w=3.6)=>`<g transform="translate(${x},${y}) scale(${s})">${P(tend[k],INK,w/s)}</g>`;
const S={};
["clear","few","sct","bkn50","bkn75","ovc","obsc","miss"].forEach(k=>S["sky_"+k]=G(SC(50,50,24,k)));
S.calm=G(C(50,50,13)+C(50,50,24));
S.w_s5=svg(100,120,SC(50,32,11)+barb(50,32,180,5));
S.w_ne25=G(SC(34,66,11)+barb(34,66,45,25));
S.w_w75=svg(120,100,SC(100,62,11)+barb(100,62,270,75,11,72));
S.w_n10=svg(100,120,SC(50,90,11)+barb(50,90,360,10));
S.w_sw50=G(SC(70,32,11)+barb(70,32,225,50));
S.w_e15=svg(120,100,SC(22,50,11)+barb(22,50,90,15,11,70));
S.w_nw65=svg(110,110,SC(74,74,11)+barb(74,74,315,65,11,70));
Object.keys(tend).forEach(k=>S["pt_"+k]=G(TG(k,20,20,2.2)));
// full station plots
const plot=(o)=>{let b="";const x=150,y=110;
 b+=(o.wind&&o.wind[1]?SC(x,y,13,o.sky)+barb(x,y,o.wind[0],o.wind[1],13,62):SC(x,y,11,o.sky)+C(x,y,19));
 if(o.t!=null)b+=T(x-24,y-22,o.t,28,INK,"end");
 if(o.td!=null)b+=T(x-24,y+44,o.td,28,INK,"end");
 if(o.slp)b+=T(x+24,y-22,o.slp,28,INK,"start");
 if(o.dp)b+=T(x+24,y+10,o.dp,26,INK,"start")+TG(o.tk,x+30+o.dp.length*16,y-9,.95,3.4);
 if(o.ceil)b+=T(x+24,y-22,o.ceil,28,INK,"start");
 if(o.vis)b+=T(x,y+48,o.vis,28,INK,"middle");
 if(o.wx)b+=`<g transform="translate(${x-62},${y-20}) scale(.42)">${o.wx}</g>`;
 if(o.vsby)b+=T(x-78,y+10,o.vsby,26,INK,"end");
 return svg(300,200,b)};
const inner=s=>s.replace(/^<svg[^>]*>|<\/svg>$/g,"");
S.plot_wpc=plot({sky:"ovc",wind:[340,15],t:"57",td:"56",slp:"107",dp:"−6",tk:"a6",wx:inner(W.ww63)});
S.plot_ex2=plot({sky:"bkn75",wind:[20,25],t:"80",td:"63",slp:"123",dp:"+7",tk:"a3",wx:inner(W.ww65),vsby:"1"});
S.plot_low=plot({sky:"ovc",wind:[180,10],t:"38",td:"36",slp:"987",dp:"−21",tk:"a7",wx:inner(W.ww73)});
S.plot_high=plot({sky:"few",wind:[0,0],t:"12",td:"−3",slp:"410",dp:"+4",tk:"a2"});
S.plot_avn=(()=>{const x=150,y=104;let b=SC(x,y,13,"ovc")+barb(x,y,330,20,13,62)+T(x-24,y-20,"74",28,INK,"end")+T(x+24,y-20,"40",28,INK,"start")+T(x,y+50,"5",28,INK,"middle")+`<g transform="translate(${x-60},${y-18}) scale(.4)">${inner(W.ww80)}</g>`;return svg(300,190,b)})();

// ---------- fronts & boundaries (chart colours) ----------
const FW=260,FH=80,Y=44;
const tri=(x,dir,c,size=21)=>F(`M${x-size/2},${Y} L${x+size/2},${Y} L${x},${Y+dir*size} Z`,c);
const semi=(x,dir,c,r=11)=>F(`M${x-r},${Y} A${r},${r} 0 0 ${dir<0?1:0} ${x+r},${Y} Z`,c);
const line=(x1,x2,c,w=4,dash="")=>`<line x1="${x1}" y1="${Y}" x2="${x2}" y2="${Y}" stroke="${c}" stroke-width="${w}"${dash?` stroke-dasharray="${dash}"`:""}/>`;
const FS=b=>svg(FW,FH,b,"wide");
const xs=[40,95,150,205];
const FR={
 cold:FS(line(10,250,BLUE)+xs.map(x=>tri(x,1,BLUE)).join("")),
 warm:FS(line(10,250,RED)+xs.map(x=>semi(x,1,RED)).join("")),
 stat:FS(line(10,68,BLUE)+line(68,122,RED)+line(122,178,BLUE)+line(178,250,RED)+tri(40,1,BLUE)+semi(95,-1,RED)+tri(150,1,BLUE)+semi(205,-1,RED)),
 occl:FS(line(10,250,PURP)+tri(40,1,PURP)+semi(95,1,PURP)+tri(150,1,PURP)+semi(205,1,PURP)),
 change:FS(line(10,128,BLUE)+line(128,250,RED)+tri(40,1,BLUE)+tri(90,1,BLUE)+L(124,30,124,58,INK,3)+L(132,30,132,58,INK,3)+semi(170,1,RED)+semi(218,1,RED)),
 cgen:FS([[12,66],[76,124],[134,182],[192,248]].map(([a,b])=>line(a,b,BLUE)+tri((a+b)/2,1,BLUE)).join("")),
 clys:FS([[12,66],[76,124],[134,182],[192,248]].map(([a,b],i)=>line(a,b,BLUE)+(i%2?"":tri((a+b)/2,1,BLUE))).join("")),
 trough:FS(line(10,250,BRN,4,"26 12")),
 dry:FS(line(10,250,BRN,3.4)+[30,58,86,114,142,170,198,226].map(x=>`<path d="M${x-14},${Y} A14,14 0 0 1 ${x+14},${Y}" fill="none" stroke="${BRN}" stroke-width="3.4"/>`).join("")),
 ridge:FS(P("M10,56 "+Array.from({length:12},(_,i)=>`L${f(10+(i+.5)*20)},${i%2?56:30} `).join("")+"L250,43",YEL,4.4)),
 squall:FS(line(10,52,RED)+dot(64,Y,6,RED)+dot(80,Y,6,RED)+line(92,150,RED)+dot(162,Y,6,RED)+dot(178,Y,6,RED)+line(190,250,RED)),
 twave:FS(line(10,250,ORG,4)+T(130,72,"TRPCL WAVE",15,ORG,"middle",700)),
 high:svg(100,100,T(50,72,"H",64,BLUE,"middle",800)),
 low:svg(100,100,T(50,72,"L",64,RED,"middle",800)),
};

// ---------- cloud types (CL, CM, CH) ----------
const base=(y=66)=>L(18,y,82,y);
const CL={
 cl1:G(P("M24,66 A26,22 0 0 1 76,66")+base()),
 cl2:G(P("M22,70 A28,24 0 0 1 78,70")+P("M38,49 A12,12 0 0 1 62,49")+L(18,70,82,70)),
 cl3:G(P("M22,70 A28,24 0 0 1 78,70")+P("M38,49 A12,12 0 0 1 62,49")+L(50,30,50,58)+L(38,42,62,42)+L(18,70,82,70)),
 cl4:G(L(14,50,40,50)+C(50,50,10)+L(60,50,86,50)),
 cl5:G(P("M14,46 L34,46 C36,62 64,62 66,46 L86,46")),
 cl6:G(L(14,50,86,50)),
 cl7:G(L(12,50,30,50)+L(41,50,59,50)+L(70,50,88,50)),
 cl8:G(P("M30,48 A20,18 0 0 1 70,48")+P("M14,60 L30,60 C32,74 68,74 70,60 L86,60")),
 cl9:G(P("M28,74 L72,74 C66,62 60,54 58,44 L80,26 L20,26 L42,44 C40,54 34,62 28,74 Z")),
 cm1:G(L(16,66,84,66)+L(16,66,80,40)),
 cm2:G(L(16,70,84,70)+L(16,70,80,44)+L(16,70,80,30)),
 cm3:G(P("M18,40 C18,62 48,66 50,46 C52,66 82,62 82,40")),
 cm8:G(P("M24,74 L24,34 L38,52 L50,34 L62,52 L76,34 L76,74")),
 ch1:G(P("M14,60 L62,60 C76,60 80,52 78,40")),
 ch4:G(P("M16,76 L70,32 C78,26 86,30 84,38 C83,42 80,45 76,46")),
 ch9:G(P("M30,26 C14,36 16,64 34,70 C46,74 52,64 48,56 C58,72 76,70 80,58 C84,46 72,40 64,48")),
};
const ALL=Object.assign({},W,S,FR,CL);
return {get:id=>ALL[id]||"",ids:()=>Object.keys(ALL)};
})();
if(typeof module!=="undefined")module.exports=SYM;
