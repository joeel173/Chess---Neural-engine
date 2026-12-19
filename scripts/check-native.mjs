import {spawn} from 'node:child_process'
import {resolve} from 'node:path'
import {readFileSync,statSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const env={...process.env,ELECTRON_ENABLE_LOGGING:'1'}
delete env.ELECTRON_RUN_AS_NODE
const start=Date.now(),report=resolve('perfil-pruebas/native-check.json')
const child=spawn(resolve('release/Chess/Chess.exe'),['--verify-chess','--smoke-check'],{stdio:'inherit',windowsHide:true,env})
const code=await new Promise((ok,fail)=>{child.on('error',fail);child.on('exit',ok)})
console.log('Native process exit',code)
assert.equal(code,0)
assert.ok(statSync(report).mtimeMs>=start-1000)
const result=JSON.parse(readFileSync(report,'utf8'))
assert.equal(result.profile.toLowerCase(),resolve('perfil-pruebas').toLowerCase())
assert.ok(result.ok)
console.log(result)
