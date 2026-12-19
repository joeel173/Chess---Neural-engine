import {createRoot} from 'react-dom/client'
import {useMemo,useEffect,useRef,useState,type ReactNode} from 'react'
import {Chess} from 'chess.js'
import {Play,Pause,ChevronRight,Clapperboard,X,Settings2,ChessKnight,BrainCircuit,Maximize,Minimize,ArrowUpDown,Undo2,Flag,Shuffle,Plus,History,SlidersHorizontal,Lightbulb,Eye,Activity} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import './lab.css'
import {Tree,SignalView} from './Tree'
import {Arena} from './Arena'
import {presets,type Stats} from './engine/search'
import {type Player,evaluatePosition} from './engine/evaluation'
import {Position} from './engine/board'
import {Trophy,GitFork} from 'lucide-react'
import {Board} from './Board'
import {Paint,Piece} from './Piece'
import {Glow,Network,fmt} from './Network'
import {stages} from './i18n'
import {Coach,games,Manager} from './Coach'
import {Benchmark} from './BenchmarkPanel'
import {GameResult} from './GameResult'
import {explanation} from './Panels'
import {game,demoStart,opposite,result,san,name,type Side} from './rules'
import {fresh,type Model} from './training'
import {save,restore} from './storage'
import {evaluate} from './model'
import type {Candidate} from './search'
const start=new Chess().fen()
const intro=game(start,['e4','e5','Nf3','Nc6','Bc4','Bc5','c3','Nf6','d4']).fen()
type Match={side:Side,moves:string[],resigned:boolean}
const pref=()=>localStorage.getItem('side')??'w'
const draw=(s:string):Side=>s==='random'?Math.random()<.5?'b':'w':s==='b'?'b':'w'
function App(){
 const [demo,setDemo]=useState(false)
 const [match,change]=useState<Match>(()=>({side:draw(pref()),moves:[],resigned:false}))
 return <><Paint/><Glow/><div hidden={demo}><Lab demo={false} hidden={demo} switchMode={()=>setDemo(true)} backup={match} update={change}/></div>{demo&&<Lab demo hidden={false} switchMode={()=>setDemo(false)} backup={match} update={change}/>}</>
}
function Modal({title,close,children}:{title:string,close:()=>void,children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
 return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
 <div className="inside"><div className="split"><h2>{title}</h2><button title="Close" onClick={close}><X/></button></div>{children}</div></dialog>
}
function Lab({demo,hidden,switchMode,backup,update}:{demo:boolean,hidden:boolean,switchMode:()=>void,backup:Match,update:(s:Match)=>void}){
 const [error,warn]=useState('')
 const [model,setModel]=useState(()=>{try{return demo?fresh():restore()}catch{warn('Profile incompatible. Initial weights loaded.');return fresh()}})
 const [state,status]=useState('idle'),[goal,target]=useState(0),[base,baseline]=useState(0)
 const [tab,go]=useState(false),[rate,rateSet]=useState(demo?25:0),[live,frame]=useState<any>(null)
 const raf=useRef(0),pending=useRef<any>(null)
 const [origin,session]=useState(model)
 const running=state==='running'
 const [modal,show]=useState(''),[tech,toggle]=useState(false),[full,screen]=useState(!!document.fullscreenElement)
 const [presentation,present]=useState(demo),[speed,pace]=useState(+(localStorage.getItem('beat')??530))
 const [side,setSide]=useState<Side>(backup.side),[orientation,rotate]=useState<Side>(demo?'w':backup.side)
 const [resigned,resign]=useState(!demo&&backup.resigned)
 const [c,setGame]=useState(()=>game(demo?intro:start,demo?[]:backup.moves))
 const [list,setList]=useState<Candidate[]>([]),[index,focus]=useState(0),[direct,inspect]=useState(false)
 const [phase,setPhase]=useState('Ready'),[view,setView]=useState<Side>(c.turn())
 const [busy,wait]=useState(true),[manual,preview]=useState(false)
 const [step,stage]=useState(0),[before,compare]=useState<Candidate>()
 const [revision,reset]=useState(0)
 const [arena,setArena]=useState(false),[tree,setTree]=useState(false),[stats,setStats]=useState<Stats>()
 const [approved,approve]=useState<Player|null>(null),[analysed,setAnalysed]=useState<Player>()
 const [level,setLevel]=useState(()=>{const l=localStorage.getItem('level');return l&&Object.hasOwn(presets,l)?l:'Intermediate'})
 const [custom,adjust]=useState({...presets.Intermediate})
 const budget=presets[level]??custom
 const player:Player=approved??{name:'Protected v1',mode:'legacy',weights:model.weights}
 function strength(s:string){setLevel(s);localStorage.setItem('level',s);reset(n=>n+1)}
 const trainer=useRef<Worker|null>(null),log=useRef<HTMLDivElement>(null)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const end=resigned?'Resigned · AI wins':result(c)
 const chosen=list[index]
 const trace=chosen?(direct?chosen.direct:chosen.trace):evaluate(c.fen(),model.weights,view==='w'?1:-1)
 const anim=!reduced&&speed>0
 const beat=demo?step===1?1450:step===5?1900:1150:presentation?1360:speed
 const human=c.turn()===side&&!demo
 const tip=!demo&&view===side
 const history=useMemo(()=>c.history({verbose:true}),[c])
 const values=list.map(x=>x.score),lo=Math.min(...values),hi=Math.max(...values)
 function commit(m:Model){
  setModel(m)
  if(!demo)try{save(m)}catch{warn('Could not save model')}
 }
 function stop(){trainer.current?.terminate();trainer.current=null;status('stopped');target(0)}
 function replace(m:Model){stop();frame(null);session(m);commit(m);reset(n=>n+1)}
 function begin(n:number){
  const resume=state==='paused'
  if(!resume){
   trainer.current?.terminate()
   session(model);frame(null);baseline(games(model));target(n)
   const w=new Worker(new URL('./train.worker.ts',import.meta.url),{type:'module'})
   trainer.current=w
   w.onmessage=({data})=>{
    if(trainer.current!==w)return
    if(data.error){stop();status("error");warn(data.error);return}
    if(data.model)commit(data.model)
    if(data.frame){pending.current={...data.frame,complete:data.complete,lastResult:data.last,elapsed:data.elapsed,change:data.complete&&data.model?.round&&data.last!=='Discarded'?data.model.guard.candidate.map((v:number,i:number)=>v-data.frame.w[i]):null}
     if(!raf.current)raf.current=requestAnimationFrame(()=>{raf.current=0;frame(pending.current)})
    }
    if(data.done){w.terminate();trainer.current=null;status('done')}
   }
   w.onerror=e=>{warn(e.message);stop()}
  }
  trainer.current?.postMessage({speed:rate,visible:tab||demo,model:resume?undefined:model,active:true,limit:demo?0:resume?goal?base+goal:0:n?games(model)+n:0,episodes:demo?24:0})
  status('running')
 }
 function halt(){trainer.current?.postMessage({active:false});status('paused')}
 useEffect(()=>()=>{cancelAnimationFrame(raf.current);trainer.current?.terminate()},[])
 useEffect(()=>{trainer.current?.postMessage({visible:tab&&!hidden,speed:rate})},[tab,rate,hidden])
 const resumeAfter=useRef(false)
 useEffect(()=>{if(hidden&&running){resumeAfter.current=true;halt()}else if(!hidden&&resumeAfter.current){resumeAfter.current=false;if(state==='paused')begin(goal)}},[hidden])
 function rebuild(s:Side,moves:string[]){
  setSide(s);resign(false);setList([]);focus(0);preview(false);wait(true);setGame(game(start,moves));update({side:s,moves,resigned:false})
 }
 function restart(choice:string){
  const s=draw(choice)
  localStorage.setItem('side',choice);show('');rotate(s);rebuild(s,[])
 }
 function apply(san:string){
  const moves=[...c.history(),san]
  setGame(game(start,moves));update({side,moves,resigned:false});preview(false)
 }
 function undo(){
  const moves=c.history()
  moves.splice(-(human?2:1))
  rebuild(side,moves)
 }
 useEffect(()=>{
  if(log.current)log.current.scrollLeft=log.current.scrollWidth
  if(end){wait(false);setPhase('Game over');setList([]);focus(0);setView(c.turn());return}
  if(demo&&(step===0||step===4||step>=6))return
  if(human&&list.length&&history.length&&view!==side&&analysed?.name===player.name){wait(false);return}
  const worker=new Worker(new URL('./think.worker.ts',import.meta.url),{type:'module'})
  let timer=0,live=true
   setStats(undefined);  setPhase('Analysis');setList([]);focus(0);setView(c.turn());inspect(human);wait(true)
  function fail(msg:string){warn(msg);wait(false);setPhase('Error');worker.terminate()}
  const timeout=window.setTimeout(()=>fail('Analysis timed out. Start a new game.'),15000)
  worker.onerror=e=>{clearTimeout(timeout);fail('Calculation error. '+e.message)}
  worker.onmessage=({data})=>{
   clearTimeout(timeout)
   if(data.error||!data.list?.length){fail(data.error||'No candidates');return}
   const options:Candidate[]=data.list
   setList(options);setAnalysed(data.model);setStats(data.stats)
   if(human){wait(false);setPhase('Suggestion');return}
   const order=anim||demo?[...options.keys()].reverse():[0]
   function next(){
    if(!live)return
    const idx=order.shift()!
    focus(idx);setPhase(idx===0?'Selected':idx===1?'Comparing':'Evaluating')
    if(order.length){timer=window.setTimeout(next,beat);return}
    timer=window.setTimeout(()=>{
     wait(false)
     if(demo){
      if(step===1)compare(options[0])
      setGame(game(intro,[...c.history(),options[0].san]));stage(step+1)
     }else apply(options[0].san)
    },anim||demo?beat:65)
   }
   next()
  }
  worker.postMessage({version:2,id:0,start:demo?intro:start,moves:c.history(),model:player,budget})
  return ()=>{live=false;worker.terminate();clearTimeout(timer);clearTimeout(timeout)}
 },[c,revision,step,resigned,approved?.name])
 useEffect(()=>{
  if(!demo)return
  let timer=0
  if(step===0)timer=window.setTimeout(()=>{setGame(game(intro,['exd4']));stage(1)},3400)
  if(step===4){go(true);begin(24);setPhase('Learning')}
  if(step===6)timer=window.setTimeout(()=>{stage(7);setPhase('Comparison')},4800)
  if(step===7)timer=window.setTimeout(switchMode,3000)
  return ()=>clearTimeout(timer)
 },[demo,step])
 useEffect(()=>{
  if(demo&&step===4&&state==='done'){
   const t=setTimeout(()=>{go(false);stage(5);setGame(game(intro,['exd4']))},2300)
   return ()=>clearTimeout(t)
  }
 },[state,step])
 function fullscreen(){
  if(window.chessWindow){void window.chessWindow.toggle().then(screen);return}
  if(document.fullscreenElement)void document.exitFullscreen()
  else void document.documentElement.requestFullscreen().catch(()=>warn('Fullscreen unavailable'))
 }
 useEffect(()=>{
  function key(e:KeyboardEvent){if(hidden)return
   if(e.key==='F11'){e.preventDefault();fullscreen()}
   if(e.key==='Escape'&&!modal){if(full){if(window.chessWindow)void window.chessWindow.exit().then(()=>screen(false));else void document.exitFullscreen()}else present(false)}
  }
  function change(){screen(!!document.fullscreenElement)}
  document.addEventListener('fullscreenchange',change);window.addEventListener('keydown',key)
  return ()=>{window.removeEventListener('keydown',key);document.removeEventListener('fullscreenchange',change)}
 })
 const candidate=(busy&&!human||manual)?chosen:undefined
 const title=demo?stages[step]:''
 const whiteScore=useMemo(()=>evaluatePosition(new Position(c.fen()),player)/100,[c,approved,model.weights])
 function switchTab(i:number){go(i===1);setArena(i===2)}
 return <main className={(anim?"":"still ")+(tab?"trainingOn":"")}>
 <header><div className="brand"><ChessKnight/>Chess</div>
 <nav className={tab?'active':arena?'arenaActive':''} onKeyDown={e=>{if(!demo&&e.key.startsWith('Arrow')){const i=((tab?1:arena?2:0)+(e.key==='ArrowRight'?1:2))%3;switchTab(i);e.currentTarget.querySelectorAll('button')[i].focus()}}}>
 <button disabled={demo} aria-pressed={!tab&&!arena} onClick={()=>switchTab(0)}><ChessKnight/>Play</button>
 <button disabled={demo} aria-pressed={tab} onClick={()=>switchTab(1)}><BrainCircuit/>Training {running&&<i className="led"/>}</button><button disabled={demo} aria-pressed={arena} onClick={()=>switchTab(2)}><Trophy/>Arena</button></nav>
 {demo&&<div className="demoTitle">{title}{step>=6&&before&&list[0]&&<b>{san(before.san)} {fmt(before.score,4)} → {san(list[0].san)} {fmt(list[0].score,4)}</b>}</div>}
 <div className="controls">
 {!presentation&&tab&&<button onClick={()=>show('Benchmark')}><Activity/>Benchmark</button>}
 {presentation&&<button onClick={()=>demo?switchMode():present(false)}><X/>Exit</button>}
 {!presentation&&<button title="Settings" onClick={()=>show('Settings')}><Settings2/></button>}
 <button title="Fullscreen" onClick={fullscreen}>{full?<Minimize/>:<Maximize/>}</button></div></header>
 {error&&<button className="alert" onClick={()=>warn('')}>{error} ×</button>}
 <div className="screen play" inert={tab||arena}><div className="layout">
 <Board c={c} side={side} orientation={orientation} locked={busy||demo||!!end||!human} play={apply} demo={demo} end={end} thinking={busy&&!human} candidate={candidate} score={whiteScore} motion={anim}/>
 {!demo&&c.isCheckmate()&&<GameResult key={c.fen()} won={c.turn()!==side} end={end} newGame={()=>show('New Game')}/>}
 <section className="brain">
 <div className="split"><h2><Activity/>{tree?'Search Tree':'Neural Network'}{running&&!approved&&<span className="learning" title="Output weight updates">{model.weights.map((w,i)=><i key={i+'-'+w} style={{background:w===model.previous[i]?'#546881':w>model.previous[i]?'#54e9d1':'#ffb978'}}/>)}</span>}</h2>
 <div className="controls"><button aria-pressed={tree} title="Search tree" onClick={()=>setTree(!tree)}><GitFork/>{tree?'Network':'Tree'}</button>
  {!tree&&!presentation&&<button title="Technical view" aria-pressed={tech} onClick={()=>toggle(!tech)}><SlidersHorizontal/>{tech?'Technical':'Visual'}</button>}</div></div>
 {tree?<Tree rows={list} index={index} stats={stats}/>:analysed?.net&&chosen?<SignalView model={analysed} fen={direct?chosen.immediate!:chosen.position!} sign={chosen.rootSign!} tech={tech}/>:player.net?<SignalView model={player} fen={c.fen()} sign={view==='w'?1:-1} tech={tech}/>: <Network trace={trace} tech={tech} epoch={phase+index+view+direct} fire={anim&&(busy||manual)} beat={beat||530}/>}
 <div className="phase"><i className="led"/>{phase}<span>·</span>{name(view)}{chosen&&<><button aria-pressed={direct||!chosen.reply} disabled={busy||demo} onClick={()=>inspect(true)}>{san(chosen.san)}</button>{chosen.reply&&<><ChevronRight/><button aria-pressed={!direct} disabled={busy||demo} onClick={()=>inspect(false)}>After {san(chosen.reply)}</button></>}</>}</div>
 </section>
 <aside>
 {chosen?<><h4>{busy&&index?'Analyzing':manual&&index?'Alternative':tip?'Suggestion':'Best Move'}</h4>
 <div className="best"><Piece s={view} t={chosen.piece}/><div><h1>{san(chosen.san)}</h1><span>{chosen.from} → {chosen.to}</span></div></div>
 <div className={'score '+(chosen.score<0?'negative':'')}>{(chosen.reason==="Tablas"?"Draw":chosen.reason)||fmt(chosen.score)}{stats&&<small>{stats.fallback?'Partial search':'Depth '+stats.depth}</small>}</div>
 {stats&&<div className="readout" title={analysed?.name}>{stats.nodes.toLocaleString('en-US')} nodes · {stats.nps.toLocaleString('en-US')} n/s · {Math.round(stats.elapsed)} ms<br/>{chosen.pv?.slice(0,6).join(' ')}</div>}
 <h4>Candidate Moves</h4>
 <div className="options">{list.map((x,i)=><button key={x.san} className="row" aria-pressed={i===index} disabled={busy||demo} onClick={()=>{focus(i);preview(true);inspect(false);setPhase(i?'Alternative':tip?'Suggestion':'Selected')}}>
 <b>{san(x.san)}</b><span><i style={{width:(hi===lo?100:10+90*(x.score-lo)/(hi-lo))+'%'}}/></span>
 <strong>{x.reason||fmt(x.score)}</strong></button>)}</div>
 <div className="explain"><Lightbulb/>{analysed?.net&&!chosen.reason?'Search score from '+analysed.name+'. The network shows the selected position.':explanation(chosen)}</div>
 </>:<h2>{end||'Analyzing…'}</h2>}
 </aside></div>
 <footer><History/><div className="history" ref={log}>{history.map((m,i)=><span key={i}>{m.color==='w'&&<small>{m.before.split(' ')[5]}.</small>}{san(m.san)}</span>)}</div>
 {!presentation&&<div className="controls">
 <button title="Rotate Board" onClick={()=>rotate(opposite(orientation))}><ArrowUpDown/></button>
 <button title="Undo Turn" disabled={resigned||history.length<=(side==='w'?0:1)} onClick={undo}><Undo2/></button>
 <button title="Resign" disabled={!!end} onClick={()=>show('Resign')}><Flag/></button>
 <button className="new" onClick={()=>show('New Game')}><Plus/>New Game</button></div>}</footer></div>
 <div className="screen training" inert={!tab}>
 <Coach m={model} state={state} demo={demo} live={live} visible={tab&&!hidden} start={begin} pause={halt} stop={stop} goal={goal} base={base} origin={origin} rate={rate} setRate={rateSet} manage={()=>show('Model Manager')} motion={anim}/>
 </div>
 {!demo&&<div className="screen arena" inert={!arena}><Arena model={model} onApproval={approve} visible={arena}/></div>}
 {modal&&<Modal title={modal} close={()=>show('')}>
 {modal==='Benchmark'?<Benchmark model={model}/>:modal==='Model Manager'?<Manager m={model} replace={replace} busy={running} close={()=>show('')}/>:
 modal==='New Game'?<div className="colors">{['w','b','random'].map((s,i)=><button key={s} data-side={s} aria-pressed={pref()===s} onClick={()=>restart(s)}>{i===2?<Shuffle/>:<Piece s={s as Side} t="k"/>}{['White','Black','Random'][i]}</button>)}</div>:
 modal==='Resign'?<div className="controls"><button onClick={()=>show('')}>Cancel</button><button onClick={()=>{resign(true);update({side,moves:c.history(),resigned:true});show('')}}>Confirm Resignation</button></div>:
 <div className="settings"><label>Engine · {player.name}<select aria-label="Difficulty" value={level} onChange={e=>strength(e.target.value)}>{[...Object.keys(presets),'Custom'].map(x=><option key={x}>{x}</option>)}</select></label>
 {level==='Custom'?(['depth','nodes','ms'] as const).map((key,i)=><label key={key}>{['Depth','Nodes','Time (ms)'][i]}<input type="number" value={custom[key]} onChange={e=>{adjust({...custom,[key]:Math.max(1,Math.min([24,5000000,10000][i],Math.round(+e.target.value)))});reset(n=>n+1)}}/></label>):<p>Up to {budget.depth} plies · {budget.nodes.toLocaleString('en-US')} nodes · {budget.ms} ms</p>}
 <label>Animations<select value={speed} onChange={e=>{pace(+e.target.value);localStorage.setItem('beat',e.target.value)}}><option value="0">Off</option><option value="350">Fast</option><option value="530">Normal</option><option value="1350">Slow</option></select></label>
 </div>}
 </Modal>}
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
