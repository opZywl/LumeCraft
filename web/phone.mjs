import {direction,center,project,locate} from './aim.mjs'
const $=s=>document.querySelector(s)
const key=location.hash.slice(1)
const stage=$('#stage'), lamp=$('#lamp'), panel=$('#settings'), video=$('video')
const remote=location.protocol==='https:'
const params=['radius','brightness','range','sensitivity']
const s={on:false,x:.5,y:.5,markers:false,torch:false,mode:'sensor'}
const newId=()=>Math.random().toString(36).slice(2)
let mode='sensor', id=newId(), socket=null, heard=0, retry=0, worked=false, post=false, posting=false, connected=false, refused='', sensed=false
let aspect=16/9, latest, frame, wake, hide, fallback, stream, revision=0, seen=0, pendingCenter=true
let lastSend=0,dirty=true,press,hold,consumed=false
const preview=document.createElement('canvas')
const ctx=preview.getContext('2d',{willReadFrequently:true})
const mark=()=>{dirty=true}
const payload=()=>JSON.stringify({...s,key,id})
const status=ok=>{
  connected=ok
  $('#link').classList.toggle('ok',ok)
  $('#link').textContent=ok?'Conectado ao PC':refused==='taken'?'Em uso em outra página':key && !refused?'Reconectando…':'Leia o QR do painel'
  if(!ok) stage.classList.remove('quiet')
  else if(s.on && !panel.open) guide()
}
function message(a,b='',time=2800) {
  clearTimeout(hide)
  $('#hint').textContent=a
  $('#detail').textContent=b
  stage.classList.remove('quiet')
  if(time) hide=setTimeout(()=>{if(connected && !panel.open) stage.classList.add('quiet')},time)
}
function guide() {
  if(refused==='taken') return message('Outra página assumiu a luz','Toque na lanterna para usar esta',0)
  if(refused || !key) return message('Leia o QR Code do painel','Esta sessão não está mais ativa',0)
  if(mode==='camera' && s.on && s.mode==='search') return message('Enquadre as quatro marcas','Aponte a câmera traseira para a tela inteira',0)
  if(s.on) message(mode==='touch'?'Arraste para mover a luz':'Lanterna ligada',mode==='sensor'?'Segure a lanterna para centralizar':'Toque fora da lanterna para ver os ajustes')
  else message('Aponte para o centro da tela','Toque na lanterna para ligar',0)
}
function connect() {
  const ws=socket=new WebSocket((remote?'wss:':'ws:')+'//'+location.host+'/beam')
  heard=performance.now()
  ws.onopen=()=>ws.send(payload())
  ws.onmessage=e=>{
    if(ws!==socket || !e.data.startsWith('ok ')) return
    aspect=Number(e.data.slice(3))||16/9
    heard=performance.now();worked=true;post=false
    if(!connected) status(true)
    if(document.hidden && s.on) send()
  }
  ws.onclose=e=>{if(ws===socket) lose(e.code)}
}
function lose(code) {
  const old=socket
  socket=null
  old?.close()
  if(code===4001 || code===1008) {
    refused=code===4001?'taken':'ended'
    status(false)
    return s.on?toggle(false):guide()
  }
  if(connected && !post) status(false)
  post=true;mark()
  retry=performance.now()+(worked?850:10000)
}
async function send() {
  if(!key || refused) return
  if(post?posting:socket?.readyState!==1 || socket.bufferedAmount>2047) return
  lastSend=performance.now(); dirty=false
  if(!post) return socket.send(payload())
  posting=true
  const cut=new AbortController(), timer=setTimeout(()=>cut.abort(),1700)
  try {
    const res=await fetch('/frame',{method:'POST',body:payload(),signal:cut.signal})
    if(res.status===409 || res.status===403) return lose(res.status===409?4001:1008)
    if(res.ok) aspect=Number(await res.text())||16/9
    if(post && connected!==res.ok) status(res.ok)
  } catch { if(post && connected) status(false) }
  finally { clearTimeout(timer);posting=false }
}
function aim(pos,smooth=1) {
  if(!pos) return
  for(const axis of ['x','y']) s[axis]+=(Math.max(-.5,Math.min(1.5,pos[axis]))-s[axis])*smooth
  mark()
}
function calibrate(){
  frame=latest?center(latest):null
  pendingCenter=!frame
  aim({x:.5,y:.5})
}
function orient(e) {
  const now=direction(e)
  if(!now) return
  sensed=true
  clearTimeout(fallback)
  if(mode!=='sensor' || !s.on) return
  latest=now
  if(pendingCenter) calibrate()
  if(!frame) return
  aim(project(frame,latest,s.sensitivity,aspect),.53)
}
window.addEventListener('deviceorientation',orient)
async function enableMotion() {
  try {
    if(!window.DeviceOrientationEvent) throw Error()
    const asked=performance.now()
    if(DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission()!=='granted') throw Error()
    if(mode!=='sensor'||!s.on) return
    if(performance.now()-asked>400) {
      toggle(false)
      return message('Movimento liberado','Aponte para o centro da tela e toque na lanterna',0)
    }
    if(!sensed) fallback=setTimeout(()=>{ if(s.on && mode==='sensor') useTouch('Sem sinal do sensor') },3200)
  } catch { if(s.on && mode==='sensor') useTouch('Movimento indisponível') }
}
function useTouch(why) {
  setMode('touch')
  if(panel.open) $('#help').textContent=why+'. '+$('#help').textContent
  message(why,'Arraste o dedo para mover o feixe',4600)
}
function releaseCamera() {
  stream?.getTracks().forEach(t=>t.stop())
  stream=null;video.srcObject=null;s.torch=false
}
async function camera() {
  const current=++revision
  releaseCamera()
  s.markers=mode==='camera' && s.on
  if(!s.on || (!s.markers && !$('#flash').checked)) return
  try {
    const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:960},height:{ideal:540}}})
    if(current!==revision) {media.getTracks().forEach(t=>t.stop());return}
    stream=media; video.srcObject=stream
    const track=stream.getVideoTracks()[0]
    track.onended=()=>{if(stream===media) camera()}
    await video.play()
    if(current!==revision) return
    if($('#flash').checked) {
      try {
        if(!track.getCapabilities?.().torch) throw Error()
        await track.applyConstraints({advanced:[{torch:true}]})
        if(current!==revision) return
        s.torch=true
        $('#flashInfo').textContent='Flash ativo junto com a lanterna.'
      } catch {
        if(current!==revision) return
        $('#flash').checked=false
        $('#flashInfo').textContent='Este navegador não liberou o flash. A luz do jogo continua funcionando.'
        message('Flash indisponível',s.markers?'Enquadre as quatro marcas na tela':'A luz do jogo continua funcionando',s.markers?0:2800)
        if(!s.markers) releaseCamera()
      }
    }
  } catch {
    if(current!==revision) return
    releaseCamera()
    $('#flash').checked=false
    $('#flashInfo').textContent='Câmera indisponível. Verifique as permissões do navegador.'
    if(s.markers) useTouch('Sem acesso à câmera')
    else message('Flash indisponível','Confira a permissão de câmera')
  } finally {mark()}
}
function setMode(next) {
  mode=next
  s.mode=mode==='camera'?'search':mode
  seen=0; latest=null; calibrate()
  document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode))
  $('#help').textContent={
    sensor:'Aponte a traseira para o centro ao ligar. Para ajustar de novo, segure a lanterna por um segundo.',
    touch:'Com a lanterna ligada, deslize o dedo pela tela para posicionar o feixe.',
    camera:'Mantenha as quatro marcas dos cantos no enquadramento, com o celular em pé. A análise acontece só aqui no aparelho.'
  }[mode]
  $('#zero').hidden=mode!=='sensor'
  if(s.on && mode==='sensor') enableMotion()
  camera(); guide()
}
async function stayAwake() {
  try { wake=await navigator.wakeLock?.request('screen'); if(!s.on) wake?.release() } catch {}
}
function toggle(value) {
  if(value && (!key || refused==='ended')) return guide()
  if(value && refused) {refused='';id=newId();status(false)}
  s.on=value; latest=null; calibrate()
  lamp.setAttribute('aria-pressed',String(value))
  clearTimeout(fallback)
  if(value) {
    if(mode==='sensor') enableMotion()
    if(mode==='camera') {seen=0;s.mode='search'}
    stayAwake()
  } else {wake?.release();wake=null}
  camera(); navigator.vibrate?.(18); guide(); mark(); send()
}
function look() {
  if(!video.videoWidth || video.readyState<2) return null
  const w=360,h=Math.round(w*video.videoHeight/video.videoWidth)
  if(preview.width!==w || preview.height!==h) {preview.width=w;preview.height=h}
  ctx.drawImage(video,0,0,w,h)
  return locate(ctx.getImageData(0,0,w,h))
}
setInterval(()=>{
  if(!s.markers) return
  const pos=look()
  if(pos) {
    aim(pos,seen ? .67 : 1);seen=performance.now()
    if(s.mode!=='camera') {s.mode='camera';message('Tela localizada','Mantenha os quatro cantos visíveis')}
  } else if(performance.now()-seen>420 && s.mode!=='search') {
    s.mode='search'; seen=0; guide(); mark()
  }
},50)

stage.addEventListener('pointerdown',e=>{
  if(e.target.closest('header')) return
  if(!e.isPrimary && press && (press.lamp || consumed && mode==='touch')) return
  clearTimeout(hold)
  press={id:e.pointerId,x:e.clientX,y:e.clientY,lamp:!!e.target.closest('#lamp')}
  stage.setPointerCapture(e.pointerId)
  consumed=false
  if(press.lamp && mode==='sensor' && s.on) hold=setTimeout(()=>{
    consumed=true;calibrate();navigator.vibrate?.(30);message('Mira centralizada')
  },720)
})
stage.addEventListener('pointermove',e=>{
  if(!press || e.pointerId!==press.id) return
  if(Math.hypot(press.x-e.clientX,press.y-e.clientY)>7) {clearTimeout(hold);consumed=true}
  if(mode==='touch' && s.on && consumed) aim({x:e.clientX/innerWidth,y:e.clientY/innerHeight})
})
stage.addEventListener('pointerup',e=>{
  if(!press || e.pointerId!==press.id) return
  clearTimeout(hold)
  if(!consumed) { if(press.lamp) toggle(!s.on); else guide() }
  press=null
})
stage.addEventListener('pointercancel',e=>{if(e.pointerId===press?.id) {clearTimeout(hold);press=null}})
lamp.onclick=e=>{if(e.detail===0) toggle(!s.on)}
$('#tune').onclick=()=>panel.showModal()
$('#done').onclick=()=>panel.close()
panel.onclose=()=>{
  if(panel.returnValue==='center') message('Mira centralizada')
  else guide()
  panel.returnValue=''
}
$('#zero').onclick=()=>{calibrate();panel.close('center')}
$('#flash').onchange=()=>{
  $('#flashInfo').textContent=$('#flash').checked?'O flash será solicitado ao ligar a lanterna.':'Flash físico desativado.'
  camera()
}
$('#full').hidden=!document.fullscreenEnabled
$('#full').onclick=async()=>{if(document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen();panel.close()}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode))
for(const id of params) {
  const input=$('#'+id)
  input.oninput=()=>{
    s[id]=+input.value
    input.previousElementSibling.querySelector('output').textContent=id==='range'?s[id]+' blocos':id==='sensitivity'?s[id].toFixed(2).replace('.',',')+'×':Math.round(100*s[id])+'%'
    mark()
  }
  input.oninput()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden && s.on && remote) toggle(false)})
window.addEventListener('pagehide',()=>{if(s.on) toggle(false)})
window.addEventListener('hashchange',()=>location.reload())
if(!key) status(false)
setMode(mode)
setInterval(()=>{
  if(!key || refused || document.hidden && !s.on) return
  const now=performance.now()
  if(socket && now-heard>3000) lose()
  if(!socket && now>=retry) connect()
  if(dirty || now-lastSend>350) send()
},16)
