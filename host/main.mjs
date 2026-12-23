import { start, addresses } from './bridge.mjs'
import { spawn } from 'node:child_process'

const choice=process.env.LUME_IP
if(choice && !addresses().some(a=>a.ip===choice)) throw new Error('Escolha um IPv4 da rede local em LUME_IP.')
try {
  const server=await start({ip:choice})
  console.log('\n  LumeCraft   /   '+server.desktopUrl+'\n  Deixe esta janela aberta. Ctrl+C encerra a sessão.\n')
  if(!addresses().length) console.warn('Wi-Fi não encontrado. Somente teste no PC disponível.')
  if(process.argv.includes('--open')) {
    const [cmd,args]=process.platform==='win32'?['explorer.exe',[]]:[process.platform==='darwin'?'open':'xdg-open',[]]
    const child=spawn(cmd,[...args,server.desktopUrl],{stdio:'ignore',windowsHide:true,detached:true})
    child.on('error',()=>console.warn('Abra o endereço acima no navegador.'))
    child.unref()
  }
  process.once('SIGINT',()=>server.close())
  process.once('SIGTERM',()=>server.close())
} catch(e) {
  console.error(e.code==='EADDRINUSE'?'Porta em uso. Verifique se o painel já está em http://127.0.0.1:18440':e.message)
  process.exitCode=1
}
