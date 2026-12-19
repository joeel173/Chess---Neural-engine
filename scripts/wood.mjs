import {deflateSync,crc32} from 'node:zlib'
import {mkdirSync,writeFileSync} from 'node:fs'
const n=1536
let seed=9365
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
const map=Float32Array.from({length:65536},random)
function noise(x,y){
 let a=Math.floor(x),b=Math.floor(y)
 const f=x-a,g=y-b
 const read=(i,j)=>map[(i&255)+256*(j&255)]
 return (1-g)*((1-f)*read(a,b)+f*read(a+1,b))+g*((1-f)*read(a,b+1)+f*read(a+1,b+1))
}
const bytes=Buffer.alloc(n*(1+n*3))
let pos=0
for(let y=0;y<n;y++){
 bytes[pos++]=0
 for(let x=0;x<n;x++){
 const ix=x>>1,sy=Math.floor(y/192),sx=Math.floor(x/192)
 const dark=(sx+sy)%2
 const u=x+210*sy,v=y+sx*70
 const a=v+9*Math.sin(.0027*u+v*.019)+6*noise(u/300,v/90)+1.4*noise(u/130,v/22)
 const streak=12*noise(u/160,a/5)+8*noise(u/50,a/1.8)+6*noise(u/16,a/.85)
 const pore=18*Math.pow(Math.max(0,noise(u/22,a*1.1)*2),3)
 const grain=streak+8*random()-pore+12*noise(u/270,a/34)+4*Math.sin(a*.41+noise(u/300,v/55)*4)-.006*y
 for(let base of dark?[153,93,55]:[242,211,167])bytes[pos++]=Math.min(255,base+grain*(dark?1.12:.72))
 }
}
function int(x){const b=Buffer.alloc(4);b.writeUInt32BE(x);return b}
function chunk(t,d){const body=Buffer.concat([Buffer.from(t),d]);return Buffer.concat([int(d.length),body,int(crc32(body))])}
mkdirSync('public',{recursive:true})
writeFileSync('public/board.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([int(n),int(n),Buffer.from([8,2,0,0,0])])),chunk('IDAT',deflateSync(bytes)),chunk('IEND',Buffer.alloc(0))]))
