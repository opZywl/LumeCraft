import { access,copyFile,mkdir } from 'node:fs/promises'
import { resolve,join } from 'node:path'
import { homedir } from 'node:os'

const normal=join(process.env.APPDATA || homedir(),'.minecraft','mods','1.8.9')
const mods=process.argv[2]?resolve(process.argv[2]):normal
const jar='LumeCraft-1.8.9.jar'
const src=new URL('../build/'+jar,import.meta.url)
await access(src)
await mkdir(mods,{recursive:true})
await copyFile(src,join(mods,jar))
console.log('LumeCraft instalado em '+mods)
