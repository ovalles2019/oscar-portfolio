'use client';

import {useEffect, useRef, useState} from 'react';
import {Box,Camera,MapPinned,Minus,Plus,RotateCcw,X,ArrowUpRight} from 'lucide-react';
import {towers,views,photoURL} from './skyline-data';
import type {createSkyline} from './skyline-render';

type Engine=NonNullable<Awaited<ReturnType<typeof createSkyline>>>;
const home={zoom:1,rotation:.61,pitch:.57,shift:0};
const fallback=[[[119,77],[265,82],[200,132],[301,109],[421,129]],
  [null,[300,91],[191,159],[331,131],[457,155]],
  [[178,177],[237,152],[95,235],[286,192],[506,227]],
  [null,[31,71],[317,110],[155,72],[489,12]]];

export default function Skyline(){
  const dialog=useRef<HTMLDialogElement>(null);
  const [open,setOpen]=useState(false);
  return <>
    <button className="sky-open" aria-haspopup="dialog" onClick={()=>{
      setOpen(true);dialog.current?.showModal();
    }}><MapPinned size={16}/>Explore Dallas <ArrowUpRight size={14}/></button>
    <dialog ref={dialog} className="sky-card" aria-label="Downtown Dallas building explorer" onClose={()=>setOpen(false)}>
      {open && <Explorer close={()=>dialog.current?.close()}/>}
    </dialog>
  </>;
}
function Explorer({close}:{close:()=>void}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const pins=useRef<HTMLDivElement>(null);
  const [engine,setEngine]=useState<Engine>();
  const [failed,setFailed]=useState(false);
  const [map,setMap]=useState(false);
  const [view,setView]=useState(0);
  const [active,setActive]=useState(0);
  const [pose,setPose]=useState(home);
  const drag=useRef<{x:number;y:number;pose:typeof home}|null>(null);
  const tower=towers[active];
  const origin=towers[active===0?1:0];
  const distance=Math.round(Math.hypot(origin.x-tower.x,origin.y-tower.y)/10)*10;
  useEffect(()=>{
    const abort=new AbortController();
    const el=canvas.current!;
    let model:Engine|undefined;
    import('./skyline-render').then(async({createSkyline})=>{
      model=await createSkyline(el,abort.signal);
      if(model&&!abort.signal.aborted)setEngine(model);
    }).catch(()=>{if(!abort.signal.aborted)setFailed(true);});
    return ()=>{abort.abort();model?.dispose();};
  },[]);
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      const points=engine?.render({...pose,view,map,active});
      towers.forEach((_,i)=>{
        const el=pins.current?.children[i] as HTMLButtonElement|undefined;
        if(!el)return;
        const xy=fallback[view][i];
        const point=points?.[i]??(xy?{x:xy[0]/6.12,y:xy[1]/4.08,visible:true}:null);
        el.hidden=!point?.visible;
        if(point){
          el.style.left='clamp(16px,'+point.x+'%,calc(100% - 16px))';
          el.style.top='max(28px,'+point.y+'%)';
        }
      });
    });
    return ()=>cancelAnimationFrame(frame);
  },[engine,pose,active,map,view]);
  function select(i:number){
    setActive(i);
    if(!map&&!fallback[view][i]){setView(0);setPose(home);}
  }
  function zoom(delta:number){
    setPose(p=>({...p,zoom:Math.min(2.2,Math.max(.75,p.zoom+delta))}));
  }
  return <>
    <header><div><span className="eyeline">Texas / USA</span><h2>Downtown Dallas<span>.</span></h2></div>
      <button className="sky-close" aria-label="Close Dallas explorer" onClick={close}><X size={21}/></button>
    </header>
    <div className="sky-layout">
      <div>
        <div className="sky-stage" style={{backgroundImage:'url('+photoURL(view)+')'}}>
          <canvas ref={canvas} aria-label="Interactive Dallas skyline" style={{visibility:engine?'visible':'hidden'}}
            onPointerDown={e=>{
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current={x:e.clientX,y:e.clientY,pose};
            }} onPointerMove={e=>{
              const start=drag.current;
              if(!start)return;
              const dx=(e.clientX-start.x)/e.currentTarget.clientWidth;
              const dy=(e.clientY-start.y)/e.currentTarget.clientHeight;
              setPose({...start.pose,rotation:start.pose.rotation-dx*4,
                pitch:Math.min(1.56,Math.max(.22,start.pose.pitch+dy*2)),
                shift:Math.min(6,Math.max(-6,start.pose.shift-dx*26))});
            }} onPointerUp={e=>{
              const start=drag.current;drag.current=null;
              if(!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)return;
              const r=e.currentTarget.getBoundingClientRect();
              const hit=engine?.pick((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
              if(hit!==undefined&&hit>=0)select(hit);
            }} onPointerCancel={()=>drag.current=null}/>
          <div ref={pins}>{towers.map((item,i)=><button key={item.name}
            className="sky-pin" aria-label={'Locate '+item.name} aria-pressed={i===active}
            title={item.name} onClick={()=>select(i)}>{i+1}</button>)}</div>
          {map&&<div className="sky-tools">
            <button aria-label="Zoom in" onClick={()=>zoom(.2)}><Plus size={17}/></button>
            <button aria-label="Zoom out" onClick={()=>zoom(-.2)}><Minus size={17}/></button>
            <button aria-label="Reset map" onClick={()=>setPose(home)}><RotateCcw size={16}/></button>
          </div>}
        </div>
        <div className="sky-switch">
          <button aria-pressed={!map} onClick={()=>{setMap(false);setPose(home);if(!fallback[view][active])setView(0);}}><Camera size={16}/>Photo views</button>
          <button aria-pressed={map} disabled={!engine} onClick={()=>{setMap(true);setPose(home);}}><Box size={16}/>3D map</button>
        </div>
        <div className="sky-views">
          {map?<><button onClick={()=>setPose({...home,pitch:1.56,rotation:0})}>North up</button>
            <button onClick={()=>setPose(p=>({...p,rotation:p.rotation-.35}))}>Turn left</button>
            <button onClick={()=>setPose(p=>({...p,rotation:p.rotation+.35}))}>Turn right</button></>:
            views.map((v,i)=><button key={v.file} aria-pressed={i===view} onClick={()=>{
              setView(i);setPose(home);if(!fallback[i][active])setActive(1);
            }}>{v.label}</button>)}
        </div>
        <p className="sky-hint">{failed?'Photo mode only. The 3D map could not load.':map?'Drag to orbit. Zoom in on the selected tower.':(engine?'Drag for a small perspective shift. ':'')+'Photo by '+views[view].credit+'.'}</p>
      </div>
      <aside>
        <span className="eyeline">Landmarks</span>
        {towers.map((item,i)=><button key={item.name} aria-pressed={i===active} onClick={()=>select(i)}>
          <span>0{i+1}</span>{item.name}<small>{item.h} m</small></button>)}
        <div aria-live="polite"><h3>{tower.name}</h3><p>{tower.detail}</p>
          <p className="sky-distance">About {distance.toLocaleString('en-US')} m from {origin.name} in a straight line.</p>
          <a href={'https://en.wikipedia.org/wiki/'+tower.source} target="_blank" rel="noreferrer">Building profile <ArrowUpRight size={13}/></a>
        </div>
      </aside>
    </div>
    <footer><details><summary>How accurate is this model?</summary>
      Four photographs were aligned to mapped landmarks. Camera positions, lens settings and perspective are estimates. The photos provide the visible materials and lighting. Drag is limited because hidden surfaces cannot be recovered. The orbit map uses simplified footprints, approximate heights, glass, windows and lighting. The ground is flat. Distances are horizontal estimates between mapped centers. The base map uses USDA and USGS aerial imagery. Heights include spires where shown and are rounded to metres.
    </details>
    <div><a href="https://www.usgs.gov/programs/national-geospatial-program/national-map">USDA / USGS The National Map</a> · <a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://openmaptiles.org/">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · <a href="/dallas/blocks.json">Local data (ODbL)</a></div></footer>
  </>;
}
