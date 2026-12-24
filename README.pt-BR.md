<div align="center">
<img src="docs/assets/lumecraft-banner.svg" alt="LumeCraft: um celular com uma lanterna na tela ilumina o nome do projeto em uma caverna" width="100%">
<h3>O celular vira a lanterna do Minecraft 1.8.9.</h3>
<p>Aponte para a tela e ilumine a caverna. Não precisa de app.</p>

<a href="https://github.com/opZywl/LumeCraft/actions/workflows/build.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/opZywl/LumeCraft/build.yml?branch=main&label=build&color=ff9a3c&style=flat-square&labelColor=0b0e17" alt="Build"></a>
<a href="https://opzywl.github.io/LumeCraft/pt-br/"><img src="https://img.shields.io/badge/testar-online-ff9a3c?style=flat-square&labelColor=0b0e17" alt="Testar online"></a>
<img src="https://img.shields.io/badge/Minecraft-1.8.9-ff9a3c?style=flat-square&labelColor=0b0e17" alt="Minecraft 1.8.9">
<img src="https://img.shields.io/badge/Forge-11.15.1.2318-ff9a3c?style=flat-square&labelColor=0b0e17" alt="Forge 11.15.1.2318">

Testar no navegador: <a href="https://opzywl.github.io/LumeCraft/pt-br/">opzywl.github.io/LumeCraft</a><br>
Última versão: <a href="https://github.com/opZywl/LumeCraft/releases/latest">Releases</a><br>
Read in <a href="README.md">English</a><br>
</div>

## Demonstração
<p align="center">
<img src="docs/assets/demo.webp" alt="O celular aponta e a luz percorre uma caverna escura no Minecraft 1.8.9, revelando ouro, carvão e terra" width="100%">
</p>

<p align="center"><sub>Gravado no jogo com o mod. O celular foi sobreposto para mostrar o movimento.</sub></p>

| Celular | Ajustes | Painel no PC |
|:---:|:---:|:---:|
| <img src="docs/assets/celular.png" alt="Lanterna em pixel art acesa na tela do celular" width="180"> | <img src="docs/assets/ajustes.png" alt="Ajustes de mira, abertura, brilho e alcance" width="180"> | <img src="docs/assets/painel.png" alt="Painel com a caverna de teste e o QR Code" width="520"> |

## A ideia
Apontar a lanterna do celular para o monitor só clareia o vidro. No LumeCraft, a luz entra no jogo: o celular informa para onde aponta, e um shader acende aquele ponto da caverna. O feixe perde força com a distância, os blocos fazem sombra e o resto continua escuro.

Basta ler um QR Code: o celular abre uma página servida pelo seu próprio PC. Não há nada para instalar nele.

## Como usar
Você precisa do Windows com [Git](https://git-scm.com/download/win), [Node.js 22](https://nodejs.org) ou mais novo, [JDK 21](https://adoptium.net/temurin/releases/?version=21) (serve do 17 ao 24) e Google Chrome.

```bat
git clone https://github.com/opZywl/LumeCraft.git
cd LumeCraft
.\abrir.cmd
```

O `abrir.cmd` confere o ambiente, compila o mod, inicia o painel, abre o Chrome e o Minecraft 1.8.9 já com o mod. Na primeira vez, ele baixa o jogo e leva alguns minutos. Sem o Git, baixe o [.zip do projeto](https://github.com/opZywl/LumeCraft/archive/refs/heads/main.zip), extraia e abra o `abrir.cmd`.

1. Leia o QR Code do painel com o celular, na mesma rede do PC.
2. Aceite o aviso de certificado: a conexão é HTTPS com um certificado criado na hora, só para a sua rede.
3. Entre em um mundo e procure uma caverna.
4. Com o celular em pé, aponte a traseira para o centro da tela e toque na lanterna.

Sem o celular por perto, clique em **Testar no PC** no painel.

| Comando | O que faz |
|---|---|
| `.\abrir.cmd` | Painel e Minecraft pelo Gradle. É o cliente de desenvolvimento do Forge: abre sem conta, para mundos locais. |
| `.\abrir.cmd painel` | Só o painel, para usar com o seu próprio Minecraft. Não precisa do JDK. |
| `.\abrir.cmd instalar` | Compila o mod e copia para `.minecraft\mods\1.8.9`, no lugar do LumeCraft que já estiver lá ou em `mods`. Use `--pasta` para escolher outra pasta. |

### No seu Minecraft
1. Instale o [Forge 1.8.9](https://files.minecraftforge.net/net/minecraftforge/forge/index_1.8.9.html), baixe o `.jar` em [Releases](https://github.com/opZywl/LumeCraft/releases/latest) e coloque na pasta `mods`. Vai atualizar? Apague o `.jar` anterior do LumeCraft: com dois, o jogo não abre.
2. Baixe o [.zip do projeto](https://github.com/opZywl/LumeCraft/archive/refs/heads/main.zip), extraia e rode `.\abrir.cmd painel` na pasta dele. Esse caminho só precisa do Node.js e do Chrome.
3. Leia o QR Code, abra o jogo e entre em um mundo.

Só o seu jogo precisa do mod. O servidor, não.

### Formas de mirar
<table>
<tr><th width="33%">Movimento</th><th width="33%">Câmera</th><th width="33%">Toque</th></tr>
<tr>
<td align="center"><img src="docs/assets/aim-motion.svg" alt="O feixe acompanha a inclinação do celular" width="260"></td>
<td align="center"><img src="docs/assets/aim-camera.svg" alt="O celular localiza as quatro marcas nos cantos da tela" width="260"></td>
<td align="center"><img src="docs/assets/aim-touch.svg" alt="Arrastar o dedo no celular move o feixe" width="260"></td>
</tr>
<tr>
<td valign="top">Usa o giroscópio. Segure a lanterna por um segundo para recentralizar.</td>
<td valign="top">A câmera traseira localiza quatro marcas nos cantos da tela. A imagem é analisada no aparelho e não sai dele.</td>
<td valign="top">Arraste o dedo para mover o feixe.</td>
</tr>
</table>

Toque no fundo preto para mostrar a barra de cima e abra os ajustes pelo ícone do canto: sensibilidade, abertura, brilho, alcance e o flash físico, que é opcional.

## Como funciona
```mermaid
flowchart LR
  A[Celular<br>giroscópio, câmera ou toque] -- HTTPS e WebSocket --> B[Ponte em Node.js<br>valida e limita os dados]
  B -- UDP local --> C[Mod Forge 1.8.9<br>shader GLSL: feixe,<br>sombra e alcance]
  B -- HTTP local --> D[Painel no Chrome]
```

- **Ponte:** cria uma chave por sessão, entregue só pelo painel. O painel atende apenas o próprio PC. Uma página controla a luz por vez, e sem sinal por pouco mais de um segundo a lanterna apaga.
- **Mod:** desenha o feixe depois do mundo e antes da mão e da interface, então o HUD não é afetado.
- **Shader:** reconstrói a posição de cada pixel pela profundidade para calcular alcance, inclinação das faces e sombra.
- **Escuridão com detalhe:** em 8 bits, uma parede no escuro total guarda só de 3 a 6 tons. Com a lanterna acesa, o mod passa o framebuffer do jogo para 16 bits, e a textura aparece inteira dentro do feixe.

## Desenvolvimento
O projeto usa [Unimined](https://github.com/unimined/unimined) com Gradle 8.14.5 e MCP stable 20. O Gradle roda do JDK 17 ao 24 e baixa sozinho o Java 8 do jogo. Antes de tudo, rode o `.\abrir.cmd` uma vez: ele instala o que os comandos abaixo precisam. No WebStorm, as execuções **Painel e Minecraft**, **Compilar o mod** e **Testes** já vêm prontas. No IntelliJ IDEA, importe o projeto do Gradle para ter também as execuções do Unimined.

| Comando | O que faz |
|---|---|
| `npm run minecraft` | Abre o Minecraft 1.8.9 com o mod (`gradlew runClient`) |
| `npm run build` | Gera o mod em `build/libs` (`gradlew build`) |
| `npm run preview` | Inicia o painel e abre no Chrome |
| `npm test` | Mira, protocolo, pareamento e perda de sinal |
| `npm run test:browser` | Painel e celular no Chrome |
| `npm run test:link` | Do celular simulado até o código Java, no Java 8 |
| `npm run test:shader` | Shader isolado na placa de vídeo |
| `npm run test:world` | Abre o jogo, acha uma caverna escura e confere o feixe pixel a pixel |
| `npm run site` | Monta o site em `build/site` |
| `npm run test:site` | O site nos dois idiomas, no computador e no celular |

O `test:world` compara o mesmo quadro antes e depois do shader: fora do feixe nenhum pixel pode mudar. As imagens ficam em `build/smoke`.

```
abrir.cmd                              confere, compila e abre tudo
host/                                  ponte entre o celular, o painel e o jogo
web/                                   telas do celular e do painel
site/                                  página do projeto no GitHub Pages
src/main/java/lucaslima/lumecraft/     mod Forge
src/main/resources/assets/lumecraft/   shaders
src/smoke/                             testes que rodam dentro do jogo
test/                                  testes da mira, da ponte e das telas
```

Para publicar uma versão, atualize `version` no `package.json` e envie a tag `v` correspondente. O workflow compila, testa e cria a release com o SHA-256.

## Se algo não funcionar
- **O celular não abre a página:** confira se os dois estão na mesma rede. No Windows, deixe o Wi-Fi de casa como rede privada (Configurações > Rede e Internet > Wi-Fi > propriedades da rede) e permita o Node.js em redes privadas no Firewall do Windows. Redes de visitantes costumam isolar os aparelhos.
- **O QR mostra o IP errado:** com VPN ou máquina virtual, o PC tem várias redes. Troque a rede no próprio painel, abaixo do QR Code.
- **O feixe não segue o celular:** o navegador precisa liberar o sensor de movimento. No iPhone, o pedido aparece no primeiro toque na lanterna; depois de permitir, aponte para o centro da tela e toque de novo. Sem essa permissão, use os modos Câmera ou Toque.
- **Flash indisponível:** nem todo navegador libera o flash. A luz do jogo funciona sem ele.
- **Nada muda no jogo:** o painel mostra se o Minecraft está conectado. Com shaders do OptiFine ligados, o feixe pode não aparecer.

## Contribuindo
Bugs, ideias e pull requests são bem-vindos. Veja [como contribuir](docs/pt-BR/CONTRIBUTING.md), o [código de conduta](docs/pt-BR/CODE_OF_CONDUCT.md) e a [política de segurança](docs/pt-BR/SECURITY.md).

## Licença
O código e a arte original são abertos, sob a [licença MIT](LICENSE). A fonte dos títulos do site é a [Jersey 10](https://fonts.google.com/specimen/Jersey+10), sob a [SIL Open Font License](site/jersey-OFL.txt).

O LumeCraft não é um produto oficial do Minecraft e não tem vínculo com a Mojang nem com a Microsoft.

<p align="center">
<img src="docs/assets/lumecraft-icon.svg" alt="Celular com uma lanterna que acende e revela minérios" width="144"><br>
<sub>Feito por <a href="https://lucas-lima.xyz">Lucas Lima (Zywl)</a> · <a href="https://github.com/opZywl">@opZywl</a></sub>
</p>
