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

export function addresses() {
  const options = Object.entries(networkInterfaces()).flatMap(([name, rows]) => rows
    .filter(a => a.family === 'IPv4' && !a.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address))
    .map(a => ({ name, ip: a.address })))
  return options.sort((a,b) => Number(/virtual|wsl|vpn|vEthernet/i.test(a.name)) - Number(/virtual|wsl|vpn|vEthernet/i.test(b.name)))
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
const headers = {
  'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'self'; img-src 'self' data:; connect-src 'self' wss: ws:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'Permissions-Policy':'microphone=(), geolocation=(), camera=(self), gyroscope=(self), accelerometer=(self)'
}

export async function start({ip = addresses()[0]?.ip || loop, webPort=18443, pcPort=18440, gamePort=18441}={}) {
  const token = randomBytes(24).toString('base64url')
  const tls = await selfsigned.generate([{name:'commonName',value:'LumeCraft'}],{
    keySize:2048, algorithm:'sha256', notAfterDate:new Date(Date.now()+86400000*7),
    extensions:[{name:'basicConstraints',cA:false},{name:'subjectAltName',altNames:[{type:7,ip}]}]
  })
  let state = initial(), last=0, gameSeen=0, game=null, source='', aspect=16/9, rendering=false
  const udp = createSocket('udp4')
  const isPlaying = () => Date.now()-gameSeen < 2400
  const status = () => ({...state, connected:!!last, game:isPlaying(), rendering:isPlaying() && rendering, aspect})
  function transmit() {
    if (!game || !isPlaying()) return
    const {on,x,y,radius,brightness,range,markers}=state
    udp.send(['LC1',+(on && state.mode!=='search'),x,y,radius,brightness,range,+markers].join(' '),game,loop)
  }
  udp.on('message',(data,remote)=>{
    if(remote.address!==loop || data.length>48) return
    const match=/^LUME1 ([0-9.]+) ([01])$/.exec(data.toString())
    if(!match || !Number.isFinite(+match[1])) return
    const ratio=limit(+match[1],.5,4)
    if (aspect!==ratio && source?.readyState===1) source.send('ok '+ratio)
    aspect=ratio
    rendering=match[2]==='1'
    game=remote.port
    gameSeen=Date.now()
    transmit()
  })
  function reset() { last=0; state=initial(); source=''; transmit() }
  function accept(text, from) {
    let msg
    try { msg=JSON.parse(text) } catch { return false }
    if(msg?.key!==token) return false
    const clean=normalize(msg)
    if(!clean) return false
    state=clean; source=from; last=Date.now(); transmit()
    return true
  }
  let mobileUrl, qr, desktopUrl, phoneOrigin
  const handler = local => async (req,res)=>{
    res.setHeader('Connection','keep-alive')
    const send=(code,data='',mime='text/plain')=>res.writeHead(code,{...headers,'Content-Type':mime+'; charset=utf-8'}).end(data)
    const origin=local?desktopUrl:phoneOrigin
    if (!origin || req.headers.host!==new URL(origin).host) return send(403)
    const path=req.url
    try {
      if (req.method==='POST' && path==='/frame' && req.headers.origin===origin) {
        const parts=[]
        let length=0
        for await(const chunk of req) {
          length+=chunk.length
          if(length>768) return send(413)
          parts.push(chunk)
        }
        return send(accept(Buffer.concat(parts).toString(),'http')?204:403)
      }
      if (req.method!=='GET') return send(405)
      if (local && path==='/pair') return send(200,JSON.stringify({qr,ip,test:'/phone.html#'+token}), 'application/json')
      if (local && path==='/live') return send(200,JSON.stringify(status()),'application/json')
      const file=path==='/'?(local?'desk.html':'phone.html'):path.slice(1)
      if (!publicFiles.includes(file) && !(local && localFiles.includes(file))) return send(404)
      return send(200, await readFile(new URL('../web/'+file,import.meta.url)),content[file.split('.').pop()])
    } catch { if(!res.headersSent) send(500) }
  }
  const panel=http(handler(true))
  const phone=https({key:tls.private,cert:tls.cert,minVersion:'TLSv1.2'},handler(false))
  const sockets=new WebSocketServer({noServer:true,maxPayload:768,perMessageDeflate:false})
  for(const server of [panel,phone]) {
    server.requestTimeout=5000
    server.maxConnections=32
    server.on('upgrade',(req,socket,head)=>{
      const origin=server===panel?desktopUrl:phoneOrigin
      if(!origin || req.headers.origin!==origin || req.headers.host!==new URL(origin).host || req.url!=='/beam') return socket.destroy()
      sockets.handleUpgrade(req,socket,head,ws=>{
        let authenticated=false
        const timer=setTimeout(()=>{ if(!authenticated) ws.terminate() },3000)
        ws.on('error',()=>{})
        ws.on('message',data=>{
          if(!accept(data.toString(),ws)) return ws.close(1008)
          if(!authenticated) { authenticated=true; ws.send('ok '+aspect) }
        })
        ws.on('close',()=>{clearTimeout(timer); if(source===ws) reset()})
      })
    })
  }
  let interval
  const close=()=>{
    clearInterval(interval)
    reset()
    for(const ws of sockets.clients) ws.terminate()
    for(const server of [phone,panel]) {server.closeAllConnections(); server.close()}
    try { udp.close() } catch {}
  }
  try {
    udp.bind(gamePort,loop); await once(udp,'listening')
    phone.listen(webPort,ip); await once(phone,'listening')
    phoneOrigin='https://'+ip+':'+phone.address().port
    mobileUrl=phoneOrigin+'/#'+token
    qr=await QRCode.toDataURL(mobileUrl,{width:420,margin:4,errorCorrectionLevel:'M'})
    panel.listen(pcPort,loop); await once(panel,'listening')
    desktopUrl='http://'+loop+':'+panel.address().port
    interval=setInterval(()=>{ if(last && Date.now()-last>1300) reset() },100)
    return { desktopUrl, phoneOrigin, gamePort:udp.address().port, status, close }
  } catch(e) {close(); throw e}
}

