import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
const path='experiments/smoke.json'
const r=JSON.parse(readFileSync(path,'utf8'))
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const hash=digest(r.player.net)
const archive={id:'experiment-'+hash.slice(0,12),parent:'Seed 731',created:statSync(path).mtime.toISOString(),engine:'arena-1.0',hash,
 player:r.player,seed:r.settings.seed,games:1000,positions:r.train,validation:r.validation,ms:r.trained,before:r.before,after:r.after,steps:r.steps,rate:.002,source:'Classical self-play',
 recipe:JSON.stringify({...r.settings,script:'experiments/engine.test.ts',epochs:3}),dataset:'self-731-v1'}
writeFileSync('Modelos/Research-731.json',JSON.stringify(archive,null,2))
console.log(hash)
