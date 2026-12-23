#!/usr/bin/env python3
"""Baut aus src/ und vorlagen/ die fertigen Seiten nach dist/ (jede Seite ist eine einzelne, eigenständige Datei)."""
import base64, json, pathlib, re, sys
R=pathlib.Path(__file__).resolve().parent; S=R/'src'; V=R/'vorlagen'; D=R/'dist'; D.mkdir(exist_ok=True)
rd=lambda p:p.read_text(encoding='utf-8'); js=lambda t:re.sub(r'</script',r'<\\/script',t,flags=re.I)
b64=lambda f:base64.b64encode((V/f).read_bytes()).decode()
stil,kern,ui,prot=rd(S/'stil.css'),rd(S/'kern.js'),rd(S/'ui.js'),rd(S/'protokoll.js')
qr,jsqr,pdf=(rd(V/f) for f in('qrcode.min.js','jsQR.min.js','pdf-lib.min.js'))
def bau(html,**k):
    t=rd(S/html).replace('/*STIL*/',stil)
    for n,v in k.items(): 
        assert f'/*{n}*/' in t,(html,n); t=t.replace(f'/*{n}*/',js(v))
    return t
meld=bau('meldebogen.html',KERN=kern,UI=ui,APP=rd(S/'meldebogen.js'))   # PDFLIB, QRLIB, CFG und SLPDF setzt die Zentrale ein
hb=rd(S/'handbuch.html') if (S/'handbuch.html').exists() else ''; rl=rd(S/'rechtliches.html') if (S/'rechtliches.html').exists() else ''
ver=rd(S/'version.js'); v=re.search(r'"(.+?)"',ver).group(1); hb=hb.replace('{{VER}}',v); rl=rl.replace('{{VER}}',v)
daten='const PDFB='+json.dumps({'vb3':b64('vb3.pdf'),'vb4':b64('vb4.pdf'),'vb6':b64('vb6.pdf'),'hb':b64('hb.pdf'),'bb':b64('bb.pdf'),'sl':b64('schuelerliste.pdf')})+';\nconst MELDE_TPL='+json.dumps(meld,ensure_ascii=False).replace('<!--','<\\!--')+';\nconst HANDBUCH='+json.dumps(hb,ensure_ascii=False)+';\nconst RECHT='+json.dumps(rl,ensure_ascii=False)+';'
daten=daten.replace('<script','<\\u0073cript').replace('</','<\\/')
(D/'index.html').write_text(bau('zentrale.html',VERSION=ver,PDFLIB=pdf,QRLIB=qr,JSQR=jsqr,DATEN=daten,KERN=kern,UI=ui,PROTOKOLL=prot,BOGEN=rd(S/'bogen.js'),APP=rd(S/'zentrale.js')),encoding='utf-8')
(D/'feld.html').write_text(bau('feld.html',QRLIB=qr,JSQR=jsqr,KERN=kern,UI=ui,PROTOKOLL=prot,APP=rd(S/'feld.js')),encoding='utf-8')
(D/'betreuer.html').write_text(bau('betreuer.html',QRLIB=qr,KERN=kern,UI=ui,APP=rd(S/'betreuer.js')),encoding='utf-8')
(D/'handbuch.html').write_text(hb,encoding='utf-8'); (D/'rechtliches.html').write_text(rl,encoding='utf-8')
(D/'sw.js').write_text('''const CACHE="ballspiele-%s", FILES=["./","index.html","feld.html","betreuer.html","handbuch.html","rechtliches.html"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("ballspiele-")&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{ if(e.request.method!=="GET") return; if(e.request.mode==="navigate") e.waitUntil(caches.open(CACHE).then(c=>c.keys().then(k=>k.length<FILES.length?c.addAll(FILES):0)).catch(()=>{})); e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{ if(r.ok){ const c=r.clone(); caches.open(CACHE).then(x=>x.put(e.request,c)); } return r; }).catch(()=>caches.match(e.request,{ignoreSearch:true}))); });
'''%re.sub(r'\W+','',v).lower(),encoding='utf-8')
for f in sorted(D.iterdir()): print(f.name,f.stat().st_size)
