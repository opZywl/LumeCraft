import { access,copyFile,mkdir,readFile,readdir,rm } from 'node:fs/promises'
import { resolve,join } from 'node:path'
import { homedir } from 'node:os'

const fallback=join(process.env.APPDATA || homedir(),'.minecraft','mods','1.8.9')
const mods=process.argv[2]?resolve(process.argv[2]):fallback
const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url)))
const jar='LumeCraft-1.8.9-'+version+'.jar'
const built=new URL('../build/libs/'+jar,import.meta.url)
await access(built).catch(()=>{throw new Error('Compile o mod antes: npm run build')})
await mkdir(mods,{recursive:true})
for(const file of await readdir(mods)) if(/^LumeCraft-1\.8\.9.*\.jar$/i.test(file)) await rm(join(mods,file))
await copyFile(built,join(mods,jar))
console.log('LumeCraft '+version+' instalado em '+mods)
