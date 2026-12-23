"use strict";
/* ===================================================================
   Kern: Sportarten, Klassen, Regeln, Spielstand aus Ereignissen, Tabellen
   Wird von Zentrale, Feld-Seite und Tests gemeinsam benutzt.
   =================================================================== */
const SPORTS={ vb:{n:"Volleyball",icon:"🏐",e:"Punkt"}, hb:{n:"Handball",icon:"🤾",e:"Tor"}, bb:{n:"Basketball",icon:"🏀",e:"Korb"} };
/* Jahrgänge laut Ausschreibung 2026/27; verschieben sich je Schuljahr um 1 */
const KLASSEN={
  vb:[{k:"II",von:2010,arten:"MS, FÖS, RS, WS, GY, BS"},{k:"III/1",von:2012,arten:"MS, FÖS, RS, WS, GY"},{k:"III/2",von:2011,arten:"MS, FÖS"},{k:"IV",von:2014,arten:"MS, FÖS, RS, WS, GY"}],
  hb:[{k:"II",von:2010,bis:2013,arten:"MS, FÖS, RS, WS, GY, BS"},{k:"III/1",von:2012,bis:2015,arten:"MS, FÖS, RS, WS, GY"},{k:"III/2",von:2012,arten:"MS, FÖS"},{k:"IV",von:2014,bis:2017,arten:"MS, FÖS, RS, WS, GY"}],
  bb:[{k:"II",von:2011,arten:"MS, FÖS, RS, WS, GY, BS"},{k:"III/1",von:2013,arten:"MS, FÖS, RS, WS, GY"},{k:"III/2",von:2010,arten:"MS, FÖS"},{k:"IV",von:2014,arten:"MS, FÖS, RS, WS, GY"}]
};
const EBENEN=["Stadt-/Kreisfinale","Regionalfinale","Bezirksfinale","Qualifikationsturnier","Landesfinale"];
const TERMINE={ // spätester Termin je Ebene laut Ausschreibung 2026/27 (Vorbehalt)
  vb:{"II":["18.12.2026","21.01.2027","15.02.2027","03.03.2027","17.03.2027 Mühldorf"],"III/1":["18.12.2026","21.01.2027","15.02.2027","03.03.2027","17.03.2027 Mühldorf"],"III/2":["18.12.2026","21.01.2027","15.02.2027","03.03.2027","17.03.2027 Mühldorf"],"IV":["23.02.2027","09.03.2027","06.04.2027","22.04.2027","ab 10.05.2027"]},
  hb:{"III/1":["17.12.2026","19.01.2027","02.02.2027","25.02.2027","11.03.2027 Neutraubling"],"IV":["17.12.2026","19.01.2027","02.02.2027","25.02.2027","11.03.2027 Neutraubling"],"II":["15.03.2027","12.04.2027","26.04.2027","12.05.2027","ab 10.06.2027"],"III/2":["16.02.2027","01.03.2027","15.03.2027","15.04.2027","ab 29.04.2027"]},
  bb:{"II":["03.12.2026","17.12.2026","21.01.2027","16.02.2027","02.03.2027 Bamberg"],"III/1":["03.12.2026","17.12.2026","21.01.2027","16.02.2027","02.03.2027 Bamberg"],"III/2":["18.02.2027","05.03.2027","19.03.2027","19.04.2027","ab 04.05.2027"],"IV":["01.03.2027","15.03.2027","12.04.2027","29.04.2027","ab 13.05.2027"]}
};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=v=>(v===""||v==null||isNaN(+v))?null:+v;
const uid=()=>{ const a="abcdefghjkmnpqrstuvwxyz23456789"; let r=""; const u=new Uint8Array(8); globalThis.crypto.getRandomValues(u); u.forEach(x=>r+=a[x%a.length]); return r; };
const deDate=iso=>{ const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(iso||""); return m?`${m[3]}.${m[2]}.${m[1]}`:(iso||""); };
const mmss=s=>{ s=Math.max(0,Math.floor(s)); return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); };
const normS=s=>String(s||"").toLowerCase().replace(/\s+/g," ").trim();
function sjStart(iso){ const d=iso?new Date(iso+"T12:00"):new Date(); return d.getMonth()>=7?d.getFullYear():d.getFullYear()-1; }
function jgOf(sp,k,iso){ const K=(KLASSEN[sp]||[]).find(x=>x.k===k); if(!K) return null; const d=sjStart(iso)-2026; return {von:K.von+d,bis:K.bis?K.bis+d:null}; }
const jgText=j=>!j?"":j.bis?`Jg. ${j.von}–${j.bis}`:`Jg. ${j.von} und jünger`;
const wkText=(k,sex)=>`WK ${k} ${sex==="M"?"Mädchen":"Jungen"}`;

/* ---------- Regeln (Voreinstellung aus der Ausschreibung) ---------- */
function defRules(sp,k,sex,form){
  const voll=form==="voll";
  if(sp==="vb"){ const f=k==="II"?6:/^III/.test(k)?4:3;
    return {f,gs:voll?3:2,p:25,pe:15,sw:8,to:2,toSek:30,ws:f===3?0:6,rw:f!==3,rot2:f!==6,lib:f===6,max:f===6?10:f===4?8:6}; }
  if(sp==="hb") return {per:2,min:voll?(k==="IV"?20:25):10,hz:voll?10:2,zs:voll?2:1,to:voll?1:0,toSek:60,vl:5,def:k==="III/1"||k==="IV",max:11};
  return {per:voll?4:2,min:10,hz:voll?10:2,vp:2,pl:voll?5:4,tf:voll?4:6,to:voll?"f":"1",toSek:60,vl:voll?5:3,mmv:k==="III/1"||k==="IV",fr:"24",max:9};
}
/* Kurzfassung der Ausschreibung zum Anzeigen/Drucken */
function regelText(sp,k,sex,form,R,iso){ const j=jgOf(sp,k,iso), L=[];
  L.push(["Jahrgänge",jgText(j)]);
  if(sp==="vb"){
    const netz=k==="II"?(sex==="M"?"2,24 m":"2,35 m"):/^III/.test(k)?(sex==="M"?"2,15 m":"2,20 m"):"2,10 m";
    L.push(["Mannschaft",`${R.f} im Feld, höchstens ${R.max} von einer Schule${R.lib?" (Libera/Libero erlaubt, je Spiel neu benennbar)":k==="IV"?"":" (ohne Libera/Libero)"}`]);
    L.push(["Netz und Feld",`${netz}; ${R.f===6?"18 × 9 m":R.f===4?"14 × 7 m, 3-m-Linie":"12 × 6 m, keine Angriffslinie"}`]);
    L.push(["Sätze",`${R.gs} Gewinnsätze bis ${R.p}, Entscheidungssatz bis ${R.pe}, jeweils 2 Punkte Vorsprung; Seitenwechsel im Entscheidungssatz bei ${R.sw}`]);
    L.push(["Auszeiten",`${R.to} je Satz zu ${R.toSek} Sekunden, keine technische Auszeit`]);
    L.push(["Wechsel",R.ws?`bis zu ${R.ws} je Satz`:"beliebig oft und gegen jede Person – nur wer aufschlägt, darf nicht ausgewechselt werden"]);
    if(R.rot2) L.push(["Rotation","Bei Erhalt des Aufschlagrechts. Zusätzlich: nach zwei Punkten in Folge bei eigener Aufgabe rotiert die aufschlagende Mannschaft weiter und behält den Aufschlag."]);
    if(R.f===4) L.push(["Positionen","H (Aufschlag), II, III, IV. Kein taktischer Positionswechsel; Zuspiel durch Position III; kein Hinterfeldangriff über der Netzkante. Direktes Rückspiel ist erlaubt."]);
    if(R.f===3) L.push(["Positionen","II (Aufschlag), III, IV – keine Position I. Zuspiel durch Position III; II und IV nehmen an; Positionen werden nicht getauscht."]);
    L.push(["Rangfolge","Punkte – Satzdifferenz – gewonnene Sätze – Balldifferenz – gewonnene Bälle – direkter Vergleich"]);
  } else if(sp==="hb"){
    L.push(["Mannschaft",`1 Torwart/Torfrau + 6 im Feld, höchstens ${R.max} von einer Schule`]);
    L.push(["Spielzeit",`${R.per} × ${R.min} Minuten, Pause ${R.hz} Minuten`]);
    L.push(["Zeitstrafe",`${R.zs} Minute${R.zs>1?"n":""}; die 3. Zeitstrafe derselben Person bedeutet Disqualifikation`]);
    L.push(["Team-Time-out",R.to?`${R.to} je Halbzeit`:"entfällt bei verkürzter Spielzeit"]);
    L.push(["Ball",(k==="II"||(sex!=="M"&&/^III/.test(k)))?"Größe 2 (54–56 cm)":"Größe 1 (50–52 cm)"]);
    L.push(["Wechseln","nur bei eigenem Ballbesitz oder im Time-out"]);
    if(R.def) L.push(["Abwehr","2-Linien-Abwehr oder Manndeckung vorgeschrieben (kein 6:0, keine Einzelmanndeckung). Verstoß: Verwarnung, bei Fortsetzung 7-m-Wurf."]);
    if(k==="IV") L.push(["Torwart","darf nicht über die Mittellinie"]);
    L.push(["Unentschieden",`im Turnier möglich; Endspiele: ${R.per} × ${R.vl} Minuten Verlängerung, dann 7-m-Werfen`]);
    L.push(["Sperre","Feldverweis wegen grober Unsportlichkeit oder Schiedsrichterbeleidigung: gesperrt für das ganze Turnier"]);
    L.push(["Rangfolge","Punkte – direkter Vergleich (Punkte, Tordifferenz, Tore) – Tordifferenz gesamt – Tore gesamt – 7-m-Werfen"]);
  } else {
    L.push(["Mannschaft",`5 im Feld, höchstens ${R.max} von einer Schule; keine Grundschülerinnen und Grundschüler`]);
    L.push(["Spielzeit",`${R.per} × ${R.min} Minuten, Halbzeitpause ${R.hz} Minuten; bei Gleichstand Verlängerung ${R.vl} Minuten bis zur Entscheidung`]);
    L.push(["Persönliche Fouls",`Mit dem ${R.pl}. Foul scheidet die Person aus dem Spiel aus`]);
    L.push(["Mannschaftsfouls",R.per===2?`Ab dem ${R.tf+1}. Foul je Halbzeit gibt es 2 Freiwürfe; die Verlängerung zählt zur 2. Halbzeit`:`Ab dem ${R.tf+1}. Foul je Viertel gibt es 2 Freiwürfe; die Verlängerung zählt zum 4. Viertel`]);
    L.push(["Auszeiten",R.to==="f"?"2 in der 1., 3 in der 2. Halbzeit, 1 je Verlängerung":"1 je Halbzeit"]);
    const ball=k==="IV"?(sex==="M"?5:6):(sex==="M"?6:(k==="III/1"?6:7)); L.push(["Ball",`Größe ${ball}`]);
    if(R.mmv) L.push(["Verteidigung","Mann-Mann-Verteidigung vorgeschrieben. Nach einer Verwarnung: technisches Foul gegen die Betreuung, 2 Freiwürfe und Einwurf (führt nicht zur Disqualifikation der Betreuung)."]);
    L.push(["Sperre","Wer im Turnier des Feldes verwiesen wird, ist für das ganze Turnier gesperrt"]);
    L.push(["Rangfolge","Wertungspunkte – Punkte im direkten Vergleich – Korbdifferenz im direkten Vergleich – Korbdifferenz gesamt – Korbquotient gesamt"]);
  }
  return L; }

/* ---------- Volleyball ---------- */
const VPOS={6:["I","II","III","IV","V","VI"],4:["H","II","III","IV"],3:["II","III","IV"]};
const rot=a=>a.slice(1).concat(a[0]);
function vbState(R,ev){
  const S={sets:[],w:[0,0],balls:[0,0],over:false,win:null,cur:null,weg:[{},{}],msg:[]};
  const last=2*R.gs-1;
  const point=(s,side)=>{ s.s[side]++; s.seq.push(side); const wasServe=s.serve===side; s.rot=null;
    if(wasServe){ s.cnt++; if(R.rot2&&s.cnt===2){ s.pos[side]=rot(s.pos[side]); s.cnt=0; s.rot=side; } }
    else { s.serve=side; s.pos[side]=rot(s.pos[side]); s.cnt=0; s.rot=side; }
    if(s.n===last && !s.swapped && s.s[side]===R.sw){ s.swapped=true; s.left=1-s.left; s.justSwap=true; } else s.justSwap=false;
    const [a,b]=s.s, m=Math.max(a,b); if(m>=s.t && Math.abs(a-b)>=2){ s.over=true; s.win=a>b?0:1; S.w[s.win]++; S.balls[0]+=a; S.balls[1]+=b; if(S.w[s.win]===R.gs){ S.over=true; S.win=s.win; } } };
  ev.forEach((e,i)=>{ const s=S.cur;
    if(e[0]==="S"){ if(S.over||(s&&!s.over)) return; const n=S.sets.length+1;
      const x={n,t:n===last?R.pe:R.p,s:[0,0],seq:[],start:[e[2].slice(),e[3].slice()],pos:[e[2].slice(),e[3].slice()],serve:e[1],first:e[1],cnt:0,left:e[4]||0,subs:[[],[]],to:[[],[]],cards:[],raus:[{},{}],over:false,win:null};
      S.sets.push(x); S.cur=x; return; }
    if(!s) return;
    if(s.over){ if(e[0]==="K"&&e[3]==="d"&&e[2]<90) S.weg[e[1]][e[2]]=1; return; }
    if(e[0]==="P") point(s,e[1]);
    else if(e[0]==="T") s.to[e[1]].push(s.s.slice());
    else if(e[0]==="W"){ const k=s.pos[e[1]].indexOf(e[2]); if(k<0){ S.msg.push(i); return; } s.pos[e[1]][k]=e[3]; const st=s.start[e[1]]; 
      let slot=st.indexOf(e[2]); if(slot<0){ const pr=[...s.subs[e[1]]].reverse().find(q=>q.in===e[2]); slot=pr?pr.slot:st.indexOf(e[3]); }
      s.subs[e[1]].push({out:e[2],in:e[3],x:!!e[4],sc:s.s.slice(),slot}); }
    else if(e[0]==="K"){ s.cards.push({side:e[1],pid:e[2],c:e[3],sc:s.s.slice()}); if(e[3]==="h"&&e[2]<90) s.raus[e[1]][e[2]]=1; if(e[3]==="d"&&e[2]<90) S.weg[e[1]][e[2]]=1; if(e[3]==="r") point(s,1-e[1]); }
    else if(e[0]==="V"){ s.cards.push({side:e[1],pid:-1,c:e[2]==="s"?"vs":"vw",sc:s.s.slice()}); if(e[2]==="s") point(s,1-e[1]); }
  });
  if(S.cur&&!S.cur.over){ S.balls[0]+=S.cur.s[0]; S.balls[1]+=S.cur.s[1]; }
  return S; }
/* Prüfung eines Wechsels: Liste von Hinweisen (leer = in Ordnung) */
function vbSubCheck(R,s,side,out,inn){ const w=[], subs=s.subs[side], st=s.start[side];
  if(R.f===3){ if(s.serve===side && s.pos[side][0]===out) w.push("Wer zum Aufschlag kommt, darf nicht ausgewechselt werden."); return w; }
  if(R.ws && subs.filter(x=>!x.x).length>=R.ws) w.push(`Schon ${R.ws} Wechsel in diesem Satz – mehr sind nicht erlaubt.`);
  if(R.rw){
    const war=subs.filter(x=>x.out===out||x.in===out);
    if(st.includes(out)){
      if(subs.some(x=>x.out===out)) w.push("Diese Startspielerin/dieser Startspieler war in diesem Satz schon einmal draußen und darf nicht noch einmal wechseln.");
      if(st.includes(inn)) w.push("Startspieler dürfen nur auf ihren eigenen Platz zurück.");
      else if(subs.some(x=>x.in===inn)) w.push("Diese Ersatzperson wurde in diesem Satz schon eingesetzt.");
    } else { const pr=[...subs].reverse().find(x=>x.in===out); if(pr && pr.out!==inn) w.push("Rückwechsel ist nur gegen die Person möglich, die vorher auf diesem Platz stand."); }
    void war;
  }
  return w; }

/* ---------- Handball ---------- */
const OFF=90; // Betreuer/in = 90, Assistenz = 91
function hbLen(R,per){ return (per<=R.per?R.min:R.vl)*60; }
function hbAbs(R,per,t){ let x=0; for(let i=1;i<per;i++) x+=hbLen(R,i); return x+t; }
function hbState(R,ev,ko){
  const S={s:[0,0],hz:[[0,0]],per:1,phase:"spiel",pl:[{},{}],to:[[],[]],str:[],def:[[],[]],so:null,soErg:null,over:false,win:null};
  const P=(sd,p)=>S.pl[sd][p]||(S.pl[sd][p]={g:0,g7:0,m7:0,y:0,z:[],r:0,b:0,aus:false});
  const add=(sd,p,a)=>{ const act=S.str.filter(x=>x.sd===sd&&x.p===p&&x.bis>a).pop(); const von=act?act.bis:a; S.str.push({sd,p,von,bis:von+R.zs*60}); };
  ev.forEach(e=>{ const [ty,sd,p,per,t]=e;
    if(ty==="E"){ if(S.phase!=="spiel") return; const tie=S.s[0]===S.s[1];
      if(S.per===R.per){ if(tie&&ko) S.phase="wahl"; else S.phase="ende"; }
      else if(S.per===R.per+2){ if(tie){ S.phase="7m"; S.so={k:[[],[]]}; } else S.phase="ende"; }
      if(S.phase==="spiel"){ S.per++; S.hz.push([0,0]); } return; }
    if(ty==="L"){ if(S.phase!=="wahl") return; if(e[5]==="7"){ S.phase="7m"; S.so={k:[[],[]]}; } else { S.phase="spiel"; S.per++; S.hz.push([0,0]); } return; }
    if(ty==="X"){ if(S.so) S.so.k[sd].push({p,h:e[5]?1:0}); return; }
    if(ty==="G"){ const q=P(sd,p); q.g++; if(e[5]) q.g7++; S.s[sd]++; S.hz[per-1]&&S.hz[per-1][sd]++; return; }
    if(ty==="M"){ P(sd,p).m7++; return; }
    if(ty==="Y"){ P(sd,p).y++; return; }
    if(ty==="Z"){ const q=P(sd,p); q.z.push({per,t}); add(sd,p,hbAbs(R,per,t)); if(q.z.length>=3||(p>=OFF&&q.z.length>=2)) q.aus="z"; return; }
    if(ty==="R"||ty==="B"){ const q=P(sd,p); if(ty==="R") q.r++; else q.b++; q.aus=ty==="B"?"b":"r"; q.at={per,t}; if(e[5]) q.sperre=1; if(ty==="B") q.sperre=1; if(!e[6]) add(sd,p,hbAbs(R,per,t)); return; }
    if(ty==="D"){ S.def[sd].push({per,t}); return; }
    if(ty==="O"){ S.to[sd].push({per,t}); return; }
  });
  if(S.so){ const [A,B]=S.so.k, ga=A.filter(x=>x.h).length, gb=B.filter(x=>x.h).length; S.soErg=[ga,gb];
    const na=A.length, nb=B.length; let w=null;
    if(na<=5&&nb<=5){ if(ga>gb+(5-nb)) w=0; else if(gb>ga+(5-na)) w=1; }
    else if(na===nb&&ga!==gb) w=ga>gb?0:1;
    if(w!=null){ S.phase="ende"; S.win=w; S.over=true; return S; } }
  if(S.phase==="ende"){ S.over=true; S.win=S.s[0]>S.s[1]?0:S.s[1]>S.s[0]?1:null; }
  return S; }
/* laufende Zeitstrafen zum Zeitpunkt per/t */
function hbActive(R,S,per,t){ const a=hbAbs(R,per,t); return S.str.filter(x=>x.bis>a).map(x=>({sd:x.sd,p:x.p,rest:x.bis-Math.max(a,x.von),wartet:x.von>a})); }
/* Progression: Hinweise vor einer Strafe */
function hbHint(R,S,sd,p,ty){ const q=S.pl[sd][p]||{y:0,z:[]}; const w=[];
  if(ty==="Y"){ if(q.y) w.push(p>=OFF?"Gegen die Betreuung wurde schon verwarnt – nächste Stufe ist die Zeitstrafe.":"Schon verwarnt – nächste Stufe ist die Zeitstrafe.");
    if(q.z.length) w.push("Hat schon eine Zeitstrafe – eine Verwarnung ist dann nicht mehr vorgesehen.");
    const n=Object.entries(S.pl[sd]).filter(([k])=>+k<OFF).reduce((s,[,x])=>s+x.y,0); if(p<OFF&&n>=3) w.push("Die Mannschaft hat schon 3 Verwarnungen – ab jetzt Zeitstrafe."); }
  if(ty==="Z"){ if(p>=OFF&&q.z.length>=1) w.push("2. Zeitstrafe gegen die Betreuung: Disqualifikation."); else if(q.z.length===2) w.push("3. Zeitstrafe: Diese Person wird automatisch disqualifiziert (Rote Karte)."); }
  return w; }

/* ---------- Basketball ---------- */
function bbLen(R,per){ return (per<=R.per?R.min:R.vl)*60; }
/* Abschnitt für Mannschaftsfouls: Viertel bzw. Halbzeit; Verlängerung zählt zum letzten */
const bbGrp=(R,per)=>Math.min(per,R.per);
const FOULN={P:"Persönliches Foul",T:"Technisches Foul",t:"Technisches Foul (Kat. 2)",U:"Unsportliches Foul",DI:"Disruptives Foul",FL:"Flagrantes Foul",D:"Disqualifizierendes Foul",C:"Technisches Foul Betreuung",B:"Technisches Foul Bank",M:"Technisches Foul (Mann-Mann-Verteidigung)"};
function bbState(R,ev){
  const S={s:[0,0],pp:[[0,0]],per:1,phase:"spiel",pl:[{},{}],tf:[{},{}],to:[[],[]],on:[[],[]],five:[[],[]],ein:[{},{}],co:[[],[]],arrow:null,run:[],over:false,win:null,ends:[]};
  const P=(sd,p)=>S.pl[sd][p]||(S.pl[sd][p]={pt:0,p1:0,p2:0,p3:0,f:[],aus:false});
  const ein=(sd,p,per)=>{ (S.ein[sd][p]=S.ein[sd][p]||{})[per]=1; };
  ev.forEach(e=>{ const [ty,sd,p,per,t]=e;
    if(ty==="E"){ if(S.phase!=="spiel") return; S.ends.push(S.s.slice()); if(S.per>=R.per&&S.s[0]!==S.s[1]) S.phase="ende"; else { S.per++; S.pp.push([0,0]); [0,1].forEach(k=>S.on[k].forEach(q=>ein(k,q,S.per))); } return; }
    if(ty==="N"){ S.on[sd]=e[5].slice(); if(!S.five[sd].length) S.five[sd]=e[5].slice(); e[5].forEach(q=>ein(sd,q,per)); return; }
    if(ty==="W"){ const k=S.on[sd].indexOf(p); if(k>=0) S.on[sd][k]=e[5]; else S.on[sd].push(e[5]); ein(sd,e[5],per); return; }
    if(ty==="1"||ty==="2"||ty==="3"){ const n=+ty; const q=P(sd,p); q.pt+=n; q["p"+n]++; S.s[sd]+=n; if(S.pp[per-1]) S.pp[per-1][sd]+=n; S.run.push({sd,p,n,to:S.s[sd],per}); if(p>=0) ein(sd,p,per); return; }
    if(ty==="F"){ const c=e[5], g=bbGrp(R,per);
      if(p>=OFF){ S.co[sd].push({c,per,fw:e[6]||0}); return; }
      const q=P(sd,p); q.f.push({c,per,t,fw:e[6]||0}); S.tf[sd][g]=(S.tf[sd][g]||0)+1; ein(sd,p,per);
      const n=x=>q.f.filter(y=>y.c===x).length;
      if(c==="D"){ q.aus="D"; q.sperre=1; } else if(n("T")>=2||n("U")>=2||n("FL")>=2||(n("T")&&(n("U")||n("FL")))) q.aus=q.aus||"GD"; else if(q.f.length>=R.pl) q.aus=q.aus||"F"; return; }
    if(ty==="O"){ S.to[sd].push({per,t}); return; }
    if(ty==="J"){ S.arrow=sd; return; }
  });
  [0,1].forEach(k=>{ const n=x=>S.co[k].filter(y=>y.c===x).length; S["coAus"+k]= n("D")>0||n("C")>=2||n("C")+n("B")>=3; });
  if(S.phase==="ende"){ S.over=true; S.win=S.s[0]>S.s[1]?0:1; }
  return S; }
const bbTf=(S,sd,R,per)=>S.tf[sd][bbGrp(R,per)]||0;
function bbToLeft(R,S,sd,per){ const h=x=>x>R.per?100+x:x<=R.per/2?1:2; const used=S.to[sd].filter(x=>h(x.per)===h(per)).length; const max=per>R.per?1:R.to==="f"?(h(per)===1?2:3):1; return max-used; }

/* ---------- gemeinsame Auswertung eines Spiels ---------- */
function gState(sp,R,ev,ko){ return sp==="vb"?vbState(R,ev):sp==="hb"?hbState(R,ev,ko):bbState(R,ev); }
/* Ergebnis eines Spiels: aus Protokoll, Schnelleingabe oder kampflos */
function resOf(c,m){ const sp=c.sport, R=c.rules, out={done:false,any:false,sc:[0,0],balls:[0,0],sets:[],win:null,wo:null,so:null,hz:null};
  if(m.wo===0||m.wo===1){ const w=1-m.wo; out.done=out.any=true; out.wo=m.wo; out.win=w;
    if(sp==="vb"){ out.sc[w]=R.gs; for(let i=0;i<R.gs;i++){ const x=[0,0]; x[w]=R.p; out.sets.push(x); out.balls[w]+=R.p; } } else if(sp==="bb") out.sc[w]=20; return out; }
  const p=m.p;
  if(p&&p.ev&&p.ev.length&&!(m.erg&&m.erg.vor)){ const S=gState(sp,R,p.ev,!!m.ko); out.any=true; out.S=S;
    if(sp==="vb"){ out.sc=S.w.slice(); out.balls=S.balls.slice(); out.sets=S.sets.map(s=>s.s.slice()); out.win=S.win; }
    else if(sp==="hb"){ out.sc=S.s.slice(); out.hz=S.hz[0].slice(); out.win=S.win; out.so=S.soErg; out.per=S.hz; }
    else { out.sc=S.s.slice(); out.win=S.win; out.per=S.pp; }
    out.over=S.over; out.done=S.over&&!!p.done; return out; }
  const e=m.erg; if(!e) return out;
  if(sp==="vb"){ const last=2*R.gs-1; (e.s||[]).forEach((x,i)=>{ const a=num(x[0]),b=num(x[1]); if(a==null||b==null||out.done) return; out.any=true; const t=i+1===last?R.pe:R.p; if(Math.max(a,b)>=t&&Math.abs(a-b)>=2&&(Math.max(a,b)===t||Math.abs(a-b)===2)){ out.sets.push([a,b]); out.balls[0]+=a; out.balls[1]+=b; const w=a>b?0:1; out.sc[w]++; if(out.sc[w]===R.gs){ out.done=true; out.win=w; } } else out.bad=true; }); if(out.bad) out.done=false; return out; }
  const a=num(e.a), b=num(e.b); if(a==null||b==null) return out; out.any=true; out.sc=[a,b]; if(num(e.ha)!=null&&num(e.hb)!=null) out.hz=[+e.ha,+e.hb];
  if(a!==b){ out.win=a>b?0:1; out.done=true; }
  else if(sp==="hb"){ const x=num(e.xa), y=num(e.xb); if(x!=null&&y!=null&&x!==y){ out.so=[x,y]; out.win=x>y?0:1; out.done=true; } else out.done=!m.ko; }
  return out; }
function resText(c,m){ const r=resOf(c,m); if(!r.any) return "– : –"; return `${r.sc[0]} : ${r.sc[1]}`; }
function resSub(c,m){ const r=resOf(c,m); if(r.wo!=null) return "kampflos"; if(c.sport==="vb") return r.sets.map(s=>s.join(":")).join(", "); const L=[]; if(r.hz) L.push(`HZ ${r.hz.join(":")}`); if(r.so) L.push(`7-m ${r.so.join(":")}`); if(c.sport==="bb"&&r.per&&r.per.length>1) L.push(r.per.map(x=>x.join(":")).join(", ")); return L.join(" · "); }

/* ---------- Tabelle und Rangfolge ---------- */
function annul(c,m){ return [m.a,m.b].some(i=>i!=null&&c.teams[i]&&c.teams[i].raus==="annul"); }
function stats(c,ids,ms){ const T={}; ids.forEach(i=>T[i]={i,sp:0,g:0,u:0,v:0,pt:0,mi:0,f:0,ag:0,sg:0,sv:0});
  ms.forEach(m=>{ if(!(m.a in T)||!(m.b in T)) return; const r=resOf(c,m); if(!r.done) return; const A=T[m.a],B=T[m.b]; A.sp++;B.sp++;
    if(r.win===0){A.g++;B.v++;A.pt+=2;B.mi+=2;} else if(r.win===1){B.g++;A.v++;B.pt+=2;A.mi+=2;} else {A.u++;B.u++;A.pt++;B.pt++;A.mi++;B.mi++;}
    if(c.sport==="vb"){ A.sg+=r.sc[0];A.sv+=r.sc[1];B.sg+=r.sc[1];B.sv+=r.sc[0]; A.f+=r.balls[0];A.ag+=r.balls[1];B.f+=r.balls[1];B.ag+=r.balls[0]; }
    else { A.f+=r.sc[0];A.ag+=r.sc[1];B.f+=r.sc[1];B.ag+=r.sc[0]; } });
  return T; }
function rankTable(c,ids,ms,hand){
  ms=ms.filter(m=>!annul(c,m)); ids=ids.filter(i=>c.teams[i]&&c.teams[i].raus!=="annul");
  const T=stats(c,ids,ms), sp=c.sport, out=[];
  const split=(L,crit)=>{ const G=new Map(); L.forEach(i=>{ const k=crit(i); G.set(k,(G.get(k)||[]).concat(i)); }); return [...G.entries()].sort((a,b)=>b[0]-a[0]).map(x=>x[1]); };
  const go=(L,cr,k,why)=>{ if(L.length===1||k>=cr.length){ L.length===1?out.push([L,why]):out.push([L,"offen"]); return; }
    const [name,mk]=cr[k]; const parts=split(L,mk(L)); parts.forEach(p=>go(p,cr,k+1,parts.length>1&&k>0?name:why)); };
  const q=x=>x.ag?x.f/x.ag:(x.f?1e9:0);
  const direkt=(base)=>stats(c,base,ms);
  const after=(tied)=>{ // Kriterien nach Punktgleichheit; direkter Vergleich immer unter allen Punktgleichen
    if(sp==="vb") return [["Satzdifferenz",()=>i=>T[i].sg-T[i].sv],["gewonnene Sätze",()=>i=>T[i].sg],["Balldifferenz",()=>i=>T[i].f-T[i].ag],["gewonnene Bälle",()=>i=>T[i].f],["direkter Vergleich",L=>{ const d=direkt(L); return i=>d[i].pt; }]];
    const d=direkt(tied);
    if(sp==="hb") return [["direkter Vergleich (Punkte)",()=>i=>d[i].pt],["direkter Vergleich (Tordifferenz)",()=>i=>d[i].f-d[i].ag],["direkter Vergleich (Tore)",()=>i=>d[i].f],["Tordifferenz gesamt",()=>i=>T[i].f-T[i].ag],["Tore gesamt",()=>i=>T[i].f]];
    return [["direkter Vergleich (Punkte)",()=>i=>d[i].pt],["direkter Vergleich (Korbdifferenz)",()=>i=>d[i].f-d[i].ag],["Korbdifferenz gesamt",()=>i=>T[i].f-T[i].ag],["Korbquotient gesamt",()=>i=>q(T[i])]]; };
  split(ids,i=>T[i].pt*1000-T[i].mi).forEach(L=>{ if(L.length===1) out.push([L,""]); else go(L,[["",()=>()=>0]].concat(after(L)),0,""); });
  const played=ids.some(i=>T[i].sp), rows=[]; let pl=1;
  out.forEach(([L,why])=>{ let LL=L; const open=L.length>1; let solved=false;
    if(open&&hand){ const h=hand.filter(i=>L.includes(i)); if(h.length===L.length){ LL=h; solved=true; } }
    LL.forEach((i,k)=>rows.push({...T[i],pl:solved?pl+k:pl,why:solved?"Entscheidung der Wettkampfleitung":open?"":why,offen:open&&!solved&&played})); pl+=L.length; });
  return rows; }

/* ---------- Spielplan ---------- */
function roundRobin(ids){ const L=ids.slice(); if(L.length%2) L.push(null); const n=L.length, R=[]; for(let r=0;r<n-1;r++){ const x=[]; for(let i=0;i<n/2;i++){ const a=L[i],b=L[n-1-i]; if(a!=null&&b!=null) x.push(r%2&&i===0?[b,a]:[a,b]); } R.push(x); L.splice(1,0,L.pop()); } return R; }
function buildMatches(n,mode,opt={}){ const M=[]; let k=0; const add=o=>M.push(Object.assign({id:"s"+(++k),r:1,g:null,a:null,b:null,ko:null,feld:"",zeit:"",st:""},o));
  const all=[...Array(n).keys()];
  if(mode==="ko4"){ add({ko:"hf1",r:1,a:0,b:1}); add({ko:"hf2",r:1,a:2,b:3}); if(opt.p3!==false) add({ko:"p3",r:2,sa:"L:hf1",sb:"L:hf2"}); add({ko:"final",r:3,sa:"W:hf1",sb:"W:hf2"}); return M; }
  if(mode==="gr"||mode==="grhf"){ const A=all.filter((_,i)=>i%2===0), B=all.filter((_,i)=>i%2===1); const ra=roundRobin(A), rb=roundRobin(B), mx=Math.max(ra.length,rb.length);
    for(let r=0;r<mx;r++){ const x=(ra[r]||[]).map(p=>["A",p]), y=(rb[r]||[]).map(p=>["B",p]); for(let i=0;i<Math.max(x.length,y.length);i++) [x[i],y[i]].filter(Boolean).forEach(([g,[a,b]])=>add({r:r+1,g,a,b})); }
    let r=mx;
    if(mode==="grhf"){ r++; add({ko:"hf1",r,sa:"A:1",sb:"B:2"}); add({ko:"hf2",r,sa:"B:1",sb:"A:2"}); }
    const klein=Math.min(A.length,B.length);
    if(opt.p5&&klein>=4) add({ko:"p7",r:r+1,sa:"A:4",sb:"B:4"});
    if(opt.p5&&klein>=3) add({ko:"p5",r:r+1,sa:"A:3",sb:"B:3"});
    if(opt.p3!==false&&klein>=2) add(mode==="grhf"?{ko:"p3",r:r+1,sa:"L:hf1",sb:"L:hf2"}:{ko:"p3",r:r+1,sa:"A:2",sb:"B:2"});
    add(mode==="grhf"?{ko:"final",r:r+2,sa:"W:hf1",sb:"W:hf2"}:{ko:"final",r:r+2,sa:"A:1",sb:"B:1"}); return M; }
  roundRobin(all).forEach((x,r)=>x.forEach(([a,b])=>add({r:r+1,a,b}))); return M; }
const KON={hf1:"Halbfinale 1",hf2:"Halbfinale 2",final:"Finale",p3:"Spiel um Platz 3",p5:"Spiel um Platz 5",p7:"Spiel um Platz 7"};
const grpIds=(c,g)=>c.teams.map((_,i)=>i).filter(i=>g==="A"?i%2===0:i%2===1);
const grpDone=(c,g)=>c.matches.filter(m=>m.g===g&&!annul(c,m)).every(m=>resOf(c,m).done);
function slotText(s){ if(!s) return "?"; const [x,y]=s.split(":"); return x==="W"?`Sieger ${KON[y]}`:x==="L"?`Verlierer ${KON[y]}`:`${y}. Gruppe ${x}`; }
/* Finalteilnehmer einsetzen, sobald sie feststehen */
function resolveKO(c){ c.matches.forEach(m=>{ if(!m.ko) return; ["a","b"].forEach(k=>{ const s=m["s"+k]; if(!s) return; const [x,y]=s.split(":"); let v=null;
    if(x==="A"||x==="B"){ if(grpDone(c,x)){ const T=rankTable(c,grpIds(c,x),c.matches.filter(q=>q.g===x),(c.hand||{})[x]); const e=T[+y-1]; if(e&&!T.some(q=>q.offen&&q.pl<=+y&&q.pl+T.filter(z=>z.pl===q.pl).length>+y)) v=e.i; } }
    else { const h=c.matches.find(q=>q.ko===y); if(h){ const r=resOf(c,h); if(r.done&&r.win!=null) v=(r.win===0)===(x==="W")?h.a:h.b; } }
    if(m[k]!==v && !(m.p&&m.p.ev&&m.p.ev.length) && !m.erg) m[k]=v; }); }); }
function ranking(c){ // Endstand
  if(c.mode==="jgj") return rankTable(c,c.teams.map((_,i)=>i),c.matches,(c.hand||{}).all).map(x=>({pl:x.pl,i:x.i,why:x.why,offen:x.offen}));
  const R=[]; const put=(ko,p)=>{ const m=c.matches.find(q=>q.ko===ko); if(!m) return false; const r=resOf(c,m); if(r.done&&r.win!=null){ R.push({pl:p,i:r.win===0?m.a:m.b,why:KON[ko]},{pl:p+1,i:r.win===0?m.b:m.a,why:KON[ko]}); } return true; };
  put("final",1); if(!put("p3",3)&&c.mode!=="gr"){ ["hf1","hf2"].forEach(h=>{ const m=c.matches.find(q=>q.ko===h); const r=m&&resOf(c,m); if(r&&r.done&&r.win!=null) R.push({pl:3,i:r.win===0?m.b:m.a,why:"Halbfinale"}); }); }
  put("p5",5); put("p7",7);
  if(c.mode!=="ko4"){ // übrige nach Gruppenplatz (geteilt)
    const F=c.matches.find(q=>q.ko==="final"); const fin=F&&resOf(c,F).done; if(fin&&grpDone(c,"A")&&grpDone(c,"B")){ const rest=[]; ["A","B"].forEach(g=>rankTable(c,grpIds(c,g),c.matches.filter(q=>q.g===g),(c.hand||{})[g]).forEach((e,k)=>{ if(!R.some(x=>x.i===e.i)&&!c.matches.some(q=>q.ko&&(q.a===e.i||q.b===e.i))) rest.push({i:e.i,gp:k+1,g}); }));
      rest.sort((a,b)=>a.gp-b.gp).forEach(e=>{ const vor=rest.filter(x=>x.gp<e.gp).length; const used=c.matches.filter(q=>q.ko&&/^(final|p\d)$/.test(q.ko)).length*2; R.push({pl:Math.max(used,2)+vor+1,i:e.i,why:`${e.gp}. Gruppe ${e.g}`}); }); } }
  return R.sort((a,b)=>a.pl-b.pl); }

/* ---------- Kompakte Übertragung (QR) ---------- */
function encEv(ev){ return ev.map(e=>{ if(e[0]==="P") return e[1]?"b":"a"; return e[0]+e.slice(1).map(x=>Array.isArray(x)?"!"+x.join("."):typeof x==="string"?"~"+x:x===-1||x==null?"_":Math.round(+x).toString(36)).join(",")+";"; }).join(""); }
function decEv(s){ const out=[]; let i=0; while(i<s.length){ const c=s[i]; if(c==="a"||c==="b"){ out.push(["P",c==="b"?1:0]); i++; continue; } const j=s.indexOf(";",i); if(j<0) throw new Error("unvollständig"); const rest=s.slice(i+1,j); out.push([c].concat(rest===""?[]:rest.split(",").map(x=>x[0]==="!"?(x.length>1?x.slice(1).split(".").map(Number):[]):x[0]==="~"?x.slice(1):x==="_"?-1:parseInt(x,36)))); i=j+1; } return out; }
function b64u(str){ const b=new TextEncoder().encode(str); let s=""; b.forEach(x=>s+=String.fromCharCode(x)); return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }
function unb64u(s){ s=s.replace(/-/g,"+").replace(/_/g,"/"); while(s.length%4) s+="="; const bin=atob(s); const u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return new TextDecoder().decode(u); }
function chk(s){ let h=0; for(const c of s) h=(h*31+c.charCodeAt(0))%1679616; return h.toString(36); }
const pack=(kopf,o)=>{ const b=kopf+"|"+JSON.stringify(o,(k,v)=>typeof v==="string"?v.replace(/\|/g,"/"):v); return b+"|"+chk(b); };
function unpack(txt){ const i=txt.lastIndexOf("|"); if(i<0) return null; const b=txt.slice(0,i); if(chk(b)!==txt.slice(i+1).trim()) return null; const j=b.indexOf("|"); try{ return {kopf:b.slice(0,j),o:JSON.parse(b.slice(j+1))}; }catch(e){ return null; } }
const pNm=p=>p?[p.nn,p.vn].filter(Boolean).join(" ").trim():"";
const pKurz=p=>p?(p.nn?p.nn+(p.vn?" "+p.vn[0]+".":""):p.vn||""):"";
if(typeof module!=="undefined") module.exports={vbState,hbState,bbState,hbActive,rankTable,ranking,buildMatches,resOf,encEv,decEv,defRules,vbSubCheck,resolveKO,jgOf,bbToLeft,bbTf,pack,unpack,hbHint,b64u,unb64u};
