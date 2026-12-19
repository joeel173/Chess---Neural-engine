// a1 = 0. Signed piece IDs P N B R Q K. Moves: from | to<<6 | promotion<<12.
export const bit=Array.from({length:64},(_,i)=>1n<<BigInt(i))
export const symbols=' pnbrqk',price=[0,100,320,333,500,925,0]
export const sq=(i:number)=>'abcdefgh'[i&7]+(1+(i>>3))
export const num=(s:string)=>s.charCodeAt(0)-97+8*(+s[1]-1)
export const uci=(m:number)=>sq(m&63)+sq(m>>6&63)+(symbols[m>>12]?.trim()||'')
export const code=(s:string)=>num(s)|(num(s.slice(2))<<6)|(Math.max(0,symbols.indexOf(s[4]))<<12)
const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
function reach(i:number,dx:number,dy:number){
 const x=(i&7)+dx,y=(i>>3)+dy
 return x>=0&&x<8&&y>=0&&y<8?x+8*y:-1
}
const rays=bit.map((_,i)=>dirs.map(([x,y])=>{
 const row:number[]=[]
 for(let a=reach(i,x,y);a>=0;a=reach(a,x,y))row.push(a)
 return row
}))
const kings=rays.map(row=>row.flatMap(r=>r.slice(0,1)))
const knights=bit.map((_,i)=>dirs.slice(4).flatMap(([x,y])=>[reach(i,x*2,y),reach(i,x,y*2)]).filter(a=>a>=0))
const pawns=[1,-1].map(s=>bit.map((_,i)=>[reach(i,1,s),reach(i,-1,s)].filter(a=>a>=0)))
const masks=(list:number[][])=>list.map(r=>r.reduce((n,i)=>n|bit[i],0n))
const km=masks(kings),nm=masks(knights),pm=pawns.map(masks)
let seed=156978137n
const z=Array.from({length:1024},()=>{seed=BigInt.asUintN(64,seed*6364136223846793005n+1442695040888963407n);return seed^(seed>>26n)})
const rights=new Uint8Array(64).fill(15)
for(const [square,mask] of [[0,2],[4,3],[7,1],[56,8],[60,12],[63,4]])rights[square]^=mask
type Undo={m:number,p:number,captured:number,at:number,castle:number,ep:number,half:number,key:bigint}
export class Position{
 b=new Int8Array(64)
 pieces=Array<bigint>(13).fill(0n)
 occ=[0n,0n]
 king=[-1,-1]
 side=1;castle=0;ep=-1;half=0;full=1;hash=0n;material=0
 stack:Undo[]=[]
 history:bigint[]=[]
 constructor(fen:string){
  const [layout,turn,castling,ep,half,full]=fen.split(' ')
  let i=56
  for(const c of layout){
   if(c==='/')i-=16
   else if(c<='8')i+=+c
   else this.set(i++,symbols.indexOf(c.toLowerCase())*(c===c.toUpperCase()?1:-1))
  }
  this.side=turn==='w'?1:-1
  for(const c of castling)if(c!=='-')this.castle|=1<<'KQkq'.indexOf(c)
  this.ep=ep==='-'?-1:num(ep)
  this.half=+half;this.full=+full
  this.hash^=this.stateKey()
  this.history=[this.hash]
 }
 private stateKey(){return z[840+this.castle]^z[860+this.ep+1]^(this.side===1?0n:z[940])}
 private set(i:number,p:number){
  const old=this.b[i]
  if(old){this.hash^=z[(old+6)*64+i];this.pieces[old+6]^=bit[i];this.occ[+(old<0)]^=bit[i];this.material-=Math.sign(old)*price[Math.abs(old)]}
  this.b[i]=p
  if(p){
   this.hash^=z[(p+6)*64+i];this.pieces[p+6]|=bit[i];this.occ[+(p<0)]|=bit[i];this.material+=Math.sign(p)*price[Math.abs(p)]
   if(Math.abs(p)===6)this.king[+(p<0)]=i
  }
 }
 fen(){
  let s=''
  for(let y=7;y>=0;y--){
   let n=0
   for(let x=0;x<8;x++){
    const p=this.b[8*y+x]
    if(!p){n++;continue}
    if(n){s+=n;n=0}
    s+=p>0?symbols[p].toUpperCase():symbols[-p]
   }
   if(n)s+=n
   if(y)s+='/'
  }
  return [s,this.side>0?'w':'b',[...'KQkq'].filter((_,j)=>this.castle&(1<<j)).join('')||'-',this.ep<0?'-':sq(this.ep),this.half,this.full].join(' ')
 }
 attacks(i:number,by:number){
  if((nm[i]&this.pieces[6+2*by])||(km[i]&this.pieces[6+6*by])||(pm[+(by>0)][i]&this.pieces[6+by]))return true
  for(let d=0;d<8;d++)for(const j of rays[i][d]){
   const p=this.b[j]*by
   if(!p)continue
   if(p===5||p===(d<4?4:3))return true
   break
  }
  return false
 }
 check(s=this.side){return this.attacks(this.king[+(s<0)],-s)}
 make(m:number){
  const a=m&63,t=m>>6&63,p=this.b[a],s=this.side
  const at=Math.abs(p)===1&&t===this.ep?t-8*s:t,captured=this.b[at]
  this.stack.push({m,p,captured,at,castle:this.castle,ep:this.ep,half:this.half,key:this.hash})
  this.hash^=this.stateKey()
  if(at!==t)this.set(at,0)
  this.set(a,0);this.set(t,m>>12?(m>>12)*s:p)
  if(Math.abs(p)===6&&Math.abs(t-a)===2){
   const f=t>a?a+3:a-4
   this.set(f,0);this.set((a+t)/2,4*s)
  }
  this.castle&=rights[a]&rights[t]
  this.ep=-1
  if(Math.abs(p)===1&&Math.abs(t-a)===16){
   const middle=(t+a)/2
   // Only a legal en-passant capture changes repetition identity.
   for(const j of pawns[+(s<0)][middle])if(this.b[j]===-s){
    this.set(j,0);this.set(t,0);this.set(middle,-s)
    const legal=!this.check(-s)
    this.set(middle,0);this.set(t,p);this.set(j,-s)
    if(legal){this.ep=middle;break}
   }
  }
  this.half=captured||Math.abs(p)===1?0:this.half+1
  if(s<0)this.full++
  this.side=-s;this.hash^=this.stateKey();this.history.push(this.hash)
 }
 undo(){
  const {m,p,captured,at,castle,ep,half,key}=this.stack.pop()!
  const a=m&63,t=m>>6&63
  this.side=-this.side
  if(this.side<0)this.full--
  this.set(t,0);this.set(a,p);if(captured)this.set(at,captured)
  if(Math.abs(p)===6&&Math.abs(t-a)===2){
   this.set((a+t)/2,0);this.set(t>a?a+3:a-4,this.side*4)
  }
  this.castle=castle;this.ep=ep;this.half=half;this.hash=key;this.history.pop()
 }
 moves(){
  const list:number[]=[],s=this.side,b=this.b,us=+(s<0)
  const add=(a:number,t:number,promo=0)=>{
   const m=a|t<<6|promo<<12
   // Lightweight legality probe. Only the mailbox, king and attack masks matter here.
   const p=b[a],at=p===s&&t===this.ep?t-8*s:t,v=b[at]
   if(at!==t)this.set(at,0)
   this.set(a,0);this.set(t,p)
   const ok=!this.check(s)
   this.set(t,0);this.set(a,p);if(v)this.set(at,v)
   if(ok)list.push(m)
  }
  for(let a=0;a<64;a++){
   const p=b[a]*s
   if(p<=0)continue
   if(p===1){
    const t=a+8*s,up=t<8||t>=56
    if(!b[t]){
     if(up)for(let k=5;k>=2;k--)add(a,t,k)
     else{add(a,t);if((a>>3)===(us?6:1)&&!b[a+s*16])add(a,a+s*16)}
    }
    for(const j of pawns[us][a])if(b[j]*s<0||j===this.ep){
     if(up)for(let k=5;k>=2;k--)add(a,j,k)
     else add(a,j)
    }
   }else if(p===2||p===6){
    for(const t of p===2?knights[a]:kings[a])if(b[t]*s<=0)add(a,t)
    if(p===6&&a===(us?60:4)&&this.castle&&!this.check()){
     if((this.castle&(us?4:1))&&b[a+3]===4*s&&!b[a+1]&&!b[a+2]&&!this.attacks(a+1,-s))add(a,a+2)
     if((this.castle&(us?8:2))&&b[a-4]===4*s&&!b[a-1]&&!b[a-2]&&!b[a-3]&&!this.attacks(a-1,-s))add(a,a-2)
    }
   }else for(let d=p===3?4:0;d<(p===4?4:8);d++)for(const j of rays[a][d]){
    if(b[j]*s>0)break
    add(a,j);if(b[j])break
   }
  }
  return list
 }
 repetitions(){
  let n=0
  for(let i=this.history.length-1;i>=Math.max(0,this.history.length-this.half-1);i-=2)if(this.history[i]===this.hash)n++
  return n
 }
 drawn(){
  if(this.half>=100||this.repetitions()>=3)return true
  if(this.pieces[5]|this.pieces[7]|this.pieces[2]|this.pieces[10]|this.pieces[1]|this.pieces[11])return false
  const bishops=this.pieces[3]|this.pieces[9],knights=this.pieces[4]|this.pieces[8],both=bishops|knights
  if(!(both&(both-1n)))return true
  const dark=0xaa55aa55aa55aa55n
  return !knights&&(!(bishops&dark)||!(bishops&~dark))
 }
}
export function perft(b:Position,n:number):number{
 if(!n)return 1
 const list=b.moves()
 if(n===1)return list.length
 let total=0
 for(const m of list){b.make(m);total+=perft(b,n-1);b.undo()}
 return total
}
