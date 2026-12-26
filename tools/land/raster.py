# Step 2 of 2. Needs numpy and opencv-python. Writes dist/art/landData.mjs; h.png and k.png in the temporary folder are pictures to check.
# Height, water and ground cover of the island on a 24 m grid.
import json,numpy as np,cv2,sys,zlib,base64,os,tempfile
TMP=os.path.join(tempfile.gettempdir(),'night-land');OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','dist','art','landData.mjs')
g=json.load(open(os.path.join(TMP,'geo.json')));W,H,S,X0,Z0=960,1152,24,-11520,-9600;SEA=-1.6
gx,gz=np.meshgrid(X0+np.arange(W)*S,Z0+np.arange(H)*S)
def smooth(a,b,v):
    t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def geo(lon,lat):
    z=(24.137-lat)*7000;x=(lon-120.685)*8000;near=np.exp(-((z/2500)**2));z+=1150*float(smooth(0,500,z)) if z>0 else -800*float(smooth(0,-500,z));return x-3300*near*float(smooth(500,-1400,x)),z
px=lambda x,z:((x-X0)/S,(z-Z0)/S)
rng=np.random.default_rng(8)
def noise(f,oct=5,seed=0,ridge=False):
    r=np.random.default_rng(seed);o=np.zeros((H,W),np.float32);a=1;t=0
    for k in range(oct):
        n=max(3,int(f*2**k));m=r.standard_normal((int(n*H/W)+3,n+3)).astype(np.float32);v=cv2.resize(m,(W,H),interpolation=cv2.INTER_CUBIC)
        o+=a*((1-2*np.abs(v)*.8) if ridge else v);t+=a;a*=.5
    return o/t
# coast with small bays; the harbour side of Taichung stays straight
big=8;mask=np.zeros((H*2,W*2),np.uint8)
def poly(pts):return np.array([[int((p['x']-X0)/S*2*16),int((p['z']-Z0)/S*2*16)] for p in pts],np.int32)
def curve(P):
    out=[];n=len(P)
    for i in range(n):
        a,b,c,d=[P[(i+k-1)%n] for k in range(4)]
        for t in np.linspace(0,1,10,endpoint=False):
            q={}
            for k in 'xz':q[k]=.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3)
            out.append(q)
    return out
cv2.fillPoly(mask,[poly(curve(g['coast']))],255,cv2.LINE_AA,4)
cv2.fillPoly(mask,[poly([{'x':-4700,'z':-1500},{'x':-3000,'z':-1500},{'x':-3000,'z':1300},{'x':-4700,'z':1300}])],255,cv2.LINE_8,4)
m=mask.copy();a=int((-5400-X0)/S*2);b=int((-4700-X0)/S*2);m[int((-1500-Z0)/S*2):int((1300-Z0)/S*2),a:b]=0
for o in g['isles']:cv2.ellipse(m,(int((o['x']-X0)/S*2*16),int((o['z']-Z0)/S*2*16)),(int(o['r']/S*2*16),int(o['r']*o['k']/S*2*16)),0,0,360,255,-1,cv2.LINE_AA,4)
land=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA)
dist=(cv2.distanceTransform((land>127).astype(np.uint8),cv2.DIST_L2,5)-cv2.distanceTransform((land<=127).astype(np.uint8),cv2.DIST_L2,5))*S
fixed=((gx>-5600)&(gx<-4300)&(gz>-1500)&(gz<1300));wob=noise(60,4,3)*46*(1-cv2.GaussianBlur(fixed.astype(np.float32),(0,0),8))
keep=np.zeros((H,W),np.uint8)
for q in g['sights']:cv2.circle(keep,tuple(int(v) for v in px(q['x'],q['z'])),int(q['r']/S)+1,255,-1)
for r in g['routes']:cv2.polylines(keep,[np.array([px(p['x'],p['z']) for p in r['p']],np.int32)],False,255,5)
for l in g['lines']:cv2.polylines(keep,[np.array([px(p['x'],p['z']) for p in l['p']],np.int32)],False,255,4)
for t in g['towns']:
    q=t['b'];cv2.rectangle(keep,tuple(int(v) for v in px(q['minX']-60,q['minZ']-60)),tuple(int(v) for v in px(q['maxX']+60,q['maxZ']+60)),255,-1)
kd=cv2.distanceTransform(255-keep,cv2.DIST_L2,5)*S
dist=np.maximum(dist+wob,np.where((dist>-200),40-kd,-1e9)) # roads keep their shoulder of land
isl=np.zeros((H,W),bool)
for o in g['isles']:isl|=np.hypot(gx-o['x'],(gz-o['z'])/o['k'])<o['r']*1.4
shore=smooth(-14,34,dist)
# real heights in metres: peaks, passes, valleys, plains
PTS='''121.446 25.0 120|121.545 25.17 1093|121.60 25.20 700|121.50 25.19 420|121.62 25.13 250|121.54 25.045 8|121.46 25.01 9|121.43 25.08 30|121.37 25.08 240|121.30 24.985 110|121.20 24.96 140|121.12 25.03 10|121.45 24.92 220|121.33 24.90 180|121.43 24.80 900|121.55 24.87 620|121.56 24.95 180|121.62 24.97 330|121.65 24.88 620|121.70 24.95 420|121.78 25.03 380|121.86 25.08 330|121.90 25.01 420|121.95 25.03 90|121.75 24.90 520|121.80 24.87 330|121.755 24.75 6|121.80 24.70 4|121.70 24.68 30|121.62 24.70 640|121.52 24.62 1620|121.45 24.50 2300|121.40 24.70 1450|121.35 24.60 2100|121.28 24.62 1500|121.23 24.70 700|121.25 24.80 420|121.15 24.78 260|121.05 24.72 220|120.97 24.80 20|121.02 24.65 420|121.05 24.52 1300|121.10 24.45 2200|121.23 24.38 3886|121.31 24.36 3742|121.43 24.36 3300|121.44 24.313 3742|121.33 24.27 2000|121.27 24.20 2900|121.28 24.12 3416|121.32 24.18 3605|121.42 24.18 2500|121.28 24.04 3560|121.18 24.05 2600|121.17 24.12 2700|121.19 23.97 1700|121.28 23.90 3300|121.40 24.03 2700|121.45 24.10 2300|121.50 24.17 900|121.56 24.17 380|121.62 24.17 60|121.52 24.28 2400|121.62 24.30 1700|121.70 24.36 1200|121.76 24.40 500|121.73 24.32 900|121.68 24.25 1100|121.79 24.47 900|121.60 24.22 1500|121.70 24.45 1900|121.60 24.50 1900|121.55 24.40 2700|121.80 24.52 850|121.78 24.58 500|121.85 24.55 420|120.90 24.55 380|120.82 24.56 40|120.75 24.45 250|120.86 24.40 700|120.95 24.40 1300|121.02 24.32 2100|120.95 24.25 1300|120.85 24.25 700|120.78 24.27 260|120.72 24.25 110|120.68 24.14 4|120.62 24.20 5|120.60 24.10 4|120.70 24.05 30|120.74 24.14 60|120.66 24.22 12|120.64 24.27 25|120.78 24.15 560|120.80 24.08 600|120.90 24.10 1300|121.02 24.12 1800|120.86 24.02 560|120.95 23.97 450|120.97 23.96 440|121.05 23.95 900|120.91 23.86 748|120.86 23.92 700|120.95 23.80 1500|121.05 23.80 2300|121.15 23.80 2950|121.24 23.70 3300|121.13 23.62 3200|120.85 23.80 500|120.75 23.82 200|120.72 23.92 60|120.68 23.70 400|120.72 23.62 1200|120.76 23.60 1500|120.81 23.51 2190|120.90 23.55 2700|120.957 23.47 3952|121.05 23.48 3860|121.06 23.33 3666|120.92 23.40 3000|120.89 23.30 2700|121.00 23.24 2800|120.97 23.20 2900|120.76 23.38 1500|120.70 23.45 900|120.62 23.47 300|120.62 23.35 500|120.70 23.25 900|120.80 23.20 1600|120.73 23.10 900|120.62 23.13 450|120.55 23.20 250|120.50 23.35 60|120.45 23.48 40|120.38 23.40 12|120.30 23.50 8|120.30 23.70 9|120.45 23.70 25|120.55 23.71 60|120.45 23.90 18|120.40 24.0 6|120.30 23.90 5|120.20 23.00 10|120.30 23.10 12|120.40 23.12 40|120.36 22.95 60|120.45 23.0 280|120.55 23.0 400|120.40 22.85 60|120.36 22.78 180|120.30 22.64 9|120.27 22.65 260|120.38 22.62 25|120.50 22.68 25|120.50 22.80 40|120.55 22.90 60|120.65 22.90 500|120.72 22.80 900|120.76 22.63 3092|120.75 22.75 2000|120.88 22.78 2600|120.90 22.95 2300|120.85 23.05 2000|121.0 23.05 2500|120.95 22.70 1500|120.85 22.60 1700|120.72 22.52 1300|120.62 22.55 60|120.58 22.45 10|120.75 22.41 1682|120.85 22.45 900|120.80 22.30 700|120.74 22.25 450|120.76 22.15 400|120.82 22.12 480|120.745 22.0 20|120.80 21.96 60|120.84 21.98 120|120.71 21.97 80|121.05 22.80 900|121.12 22.76 40|121.15 22.80 40|121.10 22.90 180|121.17 23.0 260|121.22 23.12 270|121.30 23.33 230|121.38 23.50 160|121.44 23.67 130|121.52 23.85 90|121.58 23.97 25|121.15 23.15 900|121.20 23.30 1500|121.28 23.48 1700|121.33 23.65 1500|121.40 23.80 1600|121.48 23.95 1000|121.52 24.03 800|121.28 23.05 1100|121.32 23.15 1300|121.36 23.27 1682|121.42 23.42 1000|121.47 23.57 900|121.50 23.70 700|121.55 23.80 500|121.57 23.88 400|121.23 22.92 900|121.20 22.85 200|120.90 24.75 150|120.80 24.62 120|120.60 24.35 80|120.66 24.42 100'''
P=[tuple(map(float,q.split())) for q in PTS.split('|')]
xy=np.array([geo(a,b) for a,b,_ in P]);xy=np.vstack([xy,[(4700,640),(4840,560),(4560,760)]]);P+=[(0,0,3275)]*3;h=np.array([c for *_,c in P])*.085
# thin plate-ish: inverse distance over the nearest points, then ridges
small=(W//4,H//4);sx,sz=np.meshgrid(X0+np.arange(small[0])*S*4,Z0+np.arange(small[1])*S*4);d=np.sqrt((sx[...,None]-xy[:,0])**2+(sz[...,None]-xy[:,1])**2);w=1/(d**2.6+260.**2.6);k=np.exp(-(d/2600)**2);w=w*k+1e-14;base=(w*h).sum(-1)/w.sum(-1)
base=cv2.resize(base.astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC);base=np.maximum(base,.6);sd=cv2.resize(d.min(-1).astype(np.float32),(W,H))
ridge=noise(26,6,5,True);fine=noise(70,4,9)
rough=smooth(8,60,base);height=base*(1+rough*ridge*.40)+rough*fine*6+smooth(1.5,8,base)*fine*2.4;height=np.maximum(height,.5)
height=np.where(height>250,250+90*np.tanh((height-250)/90),height)
for (a,b,c),(x,z) in sorted(zip(P,xy),key=lambda q:q[0][2]):
    if c>1000:
        i,j=int((x-X0)/S),int((z-Z0)/S);r0=np.hypot(gx-x,gz-z);height+=np.maximum(0,c*.085-height[j,i])*np.exp(-(r0/(120+c*.03))**2)
flatten=smooth(8,300,dist);cliff=smooth(4200,5200,gx)*smooth(-5200,-4400,gz)*(1-smooth(300,1100,gz));height*=.12+.88*np.maximum(smooth(0,420,dist),cliff*smooth(10,120,dist))
for o in g['isles']:
    r=np.hypot(gx-o['x'],(gz-o['z'])/o['k'])/o['r'];q=r<1.35;hh=o.get('hill',9)*np.clip(1-r,0,1)**.8*(1+.25*ridge)+1.2*np.clip(1-r,0,1);height=np.where(q,hh,height)
# rivers and lakes
RIV={'淡水河':(60,[(121.415,25.17),(121.455,25.11),(121.475,25.075)],'n'),'濁水溪':(90,[(120.24,23.84),(120.40,23.835),(120.60,23.80),(120.70,23.81),(120.80,23.80),(120.95,23.78),(121.05,23.88)],0),'大甲溪':(44,[(120.56,24.36),(120.68,24.31),(120.80,24.24),(120.95,24.20),(121.10,24.23),(121.25,24.27)],0),'大安溪':(40,[(120.58,24.39),(120.72,24.355),(120.86,24.33),(121.0,24.36)],0),'高屏溪':(80,[(120.43,22.455),(120.44,22.60),(120.44,22.72),(120.52,22.86),(120.65,22.98),(120.72,23.08)],0),'曾文溪':(56,[(120.06,23.055),(120.25,23.10),(120.40,23.16),(120.52,23.22)],0),'蘭陽溪':(56,[(121.84,24.71),(121.72,24.69),(121.60,24.62),(121.50,24.55)],0),'秀姑巒溪':(44,[(121.50,23.46),(121.43,23.475),(121.38,23.42),(121.33,23.30)],0),'卑南溪':(50,[(121.185,22.79),(121.13,22.86),(121.12,22.98)],0),'立霧溪':(20,[(121.66,24.15),(121.57,24.165),(121.48,24.16),(121.40,24.18)],0),'花蓮溪':(40,[(121.61,23.93),(121.53,23.86),(121.47,23.75)],0),'大漢溪':(44,[(121.45,25.03),(121.39,24.955),(121.31,24.87),(121.25,24.81)],0),'八掌溪':(34,[(120.13,23.33),(120.30,23.40),(120.45,23.43),(120.60,23.42)],0)}
wet=np.zeros((H*2,W*2),np.uint8);riv=np.zeros((H,W),np.uint8)
for n,(wd,pts,_) in RIV.items():
    P2=[geo(*q) for q in pts];c=[]
    for i in range(len(P2)-1):
        a,b=np.array(P2[i]),np.array(P2[i+1]);L=np.hypot(*(b-a));nn=np.array([-(b-a)[1],(b-a)[0]])/L
        for t in np.linspace(0,1,12,endpoint=False):c.append(a+(b-a)*t+nn*np.sin(t*np.pi*2)*min(70,L*.08))
    c.append(np.array(P2[-1]));n2=len(c)
    for i in range(n2-1):
        ww=wd*(1-.6*i/n2);cv2.line(wet,tuple(int((v-o)/S*2*16) for v,o in zip(c[i],(X0,Z0))),tuple(int((v-o)/S*2*16) for v,o in zip(c[i+1],(X0,Z0))),255,max(1,int(round(ww/S*2))),cv2.LINE_AA,4)
LAKES=[(1480,2830,210,130),(*geo(120.52,23.25),220,110),(*geo(121.24,24.82),150,90),(*geo(121.22,23.105),52,34),(-2360,11300,110,80),(*geo(120.40,23.17),120,60)]
lk=np.zeros((H*2,W*2),np.uint8)
for x,z,a,b in LAKES:
    t=np.linspace(0,2*np.pi,60,endpoint=False);r=1+.13*np.sin(3*t+x)+.08*np.sin(5*t+z);cv2.fillPoly(lk,[np.stack([((x+np.cos(t)*a*r)-X0)/S*2*16,((z+np.sin(t)*b*r)-Z0)/S*2*16],1).astype(np.int32)],255,cv2.LINE_AA,4)
wet=cv2.resize(wet,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255;lake=cv2.resize(lk,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
rv=cv2.GaussianBlur(np.minimum(1,wet*1.6),(0,0),1.0);valley=cv2.GaussianBlur((wet>.2).astype(np.float32),(0,0),7);valley=np.clip(valley/.45,0,1);low=cv2.GaussianBlur(height,(0,0),14)
height=height*(1-valley*.55)+np.minimum(height,low*.75)*valley*.55
# flat ground: towns, then graded corridors for road and rail
city=(-1760,140,-540,350);pads=[(t['b'],t['base'],70 if t['small'] else 120) for t in g['towns']]
def pad(b,level,ease):
    global height
    dx=np.maximum(np.maximum(b['minX']-gx,gx-b['maxX']),0);dz=np.maximum(np.maximum(b['minZ']-gz,gz-b['maxZ']),0);r=np.hypot(dx,dz)
    if level is None:level=float(np.clip(height[r<S].mean() if (r<S).any() else 1,.6,60))
    q=(r<S*3)&(r>0);k=1-smooth(30,30+ease+4.5*abs(level-(height[q].mean() if q.any() else level)),r);height=height*(1-k)+level*k;return level
lv={}
for (b,l,e),t in zip(pads,g['towns']):lv[t['id']]=pad(b,l,e)
def bil(A,x,z):
    u,v=(x-X0)/S,(z-Z0)/S;i,j=np.floor(u).astype(int),np.floor(v).astype(int);f,q=u-i,v-j;return A[j,i]*(1-f)*(1-q)+A[j,i+1]*f*(1-q)+A[j+1,i]*(1-f)*q+A[j+1,i+1]*f*q
for q in g['sights']:
    e=278. if q['id']=='wuling' else float(np.clip(bil(height,np.array([float(q['x'])]),np.array([float(q['z'])]))[0],1.2,300));r=np.hypot(gx-q['x'],gz-q['z']);kk=1-smooth(q['r'],q['r']+50+e*.5,r);height=height*(1-kk)+e*kk
west=np.fromfile(os.path.join(TMP,'west.f32'),np.float32).reshape(H,W)
wk=smooth(-2140,-2170,gx)*smooth(-4760,-4730,gx)*smooth(-1900,-1200,gz)*(1-smooth(950,1650,gz));height=height*(1-wk)+(west+np.where(gz>900,.0,0))*wk
ck=(1-smooth(60,900,np.maximum(np.maximum(-4700-gx,gx-120),np.maximum(-1160-gz,gz-910))));flat0=((gx>-2150));height=height*(1-ck)+np.where(flat0,0,west)*ck
strip=(gx<-3900)&(gx>-4730)&(gz>-1900)&(gz<1600);height=np.where(strip,np.minimum(height,1.2),height)
for lx,lz,a,b in LAKES:
    r=np.hypot((gx-lx)/a,(gz-lz)/b);e=bil(height,np.array([lx]),np.array([lz]))[0];e=58 if lx==1480 else max(3,min(e,60));k=1-smooth(1.15,1.8,r);height=height*(1-k)+e*k
tok={}
# Two stretches where the real road runs on a low shelf by the sea.
for cx,cz,rr,cap in((5640,8190,620,9.),(8900,-5830,420,7.)):
    ww=1-smooth(rr*.45,rr,np.hypot(gx-cx,gz-cz));height=height*(1-ww)+np.minimum(height,cap+height*.06)*ww
def grade(P,s,fix,maxg,sm):
    x=np.array([p['x'] for p in P]);z=np.array([p['z'] for p in P]);y=bil(height,x,z);n=len(y);st=np.hypot(np.diff(x),np.diff(z))
    for i,v in fix.items():y[i]=v
    for _ in range(sm):
        q=np.pad(y,3,'edge');y=(q[:-6]+2*q[1:-5]+3*q[2:-4]+4*q[3:-3]+3*q[4:-2]+2*q[5:-1]+q[6:])/16
        for i,v in fix.items():y[i]=v
    for _ in range(60):
        for a in (range(1,n),range(n-2,-1,-1)):
            for i in a:
                if i in fix:continue
                j=i-1 if a.step==1 else i+1;d=maxg*st[min(i,j)];y[i]=min(max(y[i],y[j]-d),y[j]+d)
        if (np.abs(np.diff(y))<=maxg*st+1e-3).all():break
    for _ in range(3):
        q=np.pad(y,1,'edge');y=(q[:-2]+2*q[1:-1]+q[2:])/4
        for i,v in fix.items():y[i]=v
    return x,z,y
num=np.zeros((H,W),np.float64);den=np.full((H,W),1e-9);best=np.full((H,W),1e9)
def carve(x,z,y,half,ease):
    global num,den,best
    # sample densely, splat with a distance falloff
    for i in range(len(x)-1):
        L=np.hypot(x[i+1]-x[i],z[i+1]-z[i]);R=half+ease
        a,b=min(x[i],x[i+1])-R,max(x[i],x[i+1])+R;c,d=min(z[i],z[i+1])-R,max(z[i],z[i+1])+R
        i0,i1,j0,j1=[int(v) for v in ((a-X0)//S,(b-X0)//S+2,(c-Z0)//S,(d-Z0)//S+2)];i0,j0=max(i0,0),max(j0,0)
        X,Z=gx[j0:j1,i0:i1],gz[j0:j1,i0:i1];ux,uz=(x[i+1]-x[i])/L,(z[i+1]-z[i])/L;t=np.clip(((X-x[i])*ux+(Z-z[i])*uz)/L,0,1);r=np.hypot(X-x[i]-ux*t*L,Z-z[i]-uz*t*L)
        v=y[i]+(y[i+1]-y[i])*t;w=np.where(r<R*1.5,1/(1+(r/9)**4),0);num[j0:j1,i0:i1]+=w*v;den[j0:j1,i0:i1]+=w;k=np.maximum(0,r-half)/ease;best[j0:j1,i0:i1]=np.minimum(best[j0:j1,i0:i1],k)
ends={}
for r in g['routes']:
    P=r['p'];n=len(P);fix={}
    for i in (0,n-1):
        key=(round(P[i]['x']),round(P[i]['z']))
        if key not in ends:
            hh=float(bil(height,np.array([float(P[i]['x'])]),np.array([float(P[i]['z'])]))[0]);ends[key]={(4700,640):278.}.get(key,hh if hh>0 else .5)
        fix[i]=ends[key]
    mg=.07 if r['w']>=16 else .16 if r.get('lane') else .11;x,z,y=grade(P,0,fix,mg,10);r['y']=y
    if r.get('tunnel'):
        s=np.concatenate([[0],np.cumsum(np.hypot(np.diff(x),np.diff(z)))]);a,b=r['tunnel'];ia,ib=np.searchsorted(s,a),np.searchsorted(s,b);carve(x[:ia+1],z[:ia+1],y[:ia+1],r['w']/2+17,70);carve(x[ib:],z[ib:],y[ib:],r['w']/2+17,70);tok[r['id']]=(x,z,y,ia,ib)
        carve(x[ia:ib+1],z[ia:ib+1],y[ia:ib+1],r['w']/2+17,70)
    else:carve(x,z,y,r['w']/2+17,60 if r['w']<16 else 90)
    g1=np.abs(np.diff(y))/np.hypot(np.diff(x),np.diff(z));print(r['id'],'grade %.3f'%g1.max(),'y %.0f..%.0f'%(y.min(),y.max()),end=' | ')
print()
for l in g['lines']:
    if l['id'] in('hsr','tra'):
        P=l['p'];x,z,y=grade(P,0,{},.045,24);carve(x,z,y,22,90)
k=1-smooth(0,1,best);k=np.where(best<=0,1,k);height=height*(1-k)+num/den*k
for (b,l,e),t in zip(pads,g['towns']):
    q=(gx>b['minX']-26)&(gx<b['maxX']+26)&(gz>b['minZ']-26)&(gz<b['maxZ']+26);height[q]=lv[t['id']]
for q in g['sights']:
    r=np.hypot(gx-q['x'],gz-q['z']);i,j=int(round((q['x']-X0)/S)),int(round((q['z']-Z0)/S));kk=1-smooth(q['r']-14,q['r']+10,r);height=height*(1-kk)+max(1.2,height[j,i])*kk
q=(gx>-2140)&(gx<130)&(gz>-1160)&(gz<920)&(gz>-530)&(gz<345);height[q]=0
near=(1-smooth(0,1.2,best));B=cv2.GaussianBlur(height.astype(np.float32),(0,0),.8);height=np.where((best<1)&(best>0),B,height)
wq=(gx>-5400)&(gx<-1700)&(gz>-1150)&(gz<900);height[wq]=west[wq]
water=np.maximum(np.where(best>.02,1,smooth(0,.4,best)),0)*np.where(gz*0==0,1,0)*np.maximum(rv,0)
inland=dist>30;height=np.maximum(height,.25*shore+.0)
land2=smooth(-14,30,dist);height=height-(2.4*lake+1.3*np.clip(water,0,1))*(best>.0);height=np.where(wq,height,height*land2+SEA*(1-land2))
lake=np.where(best<=0,0,lake)
wetall=np.clip(np.where(dist>10,np.maximum(water*.9,0),0),0,1)
# The coast road that hangs between the mountain and the ocean.
r=[q for q in g['routes'] if q['id']=='t9c'][0];P=np.array([[p['x'],p['z']] for p in r['p']]);n=len(P);Y=r['y'];dd=np.full((H,W),1e9);sg=np.zeros((H,W));yy=np.zeros((H,W));ff=np.zeros((H,W))
ii=np.where((gx>P[:,0].min()-700)&(gx<P[:,0].max()+500)&(gz>P[:,1].min()-300)&(gz<P[:,1].max()+300))
qx,qz=gx[ii],gz[ii];bd=np.full(len(qx),1e9);bs=np.zeros(len(qx));by=np.zeros(len(qx));bf=np.zeros(len(qx))
for i in range(int(n*.5),int(n*.95)):
    a,b=P[i],P[i+1];d=b-a;L=np.hypot(*d);t=np.clip(((qx-a[0])*d[0]+(qz-a[1])*d[1])/L/L,0,1);ex,ez=qx-a[0]-d[0]*t,qz-a[1]-d[1]*t;e=np.hypot(ex,ez);m=e<bd;bd=np.where(m,e,bd);nx,nz=(-d[1],d[0]);s_=np.sign((ex*nx+ez*nz)*np.sign(nx));bs=np.where(m,s_,bs);by=np.where(m,Y[i]+(Y[i+1]-Y[i])*t,by);bf=np.where(m,(i+t)/n,bf)
ww=smooth(.55,.64,bf)*(1-smooth(.84,.91,bf));hh=height[ii];sea_=np.maximum(by-np.maximum(0,bd-25)*2.7,-1.9);hill=by+np.clip((bd-165)*1.05,0,210)*(.8+.35*np.sin(qz*.017)+.2*np.sin(qx*.031+qz*.011))
new=np.where(bs>0,np.where(bd>25,np.minimum(hh,sea_),hh),np.where(bd>165,np.maximum(hh,hill),hh));fade=np.where(bs>0,1,1-smooth(420,680,bd));height[ii]=hh+(new-hh)*ww*fade
cliff=np.zeros((H,W),bool);cliff[ii]=(ww*fade>.5)&((bs>0)&(bd>22)|(bs<0)&(bd>185)&(bd<330))
print('height max',height.max(),'at',gx.flat[height.argmax()],gz.flat[height.argmax()])
# slope, cover
gy,gxx=np.gradient(cv2.GaussianBlur(height.astype(np.float32),(0,0),.7),S);slope=np.hypot(gy,gxx)
np.savez(os.path.join(TMP,'raster.npz'),height=height.astype(np.float32),wet=wetall.astype(np.float32),lake=lake.astype(np.float32),dist=dist.astype(np.float32),slope=slope.astype(np.float32),best=best.astype(np.float32),fine=fine,ridge=ridge)
sh=np.clip(.62+(-(gxx)*.9-(gy)*.9)*1.5,.15,1.25);col=np.zeros((H,W,3),np.float32);t=smooth(0,330,height)[...,None];col=(np.array([120,190,150])*(1-t)+np.array([200,215,225])*t)*sh[...,None];col[height<-.6]=(170,120,70);col[(wetall>.5)|(lake>.5)]=(190,140,80)
col[best<=0]=col[best<=0]*.6+np.array([30,60,220])*.25
cv2.imwrite(os.path.join(TMP,'h.png'),np.clip(col,0,255).astype(np.uint8))

# ground cover classes
K=np.full((H,W),1,np.uint8);n1=noise(90,3,21);low=height<26;K[((height>=16)&~((height<38)&(slope<.10)&(gx>5200)))|(slope>.12)]=2;K[(height>=150)]=3;K[(height>=262)&(slope<.75)]=4;K[(height>=306)]=5;K[(slope>.95)&(height>60)]=11
tea=((np.hypot(gx-1000,gz-5600)<1100)&(height>70)&(height<215)|(np.hypot(gx-7300,gz+5900)<900)&(height>12)&(height<60)|(np.hypot(gx-2000,gz-3300)<700)&(height>50)&(height<100))&(slope<.6)&(n1>.12);K[tea]=8
south=(gz>7000)&(K==2)&(height<70)&(n1>.0);K[south]=9
pond=(gx<-3500)&(gz>5200)&(gz<10400)&(dist<900)&(dist>90)&(height<6)&(n1>-.25);K[pond]=10
rg=cv2.GaussianBlur((wetall>.3).astype(np.float32),(0,0),1.6);K[(rg>.12)&(wetall<.5)&(height<200)]=12
K[(dist<42)&(dist>-60)&(height<5)]=6
for t in g['towns']:
    q=t['b'];w=(gx>q['minX']-8)&(gx<q['maxX']+8)&(gz>q['minZ']-8)&(gz<q['maxZ']+8);K[w]=7
K[(gx>-2230)&(gx<110)&(gz>-500)&(gz<320)]=7;K[dist<-60]=0;K[cliff]=11;K[cliff&(height<0)]=0
sink=np.zeros((H,W),np.uint8)
q=np.round((height+2)*16).astype(np.int32);assert q.min()>=0 and q.max()<65536
dq=q.copy();dq[:,1:]-=q[:,:-1];dq2=dq.copy();dq2[1:]-=dq[:-1];v=((dq2<<1)^(dq2>>31)).astype(np.uint16)
wv=np.round(np.maximum(wetall,lake)*15).astype(np.uint8);lakeb=((lake>.3)*1).astype(np.uint8)
raw=(v&255).astype(np.uint8).tobytes()+(v>>8).astype(np.uint8).tobytes()+(K|(wv<<4)).astype(np.uint8).tobytes()
c=zlib.compressobj(9,zlib.DEFLATED,-15);d=c.compress(raw)+c.flush();print('bytes',len(d))
open(OUT,'w',encoding='utf8').write('// Heights and ground cover of the island, 24 m a cell: heights as double differences, then one byte of cover and water.\nexport const LAND={w:%d,h:%d,s:%d,x:%d,z:%d,n:%d};\nexport const DATA=\'%s\';\n'%(W,H,S,X0,Z0,len(raw),base64.b64encode(d).decode()))
C=np.array([[170,120,70],[96,168,150],[70,112,78],[62,92,66],[120,170,150],[225,225,220],[180,215,230],[150,155,160],[80,150,110],[80,130,95],[165,150,110],[130,140,145],[160,170,175]],np.float32)
o=C[K]*sh[...,None];o[(wetall>.5)|(lake>.5)]=(190,140,80);cv2.imwrite(os.path.join(TMP,'k.png'),np.clip(o,0,255).astype(np.uint8))
