import {game} from './rules'
import {runPlay} from './engine/play'
self.onmessage=({data:d})=>{
 try{
  if(d.version!==2)throw Error('Unsupported analysis protocol')
  self.postMessage({id:d.id,...runPlay(game(d.start,d.moves),d.model,d.budget)})
 }catch(e){self.postMessage({id:d.id,error:String(e)})}
}
