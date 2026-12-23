import {direction,center,project,locate} from './aim.mjs'
const $=s=>document.querySelector(s)
const key=location.hash.slice(1)
const stage=$('#stage'), lamp=$('#lamp'), panel=$('#settings'), video=$('video')
const params=['radius','brightness','range','sensitivity']
const s={on:false,x:.5,y:.5,markers:false,torch:false,mode:'sensor'}
let mode='sensor', socket, confirmed=false, post=false, posting=false, connected=false
let aspect=16/9, latest, frame, wake, hide, fallback, stream, revision=0, seen=0, pendingCenter=true
let lastSend=0,dirty=true,press,hold,consumed=false
const preview=document.createElement('canvas')
const ctx=preview.getContext('2d',{willReadFrequently:true})
const mark=()=>{dirty=true}
const status=ok=>{
  connected=ok
  $('#link').classList.toggle('ok',ok)
  $('#link').textContent=ok?'Conectado ao PC':key?'Reconectando…':'Leia o QR do painel'
  if(!ok) stage.classList.remove('quiet')
}
function message(a,b='',time=2800) {
  clearTimeout(hide)
  $('#hint').textContent=a
  $('#detail').textContent=b
  stage.classList.remove('quiet')
  if(time) hide=setTimeout(()=>{if(connected && !panel.open) stage.classList.add('quiet')},time)
}
function guide() {
  if(mode==='camera' && s.on && s.mode==='search') return message('Enquadre as quatro marcas','Aponte a câmera traseira para a tela inteira',0)
  if(s.on) message(mode==='touch'?'Arraste para mover a luz':'Lanterna ligada',mode==='sensor'?'Segure a lanterna para centralizar':'Toque fora da lanterna para ver os ajustes')
  else message('Aponte para o centro da tela','Toque na lanterna para ligar',0)
}
function connect() {
  if(!key) return status(false)
  socket=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/beam')
  const timeout=setTimeout(()=>{if(!confirmed) socket.close()},2500)
  socket.onopen=mark
  socket.onmessage=e=>{if(e.data.startsWith('ok ')) { aspect=Number(e.data.slice(3))||16/9;confirmed=true; status(true);clearTimeout(timeout) }}
  socket.onclose=()=>{
    clearTimeout(timeout); status(false)
    if(!confirmed) {post=true;mark()}
    else {confirmed=false;setTimeout(connect,850)}
  }
}
async function send() {
  if(!key || posting) return
  const data=JSON.stringify({...s,key})
  if(post) {
    posting=true
    try {
      const res=await fetch('/frame',{method:'POST',body:data,signal:AbortSignal.timeout(1700)})
      if(connected!==res.ok) status(res.ok)
    } catch { status(false) }
    finally { posting=false }
  } else if(socket?.readyState===1 && socket.bufferedAmount<2048) socket.send(data)
  else return
  lastSend=performance.now(); dirty=false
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
  if(mode!=='sensor' || !s.on) return
  latest=direction(e)
  if(!latest) return
  if(pendingCenter) calibrate()
  if(!frame) return
  clearTimeout(fallback)
  aim(project(frame,latest,s.sensitivity,aspect),.53)
}
window.addEventListener('deviceorientation',orient)
async function enableMotion() {
  try {
    if(!window.DeviceOrientationEvent) throw Error()
    if(DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission()!=='granted') throw Error()
    if(mode!=='sensor'||!s.on) return
    if(!frame) fallback=setTimeout(()=>{ if(s.on && mode==='sensor' && !frame) useTouch('Sem sinal do sensor') },3200)
  } catch { if(s.on && mode==='sensor') useTouch('Movimento indisponível') }
}
function useTouch(why) {
  setMode('touch')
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
    await video.play()
    if(current!==revision) return
    if($('#flash').checked) {
      const track=stream.getVideoTracks()[0]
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
        message('Flash indisponível','A luz do jogo continua funcionando')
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
    camera:'Mantenha as quatro marcas rosas no enquadramento, com o celular em pé. A análise acontece só aqui no aparelho.'
  }[mode]
  $('#zero').hidden=mode!=='sensor'
  if(s.on && mode==='sensor') enableMotion()
  camera(); guide()
}
async function stayAwake() {
  try { wake=await navigator.wakeLock?.request('screen'); if(!s.on) wake?.release() } catch {}
}
function toggle(value) {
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
setInterval(()=>{
  if(!s.markers || !video.videoWidth || video.readyState<2) return
  const w=360,h=Math.round(w*video.videoHeight/video.videoWidth)
  if(preview.width!==w || preview.height!==h) {preview.width=w;preview.height=h}
  ctx.drawImage(video,0,0,w,h)
  const pos=locate(ctx.getImageData(0,0,w,h))
  if(pos) {
    aim(pos,seen ? .67 : 1);seen=performance.now()
    if(s.mode!=='camera') {s.mode='camera';message('Tela localizada','Mantenha os quatro cantos visíveis')}
  } else if(performance.now()-seen>420 && s.mode!=='search') {
    s.mode='search'; seen=0; guide(); mark()
  }
},50)

stage.addEventListener('pointerdown',e=>{
  if(e.target.closest('header')) return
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
stage.addEventListener('pointercancel',()=>{clearTimeout(hold);press=null})
lamp.onclick=e=>{if(e.detail===0) toggle(!s.on)}
$('#tune').onclick=()=>panel.showModal()
$('#done').onclick=()=>panel.close()
panel.onclose=guide
$('#zero').onclick=()=>{calibrate();panel.close();message('Mira centralizada')}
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
document.addEventListener('visibilitychange',()=>{if(document.hidden && s.on) toggle(false)})
window.addEventListener('pagehide',()=>{if(s.on) toggle(false)})
setMode(mode); connect()
setInterval(()=>{if(dirty || performance.now()-lastSend>350) send()},16)
