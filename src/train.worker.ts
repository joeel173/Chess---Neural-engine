import {play,type Model} from './training'
import {qualify,interval} from './protection'
let m:Model,task:ReturnType<typeof play>|undefined,validation:ReturnType<typeof qualify>|undefined
let active=false,timer=0,limit=0,episodes=0,since=0,speed=0,posted=0,last='',frame:any,dirty=false,visible=true,complete=false
let pendingModel:Model|null=null,completeRun=false
const ended=()=>!!((limit&&m.round-m.cut>=limit)||(episodes&&m.round>=episodes))
function publish(now:number,force=false){
 if(force||now-posted>=(speed?35:100)){
  self.postMessage({model:dirty||force?m:undefined,frame:visible&&!validation?frame:null,last,complete,done:completeRun,elapsed:m.elapsed,validation:!!validation})
  posted=now;dirty=false
 }
}
function tick(){
 if(!active)return
 const start=performance.now()
 try{
  do{
   if(validation){
    const r=validation.next()
    if(r.done){
     const elapsed=m.elapsed
     m={...r.value,elapsed}
     validation=undefined;dirty=true
     completeRun=ended()
     if(completeRun)active=false
    }else{
     m.guard={...m.guard,progress:r.value.progress,decision:r.value.label}
     dirty=true
    }
   }else{
    task??=play(m)
    const r=task.next()
    complete=false
    if(r.done){
     const n=r.value
     last=n.cut>m.cut?'Discarded':n.white>m.white?'White wins':n.black>m.black?'Black wins':'Draw'
     if(n.cut===m.cut)n.trained=Date.now()
     const elapsed=m.elapsed
     m={...n,elapsed};task=undefined;dirty=true;complete=true
     const changed=m.guard.candidate.some((v,i)=>v!==m.guard.champion[i])
     if(changed&&(m.round-m.cut-m.guard.checked>=interval||ended()&&m.round-m.cut>m.guard.checked)){
      validation=qualify(m)
      m.guard={...m.guard,decision:'Validation · preparing',progress:0}
     }else if(ended()){completeRun=true;active=false}
    }else frame=r.value
   }
   if((speed&&!validation)||!active)break
  }while(performance.now()-start<20)
  const now=performance.now()
  m.elapsed+=now-since;since=now
  publish(now,!active)
  if(active)timer=self.setTimeout(tick,validation||!speed?0:complete?Math.max(1,100/speed):Math.max(1,370/speed-(now-start)))
 }catch(e){active=false;self.postMessage({error:String(e)})}
}
self.onmessage=({data:d})=>{
 if(d.visible!==undefined)visible=d.visible
 if(d.speed!==undefined)speed=d.speed
 if(d.active===undefined)return
 clearTimeout(timer)
 if(d.model){m=d.model;task=undefined;validation=undefined;completeRun=false}
 if(active&&m)m.elapsed+=performance.now()-since
 active=d.active;limit=d.limit;episodes=d.episodes;since=performance.now()
 if(active)tick()
 else publish(since,true)
}
