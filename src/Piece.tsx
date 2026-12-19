import type {Side} from './rules'
export function Paint(){
 return <svg style={{position:'absolute',width:0,height:0}} aria-hidden><defs>
 {['w','b'].map(s=><linearGradient key={s} id={'paint'+s} x1="0%" x2="100%" y1="0%" y2="12%">
 {(s==='w'?['#b09270','#fff6df','#fffef2','#efe0c2','#c0a485','#fff3d4']:['#101016','#44444a','#24242a','#111016','#080709','#39353a']).map((v,i)=><stop key={v} offset={[0,.18,.33,.6,.87,1][i]} stopColor={v}/>)}
 </linearGradient>)}</defs></svg>
}
export function Piece({s,t}:{s:Side,t:string}){
 const w=s==='w',edge=w?'#5c442d':'#060507',ink=w?'#8f7657':'#9b9285'
 const glaze=w?'#fffef4':'#66646a'
 return <svg viewBox="0 0 80 88" aria-hidden="true" className="staunton">
 <g stroke={edge} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" fill={'url(#paint'+s+')'} transform={t==='p'?'translate(6 10) scale(.85)':undefined}>
 {t!=='n'&&<path d="M25 67Q34 54 31 37H49Q46 56 56 67Z"/>}
 {t==='p'&&<path d="M29 40Q28 38 33 33C19 23 28 8 40 8S61 23 47 33Q52 38 51 40Z"/>}
 {t==='b'&&<><circle cx="40" cy="8" r="5"/><path d="M27 41C16 26 33 17 40 10L47 17L37 30L50 20Q62 31 53 41Z"/><path d="M32 36H48" stroke={ink}/></>}
 {t==='r'&&<><path d="M24 67L27 31H53L56 67Z"/><path d="M20 31L17 12H27V20H35V12H45V20H53V12H63L60 31Z"/><rect x="21" y="30" width="38" height="6" rx="3"/></>}
 {t==='q'&&<><path d="M24 42L12 15L29 31L25 11L36 27L40 7L45 27L55 11L51 31L68 15L56 42Z"/>
 {[12,25,40,55,68].map((x,i)=><circle cx={x} cy={[15,11,7,11,15][i]} r="4" key={x}/>)}
 <path d="M24 40Q40 31 56 40" fill="none" stroke={ink}/></>}
 {t==='k'&&<><path d="M36 25V15H29V9H36V3H44V9H51V15H44V25Z"/><path d="M24 42C4 21 24 12 40 25C56 12 76 21 56 42Z"/><path d="M40 25V36M24 39Q40 33 56 39" stroke={ink} fill="none"/></>}
 {t==='n'?<><path d="M20 68Q22 54 39 40L30 39L20 48Q13 52 9 42L20 23L27 18L25 7L36 14L43 7L44 14Q68 21 63 67Z"/><path d="M44 19Q63 30 55 60M40 40Q50 34 47 27M14 43L19 42" stroke={ink} fill="none" strokeWidth="3"/><path d="M26 27L33 24L29 29Z" fill={w?edge:'#f3d9b2'} stroke="none"/></>:t!=='r'&&<rect x="22" y="40" width="36" height="6" rx="3"/>}
 <rect x="19" y="64" width="42" height="6" rx="3"/>
 <path d="M18 70Q11 72 12 79L9 82Q9 85 15 85H65Q71 85 71 82L68 79Q69 72 62 70Z"/>
 <path d="M15 78H65M23 66H54" stroke={ink} fill="none" strokeWidth="1.5"/>
 <path d="M17 75Q18 72 26 72H46" stroke={glaze} fill="none" strokeWidth="1.6"/>
 </g></svg>
}
