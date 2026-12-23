import {start} from '../host/bridge.mjs'
import {execFileSync,spawn} from 'node:child_process'
import {delimiter} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {WebSocket} from 'ws'
const jar='build/LumeCraft-1.8.9.jar'
execFileSync('javac',['--release','8','-cp',jar,'-d','build/test','test/LinkSmoke.java'],{stdio:'inherit'})
const b=await start({ip:'127.0.0.1',pcPort:0,webPort:0})
try {
  const pair=await (await fetch(b.desktopUrl+'/pair')).json()
  const ws=new WebSocket(b.phoneOrigin.replace('https:','wss:')+'/beam',{origin:b.phoneOrigin,rejectUnauthorized:false})
  await once(ws,'open')
  const proc=spawn(process.env.LUME_JAVA || 'java',['-cp','build/test'+delimiter+jar,'dev.lumecraft.LinkSmoke'],{stdio:'inherit'})
  const timer=setInterval(()=>ws.send(JSON.stringify({key:pair.test.split('#')[1],on:true,x:.23,y:.71,range:27,brightness:1.15,radius:.22})),45)
  try {
    const [code]=await once(proc,'exit')
    assert.equal(code,0)
    assert.equal(b.status().game,true)
  } finally {clearInterval(timer);ws.close()}
} finally {b.close()}
