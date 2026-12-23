import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { delimiter, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdir,readFile,writeFile,rm,readdir } from 'node:fs/promises'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
await mkdir('build/deps',{recursive:true})
const forge='1.8.9-11.15.1.2318-1.8.9'
const lwjgl='2.9.4-nightly-20150209'
async function dependency(name,url,sha) {
  const path='build/deps/'+name+'.jar'
  let bytes=await readFile(path).catch(()=>null)
  if(!bytes){
    const reply=await fetch(url)
    if(!reply.ok) throw Error(url+' '+reply.status)
    bytes=Buffer.from(await reply.arrayBuffer())
  }
  if(createHash('sha256').update(bytes).digest('hex')!==sha) throw Error('SHA-256 divergente em '+name)
  await writeFile(path,bytes)
  return path
}
const libs=await Promise.all([
  dependency('forge','https://maven.minecraftforge.net/net/minecraftforge/forge/'+forge+'/forge-'+forge+'-universal.jar','596512ad5f12f95d8a3170321543d4455d23b8fe649c68580c5f828fe74f6668'),
  dependency('lwjgl','https://libraries.minecraft.net/org/lwjgl/lwjgl/lwjgl/'+lwjgl+'/lwjgl-'+lwjgl+'.jar','833e721817f70d1445eec13d8ce5a86e12af70efac5014356302e2bbc68b3fe2')
])
const files=(await readdir('mod/src')).filter(f=>f.endsWith('.java')).map(f=>join('mod/src',f))
await rm('build/classes',{recursive:true,force:true})
await mkdir('build/classes',{recursive:true})
execFileSync('javac',['--release','8','-encoding','UTF-8','-cp',libs.join(delimiter),'-d','build/classes',...files],{stdio:'inherit'})
execFileSync('jar',['--create','--file','build/LumeCraft-1.8.9.jar','-C','build/classes','.','-C','mod/resources','.'],{stdio:'inherit'})
console.log('Mod pronto em build/LumeCraft-1.8.9.jar')
