export {signals} from './i18n'
export const units=[9,5,14,4,5,6]
const price=[0,1,3,3.2,5,9,0]
const diagonal=[[1,1],[1,-1],[-1,1],[-1,-1]], straight=[[1,0],[0,1],[-1,0],[0,-1]]
const all=[...diagonal,...straight], knight=diagonal.flatMap(([x,y])=>[[x*2,y],[x,y*2]])
const routes=[[],[],knight,diagonal,straight,all,all]
// Positive = white. Mobility counts reachable squares before checking pins.
export function features(fen:string){
 const b=new Int8Array(64),att=[new Uint8Array(64),new Uint8Array(64)]
 let p=0,material=0,center=0,mobility=0,dev=0,safety=0,threats=0
 for(const c of fen){
  if(c===' ')break
  if(c==='/')continue
  if(c<='8'){p+=Number(c);continue}
  b[p++]=(c===c.toUpperCase()?1:-1)*('pnbrqk'.indexOf(c.toLowerCase())+1)
 }
 for(let i=0;i<64;i++){
  const piece=b[i]
  if(!piece)continue
  const s=Math.sign(piece),t=Math.abs(piece),x=i%8,y=i>>3,a=att[s>0?0:1]
  material+=s*price[t]
  if((x===3||x===4)&&(y===3||y===4))center+=s*2
  if((t===2||t===3)&&y!==(s>0?7:0))dev+=s
  if(t===1){
   for(const dx of [-1,1])if(x+dx>=0&&x+dx<8)a[i-s*8+dx]++
   continue
  }
  for(const [dx,dy] of routes[t]){
   for(let u=x+dx,v=y+dy;u>=0&&u<8&&v>=0&&v<8;u+=dx,v+=dy){
    const j=u+8*v
    a[j]++
    if(b[j]*s<=0)mobility+=s
    if(b[j]||t===2||t===6)break
   }
  }
 }
 for(const i of [27,28,35,36])center+=att[0][i]-att[1][i]
 for(let i=0;i<64;i++)if(b[i]){
  const s=Math.sign(b[i]),t=Math.abs(b[i]),opp=att[s>0?1:0],own=att[s>0?0:1]
  if(t!==6){
   if(opp[i])threats-=s*price[t]*(own[i]?.15:1)
  }else{
   const x=i%8,y=i>>3
   if((x===6||x===2)&&y===(s===1?7:0))safety+=s*2
   for(const [dx,dy] of all){
    if(x+dx<0||x+dx>=8||y+dy<0||y+dy>=8)continue
    const j=i+8*dy+dx
    if(b[j]===s)safety+=s
    if(opp[j])safety-=s
   }
   if(opp[i])safety-=s*2
  }
 }
 return [Math.round(material*10)/10,center,mobility,dev,safety,Math.round(threats*1000)/1000]
}
