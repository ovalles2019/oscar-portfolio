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
// Continue the downtown grid into a lower district along the approach.
for (let i=-18;i<=18;i++) {
  for (let j=-19;j<=14;j++) {
    if (Math.abs(i)<=6 && j>=-5 && j<=2) continue;
    if (j===4 || (j===3 && sin(.012*i*44+.8)<.3) || (j===5 && sin(.012*i*44+.8)>-.3)) continue;
    const k=i*197+j*11;
    const close=j>5 && Math.abs(i+1.5)<3;
    blocks.push([i*44,j*45,10+noise(k)*(close?85:62),22+noise(k+1)*13]);
  }
}
function city(c: Context,t: number,tilt: number) {
  // Descend along a street, then bank around downtown and climb above the roofs.
  const dive=ease((t-5.25)/5.2), bank=ease((t-11.5)/8.6);
  const sweep=ease((t-8)/7);
  const eyeX=-66-325*bank, eyeZ=665-225*dive-181*sweep+135*bank;
  const eyeY=1130-1044*dive+275*bank;
  const targetX=-66+48*bank, targetY=91*dive+tilt*34;
  const angle=Math.atan2(targetX-eyeX,eyeZ);
  const pitch=Math.atan2(eyeY-targetY,Math.hypot(targetX-eyeX,eyeZ));
  const a=cos(angle), b=sin(angle), d=cos(pitch), e=sin(pitch);
  const lens=368+76*bank;
  const depth=(x: number,z: number)=>(eyeZ-z)*a+(x-eyeX)*b;
  const scaleAt=(x: number,z: number,h: number)=>lens/Math.max(3,depth(x,z)*d+(eyeY-h)*e);
  function p(x: number,z: number,h=0): Point {
    const k=scaleAt(x,z,h);
    return [((x-eyeX)*a+(z-eyeZ)*b)*k,((eyeY-h)*d-depth(x,z)*e)*k];
  }
  glow(c,0,-35,344,'#006dff99');
  glow(c,0,12,220,'#0d9bff65');
  for (let i=-18;i<=18;i++) {
    const x=i*44-22,z=i*45-22;
    line(c,[p(x,-900),p(x,700)],'#298cff99',.75);
    line(c,[p(-830,z),p(830,z)],'#3199ff88',.75);
    for (const offset of [-3,3]) {
      line(c,[p(x+offset,-900),p(x+offset,700)],'#43abff88',.55);
      const car=((t*62+noise(i+offset)*1200)%1200)-600;
      line(c,[p(x+offset,car),p(x+offset,car+9)],'#bfffff',1.5);
    }
  }
  // Curving expressway and moving headlights.
  for (let i=0;i<5;i++) {
    const route=(x: number)=>p(x,166+27*sin(.012*x+.8)+i*4,3);
    line(c,range(165).map(j=>route(j*8-660)),i%2?'#118cff':'#63faff',i%2?.85:1.45);
    for (let j=0;j<17;j++) {
      const x=((t*84+j*73+i*26)%1240-620)*(i%2?1:-1);
      line(c,[route(x),route(x+9)],'#ecffff',1.75);
    }
  }
  const sorted=blocks.filter(([x,z])=>depth(x,z)>0 && Math.abs((x-eyeX)*a+(z-eyeZ)*b)<depth(x,z)+eyeY+50)
    .sort(([x,z],[u,v])=>depth(u,v)-depth(x,z));
  for (const [x,z,height,size,id] of sorted) {
    const h=height*ease((t-5.25-noise(x+z)*.3)/1.25);
    if (h<1) continue;
    const [cx,cy]=p(x,z,h);
    const scale=scaleAt(x,z,h);
    if (Math.abs(cx)>330+size*scale || cy>340+size*scale) continue;
    const detail=scale>.46 || id;
    if (id==='reunion') {
      for (const offset of [-8,-4,0,4,8]) {
        line(c,[p(x+offset,z),p(x+offset,z,h)],'#0d3564',5);
        line(c,[p(x+offset,z),p(x+offset,z,h)],'#6edbff',1.4);
      }
      const radius=25;
      c.save();
      c.translate(cx,cy);
      const scale=ease(h/height)*scaleAt(x,z,h);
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
    const edge=id==='plaza'?'#4affd1':id?'#7eefff':scale>.75?'#51b4ff':'#3588da';
    const sx=eyeX<x?1:-1, sz=eyeZ>z?1:-1;
    const corners=[[x-sx*w,z-sz*w],[x-sx*w,z+sz*w],[x+sx*w,z+sz*w],[x+sx*w,z-sz*w]];
    const roof=corners.map(([u,v],i)=>p(u,v,h*(id==='fountain'?[1,.76,.66,.84][i]:1)));
    for (const side of [0,1]) {
      if (side===0 ? Math.abs(eyeX-x)<w : Math.abs(eyeZ-z)<w) continue;
      const [u,v]=corners[side], [m,n]=corners[side+1];
      const face=[p(u,v),p(m,n),roof[side+1],roof[side],p(u,v)];
      const color=side?(id?'#092958':'#0a2246'):'#061632';
      line(c,face,edge,id?1.6:.65,color);
      if (!detail) continue;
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
          c.fillRect(px,py,Math.min(3,scale*1.9),Math.min(2,scale*1.2));
        }
      }
      for (let j=1;j<cols;j+=2) {
        const f=j/cols;
        const xx=u+(m-u)*f,zz=v+(n-v)*f;
        c.moveTo(...p(xx,zz)); c.lineTo(...p(xx,zz,h));
      }
      c.strokeStyle=scale>1.6?'#287ec1':side?'#2062a7':'#10356e'; c.lineWidth=scale>1.6?.85:.55; c.stroke();
      c.restore();
    }
    if (eyeY>h) line(c,roof,edge,detail?.9:.45,'#10396b');
    if (!id && scale>1.4 && eyeY>h) {
      const inset=corners.map(([u,v])=>p(x+(u-x)*.74,z+(v-z)*.74,h));
      line(c,inset,'#3478b3',.85,'#092950');
    }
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
  const size=c.canvas.width, t=time%21;
  c.clearRect(0,0,size,size);
  c.save();
  c.translate(size/2,size/2); c.scale(size/640,size/640);
  const reveal=ease((t-5.3)/1.1), restart=ease((t-19.3)/1.7);
  if (reveal<1) {
    c.globalAlpha=1-reveal;
    globe(c,t);
  }
  if (reveal>0) {
    c.globalAlpha=reveal;
    city(c,t,tilt);
    // Blend the distant edge of the district into atmospheric haze.
    const haze=c.createLinearGradient(0,-190,0,-48);
    haze.addColorStop(0,'#000'); haze.addColorStop(1,'transparent');
    c.globalCompositeOperation='destination-out';
    c.globalAlpha=reveal*(1-ease((t-7.6)/1.8));
    c.fillStyle=haze; c.fillRect(-320,-320,640,640);
    c.globalCompositeOperation='source-over';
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
  if (t>14 && t<19.8) {
    c.globalAlpha=ease(t-14)* (1-ease(t-18.8));
    c.textAlign='center';
    c.font='600 16px monospace';
    c.fillStyle='#031128df'; c.fillRect(-120,244,240,28);
    c.fillStyle=light?'#e4f4ff':'#99e5ff';
    c.shadowColor='#00112b'; c.shadowBlur=6;
    c.fillText('D A L L A S   /   T X',0,264);
  }
  c.restore();
}
