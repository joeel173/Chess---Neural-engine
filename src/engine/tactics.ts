import {Position,uci,code} from './board'
import {analyse,MATE} from './search'
import type {Player} from './evaluation'
// Original, hand-built motifs. The first three require a proven distance in the PV.
const rows:[string,string,string,number,string][]=[
 ['Mate in 1','rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2','d8h4',1,'The diagonal to e1 is open.'],
 ['Mate in 2','7k/8/4K3/8/8/8/3Q4/8 w - - 0 1','e6f7',3,'Take the escape square before the final queen check.'],
 ['Mate in 3','8/8/8/8/8/4K3/5Q2/7k w - - 0 1','f2e2 f2d2 f2c2 f2b2 f2a2',5,'Keep the king on the edge and bring the white king closer.'],
 ['Knight fork','r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1','b5c7',3,'Check the king and attack the rook on a8.'],
 ['Pin','4k3/4n3/8/8/1B6/8/8/K3R3 w - - 0 1','b4e7 e1e7',3,'Either attacker can take the pinned knight. They protect each other on e7.'],
 ['Skewer','6K1/8/8/8/8/8/R7/4k2q w - - 0 1','a2a1',3,'Force the king off the first rank to win the queen.'],
 ['Discovered attack','4q3/7k/8/8/4N3/8/8/K3R3 w - - 0 1','e4f6',3,'Move the knight with check to uncover the rook.'],
 ['Defence','6k1/8/8/8/8/8/6PP/r5K1 w - - 0 1','g1f2',3,'Escape the back-rank check via the only legal square.'],
 ['Promotion','7k/P7/8/8/8/8/8/4K3 w - - 0 1','a7a8q',3,'Promote with check and keep maximum material.'],
 ['Sacrifice','5r1k/6pp/7N/3Q4/8/8/8/K7 w - - 0 1','d5g8',3,'Sacrifice the queen to deflect the rook, then deliver smothered mate.'],
 ['Zugzwang','2k5/8/2K5/8/2P5/8/8/8 w - - 0 1','c4c5',5,'Use the reserve pawn tempo to force the opposing king away from c8.'],
 ['Endgame','8/8/8/8/8/1k6/4p3/4K3 w - - 0 1','e1e2',3,'Capture the unprotected pawn for a draw.']
]
export const puzzles=rows.map(([theme,fen,answer,depth,why])=>({theme,fen,solutions:answer.split(' '),depth,why,source:'Chess Lab · composed',nodes:150000}))
export function solve(i:number,model:Player){
 const x=puzzles[i],p=new Position(x.fen)
 const {stats,lines}=analyse(p,model,{depth:x.depth,nodes:x.nodes,ms:0})
 const found=uci(lines[0].move),mate=i<3
 return {...x,found,pass:x.solutions.includes(found)&&(!mate||lines[0].score===MATE-x.depth),stats}
}
export function review(fen:string,played:string,model:Player){
 const r=analyse(new Position(fen),model,{depth:3,nodes:24000,ms:0})
 const best=r.lines[0],actual=r.lines.find(x=>x.move===code(played))
 if(!actual||r.stats.depth<3||best.score-actual.score<150)return
 return {fen,played,alternative:uci(best.move),loss:best.score-actual.score,depth:r.stats.depth,mate:Math.abs(best.score)>29000||Math.abs(actual.score)>29000}
}
