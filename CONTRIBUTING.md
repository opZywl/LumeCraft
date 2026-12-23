[![EN](https://img.shields.io/badge/lang-EN-blue)](CONTRIBUTING.md) [![PT-BR](https://img.shields.io/badge/lang-PT--BR-green)](docs/pt-BR/CONTRIBUTING.md)

# Contributing

Thanks for your interest in LumeCraft! Bugs, ideas and pull requests are welcome.

## Before you start

- **Found a problem or have an idea?** Open an [issue](https://github.com/opZywl/LumeCraft/issues/new/choose) using one of the templates.
- **Found a security flaw?** Do not open a public issue. See the [security policy](SECURITY.md).
- Issues and pull requests can be written in English or Portuguese.
- By taking part, you agree to the [code of conduct](CODE_OF_CONDUCT.md).
- Contributions are published under the project's [MIT license](LICENSE).

## Setting up the environment

You will need Windows 10 or 11, [Git](https://git-scm.com/download/win), [Node.js 22](https://nodejs.org) or newer, [JDK 21](https://adoptium.net/temurin/releases/?version=21) (17 to 24 also work) and Google Chrome.

```bat
git clone https://github.com/opZywl/LumeCraft.git
cd LumeCraft
.\abrir.cmd
```

`abrir.cmd` checks your setup, installs the dependencies, builds the mod and opens the panel and Minecraft 1.8.9. Gradle downloads the game's Java 8 by itself. The project structure and every command are in the [README](README.md#development).

## Making a change

1. Create a branch from `main`.
2. Make the change and run the checks for what you touched:

   | You changed | Run |
   |---|---|
   | Aiming or the bridge (`web/aim.mjs`, `host/`) | `npm test` |
   | Panel or phone page (`web/`) | `npm run test:browser` |
   | Java code (`src/main/java/`) | `npm run build`, `npm run test:link` and `npm run test:world` |
   | Shaders (`src/main/resources/`) | `npm run test:shader` and `npm run test:world` |
   | Website (`site/`) | `npm run test:site` |

   `test:world` opens Minecraft by itself for about a minute, in a world of its own.

3. If the change affects how the light looks or moves, try it with a real phone too.
4. Write commits in the format `type: (scope) description`, for example `fix: (phone) turn the light off when the screen locks`.
5. Open the pull request and fill in the template. CI must pass before the merge.

## Project conventions

- Panel and phone text in Brazilian Portuguese, with correct accents. Names in the code are in English.
- README, website and these documents in both languages, English and Brazilian Portuguese.
- No code comments.
- Plain JavaScript and CSS on the pages. A new dependency needs a good reason: discuss it in an issue first.
- Original art only. Do not add textures, sounds or files taken from Minecraft or from other mods.
- Never commit generated files, worlds, logs, or QR codes and links from a real session.
