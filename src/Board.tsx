import {useLayoutEffect,useRef,useState} from 'react'
import {Chess,type Square} from 'chess.js'
import {Bot,UserRound} from 'lucide-react'
import {Piece} from './Piece'
import {name,opposite,type Side} from './rules'
import type {Candidate} from './search'
const value:Record<string,number>={p:1,b:3,n:3,r:5,q:9,k:0}
import {words} from './i18n'
export function Board({c,side,orientation,locked,play,demo,end,candidate,score,motion,thinking}:{c:Chess,side:Side,orientation:Side,locked:boolean,play:(s:string)=>void,demo:boolean,end:string,candidate?:Candidate,score:number,motion:boolean,thinking:boolean}){
 const [selected,select]=useState<Square|null>(null),[promo,promote]=useState<Square|null>(null)
 const board=useRef<HTMLDivElement>(null)
 const history=c.history({verbose:true}),last=history.at(-1),flip=orientation==='b'
 const moves=selected?c.moves({square:selected,verbose:true}):[]
 const pos=(sq:string)=>{const a=sq.charCodeAt(0)-97,b=8-Number(sq[1]);return flip?[7-a,7-b]:[a,b]}
 const orientationRef=useRef(orientation)
 useLayoutEffect(()=>{
 const el=board.current?.parentElement
 if(orientationRef.current===orientation||!el)return
 orientationRef.current=orientation
 if(!motion)return
 const timing={duration:660,easing:'cubic-bezier(.36,.02,.22,1)'}
 el.classList.add('rotating')
 const a=el.animate(['180deg','135deg','90deg','45deg','0deg'].map((deg,i)=>({transform:'rotate('+deg+') scale('+[1,.71,.76,.71,1][i]+')'})),timing)
 el.querySelectorAll('.staunton').forEach(p=>p.animate([{transform:'rotate(-180deg)'},{transform:'rotate(0deg)'}],timing))
 el.querySelectorAll('small,.meter').forEach(p=>p.animate([{opacity:0},{opacity:0},{opacity:1}],timing))
 el.parentElement?.querySelectorAll('.player').forEach(p=>p.animate([{opacity:0},{opacity:1}],timing))
 a.onfinish=()=>el.classList.remove('rotating')
 return ()=>{a.cancel();el.classList.remove('rotating')}
 },[orientation])
 const previous=useRef(c.fen())
 useLayoutEffect(()=>{
  select(null);promote(null)
  const from=previous.current
  previous.current=c.fen()
  if(!last||last.before!==from||!motion)return
  const slide=(a:string,b:string)=>{
   const [x,y]=pos(a),[u,v]=pos(b)
   const el=board.current?.querySelector('[data-sq="'+b+'"] .man')
   el?.animate([{transform:'translate('+(x-u)*100+'%,'+(y-v)*100+'%)',opacity:last.promotion?.55:1},{transform:'translate(0,0)',opacity:1}],{duration:285,easing:'cubic-bezier(.22,.74,.27,1)'})
  }
  slide(last.from,last.to)
  if(last.isKingsideCastle())slide('h'+last.to[1],'f'+last.to[1])
  if(last.isQueensideCastle())slide('a'+last.to[1],'d'+last.to[1])
 },[c])
 function choose(square:Square){
  if(locked||promo)return
  const m=moves.find(x=>x.to===square)
  if(m){if(m.promotion){promote(square);return}select(null);play(m.san)}
  else select(c.get(square)?.color===side&&square!==selected?square:null)
 }
 const diff=c.board().flat().reduce((n,p)=>p?n+value[p.type]*(p.color==='w'?1:-1):n,0)
 const player=(s:Side)=>{
  const ai=s!==side||demo,delta=diff*(s==='w'?1:-1)
  return <div className="player"><span className={'avatar '+(ai?'machine':'')}>{ai?<Bot/>:<UserRound/>}</span><b>{ai?'Chess AI':'You'}</b><i className={'disc '+s}/>{name(s)}
  <div className="taken">{history.filter(m=>m.color===s&&m.captured).map((m,i)=><Piece key={i} t={m.captured!} s={opposite(s)}/>)}{delta>0&&<strong>+{delta}</strong>}</div>
  {c.turn()===s&&!end&&<em>{c.inCheck()?'Check':thinking&&ai?'Thinking…':ai?'Playing':'Your Turn'}</em>}</div>
 }
 const cap=last?.isEnPassant()?last.to[0]+last.from[1]:last?.to
 return <section className="playfield">{player(opposite(orientation))}
 <div className="wood"><div className="board" ref={board}>
 {Array.from({length:64},(_,i)=>{
 const k=flip?63-i:i,sq=('abcdefgh'[k%8]+(8-(k>>3))) as Square
 const piece=c.get(sq),m=moves.find(x=>x.to===sq)
 const flag=piece?.type==='k'&&piece.color===c.turn()&&c.inCheck()
 return <button key={sq} data-sq={sq} aria-label={sq+(piece?' '+words[piece.type]:'')} className={['sq',last&&(last.from===sq||last.to===sq)?'last':'',selected===sq?'picked':'',m?m.captured?'take':'legal':'',flag?'check':'',(candidate?.from===sq||candidate?.to===sq)?'idea':''].join(' ')}
 onClick={()=>choose(sq)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(e.dataTransfer.getData('text/plain')===selected)choose(sq)}}>
 {i%8===0&&<small className="rank">{sq[1]}</small>}{i>=56&&<small className="file">{sq[0]}</small>}
 {motion&&last?.captured&&cap===sq&&<span key={history.length} className="ghost"><Piece t={last.captured} s={c.turn()}/></span>}
 {piece&&<span className="man" draggable={!locked&&piece.color===side} onDragStart={e=>{select(sq);e.dataTransfer.setData('text/plain',sq)}}><Piece s={piece.color} t={piece.type}/></span>}
 </button>
 })}

 {promo&&<div className="promotion">{['q','r','b','n'].map(t=><button key={t} title={words[t]} onClick={()=>{const m=moves.find(m=>m.to===promo&&m.promotion===t);if(m)play(m.san);promote(null)}}><Piece s={side} t={t}/></button>)}<button onClick={()=>promote(null)}>Cancel</button></div>}
 </div>
 <div className="meter" title={'White evaluation '+score.toFixed(2)}><div style={{height:50+49*Math.tanh(score/4)+'%',top:flip?0:'auto'}}/></div></div>
 {player(orientation)}</section>
}
