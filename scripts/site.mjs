import {copyFile,mkdir,readFile,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {root} from './gradle.mjs'
import {languages,url} from '../site/text.mjs'

const out=join(root,'build','site')
const files=['site/site.css','site/site.mjs','site/jersey.woff2','site/jersey-OFL.txt','site/moss.svg','web/cave.mjs','web/aim.mjs','web/lamp.svg',
  ...['lumecraft-icon.svg','aim-motion.svg','aim-camera.svg','aim-touch.svg','demo.webp','jogo.webp','celular.png','painel.png','social.png'].map(name=>'docs/assets/'+name)]

await rm(out,{recursive:true,force:true})
await mkdir(out,{recursive:true})
await Promise.all(files.map(file=>copyFile(join(root,file),join(out,file.split('/').pop()))))
const page=await readFile(join(root,'site/index.html'),'utf8')
const phone=(await readFile(join(root,'site/phone.svg'),'utf8')).trim()
for(const text of Object.values(languages)) {
  const values={...text,url,phone},used=new Set()
  const html=page.replace(/\{\{(\w+)\}\}/g,(_,key)=>{
    if(!(key in values)) throw new Error('Falta o texto "'+key+'" em '+text.lang)
    used.add(key)
    return values[key]
  })
  const unused=Object.keys(text).filter(key=>!used.has(key) && key!=='folder')
  if(unused.length) throw new Error('Textos sem uso em '+text.lang+': '+unused.join(', '))
  await mkdir(join(out,text.folder),{recursive:true})
  await writeFile(join(out,text.folder,'index.html'),html)
}
console.log('Site montado em build/site')
