import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { executar } from "../src/main.ts";

test("CLI: versão, ajuda e comando desconhecido", () => {
  assert.equal(executar(["--version"]), 0);
  assert.equal(executar(["help"]), 0);
  assert.equal(executar([]), 0);
  assert.equal(executar(["voar"]), 1);
});

test("CLI: demo, jornada e glossário rodam offline", () => {
  assert.equal(executar(["demo"]), 0);
  assert.equal(executar(["demo", "--json"]), 0);
  assert.equal(executar(["jornada", "www.exemplo.com.br"]), 0);
  assert.equal(executar(["jornada", "www.exemplo.com.br", "--cache", "--json"]), 0);
  assert.equal(executar(["glossario"]), 0);
});

test("CLI: jornada inválida e sem alvo retornam erro", () => {
  assert.equal(executar(["jornada"]), 1);
  assert.equal(executar(["jornada", "https://semfinal"]), 1);
  assert.equal(executar(["jornada", "nao-existe.json"]), 1);
  assert.equal(executar(["serve", "--porta", "abc"]), 1);
});

test("CLI: grafico grava o SVG no caminho pedido", () => {
  const dir = mkdtempSync(join(tmpdir(), "ara105-"));
  const destino = join(dir, "grafico.svg");
  assert.equal(executar(["grafico", destino]), 0);
  assert.ok(readFileSync(destino, "utf8").startsWith("<svg"));
});
