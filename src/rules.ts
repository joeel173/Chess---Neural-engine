import {Chess,type Move} from 'chess.js'
export type Side='w'|'b'
export const name=(c:Side)=>c==='w'?'White':'Black'
export const opposite=(c:Side)=>c==='w'?'b':'w'
export const san=(s:string)=>s
export function result(c:Chess){
 if(c.isCheckmate())return 'Checkmate · Winner: '+name(opposite(c.turn())).toLowerCase()
 if(c.isStalemate())return 'Draw by stalemate'
 if(c.isThreefoldRepetition())return 'Draw by repetition'
 if(c.isInsufficientMaterial())return 'Draw by insufficient material'
 if(c.isDrawByFiftyMoves())return 'Draw by fifty-move rule'
 return ''
}
export const plain=(m:Move)=>({from:m.from,to:m.to,promotion:m.promotion,san:m.san,piece:m.piece,before:m.before})
export function game(start:string,moves:string[]){
 const c=new Chess(start)
 for(const m of moves)c.move(m)
 return c
}
export const demoStart=game(new Chess().fen(),['e4','e5','Nf3','Nc6','Bc4','Bc5','c3','Nf6','d4','exd4']).fen()
