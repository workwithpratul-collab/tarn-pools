"""The other houses: only used to photograph them, so they do not go into the site."""
import sys; sys.argv=["x","zzz-"]; exec(open("/root/four/pack.py").read())
ns={}; t=open("/root/four/more.py").read(); i=t.index("CAMS.update({")+len("CAMS.update("); CAMS.update(eval(t[i:t.index("})",i)+1]))
for w,sh,so,dk in (("oak","free","cream",0),("kids","long","grey",0),("hill","spa","grey",1)):
    OUT=f"/home/claude/tarn-pools/more-{w}/"; os.makedirs(OUT,exist_ok=True)
    grade(Image.open(SRC+f"m-{w}.webp"),not dk).save(OUT+f"{w}-{sh}-{so}-d.webp",quality=92)
    d=np.load(SRC+f"m-{w}-z.npz"); z,lf=d["z"],d["leaf"]; H,W=z.shape; z=np.minimum(z,plane(w+"-d",W,H)); yi=np.linspace(0,H-1,270).round().astype(int); xi=np.linspace(0,W-1,480).round().astype(int); enc(z[yi][:,xi],lf[yi][:,xi],f"z-{w}-d")
    e=np.load(SRC+f"m-env-{w}-z.npz")["z"]; im=Image.open(SRC+f"m-env-{w}.webp")
    for n in ("day","night"): grade(im.crop((0,0,im.width,im.height//2)).resize((2048,512)),not dk).save(OUT+f"env-{n}.webp",quality=88); envz(e[:e.shape[0]//2],f"z-env-{n}")
grade(Image.open(SRC+"m-sample.webp"),True).resize((1600,900),Image.LANCZOS).save("/home/claude/tarn-pools/public/yard/sample.webp",quality=80,method=6)
