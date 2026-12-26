// Harbours along the coast: a level quay at the water's edge and a jetty that runs out from it.
// (x,z) is the point on the shore, (dx,dz) the way out to sea, land how far the quay reaches back, top its height.
export const DOCKS=[
 {id:'keelung',name:'基隆港',x:8406,z:-7942,dx:0,dz:-1,land:6,top:0.32,half:32},
 {id:'kaohsiung',name:'高雄港',x:-3980,z:11949,dx:-1,dz:0,land:12,top:0.32,half:32},
 {id:'hualien',name:'花蓮港',x:7917,z:2290,dx:1,dz:0,land:8,top:0.36,half:32},
 {id:'tamsui',name:'淡水碼頭',x:5447,z:-7989,dx:0,dz:-1,land:12,top:0.38,half:32},
 {id:'anping',name:'安平港',x:-4739,z:9244,dx:-1,dz:0,land:56,top:0.42,half:20},
 {id:'kenting',name:'後壁湖碼頭',x:773,z:16482,dx:0,dz:1,land:16,top:0.43,half:24},
 {id:'ludao',name:'綠島碼頭',x:6362,z:11575,dx:0,dz:1,land:22,top:0.43,half:28},
 {id:'fugang',name:'富岡漁港',x:3978,z:10826,dx:1,dz:0,land:14,top:0.44,half:32},
 {id:'sunmoon',name:'日月潭碼頭',x:1238,z:2808,dx:1,dz:0,land:14,top:57.75,half:13},
 {id:'penghu',name:'馬公港',x:-9036,z:5561,dx:0,dz:1,land:24,top:0.39,half:32}
];
export const APRON=12,JETTY=54,WIDE=3.6,RAMP=4;
// Place a point given as metres out to sea and metres along the shore.
export const dockPoint=(d,out,along)=>({x:d.x+d.dx*out+d.dz*along,z:d.z+d.dz*out-d.dx*along});
export function dockAt(x,z,pad=0){for(const d of DOCKS){const X=x-d.x,Z=z-d.z;if(X>90||X<-90||Z>90||Z<-90)continue;const o=X*d.dx+Z*d.dz,a=Math.abs(X*d.dz-Z*d.dx);if(o>=-d.land-pad&&(o<=APRON+pad&&a<=d.half+pad||o<=JETTY+pad&&a<=WIDE+pad))return d}return null}
// Stacks and huts on the quay, the same list for the picture and for the walls.
export function dockGear(d){const rnd=n=>{const s=Math.sin(d.x*.37+d.z*.11+n*12.7)*43758.5;return s-Math.floor(s)},out=[],h=d.half,back=-d.land+2.2,put=(kind,o,a,w,l,t,extra={})=>out.push({kind,...dockPoint(d,o,a),w:d.dx?l:w,d:d.dx?w:l,h:t,...extra});
 if(d.land>=10)put('hut',back+.6,h-4.5,5.4,3.2,3.1);
 for(let i=0;i<3;i++)put('crates',back+(i%2)*.2,-h+2.4+i*2.6,2.0,1.4,.6+.5*Math.floor(1+rnd(i)*2.4),{n:Math.floor(1+rnd(i)*2.4)});
 for(const s of[-1,1]){put('lamp',APRON-1.2,s*(h-1),.24,.24,7);put('lamp',JETTY-1.4,s*(WIDE-.5),.24,.24,7)}
 return out}
// Height of the ground here above sea datum, banks included; land(x,z) gives the bare shore.
export function dockGround(x,z,land){const d=dockAt(x,z);if(d)return d.top;const e=dockAt(x,z,RAMP);if(!e)return null;const X=x-e.x,Z=z-e.z,o=X*e.dx+Z*e.dz,a=Math.abs(X*e.dz-Z*e.dx);if(o>2||o<-e.land-RAMP||a>e.half+RAMP)return null;const t=Math.min(1,Math.hypot(Math.max(0,a-e.half),Math.max(0,-e.land-o))/RAMP),h=land(x,z);return Math.max(h,e.top*(1-t)+(h-.15)*t)}
export const harbourBoxes=land=>DOCKS.flatMap(d=>dockGear(d).map(g=>({x:g.x,z:g.z,w:g.w,d:g.d,h:g.h+d.top-land(g.x,g.z),camera:g.kind==='hut',sight:g.kind!=='lamp',layer:'prop'})));
