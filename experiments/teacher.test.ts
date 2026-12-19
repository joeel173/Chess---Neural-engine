import {it} from 'vitest'
import {Chess} from 'chess.js'
import {writeFileSync,readFileSync} from 'node:fs'
import {isAbsolute} from 'node:path'
import {createHash} from 'node:crypto'
import {connect} from './uci'
import {classic} from '../src/engine/evaluation'
import {opening,compete,paired,type Match} from '../src/engine/arena'
import {train,create,type Example} from '../src/engine/neural'
import {rootFrom} from '../src/engine/play'
import {analyse} from '../src/engine/search'
import {uci} from '../src/engine/board'
const path=process.env.CHESS_UCI??'',mode=process.env.CHESS_TASK??'supervised'
const digest=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
it.skipIf(!path)('local teacher or independent opponent',async()=>{
 if(!isAbsolute(path)||!['hybrid','supervised','opponent'].includes(mode))throw Error('Provide an absolute trusted executable and a valid mode')
 const seed=Number(process.env.CHESS_SEED??9101),nodes=Number(process.env.CHESS_NODES??3000),count=Number(process.env.CHESS_GAMES??10)
 if(![seed,nodes,count].every(Number.isSafeInteger)||nodes<100||nodes>1000000||count<4||count>1000||count%2)throw Error('Invalid limits')
 const api=await connect(path,[],mode==='opponent'?1:3)
 const t=performance.now(),id=Date.now(),created=new Date().toISOString()
 const meta={mode,seed,nodes,count,name:api.name,sha256:createHash('sha256').update(readFileSync(path)).digest('hex')}
 try{
  if(mode==='opponent'){
   const file=process.env.CHESS_MODEL??'Modelos/Research-731.json'
   const g=JSON.parse(readFileSync(file,'utf8'))
   if(g.hash!==digest(g.player.net))throw Error('Checkpoint mismatch')
   const games:Match[]=[]
   for(let index=0;index<count;index++){
    const c=new Chess(),start=opening('audit',index>>1,seed),own=index%2?'b':'w'
    for(const m of start.moves)c.move(m)
    const key=c.fen(),moves:string[]=[]
    let first=true
    while(!c.isGameOver()&&moves.length<240){
     let move:string
     if(c.turn()===own)move=uci(analyse(rootFrom(c),g.player,{depth:12,nodes,ms:0}).lines[0].move)
     else{move=(await api.analyse(c,nodes,first)).best;first=false}
     c.move(move);moves.push(move)
    }
    const result=!c.isGameOver()?'U':!c.isCheckmate()?'D':c.turn()===own?'L':'W'
    const tag=result==='U'?'*':result==='D'?'1/2-1/2':c.turn()==='b'?'1-0':'0-1'
    c.header('White',own==='w'?g.player.name:api.name,'Black',own==='b'?g.player.name:api.name,'Result',tag)
    games.push({index,result,moves,opening:key,family:start.family,pgn:c.pgn()} as Match)
   }
   writeFileSync('experiments/opponent-'+id+'.json',JSON.stringify({meta,model:g.hash,summary:paired(games,seed),games},null,2))
   return
  }
  const data:Example[]=[],labels=[]
  for(let index=0;index<count;index++){
   const m=compete({index,seed,a:classic,b:classic,limit:{nodes:300,depth:1,quiet:false,ms:0},pool:'train',cap:128,offset:0,hold:(index>>1)%5===0})
   for(const e of m.examples.filter((_,i)=>i%6===0)){
    const info=await api.analyse(new Chess(e.fen),nodes)
    const target=Math.tanh(info.score/400)
    data.push({...e,score:info.score,source:'teacher',chosen:info.best,target:mode==='hybrid'?.7*target+.3*e.target:target})
    labels.push(info)
   }
  }
  const fit=train(create('features',seed),data,seed)
  const g={id:String(id),parent:'Seed '+seed,engine:'arena-1.0',source:mode,created,player:{mode:'neural',name:'Teacher '+id,net:fit.net},hash:digest(fit.net),seed,games:count,positions:fit.train,
   ms:performance.now()-t,before:fit.before,after:fit.after,steps:fit.steps,rate:.002,validation:fit.validation,recipe:JSON.stringify(meta),dataset:digest(data)}
  writeFileSync('experiments/teacher-'+id+'.json',JSON.stringify({meta,data,labels}))
  writeFileSync('Modelos/Teacher-'+id+'.json',JSON.stringify(g,null,2))
 }finally{api.stop()}
},86400000)
