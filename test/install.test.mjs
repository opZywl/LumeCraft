import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {copyFile,mkdir,mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {promisify} from 'node:util'

const run=promisify(execFile)
async function setup(t,before) {
  const root=await mkdtemp(join(tmpdir(),'lumecraft-')),mods=join(root,'.minecraft','mods')
  t.after(()=>rm(root,{recursive:true,force:true}))
  const {version}=JSON.parse(await readFile('package.json')),jar='LumeCraft-1.8.9-'+version+'.jar'
  for(const folder of [join(root,'scripts'),join(root,'build','libs'),join(mods,'1.8.9')]) await mkdir(folder,{recursive:true})
  await copyFile('package.json',join(root,'package.json'))
  await copyFile('scripts/install.mjs',join(root,'scripts','install.mjs'))
  await writeFile(join(root,'build','libs',jar),'novo')
  for(const file of before) await writeFile(join(mods,file),'antigo')
  const jars=async folder=>(await readdir(folder)).filter(file=>file.endsWith('.jar')).sort()
  return {
    jar,mods,
    install:(...args)=>run(process.execPath,[join(root,'scripts','install.mjs'),...args],{env:{...process.env,APPDATA:root}}),
    found:async()=>[await jars(mods),await jars(join(mods,'1.8.9'))]
  }
}
test('instalar deixa um só LumeCraft nas duas pastas que o Forge lê',async t=>{
  const {jar,mods,install,found}=await setup(t,['LumeCraft-1.8.9-1.0.0 (1).jar','OutroMod-1.8.9.jar','1.8.9/LumeCraft-1.8.9-0.9.0.jar'])
  await install()
  assert.deepEqual(await found(),[['OutroMod-1.8.9.jar'],[jar]])
  assert.equal(await readFile(join(mods,'1.8.9',jar),'utf8'),'novo')
})
test('instalar em uma pasta escolhida também não duplica o mod',async t=>{
  const {jar,mods,install,found}=await setup(t,['LumeCraft-1.8.9-0.9.0.jar','1.8.9/LumeCraft-1.8.9-0.9.0.jar','1.8.9/OutroMod-1.8.9.jar'])
  await install(mods)
  assert.deepEqual(await found(),[[jar],['OutroMod-1.8.9.jar']])
})
