export const words:Record<string,string>={k:'King',q:'Queen',r:'Rook',n:'Knight',b:'Bishop',p:'Pawn'}
export const signals=['Material','Center','Mobility','Development','King Safety','Threats']
export const stages=['Italian opening','Evaluating moves','Black responds','Next decision','Self-play','New evaluation','Before & after','Demo complete']
export const rates=['MAX','1×','2×','5×','10×','25×']
export const states:Record<string,string>={idle:'Ready',running:'Training',paused:'Paused',done:'Completed',stopped:'Stopped',error:'Error'}
export const good=['material advantage','stronger center','greater mobility','better development','safer king','more threats']
export const bad=['material deficit','weaker center','less mobility','slower development','exposed king','more pieces at risk']
