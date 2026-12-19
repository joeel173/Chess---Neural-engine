import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {Chess} from 'chess.js'
export function parse(line:string,sign:number){
 const value=line.match(/\bscore (cp|mate) (-?\d+)\b/)
 const pv=line.match(/\bpv ((?:[a-h][1-8][a-h][1-8][qrbn]?\s*)+)/)
 if(!value||!pv||/upperbound|lowerbound/.test(line))return
 const mate=value[1]==='mate'?Number(value[2])*sign:null
 const cp=mate===null?Number(value[2])*sign:Math.sign(mate)*(30000-Math.min(999,Math.abs(mate)*2))
 return {rank:Number(line.match(/multipv (\d+)/)?.[1]??1),cp,mate,pv:pv[1].trim().split(/\s+/),depth:Number(line.match(/depth (\d+)/)?.[1]??0)}
}
export async function connect(path:string,args:string[]=[],multi=1){
 const child=spawn(path,args,{windowsHide:true,shell:false,stdio:['pipe','pipe','ignore']})
 const rl=createInterface({input:child.stdout})
 let fail:(e:Error)=>void=()=>{},receive:(s:string)=>void=()=>{},name='UCI',dead=false
 const stop=()=>{dead=true;rl.close();child.kill()}
 const close=(e:Error)=>{dead=true;fail(e)}
 child.on('error',close);child.on('exit',()=>close(Error('Engine closed')));child.stdin.on('error',close)
 rl.on('line',line=>{if(line.startsWith('id name '))name=line.slice(8,100);receive(line)})
 const command=(cmd:string,until:string,onLine?:(line:string)=>void)=>new Promise<string>((ok,bad)=>{
  if(dead)return bad(Error('Engine unavailable'))
  const timer=setTimeout(()=>{stop();bad(Error('UCI timeout'))},45000)
  fail=e=>{clearTimeout(timer);bad(e)}
  receive=line=>{onLine?.(line);if(line.startsWith(until)){clearTimeout(timer);receive=()=>{};ok(line)}}
  child.stdin.write(cmd+'\n')
 })
 try{
  await command('uci','uciok')
  await command('setoption name Threads value 1\nsetoption name Hash value 32\nsetoption name MultiPV value '+multi+'\nisready','readyok')
 }catch(e){stop();throw e}
 return {name,stop,async analyse(c:Chess,nodes:number,reset=true){
  if(reset)await command('ucinewgame\nisready','readyok')
  const rows=new Map<number,NonNullable<ReturnType<typeof parse>>>()
  const history=c.history({verbose:true})
  const position=(history[0]?.before??c.fen())+(history.length?' moves '+history.map(m=>m.lan).join(' '):'')
  const done=await command('position fen '+position+'\ngo nodes '+nodes,'bestmove ',line=>{
   const item=parse(line,c.turn()==='w'?1:-1)
   if(item)rows.set(item.rank,item)
  })
  const best=done.split(/\s+/)[1]
  if(!c.moves({verbose:true}).some(m=>m.lan===best))throw Error('Illegal UCI reply')
  const top=rows.get(1)
  if(!top||top.pv[0]!==best)throw Error('No matching exact evaluation')
  return {best,score:top.cp,lines:[...rows.values()].sort((a,b)=>a.rank-b.rank)}
 }}
}
