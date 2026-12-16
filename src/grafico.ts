// grafico.ts — assets/grafico.svg gerado pelo próprio código:
// quanto tempo cada etapa da jornada da demo leva (barras), no
// mesmo índigo/neon azul da interface. Determinístico byte a byte.

import { executarDemo } from "./demo.ts";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const COR_FASE: Record<string, string> = {
  endereco: "#a5b4fc",
  dns: "#38bdf8",
  tcp: "#818cf8",
  tls: "#22d3ee",
  http: "#60a5fa",
  resposta: "#34d399",
};

export function gerarGrafico(): string {
  const { jornada } = executarDemo();
  const etapas = jornada.etapas;
  const largura = 920;
  const altura = 96 + etapas.length * 34 + 44;
  const max = Math.max(...etapas.map((e) => e.duracaoMs));
  const x0 = 330;
  const xMax = 820;
  const partes: string[] = [];
  partes.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="Tempo de cada etapa da jornada simulada">`,
  );
  partes.push(`<rect width="${largura}" height="${altura}" rx="18" fill="#10102b"/>`);
  partes.push(
    `<text x="36" y="44" font-family="Verdana, sans-serif" font-size="21" font-weight="bold" fill="#e0e7ff">ARA 105 · A jornada de uma requisição, etapa a etapa</text>`,
  );
  partes.push(
    `<text x="36" y="70" font-family="Verdana, sans-serif" font-size="13" fill="#93a4d8">${esc(jornada.url)} — ${jornada.totalMs} ms simulados no total (maquete local, sem rede)</text>`,
  );
  etapas.forEach((e, i) => {
    const y = 96 + i * 34;
    const w = Math.max(6, Math.round(((xMax - x0) * e.duracaoMs) / max));
    partes.push(
      `<text x="36" y="${y + 16}" font-family="Verdana, sans-serif" font-size="13" fill="#c7d2fe">${esc(e.titulo)}</text>`,
    );
    partes.push(
      `<rect x="${x0}" y="${y}" width="${w}" height="20" rx="10" fill="${COR_FASE[e.fase]}"/>`,
    );
    partes.push(
      `<text x="${x0 + w + 10}" y="${y + 15}" font-family="Verdana, sans-serif" font-size="13" fill="#e0f2fe">${e.duracaoMs} ms</text>`,
    );
  });
  partes.push(
    `<text x="36" y="${altura - 16}" font-family="Verdana, sans-serif" font-size="12" fill="#7c8cc4">DNS descobre o número · TCP abre a conversa · TLS tranca · HTTP pede · a resposta volta em pacotes</text>`,
  );
  partes.push("</svg>");
  return partes.join("\n") + "\n";
}
