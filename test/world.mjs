import {start} from '../host/bridge.mjs'
import {gradle,root} from '../scripts/gradle.mjs'
import {createInterface} from 'node:readline'
import {readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {WebSocket} from 'ws'
const output=join(root,'build/smoke')
await rm(output,{recursive:true,force:true})
const b=await start({ip:'127.0.0.1',pcPort:0,webPort:0})
try {
  const pair=await (await fetch(b.desktopUrl+'/pair')).json()
  const ws=new WebSocket(b.phoneOrigin.replace('https:','wss:')+'/beam',{origin:b.phoneOrigin,rejectUnauthorized:false})
  await once(ws,'open')
  const key=pair.test.split('#')[1]
  let state={on:false,x:.5,y:.5,radius:.22,brightness:1.1,range:28,mode:'touch'}
  let inWorld=false
  const signal=setInterval(()=>{ws.send(JSON.stringify({...state,key}));inWorld||=b.status().rendering},45)
  const game=gradle('smokeRunClient --console=plain',{stdio:['ignore','pipe','inherit']})
  const closed=once(game,'close')
  const recent=[]
  for await(const line of createInterface({input:game.stdout})) {
    recent.push(line)
    if(recent.length>60) recent.shift()
    const request=/LUME-SMOKE (\{.*\})/.exec(line)
    if(request) state=JSON.parse(request[1])
  }
  const [code]=await closed
  clearInterval(signal);ws.close()
  const result=JSON.parse(await readFile(join(output,'resultado.json'),'utf8').catch(()=>'null'))
  if(code!==0 || !result) console.error(recent.join('\n'))
  assert.equal(code,0,'O Minecraft fechou com erro')
  assert.ok(result,'O teste não chegou ao fim')
  console.log(JSON.stringify(result,null,2))
  assert.deepEqual(result.erros,[])
  assert.equal(inWorld,true,'O painel não percebeu o jogo no mundo')
  console.log('Feixe conferido dentro do mundo. Imagens em build/smoke')
} finally {b.close()}
