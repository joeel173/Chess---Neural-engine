import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4393,strictPort:true}})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.goto('http://127.0.0.1:4393')
 await page.locator('.row').first().waitFor()
 await page.getByTitle('Search tree').click()
 await page.locator('.cut').first().waitFor()
 for(const [width,height] of [[1280,720],[1366,768],[1536,864],[1920,1080]]){
 await page.setViewportSize({width,height})
 await page.waitForTimeout(300)
 const valid=await page.locator('.cut').evaluateAll(lines=>lines.every(line=>{
 const box=line.getBoundingClientRect(),prev=line.previousElementSibling.getBoundingClientRect(),svg=line.ownerSVGElement.getBoundingClientRect()
 return box.top>prev.bottom&&box.right<svg.right&&box.bottom<document.querySelector('.treeKey').getBoundingClientRect().top
 }))
 assert.ok(valid,String(width))
 console.log(width,'OK')
 if(width===1366)await page.locator('.brain').screenshot({path:'Screenshots/Arena/Tree-layout.png'})
 }
}finally{await browser.close();await server.close()}
