"""Turns the finished pictures into what the site loads. args: prefix of the renders"""
import numpy as np, sys, re, math, os, glob, shutil
from PIL import Image
SRC=sys.argv[2] if len(sys.argv)>2 else '/mnt/user-data/uploads/f/concept-sites/render/out/four/'; OUT="/home/claude/tarn-pools/public/yard/"; os.makedirs(OUT,exist_ok=True)
src=open("/root/four/back.py").read(); ns={}; i=src.index("CAMS = {"); exec(src[i:src.index("}",i)+1],ns); CAMS=ns["CAMS"]
def plane(cam,W,H):
    loc,aim,fov,v=CAMS[cam]; e=np.array(loc); f=np.array(aim)-e; f=f/np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f); t=math.tan(math.radians(fov/2)); sx,sy=(t*W/H,t) if v else (t,t*H/W)
    x=((np.arange(W)+.5)/W*2-1)*sx; y=(1-(np.arange(H)+.5)/H*2)*sy; X,Y=np.meshgrid(x,y); d=f+X[...,None]*r+Y[...,None]*u; z=np.where(d[...,2]<-1e-4,e[2]/np.maximum(-d[...,2],1e-4),1e9); p=e+d*z[...,None]
    return np.where((np.abs(p[...,0])<9.2)&(p[...,1]>-4)&(p[...,1]<24)&(e[2]>0),z,1e9)
def enc(z,leaf,name,bits=4,near=.9):
    v=np.clip(near/np.maximum(z,1e-3),0,1); q=np.round(v*65535).astype(int); q=np.minimum((q+(1<<bits)//2)>>bits<<bits,65535); a=np.stack([q>>8,q&255,leaf],2).astype(np.uint8); Image.fromarray(a).save(OUT+name+".webp",lossless=True,method=6,quality=100)
from scipy.ndimage import gaussian_filter, median_filter
def grade(im,day):
    a=np.asarray(im.convert("RGB")).astype(np.float32)/255; a=a**2.2; g=(1.34 if day else 1.34); a=a*g; p=a.max(2,keepdims=True); k=.62; t=np.where(p<k,p,1-(1-k)**2/(p+1-2*k)); a=a*t/np.maximum(p,1e-6)
    if day: a=a*np.array([1.025,1.0,.955]); l=(a*[.2126,.7152,.0722]).sum(2,keepdims=True); a=l+(a-l)*1.09
    if not day: a=a*np.array([.93,1.035,.965])
    return Image.fromarray((np.clip(a,0,1)**(1/2.2)*255+.5).astype(np.uint8))
def cards(z,leaf):
    # leaves are too fine to move one by one: every canopy becomes a softly bent sheet, with the bits of sky inside it
    iz=1/np.maximum(z,1e-3); L=leaf>90; out=iz.copy(); done=np.zeros_like(L)
    for lo,hi in ((0,13),(13,32),(32,62),(62,1e9)):
        M=L&(z>=lo)&(z<hi); w=gaussian_filter(M.astype(np.float32),4.5); m=gaussian_filter(np.where(M,iz,0).astype(np.float32),4.5)/np.maximum(w,1e-4)
        take=(M|((w>.22)&(z>hi*1.02)))&~done; m2=gaussian_filter(np.where(take,m,0),2.5)/np.maximum(gaussian_filter(take.astype(np.float32),2.5),1e-4); out[take]=m2[take]; done|=take
    return 1/out,leaf
def envz(z,name):
    v=np.clip(3/np.maximum(z,1e-3),0,1); v=median_filter(v,(3,5)); v=np.asarray(Image.fromarray(v.astype(np.float32)).resize((512,128),Image.BOX)); v=gaussian_filter(v,(1.2,1.6),mode=("nearest","wrap")); u=(v*255+.5).astype(np.uint8); Image.fromarray(np.stack([u]*3,2)).save(OUT+name+".webp",lossless=True)
for f in sorted(glob.glob(SRC+sys.argv[1]+"*.webp")):
    n=os.path.basename(f)[len(sys.argv[1]):-5]; g=f[:-5]+"-z.npz"; d=np.load(g) if os.path.exists(g) else {"z":None,"leaf":None}; z,lf=d["z"],d["leaf"]
    if n.startswith("env"):
        H,W=z.shape; z=z[:H//2]; lf=lf[:H//2]; im=Image.open(SRC+sys.argv[1]+n+".webp"); grade(im.crop((0,0,im.width,im.height//2)).resize((2048,512),Image.LANCZOS),'day' in n).save(OUT+n+".webp",quality=84,method=6); envz(z,"z-"+n); continue
    m=re.match(r"(\w+)-(long|spa|free)-(cream|grey)-(d|p)$",n)
    if not m: continue
    if len(sys.argv)<4 or not os.path.exists(OUT+n+".webp"): grade(Image.open(SRC+sys.argv[1]+n+".webp"),m[1]!="night").save(OUT+n+".webp",quality=82,method=6)
    if m[2]=="long" and m[3]=="cream" and z is not None:
        cam=m[1]+"-"+m[4]; H,W=z.shape; z=np.minimum(z,plane(cam,W,H)*1.0); w,h=(480,270) if m[4]=="d" else (240,490); yi=np.linspace(0,H-1,h).round().astype(int); xi=np.linspace(0,W-1,w).round().astype(int); zz,ll=cards(z[yi][:,xi],lf[yi][:,xi]); enc(zz,ll,"z-"+cam)
os.system("ls -la "+OUT+" | grep -E 'z-|env' ; du -sh "+OUT)
