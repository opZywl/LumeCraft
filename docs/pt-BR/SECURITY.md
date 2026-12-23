[![EN](https://img.shields.io/badge/lang-EN-blue)](../../SECURITY.md) [![PT-BR](https://img.shields.io/badge/lang-PT--BR-green)](SECURITY.md)

# Política de segurança

## Versões com suporte

Só a [versão mais recente](https://github.com/opZywl/LumeCraft/releases/latest) e a branch `main` recebem correções de segurança.

## Como relatar uma vulnerabilidade

Não abra issue pública. Use um destes canais privados:

- o botão **Report a vulnerability** na aba [Security](https://github.com/opZywl/LumeCraft/security/advisories/new) do repositório;
- ou o e-mail contato@lucas-lima.dev.

Inclua o que acontece, como reproduzir e qual o impacto. O relato é analisado o quanto antes, e você recebe retorno sobre a correção.

Não envie QR Codes nem links de uma sessão ainda aberta: eles carregam a chave dela.

## O que fica aberto enquanto o painel roda

| Endereço | Quem alcança | Para que serve |
|---|---|---|
| `127.0.0.1:18440` | Só o seu PC | Painel |
| O seu IP local, porta `18443` | Aparelhos da sua rede | Página do celular, por HTTPS |
| `127.0.0.1:18441` (UDP) | Só o seu PC | Conexão com o mod |

- **Chave:** cada sessão cria uma chave aleatória, entregue só pelo painel. Sem ela, um aparelho da sua rede até abre a página do celular, mas não controla a luz. A chave deixa de valer quando você fecha a janela minimizada do painel ou, se abriu pelo npm, quando interrompe o comando com Ctrl+C. Fechar a aba do Chrome ou o jogo não encerra a sessão. Se outra pessoa leu o QR Code, encerre a sessão assim e abra o painel de novo para trocar a chave.
- **Limites:** o celular só envia os valores da luz, e o servidor mantém cada um dentro de uma faixa fixa. Ele não executa comandos e só entrega os arquivos das próprias páginas.
- **Painel:** atende apenas o seu PC. Outro site aberto no seu navegador não consegue ler o painel nem mandar comandos para ele.
- **Câmera:** a imagem é analisada no celular. Só a posição da mira vai para o PC.
- **Dados:** o LumeCraft não coleta nada. Ele só usa a internet para baixar o que precisa: dependências, Gradle, Java 8 e o jogo.

## Use em uma rede de confiança

O seu próprio PC cria o certificado HTTPS cada vez que o painel abre, por isso o navegador avisa a cada nova sessão. Em uma rede com pessoas em quem você não confia, alguém poderia responder no lugar do seu PC, e o aviso seria o mesmo. Essa pessoa receberia a chave e, se você liberasse a câmera, veria a imagem.

Expor a porta `18443` na internet, por redirecionamento de porta ou túnel, não é um uso suportado.

## Fora do escopo

- O aviso do navegador sobre o certificado, que é esperado.
- Ataques que dependem de um programa malicioso já rodando no seu PC.
- Falhas do Minecraft, do Forge ou de outros mods.
