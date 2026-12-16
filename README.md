# ARA 105 — Como a Internet Funciona

![Demonstração do ARA 105](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="Logo: nós da rede ligados por fios de luz">

**DNS, HTTP e redes explicados sem jargão — a viagem inteira de um clique, passo a passo, sem sair da sua máquina.**

Quando você digita um endereço e aperta Enter, acontece uma viagem completa em
milissegundos: descobrir o número do site, bater na porta, trancar a conversa,
pedir a página por escrito e desenhar a resposta na tela. O ARA 105 simula essa
jornada localmente, etapa a etapa, em português claro — cada etapa vem com a
explicação sem jargão e, logo abaixo, o nome técnico da coisa, para você
reconhecer quando ouvir por aí.

É uma **maquete fiel, não uma medição**: nenhum site é visitado de verdade,
nenhum DNS é consultado. O IP e os tempos são derivados do nome por um hash
determinístico — o mesmo endereço produz sempre a mesma jornada, em qualquer
máquina, 100% offline.

## O que ele faz

- **Jornada completa simulada** — endereço → DNS (resolvedor, raiz, TLD,
  autoritativo) → aperto de mão TCP (SYN, SYN-ACK, ACK) → TLS quando é https →
  pedido HTTP → resposta em pacotes → desenho da página.
- **Explicação em duas camadas** — primeiro sem jargão ("a lista telefônica da
  internet"), depois o termo técnico ("registro A", "TTFB", "certificado X.509").
- **Cache de DNS** — simule a segunda visita, com o número guardado na
  listinha, e veja a economia de tempo e de etapas.
- **O pedido de verdade** — mostra o texto HTTP que viajaria (`GET …`,
  `Host:`, `Accept-Language: pt-BR`) e a resposta `200 OK`.
- **Glossário sem jargão** — DNS, IP, TCP, HTTP, HTTPS/TLS, servidor, cache e
  porta traduzidos para o dia a dia.
- **Endereço do seu jeito** — aceita `www.exemplo.com.br` sem `https://`,
  http sem cadeado, porta explícita e `localhost`; endereço torto ganha
  explicação amigável, não um código de erro.

## Demonstração (valores conferidos)

A demo embutida acompanha a visita fictícia a
`https://www.exemplo.com.br/receitas/bolo-de-cenoura` (referência 2026-12-16):

```console
$ ./bin/ara105 demo
```

Resultado: **14 etapas, 269 ms simulados** no total — 4 perguntas de DNS até o
número de maquete **95.129.145.45**, aperto de mão TCP na porta 443, TLS com
conferência de certificado, pedido `GET /receitas/bolo-de-cenoura` e resposta
`200 OK` com **17.709 bytes** de página. Na segunda visita, com o número no
cache de DNS, a mesma jornada cai para **224 ms em 11 etapas** (economia de
45 ms).

![Interface: mapa de nós da rede em índigo escuro com neon azul](assets/print.png)

![Gráfico: tempo de cada etapa da jornada](assets/grafico.svg)

## Como rodar

Pré-requisito: Node.js 22.18+ (TypeScript com *type stripping* nativo). Sem
dependências externas, sem `npm install`.

```bash
./bin/ara105 demo                                   # demonstração offline
./bin/ara105 jornada www.exemplo.com.br             # jornada de um endereço
./bin/ara105 jornada https://www.exemplo.com.br/receitas --cache
./bin/ara105 jornada exemplo/jornada-exemplo.json   # pedido vindo de JSON
./bin/ara105 jornada www.exemplo.com.br --json      # saída em JSON
./bin/ara105 glossario                              # termos sem jargão
./bin/ara105 grafico                                # imprime assets/grafico.svg
./bin/ara105 serve                                  # interface em 127.0.0.1:1050
./bin/ara105 --version
```

Na interface web, o mapa de nós (você → roteador → DNS → servidor) é o herói:
digite um endereço, aperte **Simular a jornada** e veja o pacote de luz viajar
de nó em nó enquanto as pílulas das etapas acendem uma a uma. Clicar numa
pílula pula direto para aquela etapa.

## API local

Servidor só em `127.0.0.1:1050`, sem log de acesso:

| Rota | Método | O que devolve |
| --- | --- | --- |
| `/` | GET | interface do mapa de nós |
| `/api/health` | GET | `{"ok":true,"agente":"ara105","porta":1050,…}` |
| `/api/demo` | GET | jornada da demo, versão com cache e glossário |
| `/api/jornada` | POST | `{"url":"…","cacheDns":false}` → jornada simulada |

## Testes

```bash
make check   # testes + gráfico byte a byte + demo + jornada do exemplo
```

23 testes (núcleo da simulação, demo/gráfico determinísticos, servidor HTTP e
CLI), todos offline.

## Privacidade

Local e privado por desenho: o servidor escuta só em `127.0.0.1`, não há CDN,
telemetria nem consulta de rede — nem DNS de verdade. O endereço que você
digita é processado na sua máquina e não é gravado em lugar nenhum.

## Licença

MIT © 2026 allyxzs. Veja [LICENSE](LICENSE).
