// Public domain Natural Earth 1:110m land outlines, rounded to .01 degrees.
import coast from '@/data/coast.json';

const { PI, sin, cos, sqrt, exp } = Math;
const tau = 2 * PI, rad = PI / 180;
type Point = [number, number];
type Vertex = [number, number, number];
type Context = CanvasRenderingContext2D;
function ease(x: number) {
  const u = Math.min(1, Math.max(0,x));
  return u*u*(3-2*u);
}
function vertex(lon: number, lat: number): Vertex {
  return [sin(lon*rad)*cos(lat*rad),sin(lat*rad),cos(lon*rad)*cos(lat*rad)];
}
function line(c: Context, points: Point[], stroke: string, width = 1, fill = '') {
  c.beginPath();
  for (const [x,y] of points) c.lineTo(x,y);
  if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); }
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.stroke();
}
function glow(c: Context, x: number, y: number, r: number, color: string) {
  const gradient = c.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,color);
  gradient.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle = gradient;
  c.fillRect(x-r,y-r,2*r,2*r);
}
function ring(c: Context,x: number,y: number,r: number,color: string,width=1) {
  c.beginPath(); c.arc(x,y,r,0,tau);
  c.strokeStyle=color; c.lineWidth=width; c.stroke();
}
const range = (n: number) => Array.from({length:n},(_,i)=>i);
function makeEarth() {
  const land = new Path2D();
  for (const path of coast) {
    land.moveTo(path[0][0],path[0][1]);
    for (const [x,y] of path) land.lineTo(x,y);
    land.closePath();
  }
  const ctx = document.createElement('canvas').getContext('2d')!;
  const dots: Vertex[] = [];
  for (let y=-85;y<85;y+=1.15) {
    for (let x=-180;x<180;x+=1.15/cos(y*rad)) {
      if (ctx.isPointInPath(land,x,y)) dots.push(vertex(x,y));
    }
  }
  const grid = [
    ...range(24).map(i=>range(91).map(j=>vertex(i*15,j*2-90))),
    ...range(17).map(i=>range(181).map(j=>vertex(j*2,i*10-80))),
  ];
  return { dots, grid, shore:coast.map(path=>path.map(([x,y])=>vertex(x,y))) };
}
let earth: ReturnType<typeof makeEarth>;
function globe(c: Context,t: number) {
  earth ??= makeEarth();
  const turn = ease(t/4.6), zoom = ease((t-3.6)/3.1);
  const lon = (-5-91.797*turn)*rad, lat = (17+15.777*turn)*rad;
  const r = (212+18*turn)*exp(zoom*3.45);
  const a=cos(lon), b=sin(lon), d=cos(lat), e=sin(lat);
  function project([x,y,z]: Vertex): Point | null {
    const depth = b*x+a*z;
    if (e*y+d*depth < 0) return null;
    return [r*(a*x-b*z),r*(e*depth-d*y)];
  }
  if (r<420) {
    glow(c,0,0,r*1.23,'#087bffbf');
    c.shadowColor='#159fff'; c.shadowBlur=20;
    ring(c,0,0,r,'#63dcff',2);
    c.shadowBlur=0;
  }
  const sea = c.createRadialGradient(0,0,0,0,0,r);
  sea.addColorStop(0,'#051330'); sea.addColorStop(.7,'#092650');
  sea.addColorStop(.94,'#0b4890'); sea.addColorStop(.99,'#1188cf'); sea.addColorStop(1,'#90edff');
  c.fillStyle=sea;
  c.beginPath(); c.arc(0,0,r,0,tau); c.fill();
  for (const paths of [earth.grid,earth.shore]) {
    c.beginPath();
    for (const path of paths) {
      let start=true;
      for (const point of path) {
        const xy=project(point);
        if (!xy) { start=true; continue; }
        if (start) c.moveTo(...xy); else c.lineTo(...xy);
        start=false;
      }
    }
    c.strokeStyle=paths===earth.grid?'#4fafff60':'#65dfff';
    c.lineWidth=paths===earth.grid?.55:1.1; c.stroke();
  }
  c.fillStyle='#5acaff';
  for (const point of earth.dots) {
    const xy=project(point);
    if (!xy) continue;
    const [x,y]=xy;
    if (Math.abs(x)>325 || Math.abs(y)>325) continue;
    const s=.85*sqrt(r/220);
    c.fillRect(x-s,y-s,2*s,2*s);
  }
  const pin=project(vertex(-96.797,32.777));
  if (pin && t>2.25) {
    const [x,y]=pin;
    c.save(); c.globalAlpha*=ease((t-2.25)*2);
    glow(c,x,y,36+zoom*130,'#00dfff');
    for (const offset of [0,.5]) {
      const u=(t+offset)%1;
      ring(c,x,y,6+u*(25+zoom*135),'rgba(123,251,255,'+(1-u)+')',1.4);
    }
    ring(c,x,y,3,'#ffffff',5);
    c.globalAlpha*=1-ease((t-4.6)*2);
    line(c,[[x+5,y-5],[x+36,y-36],[x+145,y-36]],'#93f6ff');
    c.fillStyle='#02112bea'; c.fillRect(x+36,y-63,109,26);
    c.fillStyle='white'; c.font='bold 15px monospace'; c.fillText('DALLAS, TX',x+45,y-44);
    c.restore();
  }
}

type Tower = [number,number,number,number,string?]; // x, z, height, footprint, landmark
const blocks: Tower[] = [
  [-40,0,268,42,'plaza'],[40,-80,237,46,'fountain'],[80,0,185,44,'crown'],
  [-120,-80,188,38,'spire'],[156,-80,174,42],[-175,58,176,18,'reunion'],
  [20,53,116,34], [138,44,125,37],[-103,25,127,32], [203,0,113,38],
];
const noise = (v: number) => Math.abs(sin(v*456.72)*8726)%1;
for (let i=-6;i<=6;i++) {
  for (let j=-5;j<=2;j++) {
    const x=i*44,z=j*45, k=i*21+j*3+7;
    if (blocks.some(([u,v,,,id])=>Math.hypot(x-u,z-v)<(id==='reunion'?56:42))) continue;
    blocks.push([x,z,12+noise(k)* (j===2?38:j===1?70:126),18+noise(k+1)*15]);
  }
}
function city(c: Context,t: number,tilt: number) {
  const arrive=ease((t-5.45)/2.65);
  const angle=.05+.5*ease((t-5.5)/8);
  const pitch=1.36-1.09*arrive+tilt*.21;
  const a=cos(angle), b=sin(angle), d=cos(pitch), e=sin(pitch);
  const distance=1250-430*arrive+45*ease((t-8)/6);
  const depth=(x: number,z: number)=>z*a-x*b;
  function p(x: number,z: number,h=0): Point {
    const y=h-94*arrive, v=depth(x,z);
    const k=845/(distance-v*d-y*e);
    return [(x*a+z*b)*k,(v*e-y*d)*k+12];
  }
  glow(c,0,-18,279,'#0068ff99');
  for (let i=-13;i<=13;i++) {
    line(c,[p(i*44-22,-480),p(i*44-22,300)],'#298cff88',.7);
    line(c,[p(-540,i*45-22),p(540,i*45-22)],'#3199ff88',.7);
  }
  for (let i=0;i<6;i++) {
    const route=(x: number)=>p(x,165+43*sin(.012*x+.8)+i*4,4);
    line(c,range(120).map(j=>route(j*8-480)),i%3?'#118cff':'#63faff',i%3?.85:1.45);
    for (let j=0;j<13;j++) {
      const x=((t*84+j*67+i*26)%850-425)*(i%2?1:-1);
      line(c,[route(x),route(x+9)],'#ecffff',1.75);
    }
  }
  const sorted=[...blocks].sort(([x,z],[u,v])=>depth(x,z)-depth(u,v));
  for (const [x,z,height,size,id] of sorted) {
    const h=height*ease((t-5.8-noise(x+z)*.55)/1.8);
    if (h<1) continue;
    const [cx,cy]=p(x,z,h);
    if (Math.abs(cx)>370) continue;
    if (id==='reunion') {
      for (const offset of [-8,-4,0,4,8]) {
        line(c,[p(x+offset,z),p(x+offset,z,h)],'#0d3564',5);
        line(c,[p(x+offset,z),p(x+offset,z,h)],'#6edbff',1.4);
      }
      const radius=25;
      c.save();
      c.translate(cx,cy);
      const scale=ease(h/height);
      c.scale(scale,scale);
      c.translate(-cx,-cy);
      glow(c,cx,cy,66,'#169dffdf');
      c.fillStyle='#082856'; c.beginPath(); c.arc(cx,cy,radius,0,tau); c.fill();
      for (const dy of [-6,0,6]) line(c,[[cx-22,cy+dy],[cx+22,cy+dy]],'#2684c6',3);
      for (let row=-5;row<=5;row++) {
        const l=row*PI/12;
        const points=range(25).map(i=>{
          const u=i*PI/24;
          return [cx+radius*cos(u)*cos(l),cy+radius*(sin(l)*d+sin(u)*cos(l)*e)] as Point;
        });
        line(c,points,'#4bcbff',.8);
        for (let i=0;i<25;i+=2) {
          const [u,v]=points[i];
          c.fillStyle=sin(i+row+t*3)>.1?'white':'#4ecbff';
          c.fillRect(u-1.2,v-1.2,2.4,2.4);
          if (row<5) line(c,[[u,v],[cx+radius*cos((i+1)*PI/24)*cos(l+PI/12),v+5]],'#92dfff',.6);
        }
      }
      ring(c,cx,cy,radius,'#c9ffff',1.3);
      c.restore();
      continue;
    }
    const w=size/2;
    const edge=id==='plaza'?'#4affd1':id?'#7eefff':'#3588da';
    const corners=[[x-w,z-w],[x-w,z+w],[x+w,z+w],[x+w,z-w]];
    const roof=corners.map(([u,v],i)=>p(u,v,h*(id==='fountain'?[1,.76,.66,.84][i]:1)));
    for (const side of [0,1]) {
      const [u,v]=corners[side], [m,n]=corners[side+1];
      const face=[p(u,v),p(m,n),roof[side+1],roof[side],p(u,v)];
      const color=side?(id?'#092958':'#0a2246'):'#061632';
      line(c,face,edge,id?1.6:.65,color);
      const rows=Math.floor(height/5),cols=Math.floor(size/4);
      c.save(); c.clip();
      c.beginPath();
      for (let j=1;j<rows;j++) {
        const y=h*j/rows;
        c.moveTo(...p(u,v,y)); c.lineTo(...p(m,n,y));
        for (let i=0;i<cols;i++) {
          if (noise(i*79+j*37+x+z)<(side?.69:.83)) continue;
          const s=(i+.2)/cols;
          const [px,py]=p(u+(m-u)*s,v+(n-v)*s,y);
          c.fillStyle=(i+j)%4?'#36baff':'#abfaff';
          c.fillRect(px,py,side?2.2:1,1.35);
        }
      }
      c.strokeStyle=side?'#2062a7':'#10356e'; c.lineWidth=.55; c.stroke();
      c.restore();
    }
    line(c,roof,edge,1,'#144a86');
    if (id) {
      glow(c,cx,cy,44,'#2eaeff59');
      if (id==='plaza') {
        for (const j of [0,1,2]) {
          const [u,v]=corners[j];
          line(c,[p(u,v),roof[j]],'#46ffca66',5);
          line(c,[p(u,v),roof[j]],'#8ffff0',1.2);
        }
        for (const f of [.93,.98]) line(c,corners.slice(0,3).map(([u,v])=>p(u,v,h*f)),edge,1.5);
      }
      if (id==='crown'||id==='spire') {
        const apex=p(x,z,h*1.15);
        for (const point of roof) line(c,[point,apex],edge,1.2);
        glow(c,...apex,12,'#7effff');
      }
    }
  }
}
export function draw(c: Context, time: number, tilt: number, light: boolean) {
  const size=c.canvas.width, t=time%15;
  c.clearRect(0,0,size,size);
  c.save();
  c.translate(size/2,size/2); c.scale(size/640,size/640);
  const reveal=ease((t-5.3)/1.1), restart=ease((t-13.3)/1.7);
  if (reveal<1) {
    c.globalAlpha=1-reveal;
    globe(c,t);
  }
  if (reveal>0) {
    c.globalAlpha=reveal;
    city(c,t,tilt);
  }
  if (restart>0) {
    c.globalCompositeOperation='destination-out';
    c.globalAlpha=restart;
    c.fillStyle='black';
    c.fillRect(-320,-320,640,640);
    c.globalCompositeOperation='source-over';
    globe(c,0);
  }
  c.globalAlpha=1;
  c.globalCompositeOperation='destination-in';
  const mask=c.createRadialGradient(0,0,228,0,0,319);
  mask.addColorStop(0,'black'); mask.addColorStop(1,'transparent');
  c.fillStyle=mask; c.fillRect(-320,-320,640,640);
  c.globalCompositeOperation='source-over';
  if (t>7 && t<13.8) {
    c.globalAlpha=ease(t-7)* (1-ease(t-12.8));
    c.textAlign='center';
    c.fillStyle=light?'#004fa9':'#99e5ff';
    c.font='600 16px monospace';
    c.fillText('D A L L A S   /   T X',0,241);
  }
  c.restore();
}
