import {useState,type CSSProperties} from 'react'
import {ChessPawn,Focus,Move,TrendingUp,Shield,Swords} from 'lucide-react'
import {signals} from './features'
import {hidden,type Trace} from './model'
export const fmt=(n:number,d=2)=>(n>.5*10**-d?'+':'')+(Math.abs(n)<.5*10**-d?0:n).toFixed(d).replace('-', '−')
const cyan='#50efdc',amber='#ffb671',violet='#ae8aff'
const ink=(n:number)=>Math.abs(n)<1e-8?'#65819a':n>0?cyan:amber
const ay=(i:number)=>80+i*91,by=(j:number)=>47+j*74
function Link({x,y,u,v,value,dim,delay,output=false,fire}:{x:number,y:number,u:number,v:number,value:number,dim:boolean,delay:number,output?:boolean,fire:boolean}){
 const mag=Math.min(1,Math.sqrt(Math.abs(value)*3))
 const d='M'+x+' '+y+' C '+(x+(u-x)*.47)+' '+y+', '+(u-(u-x)*.49)+' '+v+', '+u+' '+v
 const stroke=output?ink(value):value<0?amber:value>0?'#4edcff':'#47678a'
 return <g opacity={dim?.08:1}>
 <path d={d} fill="none" stroke={stroke} opacity={.28+.58*mag} strokeWidth={1+mag*1.6}/>
 {mag>0&&fire&&[0,1,2].map(i=><path key={i} className="pulse" d={d} fill="none" pathLength="100" stroke={i===2?'white':stroke} strokeWidth={[5,3.8,3][i]} strokeLinecap="round" strokeDasharray={[23,11,2][i]+' 140'} opacity={[.25,.67,1][i]} style={{animationDelay:'calc(var(--beat) * '+(delay+i*.028)+')'}}/>)}
 </g>
}
function Orb({x,y,r,c,mag,children,delay,fire}:{x:number,y:number,r:number,c:string,mag:number,children?:React.ReactNode,delay:number,fire:boolean}){
 return <g transform={'translate('+x+' '+y+')'} color={c}>
 <g className={fire&&mag?'firing':''} style={{animationDelay:'calc(var(--beat) * '+delay+')'}}>
 <circle r={r*2.7} fill={'url(#aura'+c.slice(1)+')'} opacity={.21+.75*mag}/>
 <circle r={r+5} stroke={c} opacity={.16+.25*mag} fill="none"/>
 <circle r={r} fill="#091320" stroke={c} strokeWidth="1.5" opacity={.7+.3*mag}/>
 <circle r={r-1} fill={'url(#aura'+c.slice(1)+')'} opacity={children?.16:.4+.55*mag}/>
 {children??<><circle r={r*(.24+.42*mag)} fill={c} opacity={.45+mag*.55}/><circle r={r*(.09+.18*mag)} fill="#fff" opacity={.48+mag*.52}/></>}
 </g></g>
}
export function Glow(){return <svg style={{position:"absolute",width:0,height:0}} aria-hidden><defs>
 {[cyan,amber,violet,'#65819a'].map(c=><radialGradient id={'aura'+c.slice(1)} key={c}><stop stopColor={c}/><stop offset=".42" stopColor={c} stopOpacity=".28"/><stop offset="1" stopColor={c} stopOpacity="0"/></radialGradient>)}
 </defs></svg>}
export function Network({trace:t,tech,fire,beat,epoch,delta}:{trace:Trace,tech:boolean,fire:boolean,beat:number,epoch:string,delta?:number[]}){
 const [focus,set]=useState<number|null>(null)
 const k=focus??-1
 const info=k<0?'':k<6?signals[k]+'  ·  '+fmt(t.raw[k])+' × '+t.effective[k].toFixed(3)+' = '+fmt(t.parts[k],3):'H'+(k-5)+'  ·  '+fmt(t.h[k-6],3)+' × '+t.w[k-6].toFixed(3)+' = '+fmt(t.h[k-6]*t.w[k-6],3)
 return <div className={delta?"diagram updating":"diagram"} style={{'--beat':beat+'ms'} as CSSProperties}>
 <svg viewBox="0 0 680 620" className="network" aria-label="Neural network with six inputs, eight hidden units and one output">

 <g key={epoch}>
 {hidden.map((row,j)=>row.map((v,i)=>v!==0&&<Link key={i+'-'+j} x={177} y={ay(i)} u={383} v={by(j)} value={v*t.x[i]} dim={focus!==null&&k!==i&&k!==6+j} delay={i*.013} fire={fire&&!delta}/>))}
 {t.h.map((v,j)=><Link key={j} x={383} y={by(j)} u={601} v={307} value={delta?delta[j]*14:v*t.w[j]} dim={focus!==null&&(k>=6?k!==j+6:!hidden[j][k])} delay={delta?0:.42+j*.012} output fire={fire}/>)}
 {signals.map((s,i)=>{
 const c=ink(t.parts[i]),y=ay(i),Icon=[ChessPawn,Focus,Move,TrendingUp,Shield,Swords][i]
 return <g key={s} onMouseEnter={()=>set(i)} onMouseLeave={()=>set(null)} onClick={()=>set(i)} style={{cursor:'help'}}>
 <rect x="0" y={y-34} width="202" height="68" fill="transparent"/>
 <Icon x={3} y={y-20} size={20} color={c} strokeWidth={1.6}/><text x="32" y={y-5} fill="#e1e9f4" fontSize="18" fontWeight="500">{s}</text>
 <text x="32" y={y+18} className="mono" fontSize="15" fill={c}>{fmt(t.parts[i])}</text>
 {tech&&<text x="32" y={y+37} className="mono" fontSize="13" fill="#9db1c7">{Number(t.raw[i].toFixed(2))} × {t.effective[i].toFixed(3)}</text>}
 <Orb x={177} y={y} r={17} c={c} mag={Math.min(1,Math.sqrt(Math.abs(t.x[i])))} delay={0} fire={fire}/></g>
 })}
 {t.h.map((v,j)=><g key={j} onMouseEnter={()=>set(j+6)} onMouseLeave={()=>set(null)} onClick={()=>set(j+6)} style={{cursor:'help'}}>
 <Orb x={383} y={by(j)} r={14+6*Math.sqrt(Math.abs(v))} c={violet} mag={Math.sqrt(Math.abs(v))} delay={.36} fire={fire}/>
 {tech&&<text x="411" y={by(j)-13} className="mono over" fontSize="14" fill="#d9caff">{fmt(v)} × {t.w[j].toFixed(3)}</text>}</g>)}
 <circle cx="601" cy="307" r="63" stroke={ink(t.score)} strokeDasharray="1 5" strokeWidth="4" fill="none" opacity=".55"/>
 <Orb x={601} y={307} r={49} c={ink(t.score)} mag={.54} delay={.76} fire={fire}><text textAnchor="middle" y="8" className="mono" fontSize="24" fill="white">{fmt(t.score)}</text></Orb>
 <text x="601" y="400" textAnchor="middle" fill="#9eb1c8" fontSize="15">Network value</text>
 </g></svg>
 {info&&<div className="tooltip">{info}</div>}</div>
}
