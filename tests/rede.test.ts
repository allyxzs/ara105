import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analisarEndereco,
  ErroRede,
  glossario,
  ipSimulado,
  partesDoNome,
  simularJornada,
  validarPedido,
} from "../src/rede.ts";

test("endereço sem esquema ganha https e se separa em peças", () => {
  const e = analisarEndereco("www.exemplo.com.br/receitas?x=1");
  assert.equal(e.protocolo, "https");
  assert.equal(e.host, "www.exemplo.com.br");
  assert.equal(e.porta, 443);
  assert.equal(e.caminho, "/receitas?x=1");
  assert.equal(e.url, "https://www.exemplo.com.br/receitas?x=1");
});

test("http usa porta 80 e porta explícita é respeitada", () => {
  assert.equal(analisarEndereco("http://exemplo.com").porta, 80);
  assert.equal(analisarEndereco("http://localhost:8080/a").porta, 8080);
  assert.equal(analisarEndereco("exemplo.com").caminho, "/");
});

test("endereços inválidos explicam o problema sem jargão", () => {
  assert.throws(() => analisarEndereco(""), ErroRede);
  assert.throws(() => analisarEndereco("com espaço.com"), /espaço/);
  assert.throws(() => analisarEndereco("ftp://exemplo.com"), /http e https/);
  assert.throws(() => analisarEndereco("https://semfinal"), /não parece um nome de site/);
  assert.throws(() => analisarEndereco(42), ErroRede);
});

test("IP simulado é determinístico e tem cara de IP", () => {
  assert.equal(ipSimulado("www.exemplo.com.br"), ipSimulado("www.exemplo.com.br"));
  assert.notEqual(ipSimulado("a.exemplo.com"), ipSimulado("b.exemplo.com"));
  assert.match(ipSimulado("www.exemplo.com.br"), /^\d+\.\d+\.\d+\.\d+$/);
  assert.equal(ipSimulado("localhost"), "127.0.0.1");
});

test("partes do nome: TLD e domínio registrável", () => {
  assert.deepEqual(partesDoNome("www.exemplo.com.br"), { tld: "br", dominio: "exemplo.com.br" });
  assert.deepEqual(partesDoNome("exemplo.com"), { tld: "com", dominio: "exemplo.com" });
});

test("jornada https passa por DNS, TCP, TLS e HTTP nesta ordem", () => {
  const j = simularJornada("https://www.exemplo.com.br/receitas");
  const fases = j.etapas.map((e) => e.fase);
  assert.equal(fases[0], "endereco");
  assert.ok(fases.indexOf("dns") < fases.indexOf("tcp"));
  assert.ok(fases.indexOf("tcp") < fases.indexOf("tls"));
  assert.ok(fases.indexOf("tls") < fases.indexOf("http"));
  assert.equal(fases[fases.length - 1], "resposta");
  assert.equal(j.etapas.filter((e) => e.fase === "dns").length, 4);
  assert.equal(j.etapas.filter((e) => e.fase === "tcp").length, 3);
  assert.equal(j.totalMs, j.etapas.reduce((s, e) => s + e.duracaoMs, 0));
  assert.match(j.requisicao, /^GET \/receitas HTTP\/1\.1\r\nHost: www\.exemplo\.com\.br/);
  assert.equal(j.resposta.status, 200);
});

test("jornada http não tem etapa de TLS (conversa sem cadeado)", () => {
  const j = simularJornada("http://exemplo.com/pagina");
  assert.equal(j.etapas.some((e) => e.fase === "tls"), false);
  assert.equal(j.porta, 80);
});

test("cache de DNS encurta a jornada e troca as 4 perguntas por 1 etapa", () => {
  const sem = simularJornada("https://www.exemplo.com.br/");
  const com = simularJornada("https://www.exemplo.com.br/", { cacheDns: true });
  assert.equal(com.etapas.filter((e) => e.fase === "dns").length, 1);
  assert.equal(com.etapas[1].id, "dns-cache");
  assert.ok(com.totalMs < sem.totalMs);
  assert.equal(com.ip, sem.ip);
});

test("mesma entrada, mesma jornada (determinística)", () => {
  assert.deepEqual(
    simularJornada("https://www.exemplo.com.br/a"),
    simularJornada("https://www.exemplo.com.br/a"),
  );
});

test("validarPedido aceita o exemplo e recusa corpo torto", () => {
  assert.deepEqual(validarPedido({ url: "exemplo.com" }), { url: "exemplo.com", cacheDns: false });
  assert.deepEqual(validarPedido({ url: "exemplo.com", cacheDns: true }), {
    url: "exemplo.com",
    cacheDns: true,
  });
  assert.throws(() => validarPedido(null), ErroRede);
  assert.throws(() => validarPedido({}), /"url"/);
  assert.throws(() => validarPedido({ url: "exemplo.com", cacheDns: "sim" }), /true ou false/);
  assert.throws(() => validarPedido({ url: "https://semfinal" }), ErroRede);
});

test("glossário traduz os termos centrais", () => {
  const termos = glossario().map((t) => t.termo);
  for (const esperado of ["DNS", "IP", "TCP", "HTTP", "Servidor", "Cache"]) {
    assert.ok(termos.includes(esperado), esperado);
  }
  assert.ok(glossario().every((t) => t.semJargao.length > 20));
});
