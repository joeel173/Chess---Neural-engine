import {validate,rng,type Example} from './neural'
import type {Player} from './evaluation'
import type {paired,Match,Job} from './arena'
import type {review,solve} from './tactics'
export type Finding=NonNullable<ReturnType<typeof review>>
export type Generation={id:string,parent:string,created:string,engine:string,hash:string,player:Player,seed:number,games:number,positions:number,ms:number,before:number,after:number,steps:number,rate:number,validation:number,recipe:string,source:string,dataset:string}
export type RecordRow={id:string,config:Job,hashA:string,hashB:string,engine:string,created:string,games:number,elapsed:number,decision:string,summary:ReturnType<typeof paired>,attempt:number,threads:number}
type Block={id:string,count:number}
export type Store={format:1,champion:string,attempts:number,records:RecordRow[],generations:Generation[],blocks:Block[],offset:number,findings:Finding[],reports:{player:string,hash:string,created:string,results:ReturnType<typeof solve>[]}[]}
const db=new Promise<IDBDatabase>((ok,fail)=>{
 const req=indexedDB.open('chess-arena',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('lab')
 req.onsuccess=()=>ok(req.result)
 req.onerror=()=>fail(req.error)
})
async function read<T>(id:string){
 const store=(await db).transaction('lab').objectStore('lab')
 return new Promise<T>((ok,fail)=>{
  const req=store.get(id);req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error)
 })
}
export async function hash(x:unknown){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x)))
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}
export const fingerprint=(p:Player)=>hash(p.net??p.weights??p.mode)
export async function verify(g:Generation){
 if(g.engine!=='arena-1.0'||g.player.mode!=='neural'||!g.player.net||!Number.isFinite(g.after))throw Error('Unsupported checkpoint')
 if(![g.created,g.parent,g.hash,g.dataset,g.recipe,g.source].every(v=>typeof v==='string'&&v.length<5000)||
 ![g.games,g.positions,g.validation,g.seed,g.before,g.steps,g.rate,g.ms].every(v=>Number.isFinite(v)&&v>=0))throw Error('Invalid metadata')
 validate(g.player.net)
 if(await fingerprint(g.player)!==g.hash)throw Error('Checksum mismatch')
}
export async function loadVault():Promise<Store>{
 const s=await read<Store>('state')
 if(!s)return {format:1,champion:'',attempts:0,records:[],generations:[],blocks:[],offset:0,findings:[],reports:[]}
 if(s.format!==1)throw Error('Unsupported archive')
 await Promise.all(s.generations.map(verify))
 if(s.champion&&!s.records.some(x=>x.decision==='Promoted'&&x.hashA===s.generations.find(g=>g.id===s.champion)?.hash))throw Error('No matching promotion')
 return s
}
// Groups and metadata share the same transaction. An interrupted write never replaces the previous checkpoint.
export async function saveVault(next:Store,extra?:{games?:Match[],data?:Example[],id:string}){
 const tx=(await db).transaction('lab','readwrite'),store=tx.objectStore('lab')
 const blocks=next.blocks.slice()
 if(extra?.games)store.put(extra.games,'games/'+extra.id)
 if(extra?.data?.length){
  blocks.push({id:extra.id,count:extra.data.length});store.put(extra.data,'samples/'+extra.id)
  let n=blocks.reduce((a,b)=>a+b.count,0)
  while(n>100000&&blocks.length>1){const drop=blocks.shift()!;n-=drop.count;store.delete('samples/'+drop.id)}
 }
 const result={...next,blocks}
 store.put(result,'state')
 await new Promise<void>((ok,fail)=>{tx.oncomplete=()=>ok();tx.onabort=()=>fail(tx.error??Error('Archive write failed'))})
 return result
}
export const archive=(id:string)=>read<Match[]>('games/'+id)
export async function replay(s:Store,seed:number){
 const random=rng(seed),blocks=s.blocks.slice(-16)
 const data:Example[]=[]
 for(const b of blocks){
  const part=await read<Example[]>('samples/'+b.id)
  for(let i=0;i<Math.min(256,part.length);i++)data.push(part[Math.floor(random()*part.length)])
 }
 return data
}
export function batch(rows:Example[],seed:number){
 const seen=new Set<string>(),random=rng(seed)
 const buckets:Example[][]=[[],[],[],[]]
 // Reserve holdout positions before deduplicating training examples.
 for(const hold of [true,false])for(const x of rows){
  if(x.game.startsWith('hold/')!==hold)continue
  const key=x.fen.split(' ').slice(0,4).join(' ')
  if(seen.has(key))continue
  seen.add(key);buckets[hold?3:x.phase==='opening'?0:x.phase==='middle'?1:2].push(x)
 }
 return buckets.flatMap((b,i)=>{
  for(let j=b.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[b[j],b[k]]=[b[k],b[j]]}
  return b.slice(0,i===3?1500:2500)
 })
}
export function download(data:unknown,pgn=false){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([pgn?String(data):JSON.stringify(data,null,2)],{type:pgn?'application/x-chess-pgn':'application/json'}))
 a.download='Chess-'+Date.now()+(pgn?'.pgn':'.json');a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
