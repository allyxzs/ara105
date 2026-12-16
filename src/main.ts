// main.ts — CLI do ARA 105 Como a Internet Funciona.
//
//   bin/ara105 demo [--json]
//   bin/ara105 jornada <endereço|arquivo.json> [--cache] [--json]
//   bin/ara105 glossario
//   bin/ara105 grafico [arquivo]
//   bin/ara105 serve [--porta 1050]
//
// Tudo é simulação local determinística: nenhum site é visitado,
// nenhum DNS é consultado. O IP e os tempos são derivados do nome.

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { executarDemo, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO, VERSAO } from "./servidor.ts";
import {
  ErroRede,
  glossario,
  relatorioJornada,
  simularJornada,
  validarPedido,
} from "./rede.ts";

export { VERSAO };

const AJUDA = `ARA 105 · Como a Internet Funciona ${VERSAO}
DNS, HTTP e redes explicados sem jargão.

Quando você digita um endereço, acontece uma viagem inteira em
milissegundos: descobrir o número do site (DNS), bater na porta
(TCP), trancar a conversa (TLS) e pedir a página (HTTP). O 105
simula essa viagem localmente, etapa a etapa, em português claro.
É maquete fiel, não medição: nenhum site é visitado de verdade e
o IP/tempos são derivados do nome (sempre iguais para o mesmo site).

Uso:
  ./bin/ara105 demo                    demonstração offline (endereço fictício)
  ./bin/ara105 demo --json             a mesma demo em JSON
  ./bin/ara105 jornada www.exemplo.com.br
  ./bin/ara105 jornada https://www.exemplo.com.br/receitas --cache
  ./bin/ara105 jornada exemplo/jornada-exemplo.json
  ./bin/ara105 glossario               os termos traduzidos sem jargão
  ./bin/ara105 grafico                 imprime assets/grafico.svg
  ./bin/ara105 grafico arq.svg         grava o gráfico em arq.svg
  ./bin/ara105 serve                   mapa de nós em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara105 --version               versão
  ./bin/ara105 help                    esta ajuda
`;

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

function posicionais(args: string[]): string[] {
  const comValor = new Set(["--porta"]);
  const r: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (comValor.has(args[i])) i++;
    else if (!args[i].startsWith("--")) r.push(args[i]);
  }
  return r;
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "-v":
      case "version":
        console.log(`ara105 ${VERSAO}`);
        return 0;
      case "demo": {
        const demo = executarDemo();
        if (args.includes("--json")) {
          console.log(JSON.stringify({ ok: true, ...demo }, null, 2));
        } else {
          process.stdout.write(relatorioDemo(demo));
        }
        return 0;
      }
      case "jornada": {
        const [alvo] = posicionais(args);
        if (!alvo) {
          throw new ErroRede("uso: jornada <endereço|arquivo.json> [--cache] [--json]");
        }
        let url = alvo;
        let cacheDns = args.includes("--cache");
        if (alvo.endsWith(".json")) {
          let dados: unknown;
          try {
            dados = JSON.parse(readFileSync(alvo, "utf8"));
          } catch {
            throw new ErroRede(`não li um JSON válido em ${alvo}`);
          }
          const pedido = validarPedido(dados);
          url = pedido.url;
          cacheDns = cacheDns || pedido.cacheDns;
        }
        const jornada = simularJornada(url, { cacheDns });
        if (args.includes("--json")) {
          console.log(JSON.stringify({ ok: true, jornada }, null, 2));
        } else {
          process.stdout.write(relatorioJornada(jornada));
        }
        return 0;
      }
      case "glossario": {
        for (const t of glossario()) console.log(`${t.termo.padEnd(14)} ${t.semJargao}`);
        return 0;
      }
      case "grafico": {
        const svg = gerarGrafico();
        const destino = posicionais(args)[0];
        if (destino) writeFileSync(destino, svg);
        else process.stdout.write(svg);
        return 0;
      }
      case "serve": {
        const portaBruta = opcao(args, "--porta");
        const porta = portaBruta === undefined ? PORTA_PADRAO : Number(portaBruta);
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          throw new ErroRede(`porta inválida: ${portaBruta}`);
        }
        servir(porta);
        return 0;
      }
      default:
        console.error(`comando desconhecido: ${comando}\n`);
        console.log(AJUDA);
        return 1;
    }
  } catch (erro) {
    if (erro instanceof ErroRede) {
      console.error(`erro: ${erro.message}`);
      return 1;
    }
    throw erro;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = executar(process.argv.slice(2));
}
