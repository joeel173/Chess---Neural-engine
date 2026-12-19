import {useState} from 'react'
import type {Candidate} from './search'
import type {Stats} from './engine/search'
import {Position} from './engine/board'
import {describe,featureNames,residual,base,type Player} from './engine/evaluation'
import {fmt} from './Network'
export function Tree({rows,index,stats}:{rows:Candidate[],index:number,stats?:Stats}){
 return <div className="diagram"><svg className="network" viewBox="0 0 640 520" aria-label="Principal variations by root move">
 <defs><radialGradient id="tint"><stop stopColor="#284762"/><stop offset="1" stopColor="#101c2b"/></radialGradient></defs>
 <g fill="#9db0c9" fontSize="13" letterSpacing="2"><text x="12" y="24">ROOT</text><text x="119" y="24">MOVE</text><text x="241" y="24">REPLY</text><text x="353" y="24">CONTINUATION</text></g>
 {rows.map((r,i)=>{
 const y=72+114*i,c=index===i?'#62f2d2':i===0?'#ab97fb':'#849dbb'
 return <g key={r.san} opacity={index===i?1:.73}>
 <path d={'M42 250 C 85 250 60 '+y+' 142 '+y} stroke={c} strokeWidth={index===i?3:1.5} fill="none"/>
 {r.pv?.slice(0,5).map((s,j)=><g key={j} className="twig" style={{animationDelay:j*65+'ms'}} transform={'translate('+(143+111*j)+' '+y+')'}>
 {j>0&&<path d="M-65 0H-42" stroke={c} strokeWidth="2"/>}
 <rect x="-43" y="-22" rx="11" width="86" height="44" fill="url(#tint)" stroke={c}/>
 <text textAnchor="middle" y="6" fill={c} className="mono" fontSize="17">{s}</text></g>)}
 <text x="104" y={y+44} fontSize="15" className="mono" fill={c}>{r.reason||fmt(r.score)} · {r.visited} nodes · {r.pruned} cutoffs</text>
 {r.sample&&<text className="cut" x="104" y={y+65} fontSize="15" fill="#ffc48e">{r.sample}</text>}</g>})}
 <circle cx="42" cy="250" r="20" fill="#173530" stroke="#52eac9"/><circle cx="42" cy="250" r="7" fill="#64f8db"/>
 </svg>{stats&&<small className="treeKey">Top lines · up to 5 plies · {stats.cuts} total cutoffs</small>}</div>
}
export function SignalView({model,fen,sign,tech}:{model:Player,fen:string,sign:number,tech:boolean}){
 const [unit,setUnit]=useState(0)
 const p=new Position(fen),v=describe(p),n=model.net,r=n?residual(p,v,n):null
 if(!tech&&r&&n){
  const values=Array.from(r.a.h,(h,i)=>sign*(h-r.b.h[i])*n.params[n.params.length-n.width+i])
  const groups=Array.from({length:8},(_,i)=>values.slice(i*4,i*4+4).reduce((a,b)=>a+b,0))
  const peak=Math.max(.0001,...groups.map(Math.abs))
  return <div className="diagram"><svg className="network" viewBox="0 0 640 520" aria-label="Neural residual by group">
   <text x="20" y="24" fill="#a2b9cd" fontSize="14">HIDDEN GROUPS · PRE-TANH</text>
   {groups.map((x,i)=>{
    const y=65+55*i,c=x>=0?'#5ef6de':'#ac96ff',strength=Math.abs(x)/peak
    return <g key={i} className="twig" style={{animationDelay:i*40+'ms'}}>
     <text x="20" y={y+5} fill={c} fontSize="16">H{1+4*i}–{4+4*i}</text>
     <text x="115" y={y+5} fill={c} fontSize="16" className="mono">{fmt(x,4)}</text>
     <path d={'M235 '+y+' C360 '+y+' 340 260 454 260'} stroke={c} strokeWidth={.9+strength*3} opacity={.32+.67*strength} fill="none"/>
     <circle cx="225" cy={y} r={5+strength*10} fill={c} className="glowNode"/>
    </g>
   })}
   <circle cx="515" cy="260" r="67" stroke="#52ecd1" fill="#0c2532"/>
   <g textAnchor="middle" fill="#cfe4ee" fontSize="16"><text x="515" y="164">Static value</text>
   <text x="515" y="270" fill="#65fbe1" fontSize="30" className="mono">{fmt((base(v)+r.cp)*sign/100)}</text>
   <text x="515" y="372">Base {fmt(base(v)*sign/100)}</text><text x="515" y="400">Neural {fmt(r.cp*sign/100)}</text></g>
  </svg></div>
 }
 return <div className="signalView">{tech&&n&&<small>{n.kind==='features'?64:773} → {n.width} → 1 · shared tanh · weight RMS {(Math.sqrt(n.params.reduce((a,x)=>a+x*x,0)/n.params.length)).toFixed(5)}</small>}<h3>{model.name}<span>{n?n.params.length+' weights':'Static evaluation'}</span></h3>
 {featureNames.map((x,i)=><div key={x} className="split"><span>{x}</span><b>{fmt(v[i]*sign)}</b></div>)}
 {r&&<><small>Hidden activations · White minus mirrored view</small><div className="cells">{Array.from(r.a.h,(h,i)=><button onClick={()=>setUnit(i)} key={i} title={'H'+(i+1)+' · '+fmt(h-r.b.h[i],4)} style={{background:h>r.b.h[i]?'var(--mint)':'var(--purple)',opacity:.2+.8*Math.min(1,Math.abs(h-r.b.h[i]))}}/>)}</div><small>H{unit+1} · white {fmt(r.a.h[unit],5)} · mirrored {fmt(r.b.h[unit],5)} · output weight {fmt(n!.params[n!.params.length-n!.width+unit],5)}</small></>}
 <div className="split"><span>Base + neural correction</span><strong>{fmt(base(v)*sign/100)} {fmt((r?.cp??0)*sign/100)}</strong></div></div>
}
