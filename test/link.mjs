import {start} from '../host/bridge.mjs'
import {gradle} from '../scripts/gradle.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {WebSocket} from 'ws'
const b=await start({ip:'127.0.0.1',pcPort:0,webPort:0})
try {
  const pair=await (await fetch(b.desktopUrl+'/pair')).json()
  const ws=new WebSocket(b.phoneOrigin.replace('https:','wss:')+'/beam',{origin:b.phoneOrigin,rejectUnauthorized:false})
  await once(ws,'open')
  let heard=false
  const timer=setInterval(()=>{
    ws.send(JSON.stringify({key:pair.test.split('#')[1],on:true,x:.23,y:.71,range:27,brightness:1.15,radius:.22}))
    heard||=b.status().game
  },45)
  try {
    const [code]=await once(gradle('linkSmoke --console=plain --quiet'),'exit')
    assert.equal(code,0)
    assert.equal(heard,true)
  } finally {clearInterval(timer);ws.close()}
} finally {b.close()}
