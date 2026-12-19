import {cpSync,writeFileSync,renameSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
const out='release/Chess'
const dest=join(out,'resources','app')
mkdirSync(dest,{recursive:true})
cpSync('node_modules/electron/dist',out,{recursive:true,filter:f=>!f.endsWith('default_app.asar')})
renameSync(join(out,'electron.exe'),join(out,'Chess.exe'))
cpSync('dist',join(dest,'dist'),{recursive:true})
cpSync('main.cjs',join(dest,'main.cjs'))
cpSync('preload.cjs',join(dest,'preload.cjs'))
writeFileSync(join(dest,'package.json'),JSON.stringify({name:'chess-lab-local',productName:'Chess',version:'1.0.0',main:'main.cjs'}))
if(existsSync('CREDITOS.md'))cpSync('CREDITOS.md',join(out,'CREDITOS.md'))
await import('./licenses.mjs')
console.log('Listo: release/Chess/Chess.exe')
