import {Position,price} from './board'
import {value} from '../fast'
export type Kind='features'|'sparse'
export type Net={kind:Kind,width:number,params:number[]}
export type Player={name:string,mode:'classic'|'legacy'|'neural',weights?:number[],net?:Net}
export const classic:Player={name:'Classical',mode:'classic'}
export const featureNames=['Material','Pawn structure','Piece activity','King cover','Pressure','Endgame']
const weights=[100,12,6,12,5,9]
const steps=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
const knight=steps.slice(4).flatMap(([x,y])=>[[x*2,y],[x,y*2]])
const dist=(a:number,b:number)=>Math.max(Math.abs((a&7)-(b&7)),Math.abs((a>>3)-(b>>3)))
// All scalar features are white minus black. First six carry the classical evaluation.
export function describe(p:Position){
 const v=new Float64Array(64),b=p.b,files=new Uint8Array(16),attack=new Uint8Array(128)
 let phase=0
 const bishops=[0,0]
 for(let i=0;i<64;i++){
  const t=Math.abs(b[i]),k=+(b[i]<0)
  if(t===1)files[k*8+(i&7)]++
  if(t===3)bishops[k]++
  phase+=t===5?4:t===4?2:t===2||t===3?1:0
 }
 const early=Math.min(1,phase/24)
 v[0]=p.material/100
 for(let i=0;i<64;i++){
  if(!b[i])continue
  const s=Math.sign(b[i]),k=+(s<0),t=Math.abs(b[i]),x=i&7,y=i>>3,r=k?7-y:y
  const center=3.5-(Math.abs(3.5-x)+Math.abs(3.5-y))/2
  v[5+t]+=s
  v[12+t]+=s*center/4
  v[19+t]+=s*r/7
  v[26+r]+=s/4
  v[34+x]+=s/4
  let mob=0,pressure=0
  for(const [a,d] of t===2?knight:steps){
   if(t===1&&(!a||d!==s)||t===3&&a*d===0||t===4&&a*d!==0)continue
   for(let u=x+a,z=y+d;u>=0&&u<8&&z>=0&&z<8;u+=a,z+=d){
    const j=u+8*z
    attack[k*64+j]++
    if(b[j]*s<=0)mob++
    if(dist(j,p.king[1-k])<=1)pressure++
    if(b[j]||t===1||t===2||t===6)break
   }
  }
  v[42+t]+=s*mob/10
  v[49+t]+=s*pressure/4
  v[4]+=s*pressure*(.35+early*.5)
  if(t===1){
   const f=k*8+x
   const isolated=!(x&&files[f-1]||x<7&&files[f+1])
   const doubled=files[f]>1
   let passed=true,linked=false
   for(let u=Math.max(x-1,0);u<=Math.min(7,x+1);u++){
    if(x!==u&&(b[u+y*8]===s||b[u+(y-s)*8]===s))linked=true
    for(let j=y+s;j>=0&&j<8;j+=s)if(b[u+j*8]===-s)passed=false
   }
   v[56]+=s*+isolated;v[57]+=s*+doubled;v[58]+=s*+passed;v[59]+=s*+linked
   v[1]+=s*(.22*r+.19*center-+isolated-.65*+doubled+.45*+linked)
   if(passed)v[5]+=s*(r*r/6)*(1.9-early)
  }else if(t===6){
   let cover=0
   for(let u=Math.max(x-1,0);u<=Math.min(7,x+1);u++)if(b[u+(y+s)*8]===s)cover++
   v[3]+=s*early*(cover-.72*center+(r===0&&(x===2||x===6)?1:0))
   v[5]+=s*(1-early)*center*1.6
   v[60]+=s*cover
  }else{
   v[2]+=s*(mob*(t===5?.18:.48)+(t<=3?1.7*center-2*early*+(r===0):0))
   if(t===4){const open=!files[k*8+x];v[2]+=s*((open?(files[(1-k)*8+x]?2:4):0)+(r===6?3:0));v[61]+=s*+open}
  }
 }
 for(let i=0;i<64;i++){
  const s=Math.sign(b[i]),k=+(s<0)
  if(!s||Math.abs(b[i])===6)continue
  const own=attack[k*64+i],opp=attack[(1-k)*64+i]
  if(opp){v[4]-=s*price[Math.abs(b[i])]*(own?.001:.006);v[62]-=s*+!own}
 }
 v[63]=+ (bishops[0]>=2)- +(bishops[1]>=2)
 v[2]+=v[63]*5
 return v
}
export function base(v:Float64Array){let score=0;for(let i=0;i<6;i++)score+=weights[i]*v[i];return Math.round(score)}
export function input(p:Position,kind:Kind,v:Float64Array,sign:number){
 const a=new Float64Array(kind==='features'?64:773)
 if(kind==='features'){for(let i=0;i<64;i++)a[i]=Math.tanh(v[i]*sign/(i<6?8:3))}
 else{
  for(let i=0;i<64;i++)if(p.b[i]){
   const q=p.b[i]*sign
   a[((q<0?6:0)+Math.abs(q)-1)*64+(sign===1?i:i^56)]=1
  }
  a[768]=p.side*sign
  for(let i=0;i<4;i++)a[769+i]=+(!!(p.castle&(1<<(sign===1?i:i^2))))
 }
 return a
}
export function forward(n:Net,x:Float64Array){
 const h=new Float64Array(n.width),d=x.length,w=n.params,o=(d+1)*n.width
 let y=0
 for(let j=0;j<h.length;j++){
  const off=j*(d+1)
  let sum=w[off+d]
  for(let i=0;i<d;i++)if(x[i])sum+=x[i]*w[off+i]
  h[j]=Math.tanh(sum);y+=h[j]*w[o+j]
 }
 return {h,y:Math.tanh(y)}
}
export function residual(p:Position,v:Float64Array,n:Net){
 const a=forward(n,input(p,n.kind,v,1)),b=forward(n,input(p,n.kind,v,-1))
 return {a,b,cp:Math.round(100*(a.y-b.y))}
}
export function evaluatePosition(p:Position,model:Player){
 if(model.mode==='legacy')return Math.round(value(p.fen(),model.weights!)*100)
 const v=describe(p)
 return base(v)+(model.net?residual(p,v,model.net).cp:0)
}
