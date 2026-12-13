/* Handschrift-Ergebnisse vom Laufzettel lesen.
   Ablauf: QR-Ecken (jsQR) -> Lage des Zettels (Homographie) -> 12 Kästchen ausschneiden
   -> Ziffernerkennung (kleines Faltungsnetz, trainiert auf MNIST-Ziffern, MIT-Lizenz)
   -> Plausibilisierung nach Badmintonregeln -> Vorschlag zur Bestätigung.
   Alles läuft im Browser; es werden keine Daten verschickt. */
(function(){
"use strict";
/* ---- Geometrie des Laufzettels in mm, bezogen auf die linke obere Ecke des QR-Codes ---- */
const G = {
  qr: 26,                       // Kantenlänge des QR-Codes (ohne Ruhezone)
  box: 7.5, gapY: 1.75,         // Kästchen 7,5 mm, Zeilenabstand
  colon: 4.5, toQR: 5,          // Abstand zwischen A und B, Abstand Block -> QR
};
G.rowY = k => k*(G.box+G.gapY);                       // y-Oberkante Zeile k (Satz k+1), oben bündig mit QR
G.blockW = 4*G.box + G.colon;
G.blockX = -G.toQR - G.blockW;                        // links vom QR
G.colX = c => G.blockX + c*G.box + (c>=2?G.colon:0);  // Spalten: A-Zehner, A-Einer, B-Zehner, B-Einer
G.mark = [[G.blockX-5, 0.75],[G.blockX-5, G.qr-3.75]]; // Passmarken (3x3 mm) links vom Block

/* ---- Homographie ---- */
function solve(A,b){ const n=b.length; for(let i=0;i<n;i++){ let p=i; for(let r=i+1;r<n;r++) if(Math.abs(A[r][i])>Math.abs(A[p][i])) p=r;
    [A[i],A[p]]=[A[p],A[i]]; [b[i],b[p]]=[b[p],b[i]]; for(let r=i+1;r<n;r++){ const f=A[r][i]/A[i][i]; for(let c=i;c<n;c++) A[r][c]-=f*A[i][c]; b[r]-=f*b[i]; } }
  const x=new Array(n); for(let i=n-1;i>=0;i--){ let s=b[i]; for(let c=i+1;c<n;c++) s-=A[i][c]*x[c]; x[i]=s/A[i][i]; } return x; }
function homography(src,dst){ // src/dst: Punktlisten [[x,y],...] (>=4), kleinste Quadrate
  const AtA=Array.from({length:8},()=>new Array(8).fill(0)), Atb=new Array(8).fill(0);
  src.forEach(([x,y],i)=>{ const [u,v]=dst[i];
    [[x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]].forEach(r=>{ for(let a=0;a<8;a++){ Atb[a]+=r[a]*r[8]; for(let c=0;c<8;c++) AtA[a][c]+=r[a]*r[c]; } }); });
  const h=solve(AtA,Atb); return [...h,1]; }
const apply=(H,x,y)=>{ const w=H[6]*x+H[7]*y+H[8]; return [(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w]; };

/* ---- Bildzugriff ---- */
function grayOf(img){ const {data,width,height}=img; const g=new Float32Array(width*height);
  for(let i=0,j=0;i<g.length;i++,j+=4) g[i]=0.299*data[j]+0.587*data[j+1]+0.114*data[j+2]; return {g,w:width,h:height}; }
function sample(I,x,y){ if(x<0||y<0||x>I.w-1.001||y>I.h-1.001) return 255; const x0=x|0,y0=y|0,fx=x-x0,fy=y-y0,i=y0*I.w+x0;
  return I.g[i]*(1-fx)*(1-fy)+I.g[i+1]*fx*(1-fy)+I.g[i+I.w]*(1-fx)*fy+I.g[i+I.w+1]*fx*fy; }
/* Rechteck (mm) entzerrt als n x m Raster abtasten */
function warp(I,H,x0,y0,w,h,n,m){ const out=new Float32Array(n*m);
  for(let r=0;r<m;r++) for(let c=0;c<n;c++){ const [u,v]=apply(H,x0+(c+.5)*w/n,y0+(r+.5)*h/m); out[r*n+c]=sample(I,u,v); } return out; }

/* Passmarke suchen: dunkelster Schwerpunkt im Fenster um die erwartete Lage */
function refineMark(I,H,mx,my){ const S=24, pad=2.5, px=warp(I,H,mx-pad,my-pad,3+2*pad,3+2*pad,S,S);
  const sorted=Array.from(px).sort((a,b)=>a-b), lo=sorted[Math.floor(S*S*0.05)], hi=sorted[Math.floor(S*S*0.7)];
  if(hi-lo<50) return null; const th=(lo+hi)/2; let sx=0,sy=0,n=0;
  for(let r=0;r<S;r++) for(let c=0;c<S;c++) if(px[r*S+c]<th){ sx+=c; sy+=r; n++; }
  if(n<S*S*0.08||n>S*S*0.45) return null;
  const cx=mx-pad+(sx/n+.5)*(3+2*pad)/S, cy=my-pad+(sy/n+.5)*(3+2*pad)/S;   // mm-Koordinate des gefundenen Zentrums
  return apply(H,cx,cy); }

/* ---- Ziffer normalisieren (wie beim Training): 20x20-Box, Schwerpunkt mittig in 28x28 ---- */
function areaResize(src,w,h,nw,nh){ const out=new Float32Array(nw*nh), sx=w/nw, sy=h/nh;
  for(let r=0;r<nh;r++){ const y0=r*sy,y1=y0+sy; for(let c=0;c<nw;c++){ const x0=c*sx,x1=x0+sx; let s=0,a=0;
    for(let y=Math.floor(y0);y<Math.min(h,Math.ceil(y1));y++){ const wy=Math.min(y+1,y1)-Math.max(y,y0); if(wy<=0) continue;
      for(let x=Math.floor(x0);x<Math.min(w,Math.ceil(x1));x++){ const wx=Math.min(x+1,x1)-Math.max(x,x0); if(wx<=0) continue; s+=src[y*w+x]*wx*wy; a+=wx*wy; } }
    out[r*nw+c]=a?s/a:0; } } return out; }
function normalize(ink,w,h){ let x0=w,x1=-1,y0=h,y1=-1;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(ink[y*w+x]>0.25){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
  const out=new Float32Array(784); if(x1<0) return out;
  const cw=x1-x0+1, ch=y1-y0+1, crop=new Float32Array(cw*ch);
  for(let y=0;y<ch;y++) for(let x=0;x<cw;x++) crop[y*cw+x]=ink[(y+y0)*w+x+x0];
  const s=20/Math.max(cw,ch), nw=Math.max(1,Math.round(cw*s)), nh=Math.max(1,Math.round(ch*s)); const r=areaResize(crop,cw,ch,nw,nh);
  const tmp=new Float32Array(784), oy=(28-nh)>>1, ox=(28-nw)>>1; let tot=0,my=0,mx=0;
  for(let y=0;y<nh;y++) for(let x=0;x<nw;x++){ const v=r[y*nw+x]; tmp[(y+oy)*28+x+ox]=v; tot+=v; my+=v*(y+oy); mx+=v*(x+ox); }
  if(!(tot>0)) return out; const dy=Math.round(14-my/tot), dx=Math.round(14-mx/tot);
  for(let y=0;y<28;y++) for(let x=0;x<28;x++){ const yy=y-dy, xx=x-dx; out[y*28+x]=(yy>=0&&yy<28&&xx>=0&&xx<28)?Math.min(1,Math.max(0,tmp[yy*28+xx])):0; }
  return out; }

/* ---- Faltungsnetz (Gewichte aus lib/ziffern-modell.js) ---- */
let NET=null;
function net(){ if(NET) return NET; const M=window.ZIFFERN_MODELL; if(!M) throw new Error("Ziffernmodell fehlt");
  const dec=k=>{ const bin=atob(M[k].d), q=new Int8Array(bin.length); for(let i=0;i<bin.length;i++) q[i]=(bin.charCodeAt(i)<<24)>>24;
    const f=new Float32Array(q.length); for(let i=0;i<q.length;i++) f[i]=q[i]*M[k].s; return f; };
  NET={}; ["W1","b1","W2","b2","W3","b3","W4","b4"].forEach(k=>NET[k]=dec(k)); return NET; }
function classify(x){ const P=net();
  const a1=new Float32Array(24*24*16);
  for(let y=0;y<24;y++) for(let xx=0;xx<24;xx++){ const o=(y*24+xx)*16; for(let c=0;c<16;c++) a1[o+c]=P.b1[c];
    for(let i=0;i<5;i++) for(let j=0;j<5;j++){ const v=x[(y+i)*28+xx+j]; if(!v) continue; const wo=(i*5+j)*16; for(let c=0;c<16;c++) a1[o+c]+=v*P.W1[wo+c]; } }
  const m1=new Float32Array(12*12*16);
  for(let y=0;y<12;y++) for(let xx=0;xx<12;xx++) for(let c=0;c<16;c++){ let m=0;
    for(let dy=0;dy<2;dy++) for(let dx=0;dx<2;dx++){ const v=a1[((2*y+dy)*24+2*xx+dx)*16+c]; if(v>m) m=v; } m1[(y*12+xx)*16+c]=m; }
  const a2=new Float32Array(8*8*32);
  for(let y=0;y<8;y++) for(let xx=0;xx<8;xx++){ const o=(y*8+xx)*32; for(let k=0;k<32;k++) a2[o+k]=P.b2[k];
    for(let c=0;c<16;c++) for(let i=0;i<5;i++) for(let j=0;j<5;j++){ const v=m1[((y+i)*12+xx+j)*16+c]; if(!v) continue; const wo=(c*25+i*5+j)*32; for(let k=0;k<32;k++) a2[o+k]+=v*P.W2[wo+k]; } }
  const f=new Float32Array(512);
  for(let y=0;y<4;y++) for(let xx=0;xx<4;xx++) for(let k=0;k<32;k++){ let m=0;
    for(let dy=0;dy<2;dy++) for(let dx=0;dx<2;dx++){ const v=a2[((2*y+dy)*8+2*xx+dx)*32+k]; if(v>m) m=v; } f[(y*4+xx)*32+k]=m; }
  const h=new Float32Array(64); for(let o=0;o<64;o++){ let s=P.b3[o]; for(let i=0;i<512;i++) s+=f[i]*P.W3[i*64+o]; h[o]=s>0?s:0; }
  const z=new Float32Array(10); let mx=-1e9; for(let o=0;o<10;o++){ let s=P.b4[o]; for(let i=0;i<64;i++) s+=h[i]*P.W4[i*10+o]; z[o]=s; if(s>mx) mx=s; }
  let sum=0; for(let o=0;o<10;o++){ z[o]=Math.exp(z[o]-mx); sum+=z[o]; } for(let o=0;o<10;o++) z[o]/=sum; return z; }

/* ---- ein Kästchen lesen: Wahrscheinlichkeit „leer“ und für 0–9 ---- */
const N=44, INSET=0.05;
function readBox(I,H,x,y){ const s=G.box, a=s*INSET;
  const px=warp(I,H,x+a,y+a,s-2*a,s-2*a,N,N); const srt=Array.from(px).sort((p,q)=>p-q);
  const paper=srt[Math.floor(N*N*0.85)], dark=srt[Math.floor(N*N*0.02)], con=paper-dark;
  const ink=new Float32Array(N*N); let cnt=0;
  if(con>=45){ for(let i=0;i<N*N;i++){ const v=(paper-px[i])/con; ink[i]=v>0.45?1:0; }
    // gedruckte Rahmenlinien am Rand entfernen (lange gerade Linien in den äußeren Zeilen/Spalten)
    const E=Math.round(N*0.16);
    for(let k=0;k<N;k++){ if(k>=E&&k<N-E) continue; let rs=0,cs=0; for(let t=0;t<N;t++){ rs+=ink[k*N+t]; cs+=ink[t*N+k]; }
      if(rs>N*0.55) for(let t=0;t<N;t++) ink[k*N+t]=0; if(cs>N*0.55) for(let t=0;t<N;t++) ink[t*N+k]=0; }
    for(let i=0;i<N*N;i++) cnt+=ink[i]; }
  const frac=cnt/(N*N);
  const pEmpty= con<45||frac<0.006 ? 0.995 : frac<0.015 ? 0.5 : 0.01;
  const norm=normalize(ink,N,N); const p=frac<0.003?new Float32Array(10).fill(0.1):classify(norm);
  return {pEmpty, p:Array.from(p,v=>(1-pEmpty)*Math.max(v,1e-4)), frac, img:px, ink, norm}; }

/* ---- beide Kästchen einer Zahl zusammen lesen (falls eine einzelne Ziffer mittig über die Trennlinie geschrieben wurde) ---- */
function readPair(I,H,x,y){ const s=G.box, a=s*INSET, W=2*N, M=N, mid=W/2;
  const px=warp(I,H,x+a,y+a,2*s-2*a,s-2*a,W,M);
  // Die hellgraue Trennlinie fällt unter die Tintenschwelle; ist sie doch dunkel, wird sie unten als lange Linie entfernt.
  const srt=Array.from(px).sort((p,q)=>p-q);
  const paper=srt[Math.floor(W*M*0.85)], dark=srt[Math.floor(W*M*0.02)], con=paper-dark;
  if(con<45) return {str:false,p:null};
  const ink=new Float32Array(W*M); for(let i=0;i<W*M;i++) ink[i]=(paper-px[i])/con>0.45?1:0;
  const E=Math.round(M*0.16);
  for(let r=0;r<M;r++){ if(r>=E&&r<M-E) continue; let t=0; for(let c=0;c<W;c++) t+=ink[r*W+c]; if(t>W*0.55) for(let c=0;c<W;c++) ink[r*W+c]=0; }
  for(let c=0;c<W;c++){ if(c>=E&&c<W-E) continue; let t=0; for(let r=0;r<M;r++) t+=ink[r*W+c]; if(t>M*0.55) for(let r=0;r<M;r++) ink[r*W+c]=0; }
  for(let c=mid-3;c<mid+3;c++){ let t=0; for(let r=0;r<M;r++) t+=ink[r*W+c]; if(t>M*0.7) for(let r=0;r<M;r++) ink[r*W+c]=0; }
  // Strich über die Mittellinie? Tinte links UND rechts dicht an der Linie in denselben Zeilen
  let rows=0; for(let r=0;r<M;r++){ let L=0,R=0; for(let c=mid-7;c<mid-1;c++) L+=ink[r*W+c]; for(let c=mid+1;c<mid+7;c++) R+=ink[r*W+c]; if(L&&R) rows++; }
  if(rows<3) return {str:false,p:null};
  return {str:true, p:Array.from(classify(normalize(ink,W,M)),v=>Math.max(v,1e-4))}; }

/* ---- Plausibilisierung: wahrscheinlichstes gültiges Ergebnis ---- */
function setValid(a,b){ const hi=Math.max(a,b), lo=Math.min(a,b); return (hi===21&&lo<=19)||(hi>21&&hi<=30&&hi-lo===2)||(hi===30&&lo===29); }
function numProb(T,U,v,P){ // Zehner-Kästchen T, Einer-Kästchen U, beide zusammen P
  // einstellige Zahl: rechts (Normalfall), links (rechtes Kästchen leer) oder mit führender 0
  const sep = v<10 ? Math.max(T.pEmpty*U.p[v], T.p[v]*U.pEmpty, T.p[0]*U.p[v]*0.3) : T.p[Math.floor(v/10)]*U.p[v%10];
  if(!P||!P.str) return sep;
  // Strich läuft über die Mittellinie: meist eine einzelne Ziffer mittig
  return 0.25*sep + 0.75*(v<10 ? P.p[v] : 0.02*sep); }
const VALID=[]; for(let a=0;a<=30;a++) for(let b=0;b<=30;b++) if(setValid(a,b)) VALID.push([a,b]);
function decode(rows,pairs){ // rows[k] = [TA,UA,TB,UB], pairs[k] = [PA,PB]
  const setC=rows.map((R,k)=>{ const empty=R.reduce((s,B)=>s*B.pEmpty,1); const PP=pairs?pairs[k]:[null,null];
    const L=VALID.map(([a,b])=>({a,b,p:numProb(R[0],R[1],a,PP[0])*numProb(R[2],R[3],b,PP[1])})).sort((x,y)=>y.p-x.p).slice(0,12);
    return {empty,L}; });
  let best=[], tot=0;
  setC[0].L.forEach(s1=>setC[1].L.forEach(s2=>{ const w1=(s1.a>s1.b)+(s2.a>s2.b);
    if(w1===1){ setC[2].L.forEach(s3=>{ const p=s1.p*s2.p*s3.p; tot+=p; best.push({sets:[s1,s2,s3],p}); }); }
    else { const p=s1.p*s2.p*setC[2].empty; tot+=p; best.push({sets:[s1,s2],p}); } }));
  best.sort((x,y)=>y.p-x.p);
  return best.slice(0,5).map(b=>({sets:b.sets.map(s=>[s.a,s.b]), conf: tot? b.p/tot : 0})); }

/* ---- Hauptfunktion ----
   img: ImageData (beliebige Auflösung), loc: jsQR-location in Koordinaten von img */
function readSlip(img,loc){
  const I=grayOf(img);
  const S=G.qr, src=[[0,0],[S,0],[S,S],[0,S]], dst=[loc.topLeftCorner,loc.topRightCorner,loc.bottomRightCorner,loc.bottomLeftCorner].map(p=>[p.x,p.y]);
  let H=homography(src,dst); let marks=0;
  const ms=G.mark.map(([x,y])=>({mm:[x+1.5,y+1.5],px:refineMark(I,H,x,y)})).filter(m=>m.px);
  if(ms.length){ marks=ms.length; H=homography(src.concat(ms.map(m=>m.mm)),dst.concat(ms.map(m=>m.px))); }
  const rows=[0,1,2].map(k=>[0,1,2,3].map(c=>readBox(I,H,G.colX(c),G.rowY(k))));
  const pairs=[0,1,2].map(k=>[readPair(I,H,G.colX(0),G.rowY(k)),readPair(I,H,G.colX(2),G.rowY(k))]);
  const cand=decode(rows,pairs);
  // entzerrtes Vorschaubild des Ergebnisblocks
  const pw=Math.round(G.blockW*8), ph=Math.round(G.qr*8), prev=warp(I,H,G.blockX,0,G.blockW,G.qr,pw,ph);
  return {cand, rows, marks, preview:{w:pw,h:ph,px:prev}, raw:rows.map(R=>R.map(B=>B.pEmpty>0.5?"":String(B.p.indexOf(Math.max(...B.p)))))}; }
function previewCanvas(pr){ const c=document.createElement("canvas"); c.width=pr.w; c.height=pr.h; const x=c.getContext("2d"), d=x.createImageData(pr.w,pr.h);
  for(let i=0;i<pr.px.length;i++){ const v=pr.px[i]; d.data[4*i]=d.data[4*i+1]=d.data[4*i+2]=v; d.data[4*i+3]=255; } x.putImageData(d,0,0); return c; }

window.Zettel={G,readSlip,previewCanvas,classify,normalize,decode,homography};
})();
