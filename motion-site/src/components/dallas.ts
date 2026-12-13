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
// Four independently lit volumes in a 2x2 atlas. Their offsets are in
// camera space, with the most distant layer drawn first.
let cloud: HTMLImageElement | undefined;
const banks = [
  // tile, x, y, width, rotation, entry time, flight time
  [2, 145, -166, 620, -.15, 4.72, 3.15],
  [0,-208, -115, 562,  .06, 4.58, 3.06],
  [1, 194,   94, 529, -.21, 4.54, 2.87],
  [3,-105,   89, 538,  .03, 4.54, 2.42],
  [2,-253,   31, 447,  .12, 4.32, 2.05],
  [0, 226,  165, 572, -.06, 4.26, 1.90],
];
function clouds(c: Context,t: number) {
  if (!cloud?.naturalWidth || t<4.26 || t>7.9) return;
  c.save();
  const veil=ease((t-4.58)/1.05)*(1-ease((t-5.82)/1.14));
  c.globalAlpha=veil*.9;
  const atmosphere=c.createLinearGradient(-80,175,64,-180);
  atmosphere.addColorStop(0,'#041831');
  atmosphere.addColorStop(.64,'#114a85');
  atmosphere.addColorStop(1,'#4bbdff');
  c.fillStyle=atmosphere;
  c.fillRect(-320,-320,640,640);
  const tile=cloud.naturalWidth/2;
  for (const [index,x,y,width,angle,start,duration] of banks) {
    const u=(t-start)/duration;
    if (u<=0 || u>=1) continue;
    const zoom=1/(1.5-1.29*u);
    c.save();
    c.globalAlpha=ease(u*3.3)*(1-ease((u-.56)/.44));
    c.scale(zoom,zoom);
    const spread=ease((t-5.72)/1.48);
    c.translate(x*(1+.36*spread)+u*30,y*(1+.55*spread)-32*u);
    c.rotate(angle);
    c.drawImage(cloud,(index%2)*tile,Math.floor(index/2)*tile,tile,tile,
      -width/2,-width*.42,width,width*.84);
    c.restore();
  }
  c.restore();
}

function makeEarth() {
  cloud=new Image();
  cloud.src='/cloud-bank.webp';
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
      if (noise(x*19+y*11)>.79 && ctx.isPointInPath(land,x,y)) dots.push(vertex(x,y));
    }
  }
  const grid=geodesic(3);
  return { dots, grid, shore:coast.map(path=>path.map(([x,y])=>vertex(x,y))) };
}
let earth: ReturnType<typeof makeEarth>;
function globe(c: Context,t: number) {
  earth ??= makeEarth();
  const turn = ease(t/4.6), zoom = ease((t-3.6)/3.1);
  const lon = (-32-64.797*turn)*rad, lat = (17+15.777*turn)*rad;
  const r = (220+14*turn)*exp(zoom*3.45);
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
  sea.addColorStop(0,'#020918'); sea.addColorStop(.78,'#04142c');
  sea.addColorStop(.96,'#0a2e56'); sea.addColorStop(.993,'#1263a3'); sea.addColorStop(1,'#88deff');
  c.fillStyle=sea;
  c.beginPath(); c.arc(0,0,r,0,tau); c.fill();
  c.save(); c.clip();
  glow(c,r*.46,-r*.84,r*1.06,'#2367a060');
  const light=c.createLinearGradient(-r*.45,r,r*.45,-r);
  light.addColorStop(0,'#1b63a960'); light.addColorStop(.5,'#5eb9ff99'); light.addColorStop(1,'#c5f6ff');
  const points=earth.grid.nodes.map(project);
  c.beginPath();
  for (const [i,j,k] of earth.grid.triangles) {
    const u=points[i],v=points[j],w=points[k];
    if (!u||!v||!w) continue;
    c.moveTo(...u); c.lineTo(...v); c.lineTo(...w); c.closePath();
  }
  c.strokeStyle=light; c.lineWidth=.68; c.stroke();
  c.beginPath();
  for (const path of earth.shore) {
    let start=true;
    for (const point of path) {
      const xy=project(point);
      if (!xy) { start=true; continue; }
      if (start) c.moveTo(...xy); else c.lineTo(...xy);
      start=false;
    }
  }
  c.strokeStyle='#0f98ff66'; c.lineWidth=3; c.stroke();
  c.strokeStyle='#c0edff'; c.lineWidth=1.06; c.stroke();
  c.fillStyle='#78caff9e';
  for (const point of earth.dots) {
    const xy=project(point);
    if (!xy) continue;
    const [x,y]=xy;
    if (Math.abs(x)>325 || Math.abs(y)>325) continue;
    const s=.53*sqrt(r/220);
    c.fillRect(x-s,y-s,2*s,2*s);
  }
  c.restore();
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

// Subdivide an icosahedron into a geodesic shell for Reunion Tower.
function geodesic(levels=2) {
  const g=(1+sqrt(5))/2;
  const unit=(x:number,y:number,z:number):Vertex=>{
    const length=Math.hypot(x,y,z);
    return [x/length,y/length,z/length];
  };
  const nodes:Vertex[]=[];
  for (const i of [-1,1]) for (const j of [-g,g]) {
    nodes.push(unit(0,i,j),unit(i,j,0),unit(j,0,i));
  }
  const adjacent=(i:number,j:number)=>nodes[i].reduce((s,x,k)=>s+x*nodes[j][k],0)>.44;
  let triangles:number[][]=[];
  for (let i=0;i<12;i++) for (let j=0;j<i;j++) for (let k=0;k<j;k++) {
    if (adjacent(i,j)&&adjacent(j,k)&&adjacent(i,k)) triangles.push([i,j,k]);
  }
  const midpoints=new Map<number,number>();
  function mid(i:number,j:number) {
    const key=Math.min(i,j)*1000+Math.max(i,j);
    if (!midpoints.has(key)) {
      const [x,y,z]=nodes[i], [u,v,w]=nodes[j];
      midpoints.set(key,nodes.push(unit(x+u,y+v,z+w))-1);
    }
    return midpoints.get(key)!;
  }
  for (let pass=0;pass<levels;pass++) {
    triangles=triangles.flatMap(([i,j,k])=>{
      const a=mid(i,j), b=mid(j,k), d=mid(k,i);
      return [[i,a,d],[j,b,a],[k,d,b],[a,b,d]];
    });
  }
  return {nodes,triangles};
}
const shell=geodesic();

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
  const horizon=-lens*e/d+48;
  if (horizon>-480) {
    const sky=c.createLinearGradient(0,horizon-210,0,horizon+145);
    sky.addColorStop(0,'#00122f00');
    sky.addColorStop(.58,'#0758ad48');
    sky.addColorStop(.78,'#3298ff72');
    sky.addColorStop(1,'#01163200');
    c.fillStyle=sky; c.fillRect(-320,horizon-210,640,355);
  }
  for (let i=-18;i<=18;i++) {
    const x=i*44-22,z=i*45-22;
    // Illuminated intersections and passing headlights.
    for (let j=-7;j<11;j++) {
      const [lx,ly]=p(x,j*45-22,1);
      if (Math.abs(lx)>320||Math.abs(ly)>320) continue;
      c.fillStyle='#89dfff'; c.fillRect(lx,ly,1.45,1.45);
      if (Math.abs(i)<6) glow(c,lx,ly,7,'#078effaa');
    }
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
      const light=route(x);
      line(c,[light,route(x+9)],i%2?'#55baff':'#ecffff',1.6);
      glow(c,...light,6,'#73e5ffba');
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
    const detail=scale>.55 || id;
    const fog=ease((depth(x,z)-390)/640);
    if (id==='reunion') {
      const radius=24*ease(h/height);
      for (const offset of [0,-6,6]) {
        const base=p(x+offset,z),top=p(x+offset,z,h);
        line(c,[base,top],'#02152e',7*scale);
        line(c,[base,top],'#1966a7',4*scale);
        line(c,[base,top],'#84deff',1.1*scale);
      }
      const r=radius*scale;
      glow(c,cx,cy,r*2.4,'#0596ffcb');
      c.beginPath(); c.arc(cx,cy,r,0,tau); c.fillStyle='#051832'; c.fill();
      // Three circular observation decks behind the lattice.
      for (const level of [-7,0,7]) {
        const circle=range(49).map(i=>p(x+radius*.8*cos(i*tau/48),z+radius*.8*sin(i*tau/48),h+level));
        line(c,circle,'#41a8ff',scale*1.4,'#0c4071');
      }
      const points=shell.nodes.map(([u,v,w])=>p(x+radius*u,z+radius*w,h+radius*v));
      const front=shell.nodes.map(([u,v,w])=>u*(eyeX-x)+v*(eyeY-h)+w*(eyeZ-z)>radius);
      c.beginPath();
      for (const [i,j,k] of shell.triangles) {
        if (!(front[i]||front[j]||front[k])) continue;
        c.moveTo(...points[i]); c.lineTo(...points[j]); c.lineTo(...points[k]); c.closePath();
      }
      c.strokeStyle='#83dfffce'; c.lineWidth=.62*scale; c.stroke();
      for (const [i,[u,v]] of points.entries()) {
        if (!front[i]) continue;
        const pulse=.75+.25*sin(t*3+shell.nodes[i][1]*6);
        c.beginPath(); c.arc(u,v,1.35*scale*pulse,0,tau);
        c.fillStyle=pulse>.7?'#ffffff':'#52cfff'; c.fill();
      }
      ring(c,cx,cy,r,'#a2efff',.9);
      continue;
    }
    const w=size/2;
    const edge=id==='plaza'?'#4affd1':id?'#7eefff':scale>.75?'#51b4ff':'#3588da';
    const sx=eyeX<x?1:-1, sz=eyeZ>z?1:-1;
    const corners:Point[]=[[x-sx*w,z-sz*w],[x-sx*w,z+sz*w],[x+sx*w,z+sz*w],[x+sx*w,z-sz*w]];
    const roof=corners.map(([u,v],i)=>p(u,v,h*(id==='fountain'?[1,.76,.66,.84][i]:1)));
    for (const side of [0,1]) {
      if (side===0 ? Math.abs(eyeX-x)<w : Math.abs(eyeZ-z)<w) continue;
      const [u,v]=corners[side], [m,n]=corners[side+1];
      const face=[p(u,v),p(m,n),roof[side+1],roof[side],p(u,v)];
      const seed=x*43+z*5+side;
      const glass=noise(seed+2);
      const color=side?(glass>.5?'#0a2b50':'#0a2246'):'#061632';
      line(c,face,edge,id?1.25:.55,color);
      if (!detail) continue;
      const rows=Math.max(2,Math.floor(height/3.9)),cols=Math.floor(size/2.8);
      c.save(); c.clip();
      // Moving bands of light across curtain glass, clipped to each face.
      const shade=c.createLinearGradient(cx,cy,cx,p(x,z)[1]);
      shade.addColorStop(0,side?'#38baff77':'#308af650');
      shade.addColorStop(.42,'#126acf21');
      shade.addColorStop(1,'#010918b3');
      c.fillStyle=shade; c.fill();
      const start=p(u,v,h/2)[0], end=p(m,n,h/2)[0];
      const glint=c.createLinearGradient(start,0,end,0);
      const center=.49+.31*sin(angle*4+seed);
      glint.addColorStop(0,'#00102a55');
      glint.addColorStop(center-.15,'#64caff04');
      glint.addColorStop(center,side?'#60d8ff50':'#43adff2a');
      glint.addColorStop(center+.15,'#4bbaff10');
      glint.addColorStop(1,'#00102a55');
      c.fillStyle=glint; c.fill();
      const panes=[new Path2D(),new Path2D(),new Path2D()];
      c.beginPath();
      for (let j=1;j<rows;j++) {
        const y=h*j/rows;
        c.moveTo(...p(u,v,y)); c.lineTo(...p(m,n,y));
        const occupied=noise(j*79+seed);
        if (occupied<.27) continue;
        for (let i=0;i<cols;i++) {
          const intensity=noise(i*17+j*37+seed)+occupied*.37;
          if (intensity<.82) continue;
          const s=(i+.13)/cols,f=(i+.87)/cols;
          const left=p(u+(m-u)*s,v+(n-v)*s,y);
          const right=p(u+(m-u)*f,v+(n-v)*f,y);
          const path=panes[intensity>1.25?2:intensity>1.05?1:0];
          path.moveTo(...left); path.lineTo(...right);
        }
      }
      for (let j=1;j<cols;j++) {
        const f=j/cols;
        const xx=u+(m-u)*f,zz=v+(n-v)*f;
        c.moveTo(...p(xx,zz)); c.lineTo(...p(xx,zz,h));
      }
      c.strokeStyle=glass>.5?'#56b3ff70':'#267dc59c'; c.lineWidth=.52; c.stroke();
      c.lineWidth=Math.min(9,scale*1.52);
      panes.forEach((path,i)=>{
        c.strokeStyle=['#2899de99','#6fcaffce','#d5faff'][i]; c.stroke(path);
      });
      c.restore();
    }
    if (eyeY>h) line(c,roof,edge,detail?.9:.45,'#10396b');
    if (!id && scale>.66 && eyeY>h) {
      const inset=corners.map(([u,v])=>p(x+(u-x)*.74,z+(v-z)*.74,h));
      line(c,inset,'#3478b3',.85,'#092950');
      // Rooftop mechanical rooms and vent housings.
      const units=noise(x+z*11);
      for (const offset of units>.68?[-.32,.32]:units>.23?[0]:[]) {
        const room:Point[]=corners.map(([u,v])=>[x+offset*w+(u-x)*.21,z+(v-z)*.32]);
        const top=room.map(([u,v])=>p(u,v,h+2+units*3));
        for (let j=0;j<2;j++) {
          line(c,[p(...room[j],h),p(...room[j+1],h),top[j+1],top[j]],'#255ca0',.5,'#031832');
        }
        line(c,top,'#518fc3',.65,'#18436b');
      }
    }
    if (!id && height>92 && noise(x+z)>.42) {
      const mast=p(x,z,h+11);
      line(c,[[cx,cy],mast],'#84ccff',.75);
      glow(c,...mast,4+sin(t*4+x),'#9deeff');
    }
    if (fog>.01) {
      c.save();
      c.globalAlpha*=fog*.7;
      line(c,[...roof.slice(0,3),p(...corners[2]),p(...corners[0])],'#145188',.5,'#10457a');
      c.restore();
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
        for (let j=0;j<3;j++) {
          for (let k=1;k<5;k++) {
            const u=j+1,f=k/5;
            line(c,[[roof[j][0]*(1-f)+roof[u][0]*f,roof[j][1]*(1-f)+roof[u][1]*f],apex],'#58bdff',.6);
          }
        }
        const tip=p(x,z,h*1.22);
        line(c,[apex,tip],'#a8eaff',1);
        glow(c,...tip,6+3*sin(t*4),'#95faff');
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
  clouds(c,t);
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
