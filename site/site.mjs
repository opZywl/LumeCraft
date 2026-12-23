import {cavern} from './cave.mjs'
import {center,direction,project} from './aim.mjs'

const $=selector=>document.querySelector(selector)
const hero=$('.hero'),view=$('#cave'),lamp=$('#lamp'),hint=$('#hint'),motion=$('#motion'),copy=$('#copy')
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const surface=(width=1,height=1)=>Object.assign(document.createElement('canvas'),{width,height})
const clamp=(value,low,high)=>Math.max(low,Math.min(high,value))

const nugget=['.ab.....','abbc.ab.','.cc.abbc','.....cc.','.ab..a..','abbc.bc.','.bc.ab..','....cc..']
const ores={
  diamond:['#e0fffc','#38e0dc','#0f8f9a'],
  gold:['#fff6b0','#ffcb1f','#cc7a00'],
  emerald:['#d0ffd8','#1fe066','#0a8a37'],
  redstone:['#ffb8a6','#ff2f1c','#9c1208']
}
const veins=[
  [8,24,'gold'],[34,34,'diamond'],[62,20,'redstone'],[90,28,'gold'],[20,64,'emerald'],[52,84,'gold'],[6,100,'diamond'],[30,112,'redstone'],
  [18,146,'gold'],[62,170,'diamond'],[120,10,'emerald'],[152,4,'diamond'],[184,14,'gold'],[214,6,'redstone'],[238,24,'diamond'],[266,14,'gold'],
  [294,34,'emerald'],[262,60,'redstone'],[300,68,'gold'],[290,104,'diamond'],[256,132,'gold'],[304,136,'redstone'],[226,156,'emerald'],[282,162,'diamond'],[196,168,'gold']
]
const art=cavern(),columns=art.width,rows=art.height
const pixels=art.getContext('2d').getImageData(0,0,columns,rows)
function relight(change) {
  const layer=surface(columns,rows),image=new ImageData(new Uint8ClampedArray(pixels.data),columns,rows)
  for(let i=0;i<image.data.length;i+=4) change(image.data,i)
  layer.getContext('2d').putImageData(image,0,0)
  return layer
}
const dark=relight((d,i)=>{d[i]=d[i]*.2+3;d[i+1]=d[i+1]*.23+5;d[i+2]=d[i+2]*.29+10})
const lit=relight((d,i)=>{
  const lift=(value,gain)=>255*Math.pow(value/255,.62)*gain
  const r=lift(d[i],1.22)+14,g=lift(d[i+1],.96)+7,b=lift(d[i+2],.86),grey=r*.3+g*.59+b*.11
  d[i]=grey+(r-grey)*1.35;d[i+1]=grey+(g-grey)*1.35;d[i+2]=grey+(b-grey)*1.35
})
const brush=lit.getContext('2d')
for(const [x,y,kind] of veins) nugget.forEach((line,j)=>[...line].forEach((tone,i)=>{
  if(tone==='.') return
  brush.fillStyle=ores[kind]['abc'.indexOf(tone)]
  brush.fillRect(x+i,y+j,1,1)
}))

const c=view.getContext('2d'),spot=surface(),s=spot.getContext('2d')
let ratio=1,width=0,height=0,radius=0,block=4,night=surface(),day=surface(),pivot={x:0,y:0},reach=0,lens=0
let light=null,goal={x:0,y:0},touched=-Infinity,on=true,power=1,changed=-Infinity,seen=true,frame=null,tilting=false,running=0,last=0
const dust=Array.from({length:28},()=>({angle:Math.random()*7,far:.95*Math.sqrt(Math.random()),speed:.25+Math.random()*.4,phase:Math.random()}))

function paint(layer) {
  const full=surface(view.width,view.height),p=full.getContext('2d')
  const size=Math.ceil(Math.max(view.width/columns,view.height/rows))
  const focus=width<height?182/320:.5
  const left=Math.round(clamp(view.width/2-columns*size*focus,view.width-columns*size,0))
  const top=Math.round((view.height-rows*size)*.6)
  block=size/ratio
  p.imageSmoothingEnabled=false
  p.drawImage(layer,left,top,columns*size,rows*size)
  return full
}
function resize() {
  width=hero.clientWidth;height=hero.clientHeight
  ratio=Math.min(devicePixelRatio || 1,1.5)
  view.width=Math.round(width*ratio);view.height=Math.round(height*ratio)
  night=paint(dark);day=paint(lit)
  radius=clamp(Math.min(width*.34,height*.25),96,250)
  spot.width=spot.height=Math.ceil(radius*2*ratio)
  const unit=lamp.offsetHeight/38
  pivot={x:lamp.offsetLeft+lamp.offsetWidth*.48,y:lamp.offsetTop+lamp.offsetHeight*.88}
  reach=lamp.offsetHeight*.88-4*unit;lens=6.6*unit
  if(!light || calm.matches && (light.x>width || light.y>height)) light=rest(0)
  goal={...light}
  wake()
}
function rest(time) {
  const swing=Math.sin(time*.33-.35),bob=Math.sin(time*.52+.6)
  return width<height
    ? {x:width*(.5+.27*swing),y:height*(.53+.05*bob)}
    : {x:width*(.58+.2*swing),y:height*(.45-.13*swing+.09*bob)}
}
function strength(time) {
  if(calm.matches) return on?1:0
  const age=time-changed
  if(!on) return Math.max(0,1-age/90)
  if(age>260) return 1
  return age<60?.85:age<130?.12:.4+.6*(age-130)/130
}
function shine(time) {
  const box=radius*ratio,x=light.x*ratio,y=light.y*ratio
  s.globalCompositeOperation='source-over'
  s.clearRect(0,0,spot.width,spot.height)
  s.drawImage(day,box-x,box-y)
  s.globalCompositeOperation='destination-in'
  const mask=s.createRadialGradient(box,box,0,box,box,box)
  mask.addColorStop(0,'#fff');mask.addColorStop(.62,'#fff');mask.addColorStop(.84,'#ffffff73');mask.addColorStop(1,'#fff0')
  s.fillStyle=mask;s.fillRect(0,0,spot.width,spot.height)
  c.setTransform(1,0,0,1,0,0)
  c.globalAlpha=power
  c.drawImage(spot,x-box,y-box)
  c.setTransform(ratio,0,0,ratio,0,0)
  c.globalCompositeOperation='lighter'
  const warm=c.createRadialGradient(light.x,light.y,0,light.x,light.y,radius*1.7)
  warm.addColorStop(0,'#ffcf8a2b');warm.addColorStop(.5,'#ffb04f1c');warm.addColorStop(1,'#ff9a3c00')
  c.fillStyle=warm;c.fillRect(light.x-radius*1.7,light.y-radius*1.7,radius*3.4,radius*3.4)
  const angle=Math.atan2(light.y-pivot.y,light.x-pivot.x),ux=Math.cos(angle),uy=Math.sin(angle)
  const far=Math.hypot(light.x-pivot.x,light.y-pivot.y),x0=pivot.x+ux*reach,y0=pivot.y+uy*reach
  const gap=clamp((far-reach)/radius,0,1)
  if(gap>0) {
    const beam=c.createLinearGradient(x0,y0,light.x,light.y)
    beam.addColorStop(0,'#ffedbdb8');beam.addColorStop(.4,'#ffd58a4d');beam.addColorStop(1,'#ffb95a08')
    c.globalAlpha=power*gap;c.fillStyle=beam
    c.beginPath()
    c.moveTo(x0-uy*lens,y0+ux*lens);c.lineTo(light.x-uy*radius*.96,light.y+ux*radius*.96)
    c.lineTo(light.x+uy*radius*.96,light.y-ux*radius*.96);c.lineTo(x0+uy*lens,y0-ux*lens)
    c.fill()
  }
  if(!calm.matches) for(const mote of dust) {
    const turn=mote.angle+time*.00013*mote.speed*4,wave=Math.sin(time*.001*mote.speed*2+mote.phase*9)
    c.globalAlpha=power*(.25+.35*(wave+1)/2)*(1-mote.far*.7);c.fillStyle='#fff3cf'
    const size=Math.max(2,block/2)
    c.fillRect(light.x+Math.cos(turn)*radius*mote.far,light.y+Math.sin(turn)*radius*mote.far+wave*14,size,size)
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over'
}
function draw(time) {
  running=0
  if(!seen || document.hidden) return
  if(!tilting && !calm.matches && time-touched>5000) goal=rest(time/1000)
  const pull=calm.matches?1:1-Math.exp(-Math.min(100,time-last)/95)
  last=time
  light.x+=(goal.x-light.x)*pull;light.y+=(goal.y-light.y)*pull
  power=strength(time)
  c.setTransform(1,0,0,1,0,0)
  c.drawImage(night,0,0)
  if(power>0) shine(time)
  const lean=Math.atan2(light.x-pivot.x,pivot.y-light.y)*180/Math.PI
  lamp.style.transform='rotate('+clamp(lean,-100,100).toFixed(2)+'deg)'
  if(!calm.matches) wake()
}
function wake() {if(!running && seen && !document.hidden) running=requestAnimationFrame(draw)}

function point(e) {
  if(e.target.closest('#lamp')) return
  touched=performance.now()
  if(tilting) {if(e.type==='pointerdown') frame=null;return}
  const box=hero.getBoundingClientRect()
  goal={x:clamp(e.clientX-box.left,0,width),y:clamp(e.clientY-box.top,0,height)}
  wake()
}
hero.addEventListener('pointermove',point)
hero.addEventListener('pointerdown',point)
lamp.addEventListener('click',()=>{
  on=!on;changed=performance.now()
  lamp.setAttribute('aria-pressed',on)
  wake()
})

function tilt(e) {
  const forward=direction(e)
  if(!forward) return
  frame??=center(forward)
  if(!frame) return
  if(!tilting) {tilting=true;motion.hidden=true;hint.textContent=hint.dataset.motion}
  const p=project(frame,forward,1.5,width/height)
  goal={x:clamp(p.x,0,1)*width,y:clamp(p.y+.05,0,1)*height}
  wake()
}
const Orientation=globalThis.DeviceOrientationEvent
motion.hidden=!Orientation || !matchMedia('(pointer: coarse)').matches
motion.addEventListener('click',async()=>{
  const deny=()=>{hint.textContent=hint.dataset.denied;motion.hidden=true}
  try {
    if(Orientation.requestPermission && await Orientation.requestPermission()!=='granted') return deny()
  } catch {return deny()}
  addEventListener('deviceorientation',tilt)
  setTimeout(()=>{if(!tilting) deny()},1500)
})

$('#language').addEventListener('click',e=>{
  try {localStorage.setItem('lumecraft-lang',e.currentTarget.dataset.choice)} catch {}
})
const label=copy.textContent
copy.addEventListener('click',async()=>{
  try {
    await navigator.clipboard.writeText($('#commands').textContent)
    copy.textContent=copy.dataset.done
    setTimeout(()=>{copy.textContent=label},1800)
  } catch {
    getSelection().selectAllChildren($('#commands'))
  }
})

new ResizeObserver(resize).observe(hero)
new IntersectionObserver(([entry])=>{seen=entry.isIntersecting;wake()}).observe(hero)
document.addEventListener('visibilitychange',wake)
calm.addEventListener('change',wake)
