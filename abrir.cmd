@echo off
setlocal
cd /d "%~dp0"
set "NoDefaultCurrentDirectoryInExePath="
title LumeCraft - abrir
for /f %%e in ('echo prompt $E^| cmd /d /q') do set "ESC=%%e"
set "VERDE=%ESC%[92m"
set "VERMELHO=%ESC%[91m"
set "AMARELO=%ESC%[93m"
set "NORMAL=%ESC%[0m"
set "PAINEL=http://127.0.0.1:18440"
set "PRISM=%LOCALAPPDATA%\LumeCraft\Prism"
set "MODO=jogo"
set "PASTA="
set "ESPERAR=1"

:argumentos
if "%~1"=="" goto inicio
if /i "%~1"=="painel" set "MODO=painel"
if /i "%~1"=="prism" set "MODO=prism"
if /i "%~1"=="instalar" set "MODO=instalar"
if /i "%~1"=="ajuda" goto ajuda
if /i "%~1"=="--no-pause" set "ESPERAR="
if /i "%~1"=="--pasta" set "PASTA=%~2"
if /i "%~1"=="--pasta" shift
shift
goto argumentos

:ajuda
echo.
echo  abrir.cmd            painel e Minecraft 1.8.9 pelo Gradle, sem precisar de conta
echo  abrir.cmd painel     so o painel, para usar com o seu Minecraft com Forge
echo  abrir.cmd prism      painel e a instancia LumeCraft do Prism Launcher
echo  abrir.cmd instalar   compila e copia o mod para .minecraft\mods\1.8.9
echo                       use --pasta "caminho\mods" para escolher outra pasta
exit /b 0

:inicio
echo.
echo  LumeCraft - o celular vira a lanterna do Minecraft 1.8.9
echo.

echo [1/6] Conferindo o ambiente...
where node >nul 2>nul
if errorlevel 1 goto semnode
node -e "process.exit(+process.versions.node.split('.')[0]>=22?0:1)"
if errorlevel 1 goto nodeantigo
if "%MODO%"=="painel" goto dependencias
call :java
if not defined JAVA_HOME goto semjava
echo       Java do Gradle: %JAVA_HOME%

:dependencias
echo [2/6] Conferindo as dependencias do painel...
call npm ls --omit=dev >nul 2>nul
if not errorlevel 1 goto compilar
call npm ci --no-audit --no-fund
if errorlevel 1 goto falhadependencias

:compilar
if "%MODO%"=="painel" goto painel
echo [3/6] Compilando o mod (a primeira vez baixa o Minecraft e demora alguns minutos)...
call "%~dp0gradlew.bat" build --console=plain --quiet
if errorlevel 1 goto falhacompilacao
if "%MODO%"=="jogo" goto painel
if "%MODO%"=="prism" set "PASTA=%PRISM%\instances\LumeCraft\.minecraft\mods"
if "%MODO%"=="prism" if not exist "%PRISM%\prismlauncher.exe" goto semprism
if defined PASTA node scripts\install.mjs "%PASTA%"
if not defined PASTA node scripts\install.mjs
if errorlevel 1 goto falhainstalar
if "%MODO%"=="instalar" goto instalado

:painel
echo [4/6] Subindo o painel...
call :responde /live
if not errorlevel 1 goto painelpronto
start "LumeCraft - painel (feche para encerrar)" /min cmd /c "node host\main.mjs || pause"
set /a TENTATIVAS=0
:aguardarpainel
call :responde /live
if not errorlevel 1 goto painelpronto
set /a TENTATIVAS+=1
if %TENTATIVAS% geq 20 goto painelfalhou
ping -n 2 127.0.0.1 >nul
goto aguardarpainel

:painelpronto
echo [5/6] Validando os enderecos...
set "RUIM="
for %%u in (/ /pair /live /lamp.svg) do call :validar %%u
if defined RUIM goto painelfalhou
call :chrome
if not defined CHROME echo %AMARELO% AVISO %NORMAL% Google Chrome nao encontrado. Abra %PAINEL% no navegador.
if defined CHROME start "" "%CHROME%" "%PAINEL%"

if "%MODO%"=="painel" goto fimpainel
if "%MODO%"=="prism" goto prism
echo [6/6] Abrindo o Minecraft 1.8.9 com o mod...
echo.
echo %VERDE% OK %NORMAL% Painel em %PAINEL%
echo      1. Leia o QR Code com o celular na mesma rede Wi-Fi.
echo      2. No jogo, abra um mundo e entre em uma caverna.
echo      3. Aponte o celular para o centro da tela e toque na lanterna.
echo      Se o Firewall do Windows perguntar, permita o Node.js.
echo      Se o celular nao abrir a pagina, deixe o Wi-Fi como rede privada no Windows.
echo.
call "%~dp0gradlew.bat" runClient --console=plain --quiet
if errorlevel 1 goto jogofalhou
echo.
echo %VERDE% OK %NORMAL% Minecraft fechado. O painel continua na janela minimizada; feche-a para encerrar.
goto fim

:prism
echo [6/6] Abrindo a instancia LumeCraft no Prism Launcher...
start "" "%PRISM%\prismlauncher.exe" --launch LumeCraft
echo.
echo %VERDE% OK %NORMAL% Painel em %PAINEL% e mod atualizado na instancia LumeCraft 1.8.9.
echo      Se o Prism pedir, entre com a conta Microsoft que tem o Minecraft.
echo      Para parar, feche o jogo e a janela minimizada do painel.
goto fim

:fimpainel
echo.
echo %VERDE% OK %NORMAL% Painel em %PAINEL%. Para parar, feche a janela minimizada do painel.
goto fim

:instalado
echo.
echo %VERDE% OK %NORMAL% Mod instalado. Abra o Minecraft 1.8.9 com Forge e depois: abrir.cmd painel
goto fim

:semnode
set "MSG=Node.js nao encontrado. Instale o Node.js 22 ou mais novo em https://nodejs.org"
goto falha
:nodeantigo
set "MSG=O LumeCraft precisa do Node.js 22 ou mais novo. Atualize em https://nodejs.org"
goto falha
:semjava
set "MSG=Nenhum JDK do 17 ao 24 encontrado. Instale o 21 em https://adoptium.net/temurin/releases/?version=21 (o Java 8 do jogo e baixado sozinho)."
goto falha
:falhadependencias
set "MSG=O npm nao conseguiu instalar as dependencias (veja acima)."
goto falha
:falhacompilacao
set "MSG=O Gradle nao conseguiu compilar o mod (veja acima)."
goto falha
:falhainstalar
set "MSG=Nao foi possivel copiar o mod. Feche o Minecraft e tente de novo."
goto falha
:semprism
set "MSG=Prism Launcher nao encontrado em %PRISM%. Use abrir.cmd sem argumentos."
goto falha
:painelfalhou
set "MSG=O painel nao respondeu em %PAINEL%. Veja a janela do painel; a porta 18440, 18441 ou 18443 pode estar em uso."
goto falha
:jogofalhou
set "MSG=O Minecraft fechou com erro. O registro esta em run\client\logs\latest.log"
goto falha

:falha
echo.
echo %VERMELHO% ERRO %NORMAL% %MSG%
if defined ESPERAR pause
exit /b 1

:fim
if defined ESPERAR ping -n 6 127.0.0.1 >nul
exit /b 0

:responde
curl -fsS -m 2 -o nul "%PAINEL%%~1" >nul 2>nul
exit /b %errorlevel%

:validar
call :responde %~1
if errorlevel 1 (
    set "RUIM=1"
    echo       %VERMELHO%falhou%NORMAL% %PAINEL%%~1
) else (
    echo       %VERDE%200%NORMAL% %PAINEL%%~1
)
exit /b 0

:java
if defined JAVA_HOME call :jdk "%JAVA_HOME%"
if defined JAVA_OK exit /b 0
set "JAVA_HOME="
for /f "delims=" %%j in ('where java 2^>nul') do if not defined JAVA_OK for %%d in ("%%~dpj..") do call :jdk "%%~fd"
if defined JAVA_OK exit /b 0
for /d %%d in ("%USERPROFILE%\.jdks\*" "%ProgramFiles%\Eclipse Adoptium\jdk-*" "%ProgramFiles%\Java\jdk-*" "%ProgramFiles%\Microsoft\jdk-*") do if not defined JAVA_OK call :jdk "%%~fd"
exit /b 0

:jdk
if not exist "%~1\bin\javac.exe" exit /b 0
set "VERSAO="
for /f "tokens=2 delims= " %%v in ('call "%~1\bin\javac.exe" -version 2^>nul') do for /f "tokens=1 delims=." %%m in ("%%v") do set "VERSAO=%%m"
if not defined VERSAO exit /b 0
if %VERSAO% lss 17 exit /b 0
if %VERSAO% gtr 24 exit /b 0
set "JAVA_HOME=%~1"
set "JAVA_OK=1"
exit /b 0

:chrome
set "CHROME="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"
exit /b 0
