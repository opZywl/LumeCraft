import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdir,readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import '../scripts/site.mjs'
import {languages} from '../site/text.mjs'

const folder='/LumeCraft/'
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}
const server=createServer(async(req,res)=>{
  let path=new URL(req.url,'http://site').pathname
  try {
    assert(path.startsWith(folder))
    path=path.slice(folder.length)
    if(!path || path.endsWith('/')) path+='index.html'
    res.setHeader('content-type',types[extname(path)] || 'text/plain')
    res.end(await readFile('build/site/'+path))
  } catch {res.writeHead(404).end()}
})
await new Promise(ready=>server.listen(0,'127.0.0.1',ready))
const origin='http://127.0.0.1:'+server.address().port,home=origin+folder
await mkdir('build/previews',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
async function open(options,path='') {
  const context=await browser.newContext({locale:'en-US',...options})
  const page=await context.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(['error','warning'].includes(m.type())) errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())})
  await page.goto(home+path)
  await page.evaluate(()=>document.fonts.ready)
  return page
}
const light=(page,x,y)=>page.evaluate(([x,y])=>{
  const view=document.querySelector('#cave'),box=view.getBoundingClientRect(),scale=view.width/box.width
  const c=Object.assign(document.createElement('canvas'),{width:48,height:48}).getContext('2d',{willReadFrequently:true})
  c.drawImage(view,Math.round((x-box.left)*scale)-24,Math.round((y-box.top)*scale)-24,48,48,0,0,48,48)
  const {data}=c.getImageData(0,0,48,48)
  let sum=0
  for(let i=0;i<data.length;i+=4) sum+=data[i]*.3+data[i+1]*.59+data[i+2]*.11
  return sum/(data.length/4)
},[x,y])
async function reach(page,what,check) {
  for(let i=0;i<50;i++) {if(await check()) return;await page.waitForTimeout(100)}
  assert.fail(what)
}
const desktop={viewport:{width:1366,height:768}}
const phone={viewport:{width:360,height:740},deviceScaleFactor:2,hasTouch:true,isMobile:true}

async function layout(language,name,options) {
  const text=languages[language],page=await open(options,text.folder)
  assert.equal(await page.evaluate(()=>document.documentElement.lang),text.lang)
  assert.equal(await page.title(),text.title)
  const missing=await page.evaluate(()=>{
    const c=document.createElement('canvas').getContext('2d')
    const letters=new Set([...document.querySelectorAll('h1,h2,h3,dt,.brand,.button,.credit')].flatMap(e=>[...e.textContent.replace(/\s/g,'')]))
    const width=(letter,backup)=>{c.font='80px Jersey,'+backup;return c.measureText(letter).width}
    return [...letters].filter(letter=>width(letter,'monospace')!==width(letter,'serif'))
  })
  assert.deepEqual(missing,[],'letras fora da fonte do título')
  const images=page.locator('main img, footer img')
  for(let i=0;i<await images.count();i++) {
    await images.nth(i).scrollIntoViewIfNeeded()
    await images.nth(i).evaluate(image=>image.decode())
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,'rolagem lateral em '+name)
  const links=await page.evaluate(()=>[...document.links].map(a=>a.href))
  for(const link of new Set(links.filter(link=>link.startsWith(origin)))) {
    const {hash}=new URL(link)
    if(hash) assert.equal(await page.locator(hash).count(),1,link)
    assert.equal((await fetch(link)).status,200,link)
  }
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
  await page.waitForTimeout(400)
  await page.screenshot({path:'build/previews/site-'+name+'.png'})
  const covered=await page.evaluate(()=>{
    for(const e of document.querySelectorAll('.pitch h1,.pitch p,.pitch .button')) e.style.fontSize=parseFloat(getComputedStyle(e).fontSize)*1.3+'px'
    return [...document.querySelectorAll('.pitch .button')].filter(button=>{
      const {left,top,width,height}=button.getBoundingClientRect()
      return [.1,.3,.5,.7,.9].some(x=>[.2,.8].some(y=>document.elementFromPoint(left+width*x,top+height*y)!==button))
    }).map(button=>button.textContent)
  })
  assert.deepEqual(covered,[],'botões livres com o texto aumentado em '+name)
  await page.context().close()
}
async function mouse() {
  const page=await open({...desktop,permissions:['clipboard-read','clipboard-write']})
  let nudge=0
  const lit=async()=>{await page.mouse.move(330+nudge++%2,560);return await light(page,330,560)>60}
  await reach(page,'a luz segue o mouse',lit)
  assert(await light(page,1290,150)<30,'fora do feixe continua escuro')
  const lamp=page.locator('#lamp')
  await lamp.focus()
  await page.keyboard.press('Enter')
  assert.equal(await lamp.getAttribute('aria-pressed'),'false')
  await reach(page,'a lanterna apaga',async()=>await light(page,330,560)<30)
  await page.keyboard.press('Enter')
  assert.equal(await lamp.getAttribute('aria-pressed'),'true')
  await reach(page,'a lanterna acende',lit)
  await page.locator('#copy').click()
  await page.waitForFunction(done=>document.querySelector('#copy').textContent===done,languages.en.copied)
  assert.match((await page.evaluate(()=>navigator.clipboard.readText())).replaceAll('\r',''),/^git clone https:\/\/github\.com\/opZywl\/LumeCraft\.git\ncd LumeCraft\n\.\\abrir\.cmd$/)
  await page.context().close()
}
async function motion() {
  const page=await open(phone,'pt-br/')
  await page.evaluate(()=>{
    globalThis.pose={alpha:50,beta:80,gamma:0}
    setInterval(()=>dispatchEvent(new DeviceOrientationEvent('deviceorientation',pose)),30)
  })
  const turn=alpha=>page.evaluate(alpha=>{pose.alpha=alpha},alpha)
  await page.locator('#motion').tap()
  await page.waitForFunction(text=>document.querySelector('#hint').textContent===text,languages.pt.hintMotion)
  assert(await page.locator('#motion').isHidden())
  await turn(62)
  await reach(page,'a luz vai para a esquerda',async()=>await light(page,60,407)>60)
  await turn(38)
  await reach(page,'a luz vai para a direita',async()=>await light(page,300,407)>60)
  await page.context().close()
}
async function language() {
  const page=await open({...desktop,locale:'pt-BR'})
  await page.waitForURL(home+'pt-br/')
  for(const before of ['','pt']) {
    await page.evaluate(before=>localStorage.setItem('lumecraft-lang',before),before)
    const [tab]=await Promise.all([page.context().waitForEvent('page'),page.locator('#language').click({button:'middle'})])
    await tab.waitForLoadState()
    assert.equal(tab.url(),home,'o idioma vale em uma nova aba, com escolha anterior "'+before+'"')
    await Promise.all([tab.waitForNavigation(),tab.locator('.brand').click()])
    await tab.waitForLoadState()
    assert.equal(tab.url(),home,'a marca mantém o idioma')
    await tab.close()
  }
  await page.evaluate(()=>localStorage.clear())
  await page.locator('#language').click()
  await page.waitForURL(home)
  await page.reload()
  assert.equal(page.url(),home)
  await page.locator('#language').click()
  await page.waitForURL(home+'pt-br/')
  await page.context().close()
}
async function calm() {
  const page=await open({...desktop,reducedMotion:'reduce'})
  assert.match(await page.evaluate(()=>document.querySelector('.game img').currentSrc),/jogo\.webp$/)
  const still=()=>page.evaluate(()=>document.querySelector('#cave').toDataURL())
  await page.waitForTimeout(300)
  const before=await still()
  await page.evaluate(()=>{
    const {prototype}=CanvasRenderingContext2D,{drawImage}=prototype
    globalThis.drawn=0
    prototype.drawImage=function(...image) {drawn++;return drawImage.apply(this,image)}
  })
  await page.waitForTimeout(500)
  assert.equal(await page.evaluate(()=>drawn),0,'a luz parada não redesenha')
  assert.equal(await still(),before,'a luz fica parada')
  await page.locator('#lamp').click()
  await page.waitForFunction(before=>document.querySelector('#cave').toDataURL()!==before,before)
  await page.locator('#lamp').click()
  await page.waitForFunction(before=>document.querySelector('#cave').toDataURL()===before,before)
  await page.mouse.move(330,560)
  await reach(page,'a luz segue o mouse',async()=>await light(page,330,560)>60)
  await page.setViewportSize({width:390,height:844})
  await reach(page,'a luz volta inteira para a tela ao girar',async()=>await light(page,159,471)>60)
  await page.context().close()
}
try {
  const results=await Promise.allSettled([
    layout('en','en-computador',desktop),layout('pt','pt-computador',desktop),layout('en','en-celular',phone),layout('pt','pt-celular',phone),
    mouse(),motion(),language(),calm()
  ])
  const failed=results.filter(result=>result.status==='rejected').map(result=>result.reason)
  if(failed.length) throw new AggregateError(failed,failed.map(error=>error.message).join('\n'))
  assert.deepEqual(errors,[])
  console.log('Site conferido nos dois idiomas')
} finally {await browser.close();server.close()}
