// pagina.ts — interface do ARA 105: dashboard escuro índigo, vidro,
// neon azul. Herói: mapa de nós da rede (você → roteador → DNS →
// servidor). Pílulas das etapas da requisição; o botão simula a
// jornada passo a passo, acendendo nó e pílula de cada etapa.

import type { Demo } from "./demo.ts";

export function paginaHtml(demo: Demo): string {
  const dados = JSON.stringify(demo).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 105 · Como a Internet Funciona</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family: "Segoe UI", system-ui, sans-serif; color:#e0e7ff;
    background: radial-gradient(1100px 600px at 85% -10%, #2e2a72 0%, transparent 55%),
                radial-gradient(900px 520px at -10% 110%, #0c2a4d 0%, transparent 55%),
                linear-gradient(160deg, #0d0d24, #141433 60%, #10102b);
    min-height:100vh; padding:28px 20px 44px; }
  .wrap { max-width:1060px; margin:0 auto; }
  header { display:flex; flex-wrap:wrap; gap:14px; align-items:center; justify-content:space-between; }
  .marca { display:flex; gap:14px; align-items:center; }
  .marca .logo { width:52px; height:52px; border-radius:15px; display:grid; place-items:center;
    background:linear-gradient(140deg,#1e1b4b,#0c2a4d); border:1px solid #38bdf866;
    box-shadow:0 0 22px #38bdf844; font-size:24px; }
  h1 { margin:0; font-size:27px; letter-spacing:.2px; }
  h1 .num { color:#38bdf8; }
  .sub { margin:2px 0 0; color:#a5b4fc; font-size:14px; }
  .selo { padding:7px 14px; border-radius:999px; font-size:12.5px; color:#bae6fd;
    background:#38bdf81a; border:1px solid #38bdf855; backdrop-filter: blur(8px); }
  .vidro { background:linear-gradient(155deg, #ffffff14, #ffffff05);
    border:1px solid #818cf83d; border-radius:22px; backdrop-filter: blur(14px);
    box-shadow:0 18px 40px #00000055; }
  .heroi { margin-top:22px; padding:22px 22px 8px; }
  .heroi h2 { margin:0 0 4px; font-size:16px; color:#c7d2fe; font-weight:600; }
  .heroi p { margin:0; color:#93a4d8; font-size:13.5px; }
  svg.mapa { width:100%; height:auto; display:block; }
  .fio { stroke:#38bdf855; stroke-width:2.5; fill:none; stroke-dasharray:5 7; }
  .fio.aceso { stroke:#38bdf8; stroke-dasharray:none; filter:drop-shadow(0 0 6px #38bdf8); }
  .no circle { fill:#1a1a40; stroke:#6366f1; stroke-width:2.5; transition:all .35s; }
  .no text { fill:#c7d2fe; font-size:14px; font-weight:600; text-anchor:middle; }
  .no .mini { fill:#7c8cc4; font-size:11px; font-weight:400; }
  .no.ativo circle { fill:#0c2a4d; stroke:#38bdf8; stroke-width:3.5;
    filter:drop-shadow(0 0 12px #38bdf8); }
  .pacote { fill:#e0f2fe; filter:drop-shadow(0 0 8px #38bdf8); opacity:0; transition:opacity .3s; }
  .controles { margin-top:16px; padding:18px 22px; display:flex; flex-wrap:wrap; gap:12px; align-items:center; }
  .controles input[type=text] { flex:1 1 320px; padding:13px 18px; border-radius:999px;
    border:1px solid #6366f166; background:#0d0d2488; color:#e0e7ff; font-size:15px; outline:none; }
  .controles input[type=text]:focus { border-color:#38bdf8; box-shadow:0 0 0 3px #38bdf833; }
  .cache { display:flex; gap:8px; align-items:center; color:#a5b4fc; font-size:13.5px; cursor:pointer; }
  button.simular { padding:13px 26px; border:none; border-radius:999px; cursor:pointer;
    font-size:15px; font-weight:700; color:#04121f;
    background:linear-gradient(120deg,#38bdf8,#22d3ee); box-shadow:0 8px 24px #38bdf855; }
  button.simular:hover { filter:brightness(1.1); }
  button.simular:disabled { opacity:.55; cursor:wait; }
  .erro { color:#fda4af; font-size:14px; width:100%; margin:0; display:none; }
  .numeros { margin-top:16px; display:grid; grid-template-columns:repeat(4,1fr); gap:14px; }
  @media (max-width:760px){ .numeros{grid-template-columns:repeat(2,1fr);} }
  .numero { padding:16px 20px; }
  .numero b { display:block; font-size:34px; line-height:1.05;
    background:linear-gradient(120deg,#e0f2fe,#38bdf8); -webkit-background-clip:text;
    background-clip:text; color:transparent; }
  .numero span { color:#93a4d8; font-size:12.5px; }
  .pilulas { margin-top:18px; display:flex; flex-wrap:wrap; gap:9px; }
  .pilula { padding:9px 16px; border-radius:999px; cursor:pointer; font-size:13.5px;
    color:#a5b4fc; background:#ffffff0a; border:1px solid #6366f14d; transition:all .3s; }
  .pilula:hover { border-color:#38bdf8; color:#e0f2fe; }
  .pilula.feita { color:#7dd3fc; border-color:#38bdf866; }
  .pilula.ativa { color:#04121f; font-weight:700; border-color:transparent;
    background:linear-gradient(120deg,#38bdf8,#22d3ee); box-shadow:0 6px 20px #38bdf866; }
  .pilula .ms { opacity:.75; font-size:12px; }
  .detalhe { margin-top:16px; padding:22px; display:grid; grid-template-columns:1.4fr 1fr; gap:22px; }
  @media (max-width:760px){ .detalhe{grid-template-columns:1fr;} }
  .detalhe h3 { margin:0 0 8px; font-size:20px; }
  .detalhe .fase { color:#38bdf8; font-size:12px; letter-spacing:2px; text-transform:uppercase; }
  .detalhe p { color:#c7d2fe; line-height:1.55; margin:0 0 10px; }
  .detalhe .tec { color:#7c8cc4; font-size:13px; }
  pre.pedido { margin:0; padding:16px; border-radius:16px; overflow:auto; font-size:12.5px;
    background:#07071a; border:1px solid #38bdf833; color:#7dd3fc; line-height:1.6; }
  .glossario { margin-top:16px; padding:20px 22px; }
  .glossario h2 { margin:0 0 12px; font-size:16px; color:#c7d2fe; }
  .termos { display:grid; grid-template-columns:repeat(auto-fit,minmax(230px,1fr)); gap:10px 22px; }
  .termo { font-size:13.5px; color:#a5b4fc; line-height:1.45; }
  .termo b { color:#e0f2fe; }
  footer { margin-top:22px; color:#6366a8; font-size:12.5px; text-align:center; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="marca">
      <div class="logo" aria-hidden="true">🌐</div>
      <div>
        <h1><span class="num">ARA 105</span> · Como a Internet Funciona</h1>
        <p class="sub">DNS, HTTP e redes explicados sem jargão — a viagem de um clique, passo a passo.</p>
      </div>
    </div>
    <span class="selo">simulação local · 127.0.0.1:1050 · nenhum site é visitado</span>
  </header>

  <section class="vidro heroi" aria-label="Mapa de nós da rede">
    <h2>O mapa da viagem</h2>
    <p>Do seu aparelho até o servidor, passando pelo roteador e pela lista telefônica (DNS).</p>
    <svg class="mapa" viewBox="0 0 1000 240" role="img" aria-label="Você, roteador, DNS e servidor ligados em rede">
      <path class="fio" id="fio-1" d="M140 150 C 280 70, 360 70, 470 120"/>
      <path class="fio" id="fio-2" d="M470 120 C 580 170, 640 170, 730 105"/>
      <path class="fio" id="fio-3" d="M140 150 C 420 225, 700 225, 875 140"/>
      <g class="no" id="no-voce"><circle cx="140" cy="150" r="46"/><text x="140" y="146">você</text><text class="mini" x="140" y="166">seu aparelho</text></g>
      <g class="no" id="no-roteador"><circle cx="470" cy="120" r="42"/><text x="470" y="116">roteador</text><text class="mini" x="470" y="136">a porta de casa</text></g>
      <g class="no" id="no-dns"><circle cx="730" cy="105" r="42"/><text x="730" y="101">DNS</text><text class="mini" x="730" y="121">lista telefônica</text></g>
      <g class="no" id="no-servidor"><circle cx="875" cy="140" r="48"/><text x="875" y="136">servidor</text><text class="mini" x="875" y="156" id="mini-servidor">a página mora aqui</text></g>
      <circle class="pacote" id="pacote" r="8" cx="140" cy="150"/>
    </svg>
  </section>

  <section class="vidro controles">
    <input type="text" id="url" value="${demo.jornada.url}" aria-label="Endereço do site" spellcheck="false">
    <label class="cache"><input type="checkbox" id="cache"> já visitei (número guardado)</label>
    <button class="simular" id="simular">Simular a jornada ▸</button>
    <p class="erro" id="erro"></p>
  </section>

  <section class="numeros">
    <div class="vidro numero"><b id="n-total">–</b><span>milissegundos no total (simulado)</span></div>
    <div class="vidro numero"><b id="n-etapas">–</b><span>etapas da viagem</span></div>
    <div class="vidro numero"><b id="n-ip">–</b><span>número do servidor (IP de maquete)</span></div>
    <div class="vidro numero"><b id="n-bytes">–</b><span>bytes de página na resposta</span></div>
  </section>

  <nav class="pilulas" id="pilulas" aria-label="Etapas da requisição"></nav>

  <section class="vidro detalhe">
    <div>
      <span class="fase" id="d-fase"></span>
      <h3 id="d-titulo"></h3>
      <p id="d-explicacao"></p>
      <p class="tec" id="d-tec"></p>
    </div>
    <pre class="pedido" id="d-pedido" aria-label="O pedido HTTP que viajou"></pre>
  </section>

  <section class="vidro glossario">
    <h2>Glossário sem jargão</h2>
    <div class="termos" id="termos"></div>
  </section>

  <footer>ARA 105 · maquete fiel do caminho real: os tempos e o IP são derivados do nome, sempre iguais para o mesmo endereço. Nada sai desta máquina.</footer>
</div>
<script>
const DEMO = ${dados};
let jornada = DEMO.jornada, atual = -1, timer = null;
const $ = id => document.getElementById(id);
const POS = { voce:[140,150], roteador:[470,120], dns:[730,105], servidor:[875,140] };

function mostrarEtapa(i) {
  atual = i;
  const e = jornada.etapas[i];
  document.querySelectorAll(".pilula").forEach((p, k) => {
    p.classList.toggle("ativa", k === i);
    p.classList.toggle("feita", k < i);
  });
  document.querySelectorAll(".no").forEach(n => n.classList.remove("ativo"));
  $("no-" + e.no).classList.add("ativo");
  const [x, y] = POS[e.no];
  const pacote = $("pacote");
  pacote.setAttribute("cx", x); pacote.setAttribute("cy", y);
  pacote.style.opacity = 1;
  $("d-fase").textContent = "etapa " + (i + 1) + " de " + jornada.etapas.length + " · " + e.fase.toUpperCase() + " · " + e.duracaoMs + " ms";
  $("d-titulo").textContent = e.titulo;
  $("d-explicacao").textContent = e.explicacao;
  $("d-tec").textContent = "Tecnicamente: " + e.detalhe;
}

function desenhar(j) {
  jornada = j;
  $("n-total").textContent = j.totalMs + " ms";
  $("n-etapas").textContent = j.etapas.length;
  $("n-ip").textContent = j.ip;
  $("n-bytes").textContent = j.resposta.bytes.toLocaleString("pt-BR");
  $("mini-servidor").textContent = j.host;
  $("d-pedido").textContent = j.requisicao.replace(/\\r/g, "").trimEnd() +
    "\\n\\n← " + j.resposta.rotulo + " · " + j.resposta.bytes + " bytes";
  $("pilulas").innerHTML = "";
  j.etapas.forEach((e, i) => {
    const b = document.createElement("button");
    b.className = "pilula";
    b.innerHTML = "";
    b.textContent = (i + 1) + ". " + e.titulo + " ";
    const ms = document.createElement("span");
    ms.className = "ms"; ms.textContent = e.duracaoMs + " ms";
    b.appendChild(ms);
    b.onclick = () => { parar(); mostrarEtapa(i); };
    $("pilulas").appendChild(b);
  });
  mostrarEtapa(0);
}

function parar() {
  if (timer) { clearInterval(timer); timer = null; }
  $("simular").disabled = false;
  $("simular").textContent = "Simular a jornada ▸";
}

$("simular").onclick = async () => {
  parar();
  $("erro").style.display = "none";
  $("simular").disabled = true;
  $("simular").textContent = "viajando…";
  try {
    const r = await fetch("/api/jornada", { method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: $("url").value, cacheDns: $("cache").checked }) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.erro || "algo deu errado");
    desenhar(d.jornada);
    let i = 0;
    mostrarEtapa(0);
    timer = setInterval(() => {
      i++;
      if (i >= jornada.etapas.length) { parar(); return; }
      mostrarEtapa(i);
    }, 850);
  } catch (err) {
    parar();
    $("erro").textContent = "⚠️ " + err.message;
    $("erro").style.display = "block";
  }
};

$("termos").innerHTML = DEMO.glossario.map(t =>
  '<div class="termo"><b>' + t.termo + '</b> — ' + t.semJargao + '</div>').join("");
desenhar(DEMO.jornada);
</script>
</body>
</html>
`;
}
