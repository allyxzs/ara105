// demo.ts — demonstração determinística e offline do ARA 105.
// Endereço fictício fixo, data de referência fixa: a mesma saída em
// qualquer máquina, sem tocar a rede.

import { glossario, relatorioJornada, simularJornada } from "./rede.ts";
import type { Jornada, TermoGlossario } from "./rede.ts";

export const URL_DEMO = "https://www.exemplo.com.br/receitas/bolo-de-cenoura";
export const DATA_REFERENCIA = "2026-12-16";

export interface Demo {
  referencia: string;
  jornada: Jornada;
  comCache: Jornada;
  glossario: TermoGlossario[];
}

export function executarDemo(): Demo {
  return {
    referencia: DATA_REFERENCIA,
    jornada: simularJornada(URL_DEMO),
    comCache: simularJornada(URL_DEMO, { cacheDns: true }),
    glossario: glossario(),
  };
}

export function relatorioDemo(demo: Demo): string {
  const j = demo.jornada;
  const c = demo.comCache;
  const linhas: string[] = [];
  linhas.push(`ARA 105 · Como a Internet Funciona — demonstração (referência ${demo.referencia})`);
  linhas.push("Simulação local e determinística: nenhum site é visitado de verdade.");
  linhas.push("");
  linhas.push(relatorioJornada(j).trimEnd());
  linhas.push("");
  linhas.push(
    `Na segunda visita, com o número guardado na listinha (cache de DNS), ` +
      `a mesma jornada cai para ${c.totalMs} ms em ${c.etapas.length} etapas ` +
      `(economia de ${j.totalMs - c.totalMs} ms).`,
  );
  linhas.push("");
  linhas.push("Glossário sem jargão:");
  for (const t of demo.glossario) linhas.push(`  ${t.termo.padEnd(14)} ${t.semJargao}`);
  return linhas.join("\n") + "\n";
}
