import {chromium} from 'playwright-core'
import {preview} from 'vite'
import {resolve} from 'node:path'
import {strict as assert} from 'node:assert'
const server=await preview({preview:{host:'127.0.0.1',port:4385,strictPort:true}})
const browser=await chromium.launch({channel:'chrome',headless:true})
const p=await browser.newPage({viewport:{width:1920,height:1080}})
p.setDefaultTimeout(16000)
const errors=[]
p.on('pageerror',err=>errors.push(String(err)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const loc=s=>p.locator(s),click=s=>loc(s).click(),button=s=>p.getByRole('button',{name:s,exact:true}).click()
const ready=()=>loc('.row').first().waitFor()
const sleep=ms=>p.waitForTimeout(ms)
const shot=async n=>{await sleep(300);await p.screenshot({path:'Screenshots/Arena/'+n+'.png'})}
const plays=n=>p.waitForFunction(n=>document.querySelectorAll('.history span').length===n,n)
const side=async s=>{await click('.new');await click('[data-side="'+s+'"]');await ready()}
const close=()=>click('button[title="Close"]')
const coach=()=>click('[data-testid=coach]')
const move=async(a,b)=>{await click('.play [data-sq='+a+']');await click('.play [data-sq='+b+']')}
try{
 await p.goto('http://127.0.0.1:4385/')
 await ready()
 await shot('Play')
 await click('[title="Rotate Board"]')
 await shot('Rotation')
 await sleep(500)
 assert.equal(await loc('.play .sq').first().getAttribute('data-sq'),'h1')
 await move('e2','e4')
 await loc('.idea').first().waitFor()
 assert.equal(await loc('.idea').count(),2)
 assert.equal(await loc('.arrow').count(),0)
 await shot('Network')
 await plays(2)
 await side('b');await plays(1)
 await p.keyboard.press('F11');await p.waitForFunction(()=>!!document.fullscreenElement)
 await click('[title="Fullscreen"]')
 await button('Training');await sleep(450)
 await loc('.controlsLab select').selectOption('0')
 await button('Start Training')
 await sleep(1300)
 for(const text of ['1×','2×','5×','10×','25×','MAX']){
 await button(text);await sleep(430)
 console.log(text,await loc('.training .monitor').innerText())
 }
 await button('Play');await sleep(500);await plays(1)
 await move('e7','e5');await plays(3)
 await button('Training');await sleep(450)
 await button('Pause')
 for(const [width,height] of [[1280,720],[1366,768],[1536,864],[1920,1080]]){
 await p.setViewportSize({width,height})
 await shot(width===1920?'Training':'Training-'+width)
 console.log(width,await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight,...['.controlsLab','.monitor','.graph','.filters'].map(s=>document.querySelector(s).getBoundingClientRect().bottom)]))
 }
 await button('Resume');await sleep(450);await button('Stop')
 await button('Model Manager');await shot('Manager')
 await button('Save Checkpoint')
 const json=p.waitForEvent('download');await button('Export Model')
 const f=await (await json).path()
 await button('Reset Model');await button('Confirm')
 await button('Model Manager')
 await loc('#json').setInputFiles(f);await p.getByText('Model loaded').waitFor()
 await close()
 const count=()=>loc('.metrics b').first().textContent()
 const n=await count()
 await p.reload();await ready();await button('Training');await sleep(450)
 assert.equal(await count(),n)
 await loc('.controlsLab select').selectOption('10');await button('Start Training')
 await p.getByText('Completed',{exact:true}).waitFor({timeout:180000})
 assert.equal(+await count(),+n+10)
 await button('Play');await sleep(450)
 console.log('Interaction OK',errors)
 assert.equal(await loc('[data-testid=demo]').count(),0)
 assert.deepEqual(errors,[])
} catch(e){await shot('Error');console.log((await loc('body').innerText()).slice(-900),errors);throw e}
finally{await browser.close();await server.close()}
