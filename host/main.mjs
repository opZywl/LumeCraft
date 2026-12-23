import { start, addresses } from './bridge.mjs'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const panel='http://127.0.0.1:18440'
const show=process.argv.includes('--open')
const choice=process.env.LUME_IP?.trim()

function chrome(url) {
  const { ProgramFiles, LOCALAPPDATA }=process.env
  const app={
    win32:[ProgramFiles,process.env['ProgramFiles(x86)'],LOCALAPPDATA].filter(Boolean).map(p=>join(p,'Google/Chrome/Application/chrome.exe')),
    darwin:['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
    linux:['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser']
  }[process.platform]?.find(p=>existsSync(p))
  const missing=()=>console.warn('  Chrome não encontrado. Abra '+url+' no navegador.')
  if(!app) return missing()
  spawn(app,[url],{stdio:'ignore',detached:true}).on('error',missing).unref()
}

try {
  if(choice && !addresses().some(a=>a.ip===choice))
    throw new Error('LUME_IP precisa ser um destes endereços: '+addresses().map(a=>a.ip+' ('+a.name+')').join(', '))
  const server=await start({ip:choice})
  console.log('\n  LumeCraft   /   '+server.desktopUrl)
  console.log(server.phoneOrigin?'  Celular em '+server.phoneOrigin:'  Conecte o PC ao Wi-Fi ou ao cabo de rede para usar o celular. O teste no PC já funciona.')
  console.log('  Deixe esta janela aberta. Ctrl+C encerra a sessão.\n')
  if(show) chrome(server.desktopUrl)
  for(const signal of ['SIGINT','SIGTERM','SIGHUP']) process.once(signal,()=>server.close())
} catch(e) {
  const busy=e.code==='EADDRINUSE'
  if(busy && await fetch(panel+'/live',{signal:AbortSignal.timeout(1500)}).then(res=>res.ok,()=>false)) {
    console.log('  O painel já está aberto em '+panel)
    if(show) chrome(panel)
  } else {
    console.error(busy?'  A porta '+e.port+' está em uso por outro programa. Feche-o e tente de novo.':'  '+e.message)
    process.exitCode=1
  }
}
