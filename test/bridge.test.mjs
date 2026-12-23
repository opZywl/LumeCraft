import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createSocket} from 'node:dgram'
import {setTimeout as sleep} from 'node:timers/promises'
import {WebSocket} from 'ws'
import https from 'node:https'
import {normalize,start} from '../host/bridge.mjs'

const packet={on:true,x:.31,y:.74,radius:.24,range:25,brightness:1.4,mode:'sensor'}
test('limites do protocolo',()=>{
  assert.equal(normalize(null),null)
  assert.equal(normalize({...packet,x:NaN}),null)
  assert.equal(normalize({...packet,on:1}),null)
  assert.equal(normalize({...packet,radius:300}).radius,.48)
  assert.equal(normalize({...packet,range:-1}).range,3)
})
test('painel privado, pareamento TLS, pacotes UDP, perda de sinal e desconexão',{timeout:10000},async t=>{
  const host=await start({ip:'127.0.0.1',pcPort:0,webPort:0,gamePort:0})
  const udp=createSocket('udp4')
  t.after(()=>{udp.close();host.close()})
  const request=(path,method='GET',body='')=>new Promise((ok,fail)=>{
    const req=https.request(host.phoneOrigin+path,{method,rejectUnauthorized:false,headers:{origin:host.phoneOrigin}},res=>{res.resume();ok(res.statusCode)})
    req.on('error',fail);req.end(body)
  })
  assert.equal(await request('/pair'),404)
  assert.equal(await request('/live'),404)
  assert.equal(await request('/'),200)
  assert.equal(await request('/frame','POST','{}'),403)
  const {test:link}=await (await fetch(host.desktopUrl+'/pair')).json()
  const key=link.split('#')[1]
  const uri=host.phoneOrigin.replace('https:','wss:')+'/beam'
  const ws=new WebSocket(uri,{origin:host.phoneOrigin,rejectUnauthorized:false})
  await once(ws,'open')
  const next=async()=>String((await once(udp,'message'))[0])
  udp.send('LUME1 1.6 1',host.gamePort,'127.0.0.1')
  assert.match(await next(),/^LC1 0 /)
  const ready=once(ws,'message')
  ws.send(JSON.stringify({...packet,key}))
  assert.equal(String((await ready)[0]),'ok 1.6')
  assert.equal(await next(),'LC1 1 0.31 0.74 0.24 1.4 25 0')
  assert.equal(host.status().game,true)
  ws.send(JSON.stringify({...packet,key,mode:'search',markers:true}))
  assert.equal(await next(),'LC1 0 0.31 0.74 0.24 1.4 25 1')
  assert.match(await next(),/^LC1 0 /)
  assert.equal(host.status().connected,false)
  ws.send(JSON.stringify({...packet,key}))
  assert.match(await next(),/^LC1 1 /)
  ws.close()
  assert.match(await next(),/^LC1 0 /)
  await sleep(40)
  assert.equal(host.status().connected,false)
  const viaHttp=next()
  assert.equal(await request('/frame','POST',JSON.stringify({...packet,key})),204)
  assert.match(await viaHttp,/^LC1 1 /)
})
