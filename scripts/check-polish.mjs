import {chromium} from 'playwright-core'
import {preview,createServer} from 'vite'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const server=await preview({preview:{host:'127.0.0.1',port:4387,strictPort:true}})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1536,height:864}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.goto('http://127.0.0.1:4387/')
 await page.getByRole('button',{name:'Training',exact:true}).click()
 await page.getByRole('button',{name:'Model Manager',exact:true}).click()
 assert.equal(await page.locator('#json').isVisible(),false)
 assert.equal(await page.getByRole('button',{name:'Import Model',exact:true}).isVisible(),true)
 await page.getByRole('button',{name:'Close',exact:true}).click()
 assert.equal(await page.getByRole('button',{name:'Demo',exact:true}).count(),0)
 await page.getByTitle('Settings',{exact:true}).click()
 assert.equal(await page.getByText('Presentation Mode',{exact:true}).count(),0)
 await page.getByRole('button',{name:'Close',exact:true}).click()
 await page.getByTitle('Fullscreen',{exact:true}).click()
 await page.waitForFunction(()=>!!document.fullscreenElement)
 await page.keyboard.press('Escape')
 await page.waitForFunction(()=>!document.fullscreenElement)
 assert.deepEqual(errors,[])
 await browser.close()
}finally{await browser.close();await server.close()}
let exposed,invocations=[]
runInNewContext(readFileSync('preload.cjs','utf8'),{require:()=>({contextBridge:{exposeInMainWorld:(name,api)=>{assert.equal(name,'chessWindow');exposed=api}},ipcRenderer:{invoke:(...args)=>{invocations.push(args);return Promise.resolve(true)}}})})
await exposed.toggle();await exposed.exit()
assert.deepEqual(invocations,[['window:fullscreen','toggle'],['window:fullscreen','exit']])
console.log('Controls, file input, fullscreen and preload API verified')
const dev=await createServer({server:{host:'127.0.0.1',port:4388,strictPort:true}})
await dev.listen()
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1536,height:864}})
 await p.goto('http://127.0.0.1:4388/')
 await p.waitForTimeout(1000)
 for(const won of [true,false]){
  await p.evaluate(async won=>{
   const React=await import('/node_modules/.vite/deps/react.js')
   const rootModule=await import('/node_modules/.vite/deps/react-dom_client.js')
   const createRoot=rootModule.createRoot??rootModule.default.createRoot
   const {GameResult}=await import('/src/GameResult.tsx')
   const node=document.createElement('div')
   document.body.appendChild(node)
   createRoot(node).render((React.createElement??React.default.createElement)(GameResult,{won,end:'Checkmate',newGame:()=>{window.resultClicked=true}}))
  },won)
  await p.getByRole('heading',{name:won?'You win':'Chess AI wins',exact:true}).waitFor()
  await p.waitForTimeout(1000)
  await p.screenshot({path:'Screenshots/Arena/Checkmate-'+(won?'Win':'Loss')+'.png'})
  await p.locator('.gameOver .primary').click()
  assert.equal(await p.evaluate(()=>window.resultClicked),true)
  await p.getByTitle('Close result').click()
  assert.equal(await p.locator('.gameOver').count(),0)
 }
 console.log('Both checkmate results verified')
}finally{await b.close();await dev.close()}
