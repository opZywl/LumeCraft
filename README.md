<div align="center">
<img src="docs/assets/lumecraft-banner.svg" alt="LumeCraft: a phone with a flashlight on its screen lights up the project name inside a cave" width="100%">
<h3>Your phone becomes a flashlight in Minecraft 1.8.9.</h3>
<p>Point it at the screen and light up the cave. No app needed.</p>

<a href="https://github.com/opZywl/LumeCraft/actions/workflows/build.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/opZywl/LumeCraft/build.yml?branch=main&label=build&color=ff9a3c&style=flat-square&labelColor=0b0e17" alt="Build"></a>
<a href="https://opzywl.github.io/LumeCraft/"><img src="https://img.shields.io/badge/try%20it-online-ff9a3c?style=flat-square&labelColor=0b0e17" alt="Try it online"></a>
<img src="https://img.shields.io/badge/Minecraft-1.8.9-ff9a3c?style=flat-square&labelColor=0b0e17" alt="Minecraft 1.8.9">
<img src="https://img.shields.io/badge/Forge-11.15.1.2318-ff9a3c?style=flat-square&labelColor=0b0e17" alt="Forge 11.15.1.2318">

Try it in the browser: <a href="https://opzywl.github.io/LumeCraft/">opzywl.github.io/LumeCraft</a><br>
Latest version: <a href="https://github.com/opZywl/LumeCraft/releases/latest">Releases</a><br>
Leia em <a href="README.pt-BR.md">português</a><br>
</div>

## Demo
<p align="center">
<img src="docs/assets/demo.webp" alt="The phone moves and the light sweeps a dark cave in Minecraft 1.8.9, revealing gold, coal and dirt" width="100%">
</p>

<p align="center"><sub>Recorded in the game with the mod. The phone was added on top to show the movement.</sub></p>

| Phone | Settings | Panel on the PC |
|:---:|:---:|:---:|
| <img src="docs/assets/celular.png" alt="Pixel art flashlight turned on, filling the phone screen" width="180"> | <img src="docs/assets/ajustes.png" alt="Settings for aiming, beam width, brightness and range" width="180"> | <img src="docs/assets/painel.png" alt="Panel with the test cave and the QR code" width="520"> |

The panel and the phone page are in Brazilian Portuguese for now.

## The idea
Pointing a phone's flashlight at a monitor only brightens the glass. In LumeCraft the light goes into the game: the phone tells the PC where it is pointing, and a shader lights that part of the cave. The beam fades with distance, blocks cast shadows and everything else stays dark.

Scan a QR code and the phone opens a page served by your own PC. There is nothing to install on it.

## Getting started
You need Windows with [Git](https://git-scm.com/download/win), [Node.js 22](https://nodejs.org) or newer, [JDK 21](https://adoptium.net/temurin/releases/?version=21) (17 to 24 also work) and Google Chrome.

```bat
git clone https://github.com/opZywl/LumeCraft.git
cd LumeCraft
.\abrir.cmd
```

`abrir.cmd` ("open") checks your setup, builds the mod, starts the panel, opens Chrome and launches Minecraft 1.8.9 with the mod. The first run downloads the game and takes a few minutes. Without Git, download the [project .zip](https://github.com/opZywl/LumeCraft/archive/refs/heads/main.zip), extract it and open `abrir.cmd`.

1. Scan the QR code on the panel with your phone, on the same network as the PC.
2. Accept the certificate warning: the connection is HTTPS with a certificate created on the spot, only for your network.
3. Join a world and look for a cave.
4. Hold the phone upright, point its back at the center of the screen and tap the flashlight.

No phone nearby? Click **Testar no PC** ("test on the PC") on the panel.

| Command | What it does |
|---|---|
| `.\abrir.cmd` | Panel and Minecraft through Gradle. This is Forge's development client: it opens without an account, for local worlds. |
| `.\abrir.cmd painel` | Only the panel, to use with your own Minecraft. Doesn't need the JDK. |
| `.\abrir.cmd instalar` | Builds the mod and copies it to `.minecraft\mods\1.8.9`, replacing any LumeCraft already there or in `mods`. Use `--pasta` to choose another folder. |

### In your own Minecraft
1. Install [Forge 1.8.9](https://files.minecraftforge.net/net/minecraftforge/forge/index_1.8.9.html), download the `.jar` from [Releases](https://github.com/opZywl/LumeCraft/releases/latest) and put it in the `mods` folder. Updating? Delete the previous LumeCraft `.jar`: with two, the game doesn't open.
2. Download the [project .zip](https://github.com/opZywl/LumeCraft/archive/refs/heads/main.zip), extract it and run `.\abrir.cmd painel` in its folder. This path only needs Node.js and Chrome.
3. Scan the QR code, open the game and join a world.

Only your game needs the mod. The server doesn't.

### Ways to aim
<table>
<tr><th width="33%">Movimento (motion)</th><th width="33%">Câmera (camera)</th><th width="33%">Toque (touch)</th></tr>
<tr>
<td align="center"><img src="docs/assets/aim-motion.svg" alt="The beam follows the tilt of the phone" width="260"></td>
<td align="center"><img src="docs/assets/aim-camera.svg" alt="The phone finds the four marks in the corners of the screen" width="260"></td>
<td align="center"><img src="docs/assets/aim-touch.svg" alt="Dragging a finger on the phone moves the beam" width="260"></td>
</tr>
<tr>
<td valign="top">Uses the gyroscope. Hold the flashlight for a second to recenter.</td>
<td valign="top">The rear camera finds four marks in the corners of the screen. The image is analyzed on the phone and never leaves it.</td>
<td valign="top">Drag your finger to move the beam.</td>
</tr>
</table>

Tap the black background to show the top bar, then open the settings from the icon in the corner: sensitivity, beam width, brightness, range and the physical flash, which is optional.

## How it works
```mermaid
flowchart LR
  A[Phone<br>gyroscope, camera or touch] -- HTTPS and WebSocket --> B[Node.js bridge<br>validates and limits the data]
  B -- local UDP --> C[Forge 1.8.9 mod<br>GLSL shader: beam,<br>shadow and range]
  B -- local HTTP --> D[Panel in Chrome]
```

- **Bridge:** creates one key per session, delivered only through the panel. The panel only accepts connections from the PC itself. One page controls the light at a time, and the flashlight turns off after a little over a second without a signal.
- **Mod:** draws the beam after the world and before the hand and the interface, so the HUD is not affected.
- **Shader:** rebuilds the position of every pixel from the depth buffer to compute range, face angle and shadow.
- **Detail in the dark:** with 8 bits, a wall in total darkness keeps only 3 to 6 shades. While the flashlight is on, the mod switches the game's framebuffer to 16 bits, and the full texture shows up inside the beam.

## Development
The project uses [Unimined](https://github.com/unimined/unimined) with Gradle 8.14.5 and MCP stable 20. Gradle runs on JDK 17 to 24 and downloads the game's Java 8 by itself. Run `.\abrir.cmd` once before anything else: it installs what the commands below need. In WebStorm, the **Painel e Minecraft**, **Compilar o mod** and **Testes** run configurations are ready to use. In IntelliJ IDEA, import the Gradle project to get Unimined's run configurations as well.

| Command | What it does |
|---|---|
| `npm run minecraft` | Opens Minecraft 1.8.9 with the mod (`gradlew runClient`) |
| `npm run build` | Builds the mod into `build/libs` (`gradlew build`) |
| `npm run preview` | Starts the panel and opens it in Chrome |
| `npm test` | Aiming, protocol, pairing and signal loss |
| `npm run test:browser` | Panel and phone pages in Chrome |
| `npm run test:link` | From a simulated phone to the Java code, on Java 8 |
| `npm run test:shader` | The shader alone, on the graphics card |
| `npm run test:world` | Opens the game, finds a dark cave and checks the beam pixel by pixel |
| `npm run site` | Builds the website into `build/site` |
| `npm run test:site` | The website in both languages, on desktop and phone |

`test:world` compares the same frame before and after the shader: outside the beam, no pixel may change. The images are saved in `build/smoke`.

```
abrir.cmd                              checks, builds and opens everything
host/                                  bridge between the phone, the panel and the game
web/                                   phone and panel pages
site/                                  project page on GitHub Pages
src/main/java/lucaslima/lumecraft/     Forge mod
src/main/resources/assets/lumecraft/   shaders
src/smoke/                             tests that run inside the game
test/                                  tests for aiming, the bridge and the pages
```

To publish a version, update `version` in `package.json` and push the matching `v` tag. The workflow builds, tests and creates the release with its SHA-256.

## Troubleshooting
- **The phone doesn't open the page:** make sure both are on the same network. In Windows, set your home Wi-Fi as a private network (Settings > Network & internet > Wi-Fi > your network's properties) and allow Node.js on private networks in Windows Firewall. Guest networks usually isolate devices from each other.
- **The QR code shows the wrong IP:** with a VPN or a virtual machine, the PC has several networks. Switch the network on the panel itself, below the QR code.
- **The beam doesn't follow the phone:** the browser has to allow the motion sensor. On iPhone the request appears the first time you tap the flashlight; after allowing it, point at the center of the screen and tap again. Without that permission, use the camera or touch mode.
- **Flash unavailable:** not every browser gives access to the flash. The light in the game works without it.
- **Nothing changes in the game:** the panel shows whether Minecraft is connected. With OptiFine shaders on, the beam may not appear.

## Contributing
Bugs, ideas and pull requests are welcome. See [how to contribute](CONTRIBUTING.md), the [code of conduct](CODE_OF_CONDUCT.md) and the [security policy](SECURITY.md).

## License
The code and the original art are open source, under the [MIT license](LICENSE). The website's title font is [Jersey 10](https://fonts.google.com/specimen/Jersey+10), under the [SIL Open Font License](site/jersey-OFL.txt).

LumeCraft is not an official Minecraft product and is not associated with Mojang or Microsoft.

<p align="center">
<img src="docs/assets/lumecraft-icon.svg" alt="A phone with a flashlight that turns on and reveals ores" width="144"><br>
<sub>Created by <a href="https://lucas-lima.xyz">Lucas Lima (Zywl)</a> · <a href="https://github.com/opZywl">@opZywl</a></sub>
</p>
