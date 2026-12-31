"""Photographs the drawn scenes for the other pages and for browsers that cannot draw. args: what..."""
import sys,json
from playwright.sync_api import sync_playwright
from PIL import Image
R="/home/claude/tarn-pools/public/"; import os; os.makedirs(R+"still",exist_ok=True); os.makedirs(R+"done",exist_ok=True)
X={"oak-d":[[4.6,1.6,1.62],[-1.6,14.5,1.35],64],"hill-d":[[-4.9,2.2,1.55],[2.4,14.8,1.15],64],"kids-d":[[-1.2,-1.6,1.75],[.9,13,1.15],60]}
J=[]
for st in ("arrive","stone","water","yours","night"):
    for k in "dp": J.append((f"still/{st}-{k}",st,k,dict(shape="long",stone="cream",finish="white"),"S.L.h=-.1;S.L.fence=%d;%s"%(st in("yours","night"),"S.L.lens=.46" if st=="water" else ""),"yard"))
J+=[("done/dawn","night","d",dict(shape="long",stone="cream",finish="white"),"S.L.h=-.1;S.L.fence=1","yard"),("done/dry","stone","d",dict(shape="spa",stone="cream",finish="white"),"","yard"),("done/fence","yours","d",dict(shape="long",stone="grey",finish="blue"),"S.L.h=-.1;S.L.fence=1;S.L.shut=.45","yard")]
for w,p in (("oak",dict(shape="free",stone="cream",finish="sand")),("hill",dict(shape="spa",stone="grey",finish="dark")),("kids",dict(shape="long",stone="grey",finish="blue"))): J.append((f"done/{w}",w,"d",p,"S.L.h=-.1;"+("S.L.warm=.5;S.L.dusk=1" if w=="hill" else ""),"more-"+w))
want=sys.argv[1:]
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for out,st,k,pool,js,base in J:
        if want and not any(out.startswith(x) for x in want): continue
        w,h=(1600,900) if k=="d" else (900,1500); pg=b.new_page(viewport={'width':w,'height':h}); pg.on('pageerror',lambda e:print('ERR',out,str(e)[:200])); 
        pg.goto("http://localhost:5199/t.html?shot="+json.dumps(dict(stop=st,kind=k,pool=dict(pool,extras=[]),base=base,x=X)).replace("&","%26")); pg.wait_for_function('window.R===1',timeout=90000)
        if js: pg.evaluate(js)
        pg.wait_for_timeout(6000); pg.screenshot(path="/tmp/s.png",timeout=120000); Image.open("/tmp/s.png").convert("RGB").save(R+out+".webp",quality=80,method=6); print(out,flush=True); pg.close()
    b.close()
