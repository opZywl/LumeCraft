import { createServer as http } from 'node:http'
import { createServer as https } from 'node:https'
import { createSocket } from 'node:dgram'
import { randomBytes } from 'node:crypto'
import { networkInterfaces } from 'node:os'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import selfsigned from 'selfsigned'
import QRCode from 'qrcode'
import { WebSocketServer } from 'ws'

const privateIp=/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/
const virtualMac=/^(00:00:00:00:00:00|00:ff:|00:15:5d:|00:50:56:|0a:00:27:|02:42:)/i
const virtualName=/virtual|vmware|wsl|vpn|warp|docker|^(br-|tun|tap|wg|utun)/i
export function addresses(interfaces=networkInterfaces(),preferred='') {
  return Object.entries(interfaces).flatMap(([name,rows])=>rows
    .filter(a=>a.family==='IPv4' && !a.internal && privateIp.test(a.address))
    .map(a=>({name,ip:a.address,virtual:a.netmask==='255.255.255.255' || virtualMac.test(a.mac) || virtualName.test(name)}))
  ).sort((a,b)=>a.virtual-b.virtual || (b.ip===preferred)-(a.ip===preferred))
}
async function reachable() {
  const probe=createSocket('udp4')
  try {
    probe.connect(9,'192.0.2.1')
    await once(probe,'connect')
    return addresses(networkInterfaces(),probe.address().address)
  } catch { return addresses() }
  finally { probe.close() }
}

const limit = (v, min, max) => Math.min(max, Math.max(min,v))
export function normalize(p) {
  if (!p || typeof p.on !== 'boolean' || ![p.x,p.y,p.radius,p.brightness,p.range].every(Number.isFinite)) return null
  return {
    on: p.on, x: limit(p.x,-0.5,1.5), y: limit(p.y,-0.5,1.5),
    radius: limit(p.radius,0.08,0.48), brightness: limit(p.brightness,0.15,2.0),
    range: limit(p.range,3,64), markers: p.markers === true, torch: p.torch === true,
    mode: ['sensor','touch','camera','search'].includes(p.mode) ? p.mode : 'touch'
  }
}
const initial = () => normalize({x:.5,y:.5,radius:.22,brightness:1,range:28,on:false})
const content = {html:'text/html',css:'text/css',mjs:'text/javascript',svg:'image/svg+xml',png:'image/png'}
const publicFiles = ['phone.html','phone.mjs','aim.mjs','lamp.svg','phone.css']
const localFiles = ['desk.html','desk.mjs','desk.css','cave.mjs']
const loop = '127.0.0.1'
const denied = 1008, taken = 4001
const day = 86400000
const timeouts = {headersTimeout:5000,requestTimeout:5000,connectionsCheckingInterval:1000}
const headers = {
  'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'self'; img-src 'self' data:; connect-src 'self' wss: ws:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'Permissions-Policy':'microphone=(), geolocation=(), camera=(self), gyroscope=(self), accelerometer=(self)'
}

export async function start({ip, webPort=18443, pcPort=18440, gamePort=18441, networks=reachable}={}) {
  const token = randomBytes(24).toString('base64url'), session = randomBytes(6).toString('base64url')
  const connections = new Map(), retired = new Set(), certificates = new Map()
  let state = initial(), last=0, gameSeen=0, game=null, source=null, owner='', aspect=16/9, rendering=false
  let desktopUrl='', phone=null, phoneOrigin='', network=null, known='', qr=null, changes=0, changing=false, closed=false
  const udp = createSocket('udp4')
  const isPlaying = () => Date.now()-gameSeen < 2400
  const status = () => ({...state, connected:!!last, game:isPlaying(), rendering:isPlaying() && rendering, aspect})
  const packet = () => ['LC1',+(state.on && state.mode!=='search'),state.x,state.y,state.radius,state.brightness,state.range,+state.markers].join(' ')
  const transmit = done => {
    if(game && isPlaying()) udp.send(packet(),game,loop,done)
    else done?.()
  }
  udp.on('message',(data,remote)=>{
    if(remote.address!==loop || data.length>48) return
    const match=/^LUME1 ([0-9.]+) ([01])$/.exec(data.toString())
    if(!match || !Number.isFinite(+match[1])) return
    if(remote.port!==game && isPlaying() && (rendering || match[2]==='0')) return
    aspect=limit(+match[1],.5,4)
    rendering=match[2]==='1'
    game=remote.port
    gameSeen=Date.now()
    transmit()
  })
  function reset() { last=0; state=initial(); source=null; transmit() }
  function accept(text, from, test) {
    let msg
    try { msg=JSON.parse(text) } catch { return denied }
    const clean=msg?.key===token && normalize(msg)
    if(!clean) return denied
    const id=typeof msg.id==='string'?msg.id.slice(0,40):''
    if(retired.has(id)) return taken
    if(id!==owner) {
      if(owner) retired.add(owner)
      owner=id
      source?.close(taken)
    }
    state={...clean,test}; source=from; last=Date.now(); transmit()
    return 0
  }
  async function body(req) {
    const parts=[]
    let length=0
    for await(const chunk of req) {
      length+=chunk.length
      if(length>768) return null
      parts.push(chunk)
    }
    return Buffer.concat(parts).toString()
  }
  const handler = local => async (req,res)=>{
    const send=(code,data='',mime='text/plain')=>res.writeHead(code,{...headers,'Content-Type':mime+'; charset=utf-8'}).end(data)
    const origin=local?desktopUrl:phoneOrigin
    if(!origin) return send(503)
    if (req.headers.host!==new URL(origin).host) return send(403)
    const path=req.url
    try {
      if (req.method==='POST' && req.headers.origin===origin && (path==='/frame' || local && path==='/network')) {
        const text=await body(req)
        if(text===null) return send(413)
        if(path==='/network') {
          const next=(await networks()).find(a=>a.ip===text)
          return send(next && await use(next)?204:404)
        }
        const refused=accept(text,null,local)
        return refused?send(refused===taken?409:403):send(200,String(aspect))
      }
      if (req.method!=='GET') return send(405)
      if (local && path==='/pair') return send(200,JSON.stringify({qr,ip:network?.ip,networks:await networks(),test:'/phone.html#'+token}),'application/json')
      if (local && path==='/live') return send(200,JSON.stringify({...status(),pairing:session+changes}),'application/json')
      const file=path==='/'?(local?'desk.html':'phone.html'):path.slice(1)
      if (!publicFiles.includes(file) && !(local && localFiles.includes(file))) return send(404)
      return send(200, await readFile(new URL('../web/'+file,import.meta.url)),content[file.split('.').pop()])
    } catch { if(!res.headersSent) send(500) }
  }
  const peers=new WebSocketServer({noServer:true,maxPayload:768,perMessageDeflate:false})
  function guard(server,origin,local) {
    server.maxConnections=128
    server.setTimeout(10000)
    server.on('connection',socket=>{
      if([...connections.keys()].filter(s=>s.remoteAddress===socket.remoteAddress).length>=16) return socket.destroy()
      connections.set(socket,server)
      socket.on('close',()=>connections.delete(socket))
    })
    server.on('upgrade',(req,socket,head)=>{
      if(!origin() || req.headers.origin!==origin() || req.headers.host!==new URL(origin()).host || req.url!=='/beam') return socket.destroy()
      peers.handleUpgrade(req,socket,head,ws=>{
        ws.seen=Date.now()
        ws.on('error',()=>{})
        ws.on('message',data=>{
          const refused=accept(data.toString(),ws,local)
          if(refused) return ws.close(refused)
          ws.seen=Date.now()
          if(!ws.paired) { ws.paired=true; ws.send('ok '+aspect) }
        })
        ws.on('close',()=>{ if(source===ws) reset() })
      })
    })
    return server
  }
  async function certificate(address) {
    if(!certificates.has(address)) certificates.set(address,await selfsigned.generate([{name:'commonName',value:'LumeCraft'}],{
      keySize:2048, algorithm:'sha256', notBeforeDate:new Date(Date.now()-day), notAfterDate:new Date(Date.now()+day*7),
      extensions:[{name:'basicConstraints',cA:false},{name:'subjectAltName',altNames:[{type:7,ip:address}]}]
    }))
    return certificates.get(address)
  }
  async function use(next) {
    if(changing || closed) return false
    if(next && next.ip===network?.ip) return true
    changing=true
    try {
      phone?.close()
      for(const [socket,server] of connections) if(server===phone) socket.destroy()
      phone=null; phoneOrigin=''; qr=null; network=null; changes++
      if(!next) return false
      const {private:key,cert}=await certificate(next.ip)
      const server=guard(https({...timeouts,handshakeTimeout:5000,key,cert,minVersion:'TLSv1.2'},handler(false)),()=>phoneOrigin,false)
      server.listen(webPort,next.ip)
      await once(server,'listening')
      server.on('error',()=>{})
      if(closed) { server.close(); return false }
      phone=server; network=next; phoneOrigin='https://'+next.ip+':'+server.address().port
      qr=await QRCode.toDataURL(phoneOrigin+'/#'+token,{width:420,margin:4,errorCorrectionLevel:'M'})
      changes++
      return true
    } finally { changing=false }
  }
  async function follow() {
    const list=await networks(), found=list.map(a=>a.ip).join()
    if(found!==known) { known=found; changes++ }
    if(network && list.some(a=>a.ip===network.ip)) return
    const next=list.find(a=>!a.virtual)
    if(network || next) await use(next)
  }
  const panel=guard(http(timeouts,handler(true)),()=>desktopUrl,true)
  const timers=[]
  const close=()=>{
    if(closed) return
    closed=true
    timers.forEach(clearInterval)
    last=0; state=initial(); source=null
    for(const ws of peers.clients) ws.terminate()
    phone?.close(); panel.close()
    for(const socket of connections.keys()) socket.destroy()
    transmit(()=>{ try { udp.close() } catch {} })
  }
  try {
    udp.bind(gamePort,loop); await once(udp,'listening')
    if(ip) await use({name:'',ip})
    else await follow()
    panel.listen(pcPort,loop); await once(panel,'listening')
    desktopUrl='http://'+loop+':'+panel.address().port
    timers.push(setInterval(()=>{ if(last && Date.now()-last>(state.test?3500:1300)) reset() },100))
    timers.push(setInterval(()=>{
      for(const ws of peers.clients) {
        if(Date.now()-ws.seen>(ws.paired?10000:3000)) ws.terminate()
        else if(ws.paired) ws.send('ok '+aspect)
      }
    },1000))
    if(!ip) timers.push(setInterval(()=>{ if(!last || state.test) follow().catch(()=>{}) },1000))
    return { desktopUrl, get phoneOrigin() { return phoneOrigin }, get network() { return network }, gamePort:udp.address().port, status, close }
  } catch(e) {close(); throw e}
}
