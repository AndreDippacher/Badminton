/* ===================================================================
   Original-Spielbögen ausfüllen (pdf-lib). Maße in pt, von oben gemessen.
   =================================================================== */
const b64bytes=b=>{ const s=atob(b),u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return u; };
function ebKey(e){ e=normS(e); return /stadt|kreis/.test(e)?0:/region/.test(e)?1:/bezirk/.test(e)?2:/quali/.test(e)?3:/landes/.test(e)?4:-1; }
/* Zeichenhilfe für eine Seite */
function pen(pg,F,FB){ const H=pg.getHeight(), L=PDFLib, ink=L.rgb(.05,.12,.5), red=L.rgb(.75,.08,.08);
  const clean=(t,f=F)=>{ t=String(t??"").replace(/\s+/g," ").trim(); let r=""; for(const c of t){ try{ f.encodeText(c); r+=c; continue; }catch(e){} const b=c.normalize("NFD").replace(/[\u0300-\u036f]/g,""); const M={"ł":"l","Ł":"L","ı":"i","đ":"d","Đ":"D","ø":"o"}; try{ const z=M[b]||b; f.encodeText(z); r+=z; }catch(e){ r+="?"; } } return r; };
  const T=(t,x,y,s=10,o={})=>{ const f=o.b?FB:F; t=clean(t,f); if(!t) return; const mw=o.w||1e3; while(s>5&&f.widthOfTextAtSize(t,s)>mw) s-=.25; while(t.length>1&&f.widthOfTextAtSize(t,s)>mw) t=t.slice(0,-2)+"."; const w=f.widthOfTextAtSize(t,s); pg.drawText(t,{x:o.c?x-w/2:o.r?x-w:x,y:H-y,size:s,font:f,color:o.col||ink}); };
  const Ln=(x1,y1,x2,y2,th=1.2,col)=>pg.drawLine({start:{x:x1,y:H-y1},end:{x:x2,y:H-y2},thickness:th,color:col||ink});
  const X=(x0,y0,x1,y1,m=2.5,th=1.4)=>{ Ln(x0+m,y0+m,x1-m,y1-m,th); Ln(x0+m,y1-m,x1-m,y0+m,th); };
  const El=(x0,y0,x1,y1,th=1)=>pg.drawEllipse({x:(x0+x1)/2,y:H-(y0+y1)/2,xScale:(x1-x0)/2,yScale:(y1-y0)/2,borderColor:ink,borderWidth:th});
  const Bx=(x0,y0,x1,y1,th=1.6)=>pg.drawRectangle({x:x0,y:H-y1,width:x1-x0,height:y1-y0,borderColor:ink,borderWidth:th});
  const Wh=(x0,y0,x1,y1)=>pg.drawRectangle({x:x0,y:H-y1,width:x1-x0,height:y1-y0,color:L.rgb(1,1,1)});
  return {T,Ln,X,El,Bx,Wh,H,ink,red,black:L.rgb(0,0,0),clean}; }
const mid=(a,b)=>(a+b)/2;

/* ---------- Volleyball ---------- */
const VBF={
  3:{file:"vb3",sets:2,ko:[[142.7,285],[285,426.7]],cols:[[143,190.5,238,285],[285,332,380,426]],aA:189,rows:[[206,220,234,247],[265,279,293,306]],aB:249,yA:[189,206],yB:[249,265],to:[320,332],pt:i=>345+12.365*(i-1),erg:718.5,saetze:751,baelle:768.5,sig:[753.5,770,787,805],sigX:[382,520],
     box:[[178.7,60.5,192,74.3],[342.1,60.9,356.2,74.7],[460.9,60.9,475.8,74.7],[178.7,77.9,192,91.7],[342.1,77.9,356.2,91.7]],m:[103.7,96.4,117.9,110.2],j:[178.7,96.6,192,110.4],am:[74,128.5,115],ort:[266,128.5,252],a:[50,149,210],b:[312,149,208],satzY:174},
  4:{file:"vb4",sets:3,ko:[[144.5,272],[272.5,400],[400.5,528]],cols:[[144,176.5,208.5,240.5,272],[272,304.5,337,369,400],[400,433,465,497,528]],rows:[[207,220,232,243],[261,274,286,297]],yA:[189,207],yB:[245,261],to:[311,323],pt:i=>336.5+12.79*(i-1),erg:723,saetze:756,baelle:774.5,sig:[758.5,776.5,794.5,812.5],sigX:[403,527],
     box:[[181.2,71.4,196.4,85.6],[362,71.4,374.8,85.6],[504.4,71.4,519.6,85.6]],m:[104.4,88.6,118,103],j:[181.2,88.6,196.4,103],am:[73,122,102],ort:[244,122,250],a:[50,148.5,190],b:[307,148.5,188],satzY:174.1}
};
function vbFill(P,c,m,S,seite,FBx){ const Fm=FBx, off=seite*Fm.sets; const {T,X,Ln,Wh}=P, me=c.meta, R=c.rules, n=R.f; const pl=(sd,k)=>{ const q=tmOf(c,m,sd).players[k]; return q&&q.nr||"?"; };
  const e=ebKey(me.ebene); if(Fm.box[e]) X(...Fm.box[e]); else if(e>=0) T(EBENEN[e],400,100,10,{b:1}); X(...(c.sex==="M"?Fm.m:Fm.j)); if(n===4) T(c.wk.split("/")[1]||"",307,101.2,13,{b:1});
  T(deDate(me.datum),Fm.am[0],Fm.am[1],11,{w:Fm.am[2]}); T([me.ort,me.halle].filter(Boolean).join(", "),Fm.ort[0],Fm.ort[1],11,{w:Fm.ort[2]}); T(tmOf(c,m,0).name,Fm.a[0],Fm.a[1],11,{w:Fm.a[2]}); T(tmOf(c,m,1).name,Fm.b[0],Fm.b[1],11,{w:Fm.b[2]});
  for(let i=0;i<Fm.sets;i++){ const [x0,x1]=Fm.ko[i], xm=mid(x0,x1), s=S.sets[off+i]; if(off){ Wh(x0+4,163,x1-4,174.7); T(`${off+i+1}. Satz`,xm,Fm.satzY-.5,12,{b:1,c:1,col:P.black}); }
    if(!s) continue; const C=Fm.cols[i];
    [0,1].forEach(sd=>{ const y=sd?Fm.yB:Fm.yA; s.start[sd].forEach((k,q)=>T(pl(sd,k),mid(C[q],C[q+1]),y[1]-4,11,{b:1,c:1})); const cnt=Array(n).fill(0); s.subs[sd].forEach(w=>{ const q=w.slot; if(q<0) return; const r=cnt[q]++; if(r>2) return; const Y=Fm.rows[sd]; const sc=(sd?[w.sc[1],w.sc[0]]:w.sc).join(":"); T(`${pl(sd,w.in)} (${sc})`,mid(C[q],C[q+1]),Y[r+1]-3.5,8,{c:1,w:C[q+1]-C[q]-3}); });
      const h0=sd?xm:x0, h1=sd?x1:xm; s.to[sd].slice(0,2).forEach((t,q)=>{ const w=(h1-h0)/2; const a=h0+q*w; const v=sd?[t[1],t[0]]:t; T(v[0],a+w/2-4.5,Fm.to[1]-3,8,{r:1}); T(v[1],a+w/2+3.5,Fm.to[1]-3,8); });
      const px=mid(h0,h1); for(let v=1;v<=Math.min(30,s.s[sd]);v++){ const y=Fm.pt(v); Ln(px-8,y+.6,px+8,y-9,1.1); } });
    T(s.s[0],xm-7,Fm.erg,13,{b:1,r:1}); T(s.s[1],xm+7,Fm.erg,13,{b:1}); }
  const [g0,g1]=Fm.ko[0], gm=mid(g0,g1); T(S.w[0],gm-9,Fm.saetze,12,{b:1,r:1}); T(S.w[1],gm+9,Fm.saetze,12,{b:1}); T(S.balls[0],gm-9,Fm.baelle,12,{b:1,r:1}); T(S.balls[1],gm+9,Fm.baelle,12,{b:1});
  const I=infoOf(m), kp=sd=>pNm(tmOf(c,m,sd).players.find(q=>q.ka)); [I.sr1,I.ka||kp(0),I.kb||kp(1),me.leiter].forEach((t,i)=>T(t,Fm.sigX[0],Fm.sig[i],10,{w:Fm.sigX[1]-Fm.sigX[0]})); }
const V6X=[[108,132,155.5,174,197,220.5,241],[241,265,288,310.5,333,356,379],[379,402,425,448,471,494,516],[516,540,563,586,608.5,631,654],[654,677,700,723,746,779,802]];
const V6T=[[144,209],[276,346],[414,482],[552,621],[689,759]];
function vb6Fill(P1,P2,c,m,S){ const {T,X}=P1, me=c.meta; const pl=(sd,k)=>{ const q=tmOf(c,m,sd).players[k]; return q&&q.nr||"?"; };
  const B=[[148.4,70.2,162.7,84],[305.6,70.2,319.1,83.3],[423.4,69.5,438.5,83.3],[626.5,69.5,641.5,83.3],[744.2,69.5,759.4,83.3]]; const e=ebKey(me.ebene); if(B[e]) X(...B[e]); X(...(c.sex==="M"?[71,90.6,84.5,103.6]:[148.4,90.6,161.9,103.6])); T(c.wk,205,102,12,{b:1});
  T(deDate(me.datum),42,121.5,11); T([me.ort,me.halle].filter(Boolean).join(", "),202,121.5,11,{w:265}); T(tmOf(c,m,0).name,16,147,11,{w:200}); T(tmOf(c,m,1).name,270,147,11,{w:198});
  S.sets.forEach((s,i)=>{ const C=V6X[i], xm=C[3]; const li=i%2; // im 2. und 4. Satz steht B links
    [0,1].forEach(sd=>{ const y=sd?253:209; s.start[sd].forEach((k,q)=>T(pl(sd,k),mid(C[q],C[q+1]),y-3.5,10,{b:1,c:1}));
      s.start[sd].forEach((k,q)=>{ const L=s.subs[sd].filter(w=>w.slot===q); L.slice(0,2).forEach((w,r)=>{ T(`${pl(sd,w.in)}`,mid(C[q],C[q+1]),y+(r?29:14.5)-6.5,8,{c:1,b:1}); T((sd?[w.sc[1],w.sc[0]]:w.sc).join(":"),mid(C[q],C[q+1]),y+(r?29:14.5)-1.3,5.4,{c:1}); }); });
      const re=(sd===1)!==(li===1); const h0=re?xm:C[0], h1=re?C[6]:xm, d=V6T[i][re?1:0]; s.to[sd].slice(0,2).forEach((t,q)=>T((sd?[t[1],t[0]]:t).join(":"),q?mid(d,h1):mid(h0,d),305,7.5,{c:1}));
      const px=[[144.5,209],[277,346],[414.5,483.5],[552,621.5],[689.5,763.5]][i][re?1:0]; for(let v=1;v<=Math.min(30,s.s[sd]);v++){ const P=v<=22?P1:P2, y=v<=22?320.4+12.362*(v-1):43.1+12.36*(v-23); P.Ln(px-8,y+.6,px+8,y-9,1.1); } });
    const v=li?[s.s[1],s.s[0]]:s.s, cx=[176.5,311.5,449,586.5,724][i]; P2.T(v[0],cx-7,145,13,{b:1,r:1}); P2.T(v[1],cx+7,145,13,{b:1}); });
  const G=176.5; P2.T(S.w[0],G-9,180.5,12,{b:1,r:1}); P2.T(S.w[1],G+9,180.5,12,{b:1}); P2.T(S.balls[0],G-9,198.5,12,{b:1,r:1}); P2.T(S.balls[1],G+9,198.5,12,{b:1});
  const I=infoOf(m), kp=sd=>pNm(tmOf(c,m,sd).players.find(q=>q.ka)); [I.sr1,I.ka||kp(0),I.kb||kp(1),me.leiter].forEach((t,i)=>P2.T(t,337,[182,200.5,221.5,242.5][i],10,{w:155})); }

/* Das Original besteht aus zwei Querseiten. Beide ausfüllen, an der Zeile 22/23 nahtlos aneinandersetzen und auf eine Hochkant-Seite A4 verkleinern */
async function vb6Eins(doc,tpl,c,m,S){ const L=PDFLib, tmp=await L.PDFDocument.create(), f=await tmp.embedFont(L.StandardFonts.Helvetica), fb=await tmp.embedFont(L.StandardFonts.HelveticaBold); const [a,b]=await tmp.copyPages(tpl,[0,1]); tmp.addPage(a); tmp.addPage(b); const pa=pen(a,f,fb); pa.Wh(733,559,799,580.2); pa.T("21",763.6,567.9-2.6,10,{c:1,col:pa.black}); pa.T("22",763.6,580.2-2.6,10,{c:1,col:pa.black}); // der Fußtext „WK-Bogen VB“ des Originals liegt sonst über 21 und 22
  vb6Fill(pa,pen(b,f,fb),c,m,S);
  const H=595.2, X0=8, X1=808, O=[30,580.4], U=[31.6,280]; const src=await L.PDFDocument.load(await tmp.save()); const e=await doc.embedPages(src.getPages(),[O,U].map(([o,u])=>({left:X0,right:X1,top:H-o,bottom:H-u})));
  const pg=doc.addPage([595.28,841.89]), k=(595.28-30)/(X1-X0), top=841.89-26; const h1=(O[1]-O[0])*k, h2=(U[1]-U[0])*k; pg.drawPage(e[0],{x:15,y:top-h1,width:(X1-X0)*k,height:h1}); pg.drawPage(e[1],{x:15,y:top-h1-h2,width:(X1-X0)*k,height:h2});
  const note=infoOf(m).note; if(note){ const F=await doc.embedFont(L.StandardFonts.Helvetica), FB=await doc.embedFont(L.StandardFonts.HelveticaBold), P=pen(pg,F,FB); let y=26+h1+h2+22; P.T("Besondere Vorkommnisse",40,y,11,{b:1,col:P.black}); y+=16; note.split("\n").forEach(z=>{ let l=""; const raus=()=>{ if(y<825) P.T(l,40,y,10); y+=14; }; z.split(" ").forEach(w=>{ if(F.widthOfTextAtSize(P.clean(l+" "+w),10)>510){ raus(); l=w; } else l=(l+" "+w).trim(); }); raus(); }); } }

/* ---------- Handball ---------- */
const HY1=[159,180,200,221,241,261,282,302,322,343,363,383], HY2=[430,450,471,491,511,532,552,572,593,613,633,656], HYT=[159.5,180,200.5,221,241,261.5,282,302,322.5,343,363,383.5,407,430,450.5,471,491,511.5,532,552,572.5,593,613,633];
function hbFill(P,c,m,S,seite){ const {T,X,Ln}=P, me=c.meta, R=c.rules, ev=m.p.ev; const nr=(sd,k)=>{ const q=tmOf(c,m,sd).players[k]; return q&&q.nr||"?"; };
  const B=[[44,56.4,56.1,69.2],[167.4,56.1,179.5,69],[272.2,56.1,284.3,69],[354.8,56.2,366.9,69.1],[450.8,56.2,462.9,69.1]]; const e=ebKey(me.ebene); if(B[e]) X(...B[e]);
  T(c.wk,147,95.5,11,{b:1,c:1}); c.sex==="M"?Ln(183,93,217,93):Ln(224,93,268,93); T(deDate(me.datum),338,95.5,10,{c:1}); T([me.ort,me.halle].filter(Boolean).join(", "),428,95.5,10,{w:117});
  T(tmOf(c,m,0).name,326,122.5,11,{w:215}); T(tmOf(c,m,1).name,326,397,11,{w:215});
  // Torfolge: Spielstand in der Spalte der werfenden Mannschaft, dahinter die Nummer
  const xs=[[37,78,120],[120,161,202]]; const st=[0,0], H=[[],[]], extra=[];
  ev.forEach(g=>{ if(g[0]!=="G") return; st[g[1]]++; const o={sd:g[1],t:st.join(":"),n:g[2]>=0?nr(g[1],g[2]):"",s:g[5]}; (g[3]<=R.per?H[g[3]-1]:extra).push(o); });
  H.forEach((L,h)=>{ L.slice(seite*23,seite*23+23).forEach((o,i)=>{ const x0=xs[h][o.sd], x1=xs[h][o.sd+1]; T(o.t+(o.n?` (${o.n}${o.s?"/7m":""})`:""),mid(x0,x1),HYT[i+1]-6.5,8,{c:1,w:x1-x0-3}); }); const z=S.hz[h]; if(z){ const cum=S.hz.slice(0,h+1).reduce((a,b)=>[a[0]+b[0],a[1]+b[1]],[0,0]); T(cum[0],xs[h][1]-7,651,12,{b:1,r:1}); T(cum[1],xs[h][1]+7,651,12,{b:1}); } });
  if(H.some(L=>L.length>23)) T(`Blatt ${seite+1}`,546,45,9,{r:1});
  const F=t=>mmss(hbAbs(R,t.per,t.t)); const ber=[];
  [0,1].forEach(sd=>{ const Y=sd?HY2:HY1; const L=tmOf(c,m,sd).players.map((q,k)=>({q,k})).filter(x=>pNm(x.q)&&!x.q.fehlt).sort((a,b)=>(num(a.q.nr)??999)-(num(b.q.nr)??999)).slice(0,11); const rows=L.map(x=>[x.k,`${x.q.nr||"–"}  ${pKurz(x.q)}`]);
    [90,91].forEach(k=>{ if(S.pl[sd][k]&&(S.pl[sd][k].y||S.pl[sd][k].z.length||S.pl[sd][k].aus)){ if(rows.length<11) rows.push([k,k===90?"Betreuung":"Assistenz"]); else ber.push(`${k===90?"Betreuung":"Assistenz"} ${sd?"M 2":"M 1"}: ${S.pl[sd][k].y?"Gelb ":""}${S.pl[sd][k].z.map(F).join(", ")}`); } });
    rows.forEach(([k,t],i)=>{ const y=Y[i+1]-6.5; T(t,225,y,8.5,{w:49}); const q=S.pl[sd][k]; if(!q) return; if(q.y){ const g=ev.find(x=>x[0]==="Y"&&x[1]===sd&&x[2]===k); T(F({per:g[3],t:g[4]}),297,y,9,{c:1}); } q.z.slice(0,3).forEach((z,j)=>T(F(z),[343.5,393.5,443][j],y,9,{c:1}));
      if(q.aus) T(q.aus==="z"?"Rot (3. Zeitstrafe)":`${F(q.at)} ${q.b?"Rot + Blau":"Rot"}${q.sperre?", gesperrt":""}`,507,y,8.5,{c:1,w:74}); }); });
  const I=infoOf(m), n=[]; if(extra.length) n.push(`Verlängerung ${S.hz.slice(R.per).reduce((a,b)=>[a[0]+b[0],a[1]+b[1]],[0,0]).join(":")}`); if(S.soErg) n.push(`7-m-Werfen ${S.soErg.join(":")}`); const all=n.concat(ber,(I.note||"").split("\n").filter(Boolean)).join(" · "); zwei(P,all,45,[694.5,710],500,9);
  T(S.win==null?"unentschieden":tmOf(c,m,S.win).name,80,741,11,{b:1,w:184}); T(S.s.join(" : ")+(S.soErg?` (n. 7 m ${[S.s[0]+S.soErg[0],S.s[1]+S.soErg[1]].join(":")})`:""),405,741,11,{b:1,c:1,w:90}); T(S.hz[0][0],473,741,11,{c:1}); T(S.hz[0][1],511,741,11,{c:1});
  T(I.ka||tmOf(c,m,0).betreuer,156,766.5,10,{w:128}); T(I.kb||tmOf(c,m,1).betreuer,404,766.5,10,{w:138}); T(me.leiter,130,792,10,{w:138}); T([I.sr1,I.sr2].filter(Boolean).join(", "),363,792,10,{w:182}); }
/* Text auf zwei Zeilen verteilen */
function zwei(P,t,x,ys,w,s){ const W=P.clean(t).split(" "); let line="",i=0; const est=q=>q.length*s*.5; W.forEach(z=>{ if(est(line+" "+z)>w&&i<ys.length-1){ P.T(line,x,ys[i],s,{w}); i++; line=z; } else line=(line+" "+z).trim(); }); P.T(line,x,ys[i],s,{w}); }

/* ---------- Basketball (DBB-Bogen, Rückseite mit Trikotnummern) ---------- */
const BRY=k=>170+13.31*k; // Oberkante Zeile k (0–46)
const BCX=[[354.3,365,376.3,387.3,398.5],[398.5,410,420.8,431.8,442.7],[442.7,454,465,476,487.1]];
function bbFill(P,c,m,S){ const {T,X,El,Bx}=P, me=c.meta, R=c.rules, I=infoOf(m); const tm=sd=>tmOf(c,m,sd);
  T(tm(0).name,140,81.5,10.5,{w:144}); T(tm(1).name,310,81.5,10.5,{w:146}); T(`JtfO ${wkText(c.wk,c.sex)}`,76,110.9,8.5,{w:86}); T(me.ort,180,110.9,8.5,{w:80}); T(me.halle||"",301,110.9,8.5,{w:73}); T(I.sr1,449,110.9,8.5,{w:116}); T(m.nrx||m.id.replace("s",""),65,125.2,8.5); T(deDate(me.datum),191,125.2,8.5); T(I.beg?I.beg+" Uhr":m.zeitx||"",281,125.2,8.5); T(I.sr2,449,125.2,8.5,{w:116});
  [0,1].forEach(sd=>{ const D=sd?276.9:0, t=tm(sd); T(t.name,92,153.7+D,9,{b:1,w:160}); T(t.farbe||"",300,153.7+D,9,{w:45});
    const per=[]; for(let g=1;g<=R.per;g++){ const n=S.tf[sd][g]||0; per.push(`${g}.${R.per===2?" HZ":""}: ${n}`); const row=g>4?1:0, bx=29+((g-1)%4)*79.3+15.8; for(let q=0;q<Math.min(4,n);q++) X(bx+q*15.85,170.5+D+row*14.2,bx+(q+1)*15.85,184.7+D+row*14.2,2.5,1.1); } T("Fouls je Abschnitt  "+per.join("   "),344,167+D,8,{r:1,b:1});
    const L=t.players.map((q,k)=>({q,k})).filter(x=>pNm(x.q)&&!x.q.fehlt).sort((a,b)=>(num(a.q.nr)??999)-(num(b.q.nr)??999)).slice(0,12);
    L.forEach((x,i)=>{ const y0=220.1+13.45*i+D, y=y0+9.6; const s=S.pl[sd][x.k]||{f:[]}; if(Object.keys(S.ein[sd][x.k]||{}).length) T("x",34,y,9,{c:1,b:1}); T(pNm(x.q)+(S.five[sd].includes(x.k)?" (S)":""),65,y,9,{w:113}); T(x.q.nr||"",189,y,9.5,{c:1,b:1});
      s.f.slice(0,5).forEach((f,q)=>T((f.c==="t"?"T":f.c),[204,216,228.6,241.3,254][q],y,f.c.length>1?7:9,{c:1,b:1})); if(s.aus==="GD") T("GD",[204,216,228.6,241.3,254][Math.min(4,s.f.length)],y,6.5,{c:1,b:1});
      Object.keys(S.ein[sd][x.k]||{}).forEach(p=>{ if(p<=8) T("x",265.8+10.65*(p-1),y,9,{c:1}); }); });
    T(t.betreuer||"",62,392+D,9,{w:94}); T(t.assi||"",65,405.3+D,9,{w:92}); S.co[sd].slice(0,3).forEach((f,q)=>T(f.c==="M"?"C":f.c,[228.6,241.3,254][q],392+D,9,{c:1,b:1})); });
  // laufendes Ergebnis: Kreis um die erzielten Punkte, Trikotnummer daneben, Kästchen am Ende jedes Abschnitts
  const cell=(sd,v)=>{ const s=Math.floor((v-1)/47), r=(v-1)%47; const x=BCX[s]; return {s,r,x0:x[1+sd],x1:x[2+sd],nx:sd?mid(x[3],x[4]):mid(x[0],x[1])}; };
  S.run.forEach(z=>{ const a=z.to-z.n+1, b=Math.min(z.to,141); if(a>141) return; const G={}; for(let v=a;v<=b;v++){ const q=cell(z.sd,v); (G[q.s]=G[q.s]||[]).push(q); } Object.values(G).forEach(L=>El(L[0].x0+.6,BRY(L[0].r)+1.3,L[0].x1-.6,BRY(L[L.length-1].r)+12.3,.9)); const q=cell(z.sd,a); if(z.p>=0) T(tm(z.sd).players[z.p].nr||"",q.nx,BRY(q.r)+10,8,{c:1,b:1}); });
  S.ends.forEach(E=>[0,1].forEach(sd=>{ const v=E[sd]; if(v<1||v>141) return; const q=cell(sd,v); Bx(q.x0+.3,BRY(q.r)+.6,q.x1-.3,BRY(q.r)+13,1.5); }));
  T(S.s[0],50,721,13,{b:1}); T(S.s[1],126,721,13,{b:1}); if(I.note) X(331.6,709.7,345.8,723.9); T(S.win==null?"":tm(S.win).name,78,743.5,13,{b:1,w:262}); T(I.anschr,74,768.3,9,{w:108}); T(I.zeit,228,768.3,9,{w:115}); T(I.sr1,166,782.8,9,{w:178}); T(I.sr2,166,797,9,{w:178}); }
function notizSeite(doc,F,FB,c,m,titel){ const pg=doc.addPage([595.28,841.89]), P=pen(pg,F,FB), I=infoOf(m); P.T("Vermerke (Rückseite)",50,60,15,{b:1,col:P.black}); P.T(titel,50,80,11,{w:495,col:P.black}); let y=110; (I.note||"").split("\n").forEach(z=>{ let l=""; z.split(" ").forEach(w=>{ if(F.widthOfTextAtSize(P.clean(l+" "+w),11)>495){ P.T(l,50,y,11); y+=16; l=w; } else l=(l+" "+w).trim(); }); P.T(l,50,y,11); y+=20; }); }
/* Mannschaft, wie sie in diesem Spiel stand (Nummern/Namen werden beim Abschluss festgehalten) */
const tmOf=(c,m,sd)=>(m.p&&m.p.T&&m.p.T[sd])||c.teams[sd?m.b:m.a];
const infoOf=m=>Object.assign({sr1:"",sr2:"",anschr:"",zeit:"",ka:"",kb:"",note:""},m.p&&m.p.info||{});

/* Protokoll aus einer Schnelleingabe nachbilden, damit auch diese Spiele auf den Bogen kommen */
function stateFor(c,m){ const r=resOf(c,m); if(r.S) return r.S; const R=c.rules;
  if(c.sport==="vb") return {sets:r.sets.map(s=>({s,start:[[],[]],subs:[[],[]],to:[[],[]]})),w:r.sc,balls:r.balls,win:r.win};
  if(c.sport==="hb"){ const S=hbState(R,[],false); S.s=r.sc; S.win=r.win; S.soErg=r.so; if(r.hz) S.hz=[r.hz,[r.sc[0]-r.hz[0],r.sc[1]-r.hz[1]]]; else S.hz=[["",""]]; return S; }
  const S=bbState(R,[]); S.s=r.sc; S.win=r.win; if(r.sc[0]||r.sc[1]) S.ends=[r.sc]; return S; }
async function bogenDoc(list,opt={}){ const L=PDFLib, doc=await L.PDFDocument.create(), F=await doc.embedFont(L.StandardFonts.Helvetica), FB=await doc.embedFont(L.StandardFonts.HelveticaBold); const tpl={}; const get=async k=>tpl[k]||(tpl[k]=await L.PDFDocument.load(b64bytes(PDFB[k]))); const add=async(k,i=0)=>{ const [p]=await doc.copyPages(await get(k),[i]); doc.addPage(p); return pen(p,F,FB); };
  (opt.ende||[]).forEach(c=>endSeite(doc,F,FB,c));
  for(const {c,m} of list){ if(m.a==null||m.b==null) continue; const S=stateFor(c,m), leer=!m.p; if(leer) m.p={ev:[],info:{}}; const titel=`${wkText(c.wk,c.sex)} · ${tmOf(c,m,0).name} – ${tmOf(c,m,1).name}`;
    if(c.sport==="vb"){ if(c.rules.f===6) await vb6Eins(doc,await get("vb6"),c,m,S); else { const Fm=VBF[c.rules.f], n=Math.max(1,Math.ceil(S.sets.length/Fm.sets)); for(let i=0;i<n;i++) vbFill(await add(Fm.file),c,m,S,i,Fm); } }
    else if(c.sport==="hb"){ const cnt=[0,0]; m.p.ev.forEach(e=>{ if(e[0]==="G"&&e[3]<=2) cnt[e[3]-1]++; }); const n=Math.max(1,Math.ceil(Math.max(...cnt)/23)); for(let i=0;i<n;i++) hbFill(await add("hb"),c,m,S,i); }
    else bbFill(await add("bb"),c,m,S);
    if(c.sport!=="hb"&&c.rules.f!==6&&infoOf(m).note) notizSeite(doc,F,FB,c,m,titel); if(leer) m.p=null; }
  return doc; }
/* Endergebnis als eigene Seite */
function endSeite(doc,F,FB,c){ let pg=doc.addPage([595.28,841.89]), P=pen(pg,F,FB); const k=P.black, L=PDFLib, gr=L.rgb(.4,.4,.4); const T=(t,x,y,s,o={})=>P.T(t,x,y,s,{col:k,...o}); let y=56; const fertig=c.matches.filter(m=>!annul(c,m)).every(m=>resOf(c,m).done);
  T(`${SPORTS[c.sport].n} – ${fertig?"Endergebnis":"Zwischenstand"}`,50,y,20,{b:1}); y+=20; T(`${c.meta.ebene||""} · ${wkText(c.wk,c.sex)}`,50,y,12.5,{b:1,w:495}); y+=17; T([deDate(c.meta.datum),c.meta.ort,c.meta.halle].filter(Boolean).join(" · "),50,y,11,{w:495,col:gr}); y+=30;
  const RK=ranking(c); T("Platzierung",50,y,13,{b:1}); y+=8; P.Ln(50,y,545,y,.8,gr); y+=17; RK.forEach(r=>{ T(`${r.pl}.`,72,y,12,{b:1,r:1}); T(c.teams[r.i].name,84,y,12,{w:270,b:r.pl===1}); T(r.offen&&fertig?"Gleichstand, Entscheidung offen":fertig?r.why||"":"",545,y,9,{r:1,w:180,col:gr}); y+=18; }); if(!RK.length){ T("noch nicht vollständig",84,y,11,{col:gr}); y+=18; }
  y+=12; const spB=c.sport==="vb"; const grp=c.mode==="jgj"?[["Tabelle",c.teams.map((_,i)=>i),c.matches,"all"]]:c.mode==="ko4"?[]:["A","B"].map(g=>[`Gruppe ${g}`,grpIds(c,g),c.matches.filter(m=>m.g===g),g]);
  grp.forEach(([t,ids,ms,h])=>{ T(t,50,y,13,{b:1}); [["Sp",300],["Pkt",345],[spB?"Sätze":"",400],[spB?"Bälle":c.sport==="hb"?"Tore":"Körbe",470],["Diff",535]].forEach(([q,x])=>T(q,x,y,9.5,{c:1,col:gr})); y+=7; P.Ln(50,y,545,y,.8,gr); y+=15; rankTable(c,ids,ms,(c.hand||{})[h]).forEach(r=>{ T(`${r.pl}.`,66,y,10.5,{r:1}); T(c.teams[r.i].name,74,y,10.5,{w:205}); T(r.sp,300,y,10.5,{c:1}); T(`${r.pt}:${r.mi}`,345,y,10.5,{c:1,b:1}); if(spB) T(`${r.sg}:${r.sv}`,400,y,10.5,{c:1}); T(`${r.f}:${r.ag}`,470,y,10.5,{c:1}); T((r.f-r.ag>0?"+":"")+(r.f-r.ag),535,y,10.5,{c:1}); y+=15.5; }); y+=16; });
  T("Spiele",50,y,13,{b:1}); y+=7; P.Ln(50,y,545,y,.8,gr); y+=15; c.matches.forEach(m=>{ if(m.a==null||m.b==null) return; if(y>775){ pg=doc.addPage([595.28,841.89]); P=pen(pg,F,FB); y=60; } T(m.ko?KON[m.ko]:m.g?`Gr. ${m.g}`:`${m.r}. Runde`,50,y,9,{w:72,col:gr}); T(`${tmOf(c,m,0).name} – ${tmOf(c,m,1).name}`,126,y,10,{w:245}); T(resText(c,m).replace(/ /g,""),398,y,10.5,{b:1,c:1}); T(resSub(c,m),545,y,8.5,{r:1,w:125,col:gr}); y+=15; });
  if(y>740){ pg=doc.addPage([595.28,841.89]); P=pen(pg,F,FB); } P.Ln(50,795,250,795,.7,gr); T(c.meta.leiter||"",52,791,10,{w:190}); T("Wettkampfleitung",50,807,9,{col:gr}); }
