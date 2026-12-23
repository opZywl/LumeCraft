[![EN](https://img.shields.io/badge/lang-EN-blue)](../../CONTRIBUTING.md) [![PT-BR](https://img.shields.io/badge/lang-PT--BR-green)](CONTRIBUTING.md)

# Como contribuir

Obrigado pelo interesse no LumeCraft! Bugs, ideias e pull requests são bem-vindos.

## Antes de começar

- **Encontrou um problema ou tem uma ideia?** Abra uma [issue](https://github.com/opZywl/LumeCraft/issues/new/choose) usando um dos modelos.
- **Encontrou uma falha de segurança?** Não abra issue pública. Veja a [política de segurança](SECURITY.md).
- Issues e pull requests podem ser escritos em português ou em inglês.
- Ao participar, você concorda com o [código de conduta](CODE_OF_CONDUCT.md).
- As contribuições são publicadas sob a [licença MIT](../../LICENSE) do projeto.

## Preparando o ambiente

Você vai precisar de Windows 10 ou 11, [Git](https://git-scm.com/download/win), [Node.js 22](https://nodejs.org) ou mais novo, [JDK 21](https://adoptium.net/temurin/releases/?version=21) (serve do 17 ao 24) e Google Chrome.

```bat
git clone https://github.com/opZywl/LumeCraft.git
cd LumeCraft
.\abrir.cmd
```

O `abrir.cmd` confere o ambiente, instala as dependências, compila o mod e abre o painel e o Minecraft 1.8.9. O Gradle baixa sozinho o Java 8 do jogo. A estrutura do projeto e todos os comandos estão no [README](../../README.pt-BR.md#desenvolvimento).

## Fazendo uma mudança

1. Crie uma branch a partir da `main`.
2. Faça a mudança e rode as verificações do que você alterou:

   | Você alterou | Rode |
   |---|---|
   | Mira ou ponte (`web/aim.mjs`, `host/`) | `npm test` |
   | Painel ou página do celular (`web/`) | `npm run test:browser` |
   | Código Java (`src/main/java/`) | `npm run build`, `npm run test:link` e `npm run test:world` |
   | Shaders (`src/main/resources/`) | `npm run test:shader` e `npm run test:world` |
   | Site (`site/`) | `npm run test:site` |

   O `test:world` abre o Minecraft sozinho por cerca de um minuto, em um mundo só dele.

3. Se a mudança afeta a aparência ou o movimento da luz, teste também com um celular de verdade.
4. Faça commits no formato `tipo: (escopo) descrição`, por exemplo `fix: (celular) apaga a luz quando a tela bloqueia`.
5. Abra o pull request preenchendo o modelo. O CI precisa passar antes do merge.

## Convenções do projeto

- Textos do painel e do celular em português do Brasil, com acentos. Nomes no código em inglês.
- README, site e estes documentos nos dois idiomas, inglês e português do Brasil.
- Sem comentários no código.
- JavaScript e CSS puros nas páginas. Uma dependência nova precisa de um bom motivo: converse em uma issue antes.
- Só arte original. Não inclua texturas, sons ou arquivos tirados do Minecraft ou de outros mods.
- Nunca envie arquivos gerados, mundos, logs, nem QR Codes e links de uma sessão real.
