import { test } from "node:test";
import assert from "node:assert/strict";
import { executarDemo, relatorioDemo, URL_DEMO } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";

test("demo é determinística e usa o endereço fictício fixo", () => {
  const a = executarDemo();
  const b = executarDemo();
  assert.deepEqual(a, b);
  assert.equal(a.jornada.url, URL_DEMO);
  assert.equal(a.referencia, "2026-12-16");
  assert.ok(a.comCache.totalMs < a.jornada.totalMs);
});

test("relatório da demo conta a viagem e avisa que é simulação", () => {
  const texto = relatorioDemo(executarDemo());
  assert.match(texto, /ARA 105/);
  assert.match(texto, /nenhum site é visitado/);
  assert.match(texto, /\[DNS\]/);
  assert.match(texto, /\[TLS\]/);
  assert.match(texto, /Glossário sem jargão/);
  assert.equal(texto, relatorioDemo(executarDemo()));
});

test("gráfico é SVG determinístico com uma barra por etapa", () => {
  const svg = gerarGrafico();
  assert.equal(svg, gerarGrafico());
  assert.ok(svg.startsWith("<svg"));
  const demo = executarDemo();
  assert.equal((svg.match(/<rect x="330"/g) ?? []).length, demo.jornada.etapas.length);
  assert.match(svg, /ms simulados no total/);
});
