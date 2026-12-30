# Desafio Sabe Dizer

Jogo de perguntas bíblicas em português, com 30 segundos por pergunta.

**Jogar:** https://linotj77.github.io/jbiblico/

## Modos

- **Sozinho:** perguntas sem limite, até o primeiro erro. O ranking ordena por acertos e, no empate, por menor tempo.
- **Família ou grupo:** quem cria a sala escolhe de 5 a 100 perguntas e envia o código ou o link. Todos respondem à mesma pergunta; quem erra sai.
- **Online:** mesmas regras, em salas abertas para quem estiver jogando na hora.

## Instalar como aplicativo

Toque em **Instalar aplicativo** na tela inicial. No iPhone, use **Compartilhar > Adicionar à Tela de Início** no Safari. O aplicativo tem todos os modos; o jogo individual também funciona sem internet.

Depois de mudar qualquer arquivo do jogo, rode `python3 fontes/versao.py` antes de publicar. Sem isso, os aplicativos instalados continuam na versão antiga.

## Aplicativo Android

Baixe em https://linotj77.github.io/jbiblico/sabe-dizer.apk (Android 7 ou mais novo). O jogo inteiro vai dentro do arquivo.

Para lançar uma versão nova: aumente `versao` em `app.json`, rode `android/monta.sh` com a mesma chave de assinatura e publique. Os aplicativos instalados avisam que há atualização. A chave não fica neste repositório; sem ela, não dá para atualizar quem já instalou.

## Publicar com o GitHub Pages

Em **Settings > Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)` e salve. Não há etapa de compilação.

## Como funciona

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | telas e estilos |
| `app.js` | regras do jogo, salas e ranking |
| `perguntas.json` | banco de perguntas e fontes |
| `mqtt.min.js` | [MQTT.js](https://github.com/mqttjs/MQTT.js) 5.18.1, licença MIT |
| `manifest.webmanifest`, `sw.js`, `icones/` | instalação e uso sem internet |
| `letras/` | fontes Figtree e Young Serif, licença OFL |
| `android/`, `sabe-dizer.apk`, `app.json` | aplicativo Android |
| `fontes/` | textos que geram o banco; rode `python3 build.py` dentro da pasta |

Não há servidor próprio. As salas e o ranking trocam mensagens por serviços públicos e gratuitos de MQTT (Eclipse, shiftr.io, EMQX e HiveMQ), e o aparelho de quem cria a sala conduz a partida. Consequências:

- os apelidos e resultados são públicos: não use nome completo;
- os serviços não têm garantia, e o ranking compartilhado pode ser apagado. Cada aparelho guarda os próprios resultados e os reenvia;
- um usuário mal-intencionado pode falsificar resultados. Para um ranking confiável, é preciso um servidor com contas, como o Firebase.

## Perguntas

Os fatos vêm só do jw.org e do wol.jw.org, com enunciados reescritos e link para a página de origem:

- 651 perguntas da seção "Sabe Dizer?" da revista *Despertai!* (36 edições, 1996 a 2005);
- 3.039 perguntas geradas a partir do conteúdo por capítulo de 10 livros da Bíblia, da tabela dos livros, da tabela de profetas e reis e dos acontecimentos da vida de Jesus.

As alternativas erradas foram criadas para o jogo. Projeto independente, sem vínculo com o jw.org.
