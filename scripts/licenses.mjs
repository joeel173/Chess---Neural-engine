import {mkdirSync,copyFileSync,readdirSync} from 'node:fs'
const root='release/Chess/licencias'
mkdirSync(root,{recursive:true})
for(const pkg of ['react','react-dom','scheduler','@fontsource-variable/inter','@fontsource/ibm-plex-mono','lucide-react','chess.js','chessboard-element','lit','lit-html','lit-element','@lit/reactive-element']){
 const dir='node_modules/'+pkg
 const file=readdirSync(dir).find(x=>/^licen[sc]e(\.|$)/i.test(x))
 if(file)copyFileSync(dir+'/'+file,root+'/'+pkg.replace('/','-')+'.txt')
}
