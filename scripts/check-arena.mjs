import {chromium} from 'playwright-core'
import {preview} from 'vite'
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
const server=await preview({preview:{host:'127.0.0.1',port:4391,strictPort:true}})
const browser=await chromium.launch({channel:'chrome',headless:true})
const p=await browser.newPage({viewport:{width:1366,height:768}})
p.setDefaultTimeout(30000)
const errors=[]
p.on('pageerror',err=>errors.push(String(err)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const loc=s=>p.locator(s),button=s=>p.getByRole('button',{name:s,exact:true}).click()
const shot=async n=>{await p.waitForTimeout(460);await p.screenshot({path:'Screenshots/Arena/'+n+'.png'})}
const ready=()=>loc('.row').first().waitFor()
const download=async name=>{
 const event=p.waitForEvent('download');await button(name);return readFile(await (await event).path(),'utf8')
}
const wait=s=>p.getByText(s,{exact:true}).first().waitFor({timeout:180000})
async function run(){
 await button('Run match')
 await wait('Diagnostic')
 return JSON.parse(await download('JSON'))
}
try{
 await p.goto('http://127.0.0.1:4391/');await ready()
 await button('Tree');await shot('Tree')
 assert.ok((await loc('.twig').count())>=4)
 await button('Network')
 await loc('[title="Settings"]').click()
 await p.getByLabel('Difficulty').selectOption('Custom')
 assert.equal(await loc('.settings input[type=number]').count(),3)
 await p.getByLabel('Difficulty').selectOption('Casual')
 await loc('button[title="Close"]').click();await ready()
 for(const [width,height] of [[1280,720],[1366,768],[1536,864],[1920,1080]]){
  await p.setViewportSize({width,height})
  for(const name of ['Play','Training','Arena']){
   await button(name);await shot(name+'-'+width)
   const result=await p.evaluate(()=>[...document.querySelectorAll('.screen:not([inert]) .wood,.screen:not([inert]) .startLab,.screen:not([inert]) .playfield,header nav,.screen:not([inert]) aside')].map(e=>{
    const r=e.getBoundingClientRect();return [e.className,Math.round(r.width),Math.round(r.height),Math.round(r.bottom),e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]
   }))
   console.log(width,name,JSON.stringify(result))
   assert.ok(result.every(x=>x[1]>20&&x[2]>10&&x[3]<=height+1))
  }
 }
 await p.setViewportSize({width:1366,height:768})
 await p.getByLabel('Games',{exact:true}).fill('4')
 await p.getByLabel('Search depth').selectOption('1')
 const test=await run()
 assert.equal(test.games,4)
 assert.match(await download('PGN'),/\[Event "Chess Lab/)
 await shot('Paired')
 await loc('.arena select').filter({hasText:'Eco'}).selectOption('Eco')
 const repeat=await run()
 assert.deepEqual(test.matches.map(m=>m.moves),repeat.matches.map(m=>m.moves))
 await button('Learn');await button('Train generation')
 await wait('Checkpoint saved')
 await shot('Neural')
 const g=JSON.parse(await download('Export checkpoint'))
 assert.equal(g.player.net.params.length,2112)
 await button('Archive')
 await button('Network');await shot('Signals')
 const bad=structuredClone(g);bad.player.net.params[0]+=1
 const upload=v=>loc('#labFile').setInputFiles({name:'g.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(v))})
 await upload(bad);await p.getByText(/Checksum mismatch/).waitFor()
 await upload(g);await loc('.gen').nth(1).waitFor()
 await p.reload();await ready();await button('Arena');await button('Archive')
 assert.equal(await loc('.gen').count(),2)
 await button('Compare in Match')
 await p.getByLabel('Purpose').selectOption('promotion')
 await p.getByLabel('Games',{exact:true}).fill('4')
 await button('Test promotion');await p.getByText(/Select a generation/).waitFor()
 await button('Tactics');await button('Run suite');await wait('Suite complete')
 await shot('Tactics');assert.equal(await loc('.puzzles button').count(),12)
 await button('Review replay');await wait('Reviewed')
 await button('Learn');await button('1000');await button('Train generation')
 await loc('.arena').getByRole('button',{name:'Pause',exact:true}).click()
 await loc('.arena').getByRole('button',{name:'Resume',exact:true}).click()
 await loc('.arena').getByRole('button',{name:'Stop',exact:true}).click()
 await wait('Stopped')
 await button('Archive')
 await loc('#labFile').setInputFiles('Modelos/Research-731.json')
 await loc('.gen').nth(2).waitFor()
 await button('Network')
 await loc('.cells button').first().click()
 await shot('Research')
 await button('Visual');await shot('Aggregate')
 assert.equal(await loc('.arena .glowNode').count(),8)
 const parallel=await browser.newPage()
 parallel.setDefaultTimeout(60000)
 try{
  await parallel.goto('http://127.0.0.1:4391/')
  const press=name=>parallel.getByRole('button',{name,exact:true}).click()
  await press('Arena');await press('Learn');await press('Train generation')
  await parallel.getByText('Checkpoint saved',{exact:true}).waitFor()
  const file=parallel.waitForEvent('download')
  await press('Export checkpoint')
  const h=JSON.parse(await readFile(await (await file).path(),'utf8'))
  assert.equal(g.dataset,h.dataset)
  assert.equal(g.hash,h.hash)
  console.log('Same-runtime training reproducible with 1 and 3 workers')
 }finally{await parallel.close()}
 assert.deepEqual(errors,[])
 console.log('Arena OK',g.hash,g.steps,g.before,g.after)
}catch(e){await shot('ArenaError');console.log((await loc('.screen:not([inert])').innerText()).slice(-900),errors);throw e}
finally{await browser.close();await server.close()}
