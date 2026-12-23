import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {start} from '../host/bridge.mjs'
import {mkdir} from 'node:fs/promises'
await mkdir('build/previews',{recursive:true})
const b=await start({ip:'127.0.0.1',pcPort:0,webPort:0,gamePort:0})
let browser
try{
 browser=await chromium.launch({channel:'chrome',headless:true})
 const ctx=await browser.newContext()
 const errors=[]
 ctx.on('page',p=>{p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text.replace(/#\S+/g,'[redacted]'))})})
 const desk=await ctx.newPage()
 await desk.setViewportSize({width:1366,height:820})
 await desk.goto(b.desktopUrl)
 await desk.waitForSelector('#try[href]',{timeout:5000})
 await desk.waitForTimeout(500)
 await desk.screenshot({path:'build/previews/desktop.png',fullPage:true,mask:[desk.locator('#qr'),desk.locator('#ip')]})
 const phone=await ctx.newPage()
 await phone.setViewportSize({width:390,height:844})
 const test=await desk.locator('#try').getAttribute('href')
 await phone.goto(b.desktopUrl+test)
 await phone.waitForSelector('#link.ok',{timeout:5000})
 await phone.screenshot({path:'build/previews/initial.png'})
 await phone.locator('#lamp').click()
 await phone.evaluate(()=>{window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:50,beta:90,gamma:0}));window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:43,beta:92,gamma:0}))})
 await phone.waitForTimeout(300)
 console.log('sensor',b.status())
 assert.equal(b.status().on,true)
 assert(b.status().x>.55 && b.status().y<.48)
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
 await phone.waitForTimeout(650)
 assert.equal(b.status().mode,'camera')
 assert(b.status().x>.54 && b.status().y>.6)
 await phone.locator('#lamp').click()
 await phone.waitForTimeout(300)
 assert.equal(b.status().on,false)
 await phone.close()
 await desk.waitForTimeout(200)
 assert.equal(b.status().connected,false)
 console.log('browser tests ok')
 assert.deepEqual(errors,[])
} finally { if(browser) await browser.close();b.close()}

