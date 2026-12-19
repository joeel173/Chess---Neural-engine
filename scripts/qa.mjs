// A separate desktop test build always uses perfil-pruebas, even when opened from Explorer.
import {cpSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
const root='release/QA'
cpSync('release/Chess',root,{recursive:true})
const main=root+'/resources/app/main.cjs'
writeFileSync(main,"process.argv.push('--verify-chess')\n"+readFileSync('main.cjs','utf8'))
renameSync(root+'/Chess.exe',root+'/ChessQA.exe')
