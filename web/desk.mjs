import {cavern} from './cave.mjs'
const $=s=>document.querySelector(s)
const panel=$('canvas'),c=panel.getContext('2d'),art=cavern()
const width=panel.width,height=panel.height
const {qr,ip,test}=await (await fetch('/pair')).json()
$('#qr').src=qr
$('#ip').textContent=ip
$('#try').href=test
$('#help').onclick=()=>$('dialog').showModal()
$('#expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('.art').requestFullscreen()
let mouse={x:.63,y:.71},data={},previous='',x=mouse.x,y=mouse.y
panel.addEventListener('pointermove',e=>{
  const rect=panel.getBoundingClientRect()
  mouse={x:(e.clientX-rect.left)/rect.width,y:(e.clientY-rect.top)/rect.height}
})
function label(id,txt,ok) {
  $(id).textContent=txt
  $(id).classList.toggle('ok',!!ok)
}
function renderStatus(s) {
  $('#active').hidden=!s.connected
  $('#pairing').hidden=s.connected
  $('#try').hidden=s.connected
  label('#phone',s.connected?'Conectado':'Aguardando',s.connected)
  label('#game',s.rendering?'No mundo':s.game?'No menu':'Aguardando',s.game)
  label('#mode',s.connected?({sensor:'Movimento',touch:'Toque',camera:'Câmera',search:'Buscando'}[s.mode]):'Mouse')
  label('#live span',s.connected?'Ao vivo':'Prévia')
  label('#power',s.on?'Lanterna ligada':'Lanterna desligada')
  label('#radius',Math.round(100*s.radius)+'%')
  label('#brightness',Math.round(100*s.brightness)+'%')
  label('#range',s.range+' blocos')
  label('#flash',s.torch?'Ligado':'Desligado')
  label('#hint',!s.on?'Toque na lanterna para acender.':s.mode==='search'?'Enquadre as quatro marcas na tela.':s.mode==='touch'?'Arraste o dedo no celular.':'Mova o celular para apontar o feixe.')
  label('#tip',!s.connected?'Mova o mouse sobre a caverna para experimentar a luz.':!s.game?'Abra LumeCraft 1.8.9 no Prism Launcher para levar a luz ao jogo.':s.rendering?'O mod está ativo. Toque no fundo preto do celular para acessar os ajustes.':'Entre em um mundo para ver a luz no jogo.')
}
async function poll(){
  try {
    const res=await fetch('/live',{signal:AbortSignal.timeout(1400)})
    data=await res.json()
    const signature=JSON.stringify({...data,x:0,y:0})
    if(signature!==previous){renderStatus(data);previous=signature}
    $('#connection').lastChild.textContent='Servidor local ativo'
  } catch {
    $('#connection').lastChild.textContent='Servidor desconectado'
    data={};previous=''
    label('#tip','Reinicie o painel e leia o novo QR Code.')
  } finally {setTimeout(poll,document.hidden?800:data.connected?38:300)}
}
poll()
let last=''
function draw(){
  requestAnimationFrame(draw)
  const s=data.connected?data:{...mouse,radius:.235,brightness:1.1,on:true}
  x+=(s.x-x)*.35; y+=(s.y-y)*.35
  const px=Math.round(x*width), py=Math.round(y*height),r=s.radius*height
  const signature=[px,py,r,s.on,s.brightness,s.markers,s.mode].join()
  if(last===signature) return
  last=signature
  c.imageSmoothingEnabled=false
  c.drawImage(art,0,0,width,height)
  if(s.on && s.mode!=='search') {
    const shadow=c.createRadialGradient(px,py,0,px,py,r*1.4)
    shadow.addColorStop(0,'#efad4322');shadow.addColorStop(.54,'#ffba5a19')
    shadow.addColorStop(.73,'#08091c5e');shadow.addColorStop(1,'#03071678')
    c.fillStyle=shadow;c.fillRect(0,0,width,height)
    c.globalCompositeOperation='screen'
    const light=c.createRadialGradient(px,py,0,px,py,r*1.18)
    light.addColorStop(0,'#ffda91a3');light.addColorStop(.58,'#ffbe5957');light.addColorStop(.82,'#ffca7d2d');light.addColorStop(1,'#ffbd5000')
    c.fillStyle=light;c.globalAlpha=Math.min(1,s.brightness*.8);c.fillRect(0,0,width,height)
    c.globalAlpha=1;c.globalCompositeOperation='source-over'
  } else {c.fillStyle='#03071687';c.fillRect(0,0,width,height)}
  if(s.markers) for(const a of [.04,.96]) for(const b of [.06,.94]){
    c.fillStyle='#000';c.fillRect(width*a-20,height*b-20,40,40)
    c.fillStyle='#ff00ed';c.fillRect(width*a-14,height*b-14,28,28)
  }
  $('#live').hidden=$('#expand').hidden=!!s.markers
}
draw()
