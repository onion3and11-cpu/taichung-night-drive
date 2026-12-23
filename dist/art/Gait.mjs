import {clamp} from '../core.mjs';
// Walking, jogging and sprinting as foot paths. Distances are metres for a 1.80 m figure.
// A step has two parts: on the ground the foot travels back at exactly the speed of the body, so it never skates;
// in the air it follows five keys - leave, fold, pass, reach, land - that change with speed.
const TAU=Math.PI*2,mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),span=(v,a,b)=>clamp((v-a)/(b-a),0,1);
export const stride=speed=>speed<3?.82+speed*.44:1.55+speed*.19;
// share of the cycle on the ground, reach ahead, landing pitch, keys [time, along, height, pitch]; along is -1 behind to +1 ahead
const STYLE=[
 {at:1.3,d:.61,front:.38,land:.30,keys:[[0,-1,.095,-.68],[.26,-.62,.150,-.86],[.56,.22,.062,-.16],[.86,1.06,.048,.26],[1,1,0,.30]]},
 {at:3.4,d:.42,front:.36,land:.14,keys:[[0,-1,.120,-.92],[.28,-.80,.300,-1.30],[.55,.10,.245,-.62],[.84,1.10,.100,.06],[1,1,0,.14]]},
 {at:8.4,d:.27,front:.36,land:-.04,keys:[[0,-1,.130,-1.05],[.24,-1.02,.430,-1.72],[.50,-.05,.470,-1.18],[.78,1.12,.260,-.22],[1,1,0,-.04]]}];
const cur={d:0,front:0,land:0,keys:STYLE[0].keys.map(k=>[...k])};let curAt=-1;
function style(speed){if(speed===curAt)return cur;curAt=speed;const b=speed<STYLE[1].at?0:1,t=span(speed,STYLE[b].at,STYLE[b+1].at),A=STYLE[b],B=STYLE[b+1];for(const n of ['d','front','land'])cur[n]=mix(A[n],B[n],t);for(let i=0;i<5;i++)for(let j=0;j<4;j++)cur.keys[i][j]=mix(A.keys[i][j],B.keys[i][j],t);cur.d=Math.min(cur.d,.88/stride(speed));return cur}
// Smooth curve through the keys; m0 and m1 are the slopes at both ends.
function curve(keys,j,k,m0,m1){let i=0;while(i<3&&k>keys[i+1][0])i++;const a=keys[i],b=keys[i+1],h=b[0]-a[0],t=(k-a[0])/h,slope=n=>n===0?m0:n===4?m1:(keys[n+1][j]-keys[n-1][j])/(keys[n+1][0]-keys[n-1][0]),t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[j]+(t3-2*t2+t)*h*slope(i)+(3*t2-2*t3)*b[j]+(t3-t2)*h*slope(i+1)}
export function foot(phase,speed,o={z:0,y:0,pitch:0}){const c=style(speed),u=((phase/TAU)%1+1)%1,T=c.d*stride(speed),F=T*c.front,R=T-F,K=c.keys;
 if(u<c.d){const k=u/c.d,push=span(k,mix(.55,.40,span(speed,2,8)),1),p=push*push*(3-2*push);o.z=F-T*k;o.pitch=c.land*(1-ease(span(k,0,.18)))+K[0][3]*p;o.y=K[0][2]*p}
 else{const k=(u-c.d)/(1-c.d),back=-(1-c.d)/c.d*.55,z=curve(K,1,k,back,back);o.z=z<0?z*R:z*F;o.y=Math.max(0,curve(K,2,k,.55,-.25));o.pitch=curve(K,3,k,-.8,.1)}
 return o}
// What the body does above the feet. `o.run` goes 0 to 1 from a walk to a sprint, `o.jog` bends the arms earlier.
export function trunk(phase,speed,weight,o){const u=phase/TAU,run=span(speed,2.6,6.4),jog=span(speed,2.0,3.5),w=weight,mid=style(speed).d/2,beat=Math.cos((u-mid)*2*TAU);o.run=run;o.jog=jog;
 o.bob=(beat*mix(mix(.020,-.022,jog),-.034,run)-mix(mix(.022,.046,jog),.048,run))*w;o.shift=-Math.sin(phase)*mix(.022,.008,jog)*w;o.lean=mix(mix(.03,.12,jog),.27,run)*span(speed,.2,2)*w;
 o.twist=-Math.cos(phase)*mix(mix(.10,.17,jog),.27,run)*w;o.hip=Math.cos(phase)*mix(.10,.16,run)*w;o.roll=Math.sin(phase)*mix(.050,.030,jog)*w;o.nod=beat*mix(.012,.030,run)*w;return o}
// Arms swing from the shoulder against the legs. Elbows close as the pace rises, more on the way forward than back.
export function arm(phase,o,w,a={swing:0,bend:0,cross:0}){const c=-Math.cos(phase),fwd=(c+1)/2,amp=mix(mix(.34,.52,o.jog),.92,o.run);a.swing=(c*amp+mix(-.07,-.16,o.jog))*w+.03*(1-w);a.bend=mix(.20,mix(mix(.13+.24*fwd,1.32+.22*fwd,o.jog),1.52+.42*fwd,o.run),w);a.cross=mix(0,.055,o.jog)*fwd*w;return a}
// Knee or elbow between two fixed points, bending toward `pole`.
export function joint(a,c,A,B,px,py,pz,o){let dx=c.x-a.x,dy=c.y-a.y,dz=c.z-a.z;const L=Math.hypot(dx,dy,dz)||.001,D=Math.min(A+B-.002,Math.max(Math.abs(A-B)+.02,L));dx/=L;dy/=L;dz/=L;if(L>D){c.x=a.x+dx*D;c.y=a.y+dy*D;c.z=a.z+dz*D}const q=(A*A-B*B+D*D)/(2*D),r=Math.sqrt(Math.max(0,A*A-q*q)),t=px*dx+py*dy+pz*dz;let x=px-dx*t,y=py-dy*t,z=pz-dz*t;const n=Math.hypot(x,y,z)||1;o.x=a.x+dx*q+x/n*r;o.y=a.y+dy*q+y/n*r;o.z=a.z+dz*q+z/n*r;return o}
