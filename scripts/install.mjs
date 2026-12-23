import { access,copyFile,mkdir,readFile,readdir,rm } from 'node:fs/promises'
import { basename,dirname,join,resolve } from 'node:path'
import { homedir } from 'node:os'

const fallback=join(process.env.APPDATA || homedir(),'.minecraft','mods','1.8.9')
const mods=process.argv[2]?resolve(process.argv[2]):fallback
const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url)))
const jar='LumeCraft-1.8.9-'+version+'.jar'
const built=new URL('../build/libs/'+jar,import.meta.url)
await access(built).catch(()=>{throw new Error('Compile o mod antes: npm run build')})
await mkdir(mods,{recursive:true})
const twin=basename(mods)==='1.8.9'?dirname(mods):join(mods,'1.8.9')
for(const folder of [mods,twin]) {
  for(const file of await readdir(folder).catch(()=>[])) if(/^LumeCraft-1\.8\.9.*\.jar$/i.test(file)) await rm(join(folder,file))
}
await copyFile(built,join(mods,jar))
console.log('LumeCraft '+version+' instalado em '+mods)
