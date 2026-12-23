import {describe,test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createSocket} from 'node:dgram'
import {connect} from 'node:net'
import {setTimeout as sleep} from 'node:timers/promises'
import {WebSocket} from 'ws'
import https from 'node:https'
import {addresses,normalize,start} from '../host/bridge.mjs'

const packet={on:true,x:.31,y:.74,radius:.24,range:25,brightness:1.4,mode:'sensor',id:'a'}
async function setup(t,options={}) {
  const host=await start({ip:'127.0.0.1',pcPort:0,webPort:0,gamePort:0,...options})
  const game=createSocket('udp4')
  t.after(()=>{game.close();host.close()})
  const pair=async()=>(await fetch(host.desktopUrl+'/pair')).json()
  const key=(await pair()).test.split('#')[1]
  return {
    host,game,key,pair,
    next:async()=>String((await once(game,'message'))[0]),
    say:(text,socket=game)=>socket.send(text,host.gamePort,'127.0.0.1'),
    request:(path,method='GET',body='')=>new Promise((ok,fail)=>{
      const req=https.request(host.phoneOrigin+path,{method,rejectUnauthorized:false,headers:{origin:host.phoneOrigin}},res=>{
        let text=''
        res.on('data',part=>{text+=part})
        res.on('end',()=>ok({code:res.statusCode,text}))
      })
      req.on('error',fail);req.end(body)
    }),
    open:async()=>{
      const ws=new WebSocket(host.phoneOrigin.replace('https:','wss:')+'/beam',{origin:host.phoneOrigin,rejectUnauthorized:false})
      await once(ws,'open')
      ws.frame=change=>ws.send(JSON.stringify({...packet,key,...change}))
      return ws
    }
  }
}
test('limites do protocolo',()=>{
  assert.equal(normalize(null),null)
  assert.equal(normalize({...packet,x:NaN}),null)
  assert.equal(normalize({...packet,on:1}),null)
  assert.equal(normalize({...packet,radius:300}).radius,.48)
  assert.equal(normalize({...packet,range:-1}).range,3)
})
test('o QR usa a rede local, não a VPN nem a máquina virtual',()=>{
  const v4=(address,netmask,mac)=>[{family:'IPv4',internal:false,address,netmask,mac}]
  const wifi=v4('192.168.0.10','255.255.255.0','a8:a1:59:00:00:01')
  const others={
    'Conexão Local':v4('10.8.0.6','255.255.255.252','00:ff:12:00:00:01'),
    CloudflareWARP:v4('172.16.0.2','255.255.255.255','00:00:00:00:00:00'),
    NordLynx:v4('10.5.0.2','255.255.0.0','00:00:00:00:00:00'),
    'VMware Network Adapter VMnet8':v4('192.168.92.1','255.255.255.0','00:50:56:c0:00:08'),
    'Ethernet 2':v4('192.168.56.1','255.255.255.0','0a:00:27:00:00:0b'),
    'vEthernet (WSL (Hyper-V firewall))':v4('172.22.0.1','255.255.240.0','00:15:5d:00:00:01')
  }
  for(const [name,rows] of Object.entries(others)) {
    assert.equal(addresses({[name]:rows,'Wi-Fi':wifi})[0].ip,'192.168.0.10',name)
    assert.equal(addresses({[name]:rows})[0].virtual,true,name)
  }
  assert.equal(addresses({'vEthernet (Externo)':wifi})[0].virtual,false)
  const hotspot=v4('192.168.137.1','255.255.255.0','a8:a1:59:00:00:02')
  assert.equal(addresses({'Conexão Local* 2':hotspot,'Wi-Fi':wifi},'192.168.0.10')[0].name,'Wi-Fi')
  assert.deepEqual(addresses({'Wi-Fi':v4('8.8.8.8','255.255.255.0','a8:a1:59:00:00:01')}),[])
})
describe('ponte',{concurrency:true},()=>{
  test('painel privado, pareamento TLS, pacotes UDP, perda de sinal e desconexão',{timeout:10000},async t=>{
    const {host,key,next,say,request,open}=await setup(t)
    assert.equal((await request('/pair')).code,404)
    assert.equal((await request('/live')).code,404)
    assert.equal((await request('/network','POST','127.0.0.1')).code,405)
    assert.equal((await request('/')).code,200)
    assert.equal((await request('/frame','POST','{}')).code,403)
    const ws=await open()
    say('LUME1 1.6 1')
    assert.match(await next(),/^LC1 0 /)
    const ready=once(ws,'message')
    ws.frame()
    assert.equal(String((await ready)[0]),'ok 1.6')
    assert.equal(await next(),'LC1 1 0.31 0.74 0.24 1.4 25 0')
    assert.equal(host.status().game,true)
    ws.frame({mode:'search',markers:true})
    assert.equal(await next(),'LC1 0 0.31 0.74 0.24 1.4 25 1')
    assert.match(await next(),/^LC1 0 /)
    assert.equal(host.status().connected,false)
    ws.frame()
    assert.match(await next(),/^LC1 1 /)
    ws.close()
    assert.match(await next(),/^LC1 0 /)
    await sleep(40)
    assert.equal(host.status().connected,false)
    const viaHttp=next()
    assert.deepEqual(await request('/frame','POST',JSON.stringify({...packet,key})),{code:200,text:'1.6'})
    assert.match(await viaHttp,/^LC1 1 /)
  })
  test('o celular recebe um sinal por segundo com a proporção atual, mesmo depois de uma pausa',{timeout:10000},async t=>{
    const {host,say,open}=await setup(t)
    const ws=await open(),heard=[]
    ws.on('message',data=>heard.push(String(data)))
    ws.frame()
    await sleep(1500)
    assert.equal(host.status().connected,false)
    assert.ok(heard.length>=2)
    say('LUME1 2.4 1')
    await sleep(1100)
    assert.equal(heard.at(-1),'ok 2.4')
  })
  test('a página mais nova assume a luz e a anterior é avisada',{timeout:10000},async t=>{
    const {host,key,request,open}=await setup(t)
    const first=await open(),second=await open()
    first.frame({x:.2})
    await sleep(50)
    const dismissed=once(first,'close')
    second.frame({id:'b',x:.8})
    assert.equal((await dismissed)[0],4001)
    assert.equal(host.status().x,.8)
    assert.equal((await request('/frame','POST',JSON.stringify({...packet,key,on:false}))).code,409)
    assert.equal(host.status().on,true)
    assert.equal(host.status().connected,true)
    const back=await open()
    back.frame({id:'c',x:.4})
    await once(second,'close')
    assert.equal(host.status().x,.4)
  })
  test('chave errada encerra a conexão',{timeout:10000},async t=>{
    const {open}=await setup(t)
    const ws=await open()
    ws.frame({key:'outra sessão'})
    assert.equal((await once(ws,'close'))[0],1008)
  })
  test('uma mensagem malformada não derruba a ponte',{timeout:10000},async t=>{
    const {host,open}=await setup(t)
    for(const id of [{toString:0},[[]],null,7,undefined]) {
      const ws=await open(),answer=once(ws,'message')
      ws.frame({id,x:.4})
      assert.match(String((await answer)[0]),/^ok /)
      ws.close()
    }
    assert.equal(host.status().x,.4)
  })
  test('um segundo Minecraft parado no menu não rouba o sinal',{timeout:10000},async t=>{
    const {host,say}=await setup(t)
    const menu=createSocket('udp4')
    t.after(()=>menu.close())
    let stolen=0
    menu.on('message',()=>stolen++)
    say('LUME1 1.6 1');await sleep(60)
    say('LUME1 1.25 0',menu);await sleep(60)
    say('LUME1 1.25 1',menu);await sleep(60)
    assert.equal(stolen,0)
    assert.equal(host.status().aspect,1.6)
    assert.equal(host.status().rendering,true)
    say('LUME1 1.6 0');await sleep(60)
    say('LUME1 1.25 1',menu);await sleep(60)
    assert.equal(stolen,1)
    assert.equal(host.status().aspect,1.25)
  })
  test('trocar de rede atualiza o QR e o painel percebe',{timeout:15000},async t=>{
    const wifi={name:'Wi-Fi',ip:'127.0.0.2',virtual:false},phone={name:'Roteador',ip:'127.0.0.3',virtual:false}
    const wsl={name:'WSL',ip:'127.0.0.4',virtual:true}
    let list=[wsl]
    const {host,pair}=await setup(t,{ip:undefined,networks:()=>list})
    const live=async()=>(await (await fetch(host.desktopUrl+'/live')).json()).pairing
    const nothing=await pair(),before=await live()
    assert.equal(nothing.qr,null)
    assert.equal(host.phoneOrigin,'')
    list=[wifi,wsl]
    await sleep(1600)
    const home=await pair()
    assert.equal(home.ip,wifi.ip)
    assert.match(home.qr,/^data:image/)
    assert.notEqual(await live(),before)
    list=[phone,wsl]
    await sleep(1600)
    assert.equal((await pair()).ip,phone.ip)
    const choose=ip=>fetch(host.desktopUrl+'/network',{method:'POST',headers:{origin:host.desktopUrl},body:ip}).then(res=>res.status)
    assert.equal(await choose('10.9.9.9'),404)
    assert.equal((await pair()).ip,phone.ip)
    assert.equal(await choose(wsl.ip),204)
    assert.equal((await pair()).ip,wsl.ip)
    await sleep(1200)
    assert.equal((await pair()).ip,wsl.ip)
  })
  test('uma rede ligada depois aparece mesmo com o teste no PC aberto',{timeout:15000},async t=>{
    const wifi={name:'Wi-Fi',ip:'127.0.0.2',virtual:false},cable={name:'Cabo',ip:'127.0.0.3',virtual:false}
    let list=[]
    const {host,key,pair}=await setup(t,{ip:undefined,networks:()=>list})
    const live=async()=>(await fetch(host.desktopUrl+'/live')).json()
    const trial=new WebSocket(host.desktopUrl.replace('http:','ws:')+'/beam',{origin:host.desktopUrl})
    await once(trial,'open')
    const frames=setInterval(()=>trial.send(JSON.stringify({...packet,key,on:false})),200)
    t.after(()=>clearInterval(frames))
    await sleep(400)
    assert.equal((await live()).test,true)
    list=[wifi]
    await sleep(1600)
    assert.equal((await pair()).ip,wifi.ip)
    assert.equal((await live()).test,true)
    const before=(await live()).pairing
    list=[wifi,cable]
    await sleep(1600)
    assert.notEqual((await live()).pairing,before)
    assert.equal((await pair()).ip,wifi.ip)
  })
  test('trocar de rede solta até a conexão que ainda não terminou de abrir',{timeout:15000},async t=>{
    const wifi={name:'Wi-Fi',ip:'127.0.0.2',virtual:false},cable={name:'Cabo',ip:'127.0.0.3',virtual:false}
    const {host,request}=await setup(t,{ip:undefined,networks:()=>[wifi,cable]})
    const opening=connect(new URL(host.phoneOrigin).port,wifi.ip)
    await once(opening,'connect')
    await sleep(50)
    opening.on('error',()=>{})
    let open=true
    opening.on('close',()=>{open=false})
    const change=await fetch(host.desktopUrl+'/network',{method:'POST',headers:{origin:host.desktopUrl},body:cable.ip})
    assert.equal(change.status,204)
    await sleep(200)
    assert.equal(open,false)
    assert.equal((await request('/')).code,200)
  })
  test('encerrar apaga a luz no jogo e solta as conexões',{timeout:10000},async t=>{
    const {host,next,say,open}=await setup(t)
    say('LUME1 1.6 1')
    await next()
    const ws=await open()
    ws.frame()
    assert.match(await next(),/^LC1 1 /)
    const idle=connect(new URL(host.phoneOrigin).port,'127.0.0.1')
    await once(idle,'connect')
    await sleep(50)
    idle.on('error',()=>{})
    const dropped=once(idle,'close'),last=next()
    host.close()
    assert.match(await last,/^LC1 0 /)
    await dropped
  })
})
