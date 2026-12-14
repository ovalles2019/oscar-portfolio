import * as T from 'three';
import { towers, views, photoURL } from './skyline-data';

type Pair=[number,number];
type Block=[number,number,number,Pair[]];
type Data=[Block[],Pair[][]];
type Options={view:number;map:boolean;active:number;zoom:number;rotation:number;pitch:number;shift:number};
const vector=(x:number,y:number,h:number)=>new T.Vector3(x,h,-y);

export async function createSkyline(canvas:HTMLCanvasElement,signal:AbortSignal) {
  const res=await fetch('/dallas/blocks.json',{signal});
  if (!res.ok) throw Error('Map unavailable');
  const [blocks,roads]:Data=await res.json();
  const photos=await Promise.all(views.map((_,i)=>new T.TextureLoader().loadAsync(photoURL(i))));
  if(signal.aborted) {photos.forEach(p=>p.dispose());return;}
  // USGS National Map imagery at z15, tiles (7572–73, 13222–23).
  const aerial=document.createElement('canvas');
  aerial.width=aerial.height=512;
  const ctx=aerial.getContext('2d')!;
  await Promise.all(['00','10','01','11'].map(async(tile,i)=>{
    const img=new Image();
    img.src='/dallas/a'+tile+'.jpg';
    await img.decode();
    ctx.drawImage(img,(i%2)*256,Math.floor(i/2)*256);
  }));
  if(signal.aborted){photos.forEach(p=>p.dispose());return;}
  const ortho=new T.CanvasTexture(aerial);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setSize(1224,816,false);
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(42,1.5,1,8000);
  const projection=new T.Matrix4();
  const uniforms={
    surface:{value:ortho},image:{value:photos[0]}, projected:{value:projection}, mapMode:{value:false},
    focus:{value:0}, night:{value:false}
  };
  // Reproject each photo from its fitted camera onto the mapped surfaces.
  // Orbit mode uses synthetic façades for walls hidden from the source cameras.
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms,
    vertexShader:`
      attribute float landmark;
      uniform mat4 projected;
      varying vec4 tex;
      varying vec3 world, face;
      varying float id;
      void main(){
        vec4 point=modelMatrix*vec4(position,1.);
        tex=projected*point;
        world=point.xyz;
        face=mat3(modelMatrix)*normal;
        id=landmark;
        gl_Position=projectionMatrix*viewMatrix*point;
      }`,
    fragmentShader:`
      varying vec4 tex;
      varying vec3 world, face;
      varying float id;
      uniform sampler2D image,surface;
      uniform bool mapMode,night;
      uniform float focus;
      float hash(vec2 p){return fract(sin(dot(p,vec2(13.51,71.53)))*4273.7);}
      void main(){
        if(!mapMode){
          vec2 uv=tex.xy/tex.w*.5+.5;
          if(tex.w<=0.||min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)discard;
          gl_FragColor=texture2D(image,uv);
          return;
        }
        vec3 n=normalize(face);
        if(!gl_FrontFacing)n=-n;
        float light=.5+.5*dot(n,normalize(vec3(-.7,.48,.35)));
        float height=clamp(world.y/260.,0.,1.);
        vec3 col=mix(vec3(.035,.085,.16),vec3(.20,.43,.64),light)*(.55+.6*height);
        vec2 groundUV=(vec2(world.x,-world.z)+vec2(800.,1010.))/2056.;
        vec3 ortho=texture2D(surface,groundUV).rgb;
        if(abs(n.y)>.87)col=mix(vec3(.22,.31,.42),ortho,.76)+.09*height;
        else {
          vec2 pane=vec2(dot(world.xz,vec2(n.z,-n.x))/3.,world.y/4.);
          vec2 edge=abs(fract(pane)-.5);
          float windows=1.-smoothstep(.29,.43,max(edge.x,edge.y));
          col+=windows*mix(vec3(.01,.06,.09),vec3(.69,.83,.94),step(night?.72:.89,hash(floor(pane))));
          // Sample glass and concrete from unobstructed areas of the four views.
          vec2 uv=tex.xy/tex.w*.5+.5;
          if(id>0. && tex.w>0. && all(greaterThan(uv,vec2(.001))) && all(lessThan(uv,vec2(.999)))){
            vec3 sampleColor=texture2D(image,uv).rgb;
            col=mix(col,sampleColor,.62)*(.66+light*.56);
          }
          if(id==2. && night && edge.y>.46)col+=vec3(.0,.34,.19);
        }
        if(id>0. && abs(focus-id)<.1)col=col*1.2+vec3(.02,.26,.42);
        if(id<0.){
          vec2 bounds=min(groundUV,1.-groundUV);
          col=mix(vec3(.035,.075,.125),ortho*(night?vec3(.22,.37,.6):vec3(.72,.83,.98)),smoothstep(0.,.09,min(bounds.x,bounds.y)));
        }
        gl_FragColor=vec4(col,1.);
      }`
  });
  const meshes:T.Mesh[]=[];
  function add(geo:T.BufferGeometry,id:number){
    geo.setAttribute('landmark',new T.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(id),1));
    const mesh=new T.Mesh(geo,material);
    scene.add(mesh); meshes.push(mesh);
    return mesh;
  }
  const layers=Array.from({length:6},()=>[] as number[]);
  for(const [id,h,base,outline] of blocks){
    if(id===3) continue;
    const verts=layers[id];
    const roof=outline.map(([x,y])=>vector(x,y,h));
    const floor=outline.map(([x,y])=>vector(x,y,base));
    const tri=(a:T.Vector3,b:T.Vector3,c:T.Vector3)=>verts.push(...a.toArray(),...b.toArray(),...c.toArray());
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(outline.map(([x,y])=>new T.Vector2(x,y)),[])){
      tri(roof[i],roof[j],roof[k]);
    }
    for(let i=0;i<outline.length;i++){
      const j=(i+1)%outline.length;
      tri(floor[i],floor[j],roof[i]);tri(floor[j],roof[j],roof[i]);
    }
  }
  // Approximate the creased glass roof from the mapped upper and lower footprints.
  const crown=[[-3,769],[39,727],[83,771],[42,814]].map(([x,y])=>vector(x,y,160));
  const ridge=[vector(20,792,220),vector(61,749,220)];
  for(let i=0;i<4;i++){
    const j=(i+1)%4,a=crown[i],b=crown[j];
    const foot=a.clone().setY(0),next=b.clone().setY(0);
    const tip=ridge[i<2?1:0];
    for (const v of [a,b,foot,foot,b,next,a,b,tip])layers[3].push(...v.toArray());
  }
  for(const v of [crown[0],...ridge,crown[2],...ridge])layers[3].push(...v.toArray());
  layers.forEach((positions,id)=>{
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.computeVertexNormals();
    add(geo,id);
  });
  const ball=add(new T.IcosahedronGeometry(17,4),1);
  ball.position.copy(vector(-559,-280,154));
  const lattice=new T.LineSegments(new T.WireframeGeometry(ball.geometry),new T.LineBasicMaterial({color:0xffda83}));
  lattice.position.copy(ball.position);lattice.scale.setScalar(1.01);scene.add(lattice);
  for(const [dx,dy,h] of [[0,0,50],[19,19,19],[-19,19,19],[-19,-19,19],[19,-19,19]]){
    add(new T.CylinderGeometry(.65,2,h,8),4).position.copy(vector(107+dx,381+dy,220+h/2));
  }
  const ground=add(new T.PlaneGeometry(5000,5000).rotateX(-Math.PI/2),-1);
  ground.position.y=-.3;
  const segments:T.Vector3[]=[];
  for(const road of roads)for(let i=1;i<road.length;i++)segments.push(vector(...road[i-1],0),vector(...road[i],0));
  const streets=new T.LineSegments(new T.BufferGeometry().setFromPoints(segments),new T.LineBasicMaterial({color:0x89bcec,opacity:.28,transparent:true}));
  scene.add(streets);
  const ray=new T.Raycaster();
  function render(opts:Options){
    const {view,map,rotation,pitch,zoom,shift,active}=opts;
    const [x,y,h,theta,f,cy]=views[view].camera;
    uniforms.image.value=photos[view];
    uniforms.focus.value=active+1;uniforms.mapMode.value=map;uniforms.night.value=view>1;
    lattice.visible=streets.visible=map;
    scene.background=map?new T.Color('#081627'):photos[view];
    camera.clearViewOffset();
    if(map){
      const r=1760/zoom;
      const lock=Math.min(1,Math.max(0,(zoom-1)*1.6));
      const center=vector(15,205,62).lerp(vector(towers[active].x,towers[active].y,towers[active].h*.52),lock);
      camera.position.copy(center).add(vector(-r*Math.sin(rotation)*Math.cos(pitch),-r*Math.cos(rotation)*Math.cos(pitch),r*Math.sin(pitch)));
      camera.lookAt(center);
      camera.fov=42;
    }else{
      camera.fov=2*Math.atan(204/f)*180/Math.PI;
      camera.setViewOffset(612,408,0,204-cy,612,408);
      camera.position.copy(vector(x,y,h));
      camera.lookAt(vector(x+Math.sin(theta),y+Math.cos(theta),h));
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      camera.translateX(shift);
    }
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    renderer.render(scene,camera);
    return towers.map(({x,y,h})=>{
      const v=vector(x,y,h).project(camera);
      return {x:(v.x+1)*50,y:(1-v.y)*50,visible:v.z<1&&v.z>0&&Math.abs(v.x)<.986&&Math.abs(v.y)<.97};
    });
  }
  return {render,pick(x:number,y:number){
    ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),camera);
    const hit=ray.intersectObjects(meshes,false)[0];
    return hit?(hit.object as T.Mesh).geometry.attributes.landmark.getX(0)-1:-1;
  },dispose(){
    for(const obj of [...meshes,lattice,streets])obj.geometry.dispose();
    for(const mat of [material,lattice.material,streets.material])mat.dispose();
    photos.forEach(texture=>texture.dispose()); ortho.dispose(); renderer.dispose();
  }};
}
