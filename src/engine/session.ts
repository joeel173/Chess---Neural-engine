import {type Job,type Frame,type Match,paired,verdict,version} from './arena'
import {type Store,type Generation,type RecordRow,saveVault,hash,fingerprint,replay,batch} from './vault'
import {create,type Example, type train} from './neural'
import {classic,type Player,type Kind} from './evaluation'
export type Progress={done:number,total:number,elapsed:number,raw:number,moves:number,nodes:number,depth:number,name:string,w:number,d:number,l:number,u:number,family:string}
export const empty:Progress={done:0,total:0,elapsed:0,raw:0,moves:0,nodes:0,depth:0,name:'Ready',w:0,d:0,l:0,u:0,family:''}
export class Session{
 champion?:()=>Player
 cancelled=false
 paused=false
 waiting=new Set<()=>void>()
 workers=new Set<Worker>()
 lastFrame=0
 constructor(public threads:number,public show:()=>boolean,public frame:(f:Frame)=>void,public progress:(s:Progress)=>void,public save:(s:Store)=>void){}
 resume(){this.paused=false;for(const fn of this.waiting)fn();this.waiting.clear()}
 stop(){this.cancelled=true;this.resume();for(const w of this.workers)w.terminate()}
 check(){if(this.cancelled)throw Error('Stopped')}
 async pool<T>(n:number,request:(i:number)=>object,onResult:(r:T,i:number)=>void){
  let index=0
  const loop=async(id:number)=>{
   const w=new Worker(new URL('./arena.worker.ts',import.meta.url),{type:'module'})
   this.workers.add(w)
   try{
    while(index<n){
     if(this.paused)await new Promise<void>(ok=>this.waiting.add(ok))
     this.check()
     if(index>=n)break
     const i=index++
     const value=await new Promise<T>((ok,fail)=>{
      w.onerror=e=>fail(Error(e.message))
      w.onmessage=({data})=>{
       if(data.error)fail(Error(data.error))
       else if(data.frame){
        if(this.show()&&performance.now()-this.lastFrame>100){this.frame(data.frame);this.lastFrame=performance.now()}
       }else ok(data)
      }
      w.postMessage({...request(i),show:id===0&&this.show()})
     })
     this.check();onResult(value,i)
    }
   }finally{w.terminate();this.workers.delete(w)}
  }
  await Promise.all(Array.from({length:Math.min(this.threads,n)},(_,i)=>loop(i)))
 }
 async games(store:Store,job:Job,total:number,kind:Kind,opponents:Player[],teacher:Example[]=[]){
  const learn=job.pool==='train',start=performance.now()
  const prog={...empty,total,name:learn?'Collecting positions':'Evaluating'}
  let s=store,done=0,net=job.a.net??create(kind,job.seed),parent=job.a.name,rawMs=0
  const now=()=>performance.now()-start
  const emit=()=>{prog.elapsed=now();this.progress({...prog})}
  const hashB=await fingerprint(job.b),hashA=await fingerprint(job.a)
  emit()
  if(job.pool==='promotion'){
   this.check()
   s=await saveVault({...s,attempts:s.attempts+1});this.save(s)
  }
  if(job.pool==='audit'){
   if(s.records.some(x=>x.config.pool==='audit'&&x.config.seed===job.seed))throw Error('This audit seed is already in the archive')
  }
  while(done<total){
   const count=learn?(total-done===102?98:Math.min(100,total-done)):total
   const genStart=performance.now(),seed=job.seed+done
   const matches:Match[]=[],candidate:Player={name:parent,mode:'neural',net}
   const offset=learn?s.offset:0
   const plan=(i:number):Job=>{
    if(!learn)return {...job,index:i}
    const pair=i>>1,hold=pair%5===0
    const endgames=['8/2p5/1p1k4/5rp1/3P4/4K1P1/5P2/2R5 w - - 0 1','8/5p2/3k2p1/2p5/2P5/3K4/4P1P1/8 b - - 0 1']
    return {...job,seed,index:i,hold,offset,a:candidate,b:hold?classic:opponents[(offset+pair)%opponents.length]??candidate,
     startFen:!hold&&pair%9===4?endgames[(pair+offset)%2]:undefined}
   }
   await this.pool<{match:Match}>(count,i=>({job:plan(i)}),({match:m},i)=>{
    matches[i]=m;prog.done++;prog.family=m.family;prog.nodes+=m.nodes;prog.depth+=m.depth;prog.moves+=m.moves.length
    if(m.result==='W')prog.w++;else if(m.result==='D')prog.d++;else if(m.result==='L')prog.l++;else prog.u++
    if(this.show()&&m.last&&performance.now()-this.lastFrame>100){this.frame({...m.last,game:done+i+1});this.lastFrame=performance.now()}
    prog.raw=prog.done*1000/(rawMs+performance.now()-genStart)
    emit()
   })
   rawMs+=performance.now()-genStart
   if(matches.at(-1)?.last)this.frame(matches.at(-1)!.last!)
   const id=crypto.randomUUID(),created=new Date().toISOString()
   if(!learn){
    const summary=paired(matches,seed)
    const stale=this.champion&&await fingerprint(this.champion())!==hashB
    const decision=job.pool==='promotion'?stale?'Opponent changed':verdict(summary,total,s.attempts):'Diagnostic'
    const row:RecordRow={id,config:job,hashA,hashB,engine:version,created,games:total,elapsed:now(),decision,summary,attempt:s.attempts,threads:this.threads}
    const winner=s.generations.find(x=>x.hash===hashA&&x.player.name===job.a.name)
    this.check()
    s=await saveVault({...s,records:[row,...s.records],champion:decision==='Promoted'&&winner?winner.id:s.champion},{id,games:matches})
    this.save(s);prog.name=decision;emit();return
   }
   prog.name='Fitting · validating';emit()
   const fresh=matches.flatMap(m=>m.examples)
   const data=batch([...fresh,...teacher,...await replay(s,seed)],seed)
   const rate=s.generations.slice(0,2).filter(g=>g.steps===0).length===2?.0005:.002
   let fit!:ReturnType<typeof train>
   await this.pool<{fit:typeof fit}>(1,()=>({fit:{net,data,seed,rate}}),v=>{fit=v.fit})
   net=fit.net
   const name='G'+(s.generations.length+1)+' · '+net.kind
   const g:Generation={id,created,engine:version,player:{mode:'neural',name,net},hash:await hash(net),parent,seed,games:count,positions:fit.train,
    ms:performance.now()-genStart,before:fit.before,after:fit.after,steps:fit.steps,rate,validation:fit.validation,source:teacher.length?'Hybrid':'Self-play',
    recipe:JSON.stringify({offset,seed,limit:job.limit,cap:job.cap,threads:this.threads,opponents:await Promise.all(opponents.map(fingerprint)),epochs:5,lambda:.75,gamma:.997,batch:32}),dataset:await hash(data)}
   this.check()
   s=await saveVault({...s,offset:offset+Math.ceil(count/2),generations:[g,...s.generations]},{data:fresh,id})
   this.save(s);parent=name;done+=count;prog.name=done===total?'Checkpoint saved':'Collecting positions';emit()
  }
 }
}
