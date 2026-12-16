// servidor.ts — HTTP local do ARA 105, só em 127.0.0.1:1050.
// Serve o mapa de nós e a API JSON da simulação. Nenhuma rota toca
// a rede externa: "visitar" aqui é sempre maquete local.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { executarDemo } from "./demo.ts";
import { paginaHtml } from "./pagina.ts";
import { ErroRede, simularJornada, validarPedido } from "./rede.ts";

export const PORTA_PADRAO = 1050;
export const VERSAO = "1.0.0";
const LIMITE_CORPO = 64 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(corpo);
}

async function lerJson(req: IncomingMessage): Promise<unknown> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) throw new ErroRede("corpo da requisição grande demais");
    pedacos.push(buffer);
  }
  try {
    return JSON.parse(Buffer.concat(pedacos).toString("utf8"));
  } catch {
    throw new ErroRede("corpo não é JSON válido");
  }
}

export function criarServidor(): Server {
  const demo = executarDemo();
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const caminho = url.pathname;
    try {
      if (caminho === "/") {
        if (req.method !== "GET") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        const html = paginaHtml(demo);
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "content-length": Buffer.byteLength(html),
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
        });
        return res.end(html);
      }
      if (caminho === "/api/health") {
        if (req.method !== "GET") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        return responderJson(res, 200, {
          ok: true,
          agente: "ara105",
          nome: "Como a Internet Funciona",
          versao: VERSAO,
          porta: PORTA_PADRAO,
        });
      }
      if (caminho === "/api/demo") {
        if (req.method !== "GET") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        return responderJson(res, 200, { ok: true, ...demo });
      }
      if (caminho === "/api/jornada") {
        if (req.method !== "POST") {
          return responderJson(res, 405, { ok: false, erro: "use POST /api/jornada" });
        }
        const pedido = validarPedido(await lerJson(req));
        const jornada = simularJornada(pedido.url, { cacheDns: pedido.cacheDns });
        return responderJson(res, 200, { ok: true, jornada });
      }
      return responderJson(res, 404, { ok: false, erro: `rota não encontrada: ${caminho}` });
    } catch (erro) {
      if (erro instanceof ErroRede) {
        return responderJson(res, 400, { ok: false, erro: erro.message });
      }
      return responderJson(res, 500, { ok: false, erro: "erro interno" });
    }
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 105 · Como a Internet Funciona em http://127.0.0.1:${porta}/`);
    console.log("Mapa de nós aceso. Ctrl+C para desligar.");
  });
  return servidor;
}
