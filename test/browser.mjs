import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {start} from '../host/bridge.mjs'
import {mkdir} from 'node:fs/promises'
await mkdir('build/previews',{recursive:true})
const until=async(what,check)=>{
 for(let i=0;i<60;i++) {if(check())return;await new Promise(r=>setTimeout(r,100))}
 assert.fail(what+' '+JSON.stringify(b.status()))
}
let b=await start({ip:'127.0.0.1',pcPort:0,webPort:0,gamePort:0})
let browser
try{
 browser=await chromium.launch({channel:'chrome',headless:true})
 const ctx=await browser.newContext({hasTouch:true})
 const errors=[]
 ctx.on('page',p=>{p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().replace(/#\S+/g,'[redacted]'))})})
 const desk=await ctx.newPage()
 await desk.setViewportSize({width:1366,height:820})
 await desk.goto(b.desktopUrl)
 await desk.waitForSelector('#try[href]',{timeout:5000})
 await desk.waitForTimeout(500)
 await desk.screenshot({path:'build/previews/desktop.png',fullPage:true,mask:[desk.locator('#qr'),desk.locator('#network')]})
 const phone=await ctx.newPage()
 await phone.setViewportSize({width:390,height:844})
 const test=await desk.locator('#try').getAttribute('href')
 await phone.goto(b.desktopUrl+test)
 await phone.waitForSelector('#link.ok',{timeout:5000})
 await phone.screenshot({path:'build/previews/initial.png'})
 await phone.locator('#lamp').click()
 await phone.evaluate(()=>{window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:50,beta:90,gamma:0}));window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:43,beta:92,gamma:0}))})
 await until('a mira segue o giroscópio',()=>b.status().on && b.status().x>.55 && b.status().y<.48)
 await phone.locator('#tune').click()
 await phone.locator('#zero').click()
 await phone.waitForFunction(()=>document.querySelector('#hint').textContent==='Mira centralizada')
 await until('centralizar volta ao meio',()=>b.status().x===.5)
 await phone.locator('#tune').click()
 await phone.locator('[data-mode=touch]').click()
 await phone.screenshot({path:'build/previews/settings.png'})
 await phone.locator('#done').click()
 await phone.mouse.move(75,230)
 await phone.mouse.down()
 await phone.mouse.move(280,540,{steps:7})
 await phone.mouse.up()
 await phone.waitForTimeout(3100)
 assert(b.status().x>.68 && b.status().y>.6)
 await phone.screenshot({path:'build/previews/phone.png'})
 await desk.screenshot({path:'build/previews/connected.png'})
 await phone.locator('#tune').click({timeout:2000}).catch(async()=>{
   await phone.mouse.click(10,450)
   await phone.locator('#tune').click()
 })
 await phone.evaluate(()=>{
   const canvas=document.createElement('canvas')
   canvas.width=360;canvas.height=640
   const c=canvas.getContext('2d')
   c.fillStyle='#222';c.fillRect(0,0,360,640)
   c.fillStyle='#ff00ee'
   for(const x of [20,292]) for(const y of [203,368]) c.fillRect(x,y,7,7)
   navigator.mediaDevices.getUserMedia=async()=>canvas.captureStream(20)
   window.mockCamera=canvas
   setInterval(()=>c.fillRect(20,203,7,7),50)
 })
 await phone.locator('[data-mode=camera]').click()
 await phone.locator('#done').click()
 await until('a câmera localiza a tela',()=>b.status().mode==='camera' && b.status().x>.54 && b.status().y>.6)
 await phone.locator('#lamp').click()
 await until('o toque apaga a lanterna',()=>!b.status().on)
 await phone.locator('#lamp').click()
 const second=await ctx.newPage()
 await second.goto(b.desktopUrl+test)
 await second.waitForSelector('#link.ok',{timeout:5000})
 await phone.waitForFunction(()=>document.querySelector('#link').textContent==='Em uso em outra página')
 assert.equal(await phone.locator('#lamp').getAttribute('aria-pressed'),'false')
 await phone.locator('#lamp').click()
 await phone.waitForSelector('#link.ok',{timeout:5000})
 await second.waitForFunction(()=>document.querySelector('#hint').textContent==='Outra página assumiu a luz')
 await until('a primeira página retoma a luz',()=>b.status().on)
 await phone.bringToFront()
 const box=await phone.locator('#lamp').boundingBox()
 const thumb={x:box.x+box.width/2,y:box.y+box.height/2,id:1},palm={x:380,y:700,id:2}
 const touch=await ctx.newCDPSession(phone)
 const fingers=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints})
 await fingers('touchStart',[thumb])
 await fingers('touchStart',[thumb,palm])
 await fingers('touchEnd',[thumb])
 await until('um segundo dedo não atrapalha o toque',()=>!b.status().on)
 await fingers('touchEnd',[])
 await second.close()
 await phone.close()
 await until('fechar a página solta a luz',()=>!b.status().connected)
 const iphone=await ctx.newPage()
 await iphone.addInitScript(()=>{
   let asked=false
   window.WebSocket=class {constructor(){setTimeout(()=>this.onclose?.({code:1006}),20)} close(){}}
   AbortSignal.timeout=undefined
   DeviceOrientationEvent.requestPermission=()=>new Promise(r=>setTimeout(()=>{asked=true;r('granted')},asked?0:600))
 })
 await iphone.goto(b.desktopUrl+test)
 await iphone.waitForSelector('#link.ok',{timeout:5000})
 await iphone.locator('#lamp').click()
 await iphone.waitForFunction(()=>document.querySelector('#hint').textContent==='Movimento liberado')
 await until('a primeira permissão pede para apontar de novo',()=>!b.status().on)
 await iphone.locator('#lamp').click()
 await until('sem WebSocket a luz acende',()=>b.status().on)
 await iphone.locator('#lamp').click()
 await until('sem WebSocket a luz apaga',()=>!b.status().on)
 await iphone.close()
 await until('fechar a página sem WebSocket solta a luz',()=>!b.status().connected)
 const [trial]=await Promise.all([ctx.waitForEvent('page'),desk.locator('#try').click()])
 await trial.waitForSelector('#link.ok',{timeout:5000})
 await desk.waitForFunction(()=>document.querySelector('#phone').textContent==='Teste no PC')
 assert.equal(await desk.locator('#qr').isVisible(),true)
 await trial.locator('#lamp').click()
 await until('o teste no PC acende a luz',()=>b.status().on)
 await trial.evaluate(()=>{
   Object.defineProperty(document,'hidden',{get:()=>true})
   for(let id=setTimeout(()=>{});id>0;id--) clearInterval(id)
 })
 for(let i=0;i<45;i++) {assert(b.status().on,'a luz do teste apagou com a janela coberta');await new Promise(r=>setTimeout(r,100))}
 await trial.close()
 assert.deepEqual(errors,[])
 const pcPort=+new URL(b.desktopUrl).port
 b.close()
 await desk.waitForFunction(()=>document.querySelector('#power').textContent==='Painel encerrado')
 b=await start({ip:'127.0.0.1',pcPort,webPort:0,gamePort:0})
 await desk.waitForFunction(old=>document.querySelector('#try').getAttribute('href')!==old,test,{timeout:5000})
 console.log('Telas do celular e do painel conferidas no Chrome')
} finally { if(browser) await browser.close();b.close()}

