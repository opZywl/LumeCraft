import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const root=fileURLToPath(new URL('..',import.meta.url))
export function gradle(tasks,options={}) {
  const wrapper=process.platform==='win32'?'.\\gradlew.bat':'./gradlew'
  return spawn(wrapper+' '+tasks,{cwd:root,shell:true,stdio:'inherit',...options})
}

if(process.argv[1]===fileURLToPath(import.meta.url))
  gradle(process.argv.slice(2).join(' ')).on('exit',code=>{process.exitCode=code ?? 1})
