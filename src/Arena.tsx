import {useEffect,useMemo,useRef,useState} from 'react'
import {Chess} from 'chess.js'
import {Activity,Trophy,Play,Square,Pause,Download,Database} from 'lucide-react'
import {Board} from './Board'
import {initial} from './model'
import type {Model} from './training'
import {Session,empty} from './engine/session'
import {classic,type Player,type Kind} from './engine/evaluation'
import {type Frame,type Pool} from './engine/arena'
import {archive,loadVault,saveVault,verify,fingerprint,download,replay,type Store,type Generation,type Finding,type RecordRow} from './engine/vault'
import {puzzles,type solve} from './engine/tactics'
import {SignalView} from './Tree'
import {create} from './engine/neural'
const pct=(x:number|null)=>x===null?'—':x.toFixed(2)+'%'
const original:Player={name:'Original v1',mode:'legacy',weights:initial}
const poolSize=Math.max(1,Math.min(6,(navigator.hardwareConcurrency||4)-2))
const profiles:Record<string,number>={Eco:1,Balanced:Math.min(3,poolSize),Performance:poolSize}
function Summary({row}:{row:RecordRow}){
 const s=row.summary
 return <div className="labStack summary">
 <div className="split"><b>{row.config.a.name}</b><small>vs</small><b>{row.config.b.name}</b></div>
 <div className="split"><strong>{pct(s.score)}</strong><small>{row.decision}</small></div>
 <div className="track"><i style={{width:(s.score??0)+'%'}}/></div>
 <div className="split"><span>95% paired interval</span><b>{pct(s.low)} – {pct(s.high)}</b></div>
 <span>{s.n} complete pairs · {s.plus} ahead · {s.minus} behind</span>
 <span>Two-sided sign test · p = {s.p.toPrecision(3)}</span>
 <span>{s.wins} W · {s.draws} D · {s.losses} L · {s.caps} capped</span>
 <small>{row.config.pool} · seed {row.config.seed} · {row.config.limit.nodes} nodes · {row.config.limit.depth} ply</small>
 <small>{row.hashA.slice(0,10)} vs {row.hashB.slice(0,10)}</small>
 {row.config.pool==='promotion'&&<small>Attempt {row.attempt} · α = {(.05/(row.attempt*(row.attempt+1))).toPrecision(3)}</small>}
 <div className="controls"><button onClick={async()=>download({...row,matches:await archive(row.id)})}><Download/>JSON</button>
 <button onClick={async()=>download((await archive(row.id)).map(g=>g.pgn).join('\n\n'),true)}><Download/>PGN</button></div>
 </div>
}
export function Arena({model,onApproval,visible}:{model:Model,onApproval:(p:Player|null)=>void,visible:boolean}){
 const [store,setStore]=useState<Store>(),[error,warn]=useState(''),[mode,modeSet]=useState('Match')
 const [left,setLeft]=useState('class'),[right,setRight]=useState('champ'),[count,setCount]=useState(40),[seed,setSeed]=useState(42)
 const [pool,setPool]=useState<Pool>('validation'),[depth,setDepth]=useState(2),[nodes,setNodes]=useState(1200)
 const [oldA,setOldA]=useState(false),[oldB,setOldB]=useState(false),[kind,setKind]=useState<Kind>('features')
 const [profile,setProfile]=useState('Balanced'),[mix,setMix]=useState(true),[threads,threadSet]=useState(profiles.Balanced)
 const [technical,showTechnical]=useState(true)
 const currentChampion=useRef<Player>(classic)
 const [frame,setFrame]=useState<Frame>(),[pos,showPos]=useState(''),[progress,advance]=useState(empty)
 const [active,running]=useState(false),[paused,pause]=useState(false),[selected,select]=useState(''),[record,recordSet]=useState('')
 const [history,historySet]=useState(0),[corrected,correct]=useState(''),[fen,setFen]=useState(''),[inspect,inspecting]=useState(false)
 const session=useRef<Session|null>(null),shown=useRef(visible)
 shown.current=visible
 const handle=(e:unknown)=>warn(e instanceof Error?e.message:String(e))
 function update(s:Store){
  setStore(s);onApproval(s.generations.find(x=>x.id===s.champion)?.player??null)
 }
 useEffect(()=>{loadVault().then(update).catch(handle);return ()=>session.current?.stop()},[])
 const board=useMemo(()=>{const c=new Chess(pos||frame?.before||undefined);if(!pos&&frame)c.move(frame.last);return c},[frame,pos])
 if(!store)return <p>{error||'Opening local archive…'}</p>
 const s=store,generations=s.generations,latest=generations[0],gen=generations.find(x=>x.id===selected)??latest
 const champion:Player=generations.find(g=>g.id===s.champion)?.player??{name:'Protected v1',mode:'legacy',weights:model.guard.champion}
 currentChampion.current=champion
 const players:Record<string,Player>={class:classic,champ:champion,original,challenger:{name:'Challenger v1',mode:'legacy',weights:model.guard.candidate}}
 for(const g of generations)players[g.id]=g.player
 const match=mode==='Match',learn=mode==='Learn',tactics=mode==='Tactics',historyMode=mode==='Archive',promotion=match&&pool==='promotion'
 const chosen=players[left]??classic,rival=players[right]??champion,report=s.reports[history]
 const row=s.records.find(r=>r.id===record)??s.records[0]
 const dataSize=s.blocks.reduce((v,x)=>v+x.count,0)
 const valid=Number.isInteger(count)&&count>=4&&count<=10000&&count%2===0&&Number.isInteger(seed)&&seed>=1&&seed<2147470000&&Number.isInteger(nodes)&&nodes>=100&&nodes<=1000000
 function selector(title:string,id:string,set:(x:string)=>void,neural=false){
  return <label>{title}<select aria-label={title} value={id} onChange={e=>set(e.target.value)}>
   {neural&&<option value="fresh">New · seeded weights</option>}
   {Object.entries(players).filter(([id,p])=>!neural||p.net&&id!=='champ').map(([key,p])=><option key={key} value={key}>{key==='champ'?'Champion · ':''}{p.name}</option>)}
  </select></label>
 }
 function tab(m:string){
  modeSet(m);warn('');showPos('');inspecting(false)
  if(m==='Learn'){setLeft(latest?.id??'fresh');setCount(10);setDepth(1);setNodes(300)}
  else{if(left==='fresh')setLeft('class');setCount(pool==='promotion'?200:40);setDepth(2);setNodes(1200)}
 }
 function stop(){
  session.current?.stop();session.current=null;running(false);pause(false);advance(v=>({...v,name:'Stopped'}))
 }
 async function start(action='run'){
  const task=new Session(threads,()=>shown.current,setFrame,advance,next=>{
   update(next)
   if(learn&&next.generations[0])setLeft(next.generations[0].id)
  })
  task.champion=()=>currentChampion.current
  session.current=task;running(true);warn('');pause(false);showPos('');setFrame(undefined);inspecting(false);recordSet('')
  try{
   if(action==='review'){
    const samples=await replay(s,seed),used=new Set<string>()
    const subset=samples.filter(e=>{if(used.has(e.fen)||e.game.startsWith('hold/'))return false;used.add(e.fen);return true}).slice(0,12)
    if(!subset.length)throw Error('Collect training games first')
    const findings:Finding[]=[]
    advance({...empty,total:subset.length,name:'Deeper review'})
    await task.pool<{finding?:Finding}>(subset.length,i=>({review:subset[i],player:classic}),v=>{
     if(v.finding)findings.push(v.finding)
     advance(p=>({...p,done:p.done+1}))
    })
    update(await saveVault({...s,findings:[...findings,...s.findings].filter((x,i,a)=>a.findIndex(y=>y.fen===x.fen)===i).slice(0,100)}))
    correct(findings.length+' flags · classical depth 3 · '+subset.length+' sampled')
    advance(p=>({...p,name:'Reviewed'}));return
   }
   if(action==='recheck'){
    let n=0,checked=0
    advance({...empty,total:s.findings.length,name:'Checking alternatives'})
    await task.pool<{checked:boolean,agrees:boolean}>(s.findings.length,i=>({review:{fen:s.findings[i].fen,chosen:s.findings[i].played,compare:s.findings[i].alternative},player:chosen}), v=>{
     if(v.checked){checked++;if(v.agrees)n++}
     advance(p=>({...p,done:p.done+1}))
    })
    correct(chosen.name+' matches '+n+' / '+checked+' alternatives at depth 3')
    advance(p=>({...p,name:'Rechecked'}));return
   }
   if(tactics){
    const results:ReturnType<typeof solve>[]=[]
    advance({...empty,total:puzzles.length,name:'Solving'})
    await task.pool<{solution:ReturnType<typeof solve>}>(puzzles.length,i=>({puzzle:i,player:chosen}),({solution},i)=>{
     results[i]=solution;showPos(solution.fen);advance(p=>({...p,done:p.done+1,nodes:p.nodes+solution.stats.nodes}))
    })
    const test={player:chosen.name,hash:await fingerprint(chosen),created:new Date().toISOString(),results}
    update(await saveVault({...s,reports:[test,...s.reports]}));historySet(0)
    advance(p=>({...p,name:'Suite complete'}));return
   }
   if(!valid)throw Error('Use an even game count from 4 to 10,000, a positive seed and 100–1,000,000 nodes')
   if(promotion&&(count<200||count>1000||!chosen.net||!generations.some(g=>g.id===left)||depth<2||nodes<1200))throw Error('Select a generation and use 200–1,000 games at depth ≥ 2 and ≥ 1,200 nodes')
   if(!learn&&count>1000)throw Error('Match limit is 1,000 games per trial')
   const a=learn&&!chosen.net?{name:'Seed '+seed,mode:'neural' as const,net:create(kind,seed)}:chosen
   const opponents=mix?[classic,champion,original,...generations.slice(0,3).map(g=>g.player)]:[]
   await task.games(s,{a,b:promotion?champion:rival,index:0,pool:learn?'train':pool,seed,offset:0,limit:{depth,nodes,ms:0,quiet:depth>1},legacyA:match&&!promotion&&oldA,legacyB:match&&!promotion&&oldB,cap:learn?192:300},count,a.net?.kind??kind,opponents)
   if(learn){select('')}
  }catch(e){if(!task.cancelled)handle(e)}finally{
   if(session.current===task){task.stop();session.current=null;running(false);pause(false)}
  }
 }
 async function importFile(file?:File){
  if(!file)return
  try{
   if(file.size>3000000)throw Error('Checkpoint too large')
   const g:Generation=JSON.parse(await file.text());await verify(g)
   const id=crypto.randomUUID(),name='G'+(generations.length+1)+' · imported'
   const imported={...g,id,source:'Import',created:new Date().toISOString(),player:{mode:'neural' as const,name,net:g.player.net}}
   update(await saveVault({...s,generations:[imported,...generations]}));select(id);warn('')
  }catch(e){handle(e)}
 }
 return <div className="lab">
 <div className="split labHeader"><div className="controls">{['Match','Learn','Tactics','Archive'].map(m=><button key={m} disabled={active} onClick={()=>tab(m)} aria-pressed={mode===m}>{m}</button>)}</div>
 <span><Trophy/> {champion.name} · Champion</span><span><Database/> {dataSize.toLocaleString('en-US')} positions</span></div>
 {error&&<button className="alert" onClick={()=>warn('')}>{error} ×</button>}
 <section className="labColumn">
 <h2><Activity/>{learn?'Neural training':tactics?'Tactical suite':historyMode?'Generations':'Model match'}</h2>
 <fieldset disabled={active} className="labStack">
 {match&&<label>Purpose<select aria-label="Purpose" value={pool} onChange={e=>{const p=e.target.value as Pool;setPool(p);if(p==='promotion'){setLeft(latest?.id??'class');setCount(200)}}}>
 <option value="validation">Validation</option><option value="promotion">Promotion</option><option value="audit">Independent audit</option></select></label>}
 {learn?selector('Start from',left,setLeft,true):!historyMode&&selector(promotion?'Candidate':'Model A',left,setLeft)}
 {match&&!promotion&&selector('Model B',right,setRight)}
 {match&&!promotion&&<div className="split"><label><input type="checkbox" checked={oldA} onChange={e=>setOldA(e.target.checked)}/> A · shortlist</label><label><input type="checkbox" checked={oldB} onChange={e=>setOldB(e.target.checked)}/> B · shortlist</label></div>}
 {match&&(oldA||oldB)&&!promotion&&<small>Shortlist uses the old 7 × replies policy, with its own node count. Diagnostic only.</small>}
 {promotion&&<small>Against {champion.name} · all pairs required · lower bound &gt; 50% · p ≤ {(.05/((s.attempts+1)*(s.attempts+2))).toPrecision(3)}</small>}
 {learn&&<>
 {left==='fresh'&&<label>Network<select value={kind} onChange={e=>setKind(e.target.value as Kind)}><option value="features">64 × 32 × 1</option><option value="sparse">773 × 32 × 1</option></select></label>}
 <label>Opponents<select value={mix?'mix':'self'} onChange={e=>setMix(e.target.value==='mix')}><option value="mix">Mixed population</option><option value="self">Frozen self</option></select></label>
 </>}
 {(match||learn)&&<>
 <div className="split">{(learn?[10,100,1000]:[40,200,1000]).map((n,i)=><button key={n} disabled={promotion&&n<200} aria-pressed={n===count} onClick={()=>setCount(n)}>{learn?n:['Quick','Standard','Deep'][i]}</button>)}</div>
 <div className="fieldPair"><label>Games<input aria-label="Games" type="number" step={2} min={4} max={learn?10000:1000} value={count} onChange={e=>setCount(+e.target.value)}/></label>
 <label>Seed<input aria-label="Seed" type="number" value={seed} onChange={e=>setSeed(+e.target.value)}/></label></div>
 <div className="fieldPair"><label>Depth<select aria-label="Search depth" value={depth} onChange={e=>setDepth(+e.target.value)}>{[1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}</select></label>
 <label>Nodes / turn<input aria-label="Nodes" type="number" value={nodes} onChange={e=>setNodes(+e.target.value)}/></label></div>
 </>}
 {!historyMode&&<>
 <label>CPU<select value={profile} onChange={e=>{setProfile(e.target.value);threadSet(profiles[e.target.value]??threads)}}>{Object.entries(profiles).map(([k,v])=><option value={k} key={k}>{k} · {v} {v===1?'worker':'workers'}</option>)}<option value="Manual">Manual</option></select></label>
 {profile==='Manual'&&<label>Workers<select aria-label="Workers" value={threads} onChange={e=>threadSet(+e.target.value)}>{Array.from({length:poolSize},(_,i)=><option key={i}>{i+1}</option>)}</select></label>}
 <button className="startLab" onClick={()=>start()}><Play/>{learn?'Train generation':tactics?'Run suite':promotion?'Test promotion':'Run match'}</button>
 </>}
 {tactics&&<><small>12 composed positions · independent of training · up to 150k nodes per puzzle.</small>
 <button onClick={()=>start('review')} disabled={!dataSize}>Review replay</button>
 <button onClick={()=>start('recheck')} disabled={!s.findings.length}>Recheck alternatives</button>
 <small>{corrected}</small></>}
 {historyMode&&<>
 <button onClick={()=>document.getElementById('labFile')?.click()}>Import checkpoint</button><input id="labFile" hidden type="file" accept=".json" onChange={e=>{void importFile(e.target.files?.[0]);e.target.value=''}}/>
 {s.champion&&<button onClick={async()=>{try{update(await saveVault({...s,champion:''}))}catch(e){handle(e)}}}>Restore protected v1</button>}
 {generations.map(g=><button key={g.id} aria-pressed={gen?.id===g.id} className="gen" onClick={()=>{select(g.id);inspecting(true)}}><b>{g.player.name}</b><small>{g.id===s.champion?'Champion':s.records.find(x=>x.config.pool==='promotion'&&x.config.a.name===g.player.name)?.decision??'Candidate'}</small></button>)}
 {!gen&&<small>Train a generation in Learn to begin.</small>}
 </>}
 </fieldset>
 {active&&<div className="controls"><button onClick={()=>{const t=session.current!;if(paused)t.resume();else t.paused=true;pause(!paused)}}>{paused?<Play/>:<Pause/>}{paused?'Resume':'Pause'}</button><button onClick={stop}><Square/>Stop</button></div>}
 </section>
 <div className="labCenter">
 <div className="split"><h2>{historyMode&&inspect?'Neural signals':paused?'Pausing after current games':progress.name}</h2><small>{progress.done} / {progress.total}</small></div>
 <div className="track"><i style={{width:100*progress.done/Math.max(1,progress.total)+'%'}}/></div>
 {historyMode&&inspect&&gen?<SignalView model={gen.player} fen={board.fen()} sign={1} tech={technical}/>:
 <div className="monitor"><Board c={board} side="b" orientation="w" locked play={()=>{}} demo end="" thinking={false} score={0} motion={false}/></div>}
 {historyMode?<div className="controls"><input aria-label="Position FEN" placeholder="Paste FEN" value={fen} onChange={e=>setFen(e.target.value)}/><button onClick={()=>{try{showPos(new Chess(fen||undefined).fen());inspecting(true)}catch{warn('Invalid FEN')}}}>Evaluate</button><button onClick={()=>inspecting(!inspect)}>{inspect?'Board':'Network'}</button>{inspect&&<button onClick={()=>showTechnical(!technical)}>{technical?'Visual':'Technical'}</button>}</div>:
 <div className="split"><small>{pos?'Position review':frame?'Game '+frame.game+' · ply '+frame.ply+' · '+frame.last+(progress.family?' · '+progress.family:''):'Waiting for a run'}</small>
 <b>{progress.w} W · {progress.d} D · {progress.l} L · {progress.u} capped</b></div>}
 <div className="labMetrics">{[['Raw games/s',progress.raw.toFixed(2)],['Total games/s',progress.elapsed?(progress.done*1000/progress.elapsed).toFixed(2):'—'],['Mean depth',progress.moves?(progress.depth/progress.moves).toFixed(2):'—'],['Nodes',progress.nodes.toLocaleString('en-US')]].map(([k,v])=><span key={k}>{k}<b>{v}</b></span>)}</div>
 </div>
 <section className="labColumn">
 {match&&<>
 <h2><Trophy/>Match archive</h2>
 {row?<><select aria-label="Match archive" value={row.id} onChange={e=>recordSet(e.target.value)}>{s.records.map(r=><option key={r.id} value={r.id}>{r.created.slice(0,16).replace('T',' ')} · {r.games} games · {r.decision}</option>)}</select><Summary row={row}/></>:<div className="labStack"><p>Play each opening with both colors.</p><small>Quick · 40 games<br/>Standard · 200 games<br/>Deep · 1,000 games</small><small>Only complete pairs contribute to the score. Capped games are reported separately.</small></div>}
 {pool==='audit'&&<small>Reserve this pool for final tests. Use a new seed.</small>}</>}
 {(historyMode||learn)&&<><h2><Database/>{historyMode?'Checkpoint':'Latest generation'}</h2>
 {(historyMode?gen:latest)?[historyMode?gen:latest].map(g=><div key={g.id} className="labStack">
 <div className="split"><b>{g.player.name}</b><small>{g.source}</small></div>
 <small>{g.created.slice(0,19).replace('T',' ')} UTC · {g.engine}<br/>Parent · {g.parent}</small>
 <span>{g.player.net!.params.length.toLocaleString('en-US')} parameters · seed {g.seed}</span>
 <span>{g.games} games · {(g.ms/1000).toFixed(1)} s</span>
 <span>{g.positions} train · {g.validation} validation</span>
 <span>Validation loss</span><b>{g.before.toFixed(6)} → {g.after.toFixed(6)}</b>
 <small>{g.steps} retained steps · rate {g.rate}<br/>SHA-256 · {g.hash.slice(0,18)}</small>
 <button disabled={active} onClick={()=>download(g)}><Download/>Export checkpoint</button>
 {historyMode&&<><button onClick={()=>{tab('Learn');setLeft(g.id)}}>Continue training</button>
 <button onClick={()=>{tab('Match');setLeft(g.id)}}>Compare in Match</button>
 {s.records.some(x=>x.hashA===g.hash&&x.decision==='Promoted')&&<button onClick={async()=>{try{update(await saveVault({...s,champion:g.id}))}catch(e){handle(e)}}}>Restore approved model</button>}</>}
 </div>):<p>Each batch saves a checkpoint. Only a successful promotion can replace the champion in Play.</p>}
 <small>Replay · {dataSize.toLocaleString('en-US')} / 100,000 positions</small></>}
 {tactics&&<><h2>Accuracy by motif</h2>
 {report&&<><select aria-label="Suite history" value={history} onChange={e=>historySet(+e.target.value)}>{s.reports.map((r,i)=><option key={r.created} value={i}>{r.player} · {r.results.filter(x=>x.pass).length}/{r.results.length} · {r.created.slice(11,19)}</option>)}</select>
 <div className="puzzles">{report.results.map(x=><button key={x.theme} onClick={()=>showPos(x.fen)} title={x.why+' · '+x.stats.depth+' ply'}><span>{x.theme}</span><b>{x.pass?'✓':'×'} {x.found}</b></button>)}</div>
 <button onClick={()=>download(report)}>Export report</button></>}
 {!report&&<small>Run the suite to see each move. Select a result to inspect its position.</small>}
 {!!s.findings.length&&<><h2>Review flags</h2><small>Deeper classical search · provisional</small>
 {s.findings.map(x=><button key={x.fen} onClick={()=>showPos(x.fen)}>{x.played} → {x.alternative} · {x.mate?'Mate line':x.loss+' cp'}</button>)}</>}</>}
 </section></div>
}
