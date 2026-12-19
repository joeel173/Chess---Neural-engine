import {duel,lines} from './benchmark'
self.onmessage=({data})=>{
 let results=''
 for(const line of lines)for(const white of [true,false]){
  results+=duel(line,data,white)
  self.postMessage(results)
 }
}
