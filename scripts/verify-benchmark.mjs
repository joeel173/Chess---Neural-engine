import {chromium} from 'playwright-core'
import {preview} from 'vite'
const server=await preview({preview:{host:'127.0.0.1',port:4386,strictPort:true}})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 await page.goto('http://127.0.0.1:4386/')
 await click('Training')
 await click('Benchmark')
 await click('Run benchmark')
 await page.locator('dialog tbody').waitFor({timeout:95000})
 console.log(await page.locator('dialog tbody').innerText())
 await page.reload()
 await click('Training')
 await click('Benchmark')
 console.log(await page.locator('dialog tbody').innerText())
}finally{await browser.close();await server.close()}
