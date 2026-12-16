// rede.ts — núcleo do ARA 105 Como a Internet Funciona.
//
// Simulação LOCAL e determinística da jornada de uma requisição:
// ler o endereço, descobrir o número do servidor (DNS), abrir a
// conversa (TCP), trancar a conversa (TLS, quando https), pedir a
// página (HTTP), receber a resposta e desenhar. Nenhuma consulta de
// verdade sai da máquina: o IP e os tempos são derivados de um hash
// do nome, sempre iguais para o mesmo endereço — é uma maquete
// fiel do caminho, não uma medição da rede real.

export class ErroRede extends Error {}

export type Fase = "endereco" | "dns" | "tcp" | "tls" | "http" | "resposta";
export type No = "voce" | "roteador" | "dns" | "servidor";

export interface Etapa {
  id: string;
  fase: Fase;
  no: No;
  titulo: string;
  explicacao: string; // sem jargão, para quem está começando
  detalhe: string; // o nome técnico da coisa, para reconhecer depois
  duracaoMs: number;
}

export interface Endereco {
  url: string;
  protocolo: "http" | "https";
  host: string;
  porta: number;
  caminho: string;
}

export interface Jornada {
  url: string;
  protocolo: "http" | "https";
  host: string;
  porta: number;
  caminho: string;
  ip: string; // simulado, derivado do nome
  cacheDns: boolean;
  etapas: Etapa[];
  totalMs: number;
  requisicao: string;
  resposta: { status: number; rotulo: string; bytes: number };
  resumo: string;
}

export interface OpcoesJornada {
  cacheDns?: boolean;
}

/** Hash FNV-1a de 32 bits: mesma entrada, mesmo número, sempre. */
export function hashTexto(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Tempo plausível e determinístico dentro de uma faixa. */
function tempo(semente: string, minimo: number, maximo: number): number {
  return minimo + (hashTexto(semente) % (maximo - minimo + 1));
}

const ROTULO_HOST = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

/**
 * Lê um endereço do jeito que uma pessoa digita: aceita com ou sem
 * "https://" na frente e devolve as peças separadas.
 */
export function analisarEndereco(entrada: unknown): Endereco {
  if (typeof entrada !== "string" || entrada.trim() === "") {
    throw new ErroRede("informe um endereço, por exemplo www.exemplo.com.br");
  }
  let texto = entrada.trim();
  if (/\s/.test(texto)) {
    throw new ErroRede(`endereço com espaço não existe: "${texto}"`);
  }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(texto)) texto = "https://" + texto;
  let u: URL;
  try {
    u = new URL(texto);
  } catch {
    throw new ErroRede(`não consegui ler este endereço: "${entrada}"`);
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new ErroRede(
      `o navegador só visita http e https aqui; "${u.protocol.replace(":", "")}" é outra conversa`,
    );
  }
  const protocolo = u.protocol === "https:" ? "https" : "http";
  const host = u.hostname.toLowerCase();
  const rotulos = host.split(".");
  const hostOk =
    host === "localhost" ||
    (rotulos.length >= 2 &&
      rotulos.every((r) => ROTULO_HOST.test(r)) &&
      /^[a-z]{2,}$/.test(rotulos[rotulos.length - 1]));
  if (!hostOk) {
    throw new ErroRede(
      `"${host}" não parece um nome de site (esperava algo como www.exemplo.com.br)`,
    );
  }
  const porta = u.port ? Number(u.port) : protocolo === "https" ? 443 : 80;
  const caminho = (u.pathname || "/") + u.search;
  return { url: `${protocolo}://${host}${u.port ? ":" + porta : ""}${caminho}`, protocolo, host, porta, caminho };
}

/**
 * IP de maquete: derivado do nome, sempre o mesmo. Na rede de
 * verdade quem responde isso é o DNS — aqui ninguém é consultado.
 */
export function ipSimulado(host: string): string {
  if (host === "localhost") return "127.0.0.1";
  const h = hashTexto("ip:" + host);
  const a = 45 + (h % 160);
  const b = (h >>> 8) % 256;
  const c = (h >>> 16) % 256;
  const d = 2 + ((h >>> 24) % 250);
  return `${a}.${b}.${c}.${d}`;
}

/** O "final" do nome (.br, .com…) e o nome registrável (exemplo.com.br). */
export function partesDoNome(host: string): { tld: string; dominio: string } {
  const rotulos = host.split(".");
  const tld = rotulos[rotulos.length - 1];
  // Em nomes como exemplo.com.br, o domínio registrável tem 3 peças.
  const segundoNivel = new Set(["com", "net", "org", "gov", "edu", "mil", "art", "blog"]);
  const pecas =
    tld.length === 2 && rotulos.length >= 3 && segundoNivel.has(rotulos[rotulos.length - 2])
      ? 3
      : 2;
  const dominio = rotulos.slice(-pecas).join(".");
  return { tld, dominio: host === "localhost" ? "localhost" : dominio };
}

export function simularJornada(entrada: unknown, opcoes: OpcoesJornada = {}): Jornada {
  const end = analisarEndereco(entrada);
  const cacheDns = opcoes.cacheDns === true;
  const ip = ipSimulado(end.host);
  const { tld, dominio } = partesDoNome(end.host);
  const etapas: Etapa[] = [];
  const add = (e: Etapa) => etapas.push(e);

  add({
    id: "endereco",
    fase: "endereco",
    no: "voce",
    titulo: "Você digita o endereço",
    explicacao:
      `O navegador separa o endereço em peças: a conversa é ${end.protocolo}, ` +
      `o nome do site é ${end.host} e a página pedida é ${end.caminho}.`,
    detalhe: `URL decomposta: esquema=${end.protocolo}, host=${end.host}, porta=${end.porta}, caminho=${end.caminho}`,
    duracaoMs: 2,
  });

  if (cacheDns) {
    add({
      id: "dns-cache",
      fase: "dns",
      no: "voce",
      titulo: "O número já estava anotado",
      explicacao:
        `Você já visitou ${end.host} há pouco, então o navegador guardou o número ` +
        `do servidor (${ip}) numa listinha e pula a pergunta.`,
      detalhe: "cache de DNS local: resposta reaproveitada dentro do TTL",
      duracaoMs: 1,
    });
  } else {
    add({
      id: "dns-recursivo",
      fase: "dns",
      no: "roteador",
      titulo: "Perguntar o número do site",
      explicacao:
        "Computadores não discam nomes, discam números. Seu aparelho pergunta ao " +
        `"telefonista" da rede: qual é o número de ${end.host}?`,
      detalhe: "consulta ao resolvedor recursivo (geralmente o do provedor ou do roteador)",
      duracaoMs: tempo("dns1:" + end.host, 6, 14),
    });
    add({
      id: "dns-raiz",
      fase: "dns",
      no: "dns",
      titulo: "O telefonista pergunta à raiz",
      explicacao:
        `O telefonista não sabe de cabeça, então pergunta a quem organiza tudo: ` +
        `"quem cuida dos nomes terminados em .${tld}?"`,
      detalhe: "servidor raiz do DNS aponta para os servidores do TLD",
      duracaoMs: tempo("dns2:" + end.host, 8, 18),
    });
    add({
      id: "dns-tld",
      fase: "dns",
      no: "dns",
      titulo: `Quem cuida dos .${tld} responde`,
      explicacao:
        `A turma dos .${tld} não guarda o número final, mas sabe quem guarda: ` +
        `o responsável oficial por ${dominio}.`,
      detalhe: `servidor do TLD .${tld} devolve os servidores autoritativos de ${dominio}`,
      duracaoMs: tempo("dns3:" + end.host, 8, 20),
    });
    add({
      id: "dns-autoritativo",
      fase: "dns",
      no: "dns",
      titulo: "A resposta final: o número",
      explicacao:
        `O responsável por ${dominio} responde: "${end.host} mora no número ${ip}". ` +
        "Agora sim dá para discar. (Número de maquete: nesta simulação ninguém foi consultado de verdade.)",
      detalhe: `registro A de ${end.host} → ${ip} (simulado, derivado do nome)`,
      duracaoMs: tempo("dns4:" + end.host, 6, 16),
    });
  }

  const seqCliente = 1000 + (hashTexto("seq:" + end.host) % 9000);
  const seqServidor = 1000 + (hashTexto("seqs:" + end.host) % 9000);
  add({
    id: "tcp-syn",
    fase: "tcp",
    no: "roteador",
    titulo: "Bater na porta do servidor",
    explicacao:
      `Seu aparelho manda um "oi, posso conversar?" para ${ip} na porta ${end.porta} — ` +
      "a portinha certa do prédio para páginas web.",
    detalhe: `TCP SYN, seq=${seqCliente}, destino ${ip}:${end.porta}`,
    duracaoMs: tempo("tcp1:" + end.host, 12, 30),
  });
  add({
    id: "tcp-synack",
    fase: "tcp",
    no: "servidor",
    titulo: "O servidor responde \"pode\"",
    explicacao:
      "O servidor confirma que ouviu e já manda o \"oi\" dele de volta, " +
      "para os dois saberem que a linha funciona nos dois sentidos.",
    detalhe: `TCP SYN-ACK, seq=${seqServidor}, ack=${seqCliente + 1}`,
    duracaoMs: tempo("tcp2:" + end.host, 12, 30),
  });
  add({
    id: "tcp-ack",
    fase: "tcp",
    no: "voce",
    titulo: "Você confirma e a linha abre",
    explicacao:
      "Um último \"combinado\" e a conversa está aberta: tudo o que for dito " +
      "chega na ordem e sem pedaços faltando — se algo se perder, é reenviado.",
    detalhe: `TCP ACK, ack=${seqServidor + 1} — aperto de mão de três vias concluído`,
    duracaoMs: tempo("tcp3:" + end.host, 10, 24),
  });

  if (end.protocolo === "https") {
    add({
      id: "tls-ola",
      fase: "tls",
      no: "voce",
      titulo: "Combinar a língua secreta",
      explicacao:
        "Antes de pedir qualquer coisa, vocês combinam um código secreto para " +
        "a conversa: quem escutar no caminho só ouve ruído.",
      detalhe: "TLS: ClientHello/ServerHello, chaves de sessão negociadas",
      duracaoMs: tempo("tls1:" + end.host, 14, 34),
    });
    add({
      id: "tls-certificado",
      fase: "tls",
      no: "servidor",
      titulo: "Conferir o documento do site",
      explicacao:
        `O servidor mostra um documento provando "eu sou mesmo ${end.host}". ` +
        "O navegador confere a assinatura e a validade — é o cadeado da barra de endereço.",
      detalhe: "certificado X.509 validado contra autoridades confiáveis",
      duracaoMs: tempo("tls2:" + end.host, 10, 26),
    });
  }

  const requisicao =
    `GET ${end.caminho} HTTP/1.1\r\nHost: ${end.host}\r\n` +
    `Accept: text/html\r\nAccept-Language: pt-BR\r\nConnection: keep-alive\r\n\r\n`;
  add({
    id: "http-pedido",
    fase: "http",
    no: "voce",
    titulo: "Pedir a página, por escrito",
    explicacao:
      `Agora o pedido vai em texto simples e educado: "me manda ${end.caminho}, ` +
      `por favor, em português se tiver".`,
    detalhe: `requisição HTTP: GET ${end.caminho} (cabeçalhos Host, Accept, Accept-Language)`,
    duracaoMs: tempo("http1:" + end.url, 4, 10),
  });
  add({
    id: "http-servidor",
    fase: "http",
    no: "servidor",
    titulo: "O servidor monta a resposta",
    explicacao:
      "Do outro lado, um programa recebe o pedido, busca ou monta a página " +
      "e prepara o pacote de volta.",
    detalhe: "tempo de processamento no servidor (TTFB na rede real)",
    duracaoMs: tempo("http2:" + end.url, 18, 60),
  });

  const bytes = 4200 + (hashTexto("bytes:" + end.url) % 38000);
  add({
    id: "resposta",
    fase: "resposta",
    no: "roteador",
    titulo: "A página volta em pacotinhos",
    explicacao:
      `A resposta chega fatiada em pacotes numerados (${bytes.toLocaleString("pt-BR")} bytes no total) ` +
      "e seu aparelho remonta tudo na ordem, pedindo de novo o que faltar.",
    detalhe: `HTTP 200 OK, ${bytes} bytes de HTML (simulado)`,
    duracaoMs: tempo("resp:" + end.url, 16, 48),
  });
  add({
    id: "desenho",
    fase: "resposta",
    no: "voce",
    titulo: "O navegador desenha a página",
    explicacao:
      "Com o texto da página em mãos, o navegador lê as instruções e desenha " +
      "títulos, imagens e botões na sua tela. Fim da viagem — em milissegundos.",
    detalhe: "renderização: HTML → DOM → pintura na tela",
    duracaoMs: tempo("draw:" + end.url, 8, 22),
  });

  const totalMs = etapas.reduce((s, e) => s + e.duracaoMs, 0);
  return {
    url: end.url,
    protocolo: end.protocolo,
    host: end.host,
    porta: end.porta,
    caminho: end.caminho,
    ip,
    cacheDns,
    etapas,
    totalMs,
    requisicao,
    resposta: { status: 200, rotulo: "200 OK — deu certo", bytes },
    resumo:
      `${end.host} (${ip}) respondeu em ${totalMs} ms simulados, ` +
      `${etapas.length} etapas${cacheDns ? ", com o número vindo da listinha (cache)" : ""}.`,
  };
}

export interface TermoGlossario {
  termo: string;
  semJargao: string;
}

export function glossario(): TermoGlossario[] {
  return [
    { termo: "DNS", semJargao: "a lista telefônica da internet: traduz o nome do site para o número dele" },
    { termo: "IP", semJargao: "o número do endereço de um aparelho na rede, como 93.184.216.34" },
    { termo: "TCP", semJargao: "a conversa combinada: garante que tudo chega, na ordem, sem pedaço faltando" },
    { termo: "HTTP", semJargao: "o idioma dos pedidos de página: \"me manda isto\" / \"aqui está\"" },
    { termo: "HTTPS / TLS", semJargao: "o mesmo idioma, mas trancado: só você e o site entendem a conversa" },
    { termo: "Servidor", semJargao: "um computador que fica ligado esperando pedidos e respondendo páginas" },
    { termo: "Cache", semJargao: "a listinha de respostas guardadas para não perguntar tudo de novo" },
    { termo: "Porta", semJargao: "a portinha numerada do prédio: 443 para páginas seguras, 80 para as comuns" },
  ];
}

/** Valida o corpo de POST /api/jornada e do arquivo de exemplo. */
export function validarPedido(corpo: unknown): { url: string; cacheDns: boolean } {
  if (typeof corpo !== "object" || corpo === null) {
    throw new ErroRede('corpo precisa ser um objeto JSON, ex.: {"url":"www.exemplo.com.br"}');
  }
  const c = corpo as Record<string, unknown>;
  if (typeof c.url !== "string" || c.url.trim() === "") {
    throw new ErroRede('informe "url", por exemplo {"url":"https://www.exemplo.com.br/"}');
  }
  if (c.cacheDns !== undefined && typeof c.cacheDns !== "boolean") {
    throw new ErroRede('"cacheDns" precisa ser true ou false');
  }
  analisarEndereco(c.url); // valida já, com mensagem amigável
  return { url: c.url, cacheDns: c.cacheDns === true };
}

export function relatorioJornada(j: Jornada): string {
  const linhas: string[] = [];
  linhas.push(`Jornada simulada até ${j.url}`);
  linhas.push(`(maquete local: nenhum site foi visitado; IP ${j.ip} é derivado do nome)`);
  linhas.push("");
  j.etapas.forEach((e, i) => {
    linhas.push(`${String(i + 1).padStart(2, " ")}. [${e.fase.toUpperCase()}] ${e.titulo} — ${e.duracaoMs} ms`);
    linhas.push(`    ${e.explicacao}`);
    linhas.push(`    (tecnicamente: ${e.detalhe})`);
  });
  linhas.push("");
  linhas.push("O pedido que viajou:");
  for (const l of j.requisicao.replace(/\r/g, "").trimEnd().split("\n")) {
    linhas.push(`  ${l}`);
  }
  linhas.push("");
  linhas.push(`Resposta: ${j.resposta.rotulo}, ${j.resposta.bytes} bytes de página.`);
  linhas.push(`Total: ${j.totalMs} ms em ${j.etapas.length} etapas.`);
  return linhas.join("\n") + "\n";
}
