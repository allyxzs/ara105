import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";

let servidor: Server;
let base = "";

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});

after(() => servidor.close());

test("health responde ok, agente e porta", async () => {
  const r = await fetch(base + "/api/health");
  assert.equal(r.status, 200);
  const d = (await r.json()) as Record<string, unknown>;
  assert.equal(d.ok, true);
  assert.equal(d.agente, "ara105");
  assert.equal(d.porta, 1050);
});

test("página traz o mapa de nós e as pílulas", async () => {
  const r = await fetch(base + "/");
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /Como a Internet Funciona/);
  assert.match(html, /no-servidor/);
  assert.match(html, /Simular a jornada/);
});

test("demo da API bate com a jornada fictícia", async () => {
  const d = (await (await fetch(base + "/api/demo")).json()) as any;
  assert.equal(d.ok, true);
  assert.equal(d.jornada.host, "www.exemplo.com.br");
  assert.ok(d.jornada.etapas.length >= 10);
});

test("POST /api/jornada simula o endereço pedido", async () => {
  const r = await fetch(base + "/api/jornada", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: "http://exemplo.com/pagina", cacheDns: true }),
  });
  assert.equal(r.status, 200);
  const d = (await r.json()) as any;
  assert.equal(d.jornada.protocolo, "http");
  assert.equal(d.jornada.cacheDns, true);
  assert.equal(d.jornada.etapas.some((e: any) => e.fase === "tls"), false);
});

test("POST torto vira 400 com explicação; rota errada vira 404/405", async () => {
  const torto = await fetch(base + "/api/jornada", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: "https://semfinal" }),
  });
  assert.equal(torto.status, 400);
  assert.match(((await torto.json()) as any).erro, /nome de site/);

  const naoJson = await fetch(base + "/api/jornada", { method: "POST", body: "oi" });
  assert.equal(naoJson.status, 400);

  assert.equal((await fetch(base + "/nada")).status, 404);
  assert.equal((await fetch(base + "/api/jornada")).status, 405);
});
