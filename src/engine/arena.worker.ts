import {Position,uci} from './board'
import {analyse} from './search'
import {compete} from './arena'
import {train} from './neural'
import {solve,review} from './tactics'
self.onmessage=({data})=>{
 try{
  if(data.job)self.postMessage({match:compete(data.job,data.show?frame=>self.postMessage({frame}):undefined)})
  else if(data.fit)self.postMessage({fit:train(data.fit.net,data.fit.data,data.fit.seed,5,data.fit.rate)})
  else if(data.puzzle!==undefined)self.postMessage({solution:solve(data.puzzle,data.player)})
  else if(data.review?.compare){
   const r=analyse(new Position(data.review.fen),data.player,{depth:3,nodes:24000,ms:0})
   self.postMessage({checked:r.stats.depth===3,agrees:uci(r.lines[0].move)===data.review.compare})
  }
  else if(data.review)self.postMessage({finding:review(data.review.fen,data.review.chosen,data.player)})
  else throw Error('Unsupported task')
 }catch(e){self.postMessage({error:String(e)})}
}
