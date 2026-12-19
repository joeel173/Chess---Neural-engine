import {useState} from 'react'
import {ChessKnight,X} from 'lucide-react'
export function GameResult({won,end,newGame}:{won:boolean,end:string,newGame:()=>void}){
 const [visible,show]=useState(true)
 return visible?<div className={'gameOver '+(won?'victory':'defeat')} role="status">
 <section><button className="dismiss" title="Close result" onClick={()=>show(false)}><X/></button>
 <div className="mateEmblem"><i/><i/><i/><ChessKnight/></div>
 <small>GAME OVER</small><h1>Checkmate</h1><h2>{won?'You win':'Chess AI wins'}</h2><p>{end}</p>
 <button className="primary" onClick={newGame}>New Game</button>
 </section></div>:null
}
