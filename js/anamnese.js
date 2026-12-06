/*
 * Michelle Farias · Gestão (protótipo B)
 * Ficha de anamnese: arquivo único e separado do app (não mexe no app.js).
 * Ele mesmo coloca o visual da ficha e o botão da prancheta no cabeçalho.
 * As fichas ficam no localStorage deste aparelho, na chave "mf-b-anamnese".
 */
(() => {
  const CHAVE = "mf-b-anamnese";

  // ---------- visual da ficha (usa as cores e as letras do app) ----------
  const estilo = document.createElement("style");
  estilo.textContent = `
    /* ---------- ficha de anamnese (veja js/anamnese.js) ---------- */
    .an {
      width: 100%;
      max-width: 100%;
      height: 100%;
      max-height: 100%;
      margin: 0;
      padding: 20px max(16px, 4vw) 32px;
      border: 0;
      background: var(--bg);
      color: var(--ink);
      overflow-y: auto;
    }
    .an::backdrop {
      background: rgba(34, 23, 17, 0.55);
    }
    @media (min-width: 760px) {
      .an {
        width: min(720px, calc(100% - 48px));
        height: auto;
        max-height: calc(100% - 48px);
        margin: 24px auto;
        padding: 28px 32px 36px;
        border-radius: 24px;
      }
    }
    .an-topo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
    }
    .an h2 {
      margin: 0;
      font: 500 28px/1.15 var(--serif);
    }
    .an h3 {
      margin: 22px 0 8px;
      font: 500 20px var(--serif);
    }
    .an-acoes {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin: 8px 0 16px;
    }
    .an-busca {
      margin-bottom: 12px;
    }
    .an-lista {
      margin: 0;
      padding: 0;
      list-style: none;
      border-top: 1px solid var(--line);
    }
    .an-item {
      display: grid;
      gap: 4px;
      width: 100%;
      padding: 14px 4px;
      border: 0;
      border-bottom: 1px solid var(--line);
      background: none;
      color: var(--ink);
      font: 400 16px var(--sans);
      text-align: left;
      cursor: pointer;
    }
    .an-item span {
      color: var(--mute);
      font-size: 14px;
    }
    .an-item em {
      color: var(--bad);
      font-style: normal;
    }
    .an-vazio {
      padding: 20px 4px;
      color: var(--mute);
    }
    .an fieldset {
      display: grid;
      gap: 14px;
      margin: 0;
      padding: 16px;
      border: 1px solid var(--line);
      border-radius: 18px;
    }
    .an legend {
      padding: 0 6px;
      font: 500 18px var(--serif);
      color: var(--ink);
    }
    .an-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    @media (max-width: 520px) {
      .an-2 {
        grid-template-columns: 1fr;
      }
    }
    .an-perg {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 18px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--line);
    }
    .an-perg p {
      flex: 1 1 100%;
      margin: 0;
      font-size: 15px;
    }
    .an .an-op {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 32px;
      font-size: 15px;
      color: var(--ink);
      cursor: pointer;
    }
    .an .an-qual {
      flex: 1 1 100%;
    }
    .an-ass {
      display: block;
      width: 100%;
      height: 160px;
      border: 1px dashed var(--mute);
      border-radius: 14px;
      background: #fff;
      touch-action: none;
    }
    .an-erro {
      margin: 0;
      color: var(--bad);
      font-size: 14px;
    }
    .an-erro:empty {
      display: none;
    }
    .an-estudio {
      margin: -8px 0 14px;
      color: var(--mute);
      font-size: 14px;
    }
    .an-dados {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: 6px 16px;
      margin: 0;
    }
    .an-dados dt {
      color: var(--mute);
      font-size: 14px;
    }
    .an-dados dd {
      margin: 0;
    }
    .an-resps {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .an-resps li {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      padding: 8px 0;
      border-bottom: 1px solid var(--line);
      font-size: 15px;
    }
    .an-resps b {
      flex: none;
      max-width: 45%;
      font-weight: 500;
      text-align: right;
    }
    .an-resps .an-sim b {
      color: var(--bad);
    }
    .an-ass-img {
      display: block;
      width: 100%;
      max-width: 420px;
      height: auto;
      margin-top: 10px;
      border-radius: 10px;
      background: #fff;
    }
    .an-quando {
      color: var(--mute);
      font-size: 13px;
    }
    /* na impressão, sai só a ficha */
    @media print {
      body > :not(dialog.an) {
        display: none !important;
      }
      dialog.an {
        position: static;
        width: auto;
        height: auto;
        max-height: none;
        margin: 0;
        padding: 0;
        overflow: visible;
        background: #fff;
        color: #000;
      }
      .an .an-acoes,
      .an .an-topo .ico {
        display: none !important;
      }
    }
  `;
  document.head.append(estilo);

  // ---------- botão da prancheta, ao lado de Ajustes ----------
  const acoesTopo = document.querySelector(".top .acts");
  if (acoesTopo) {
    acoesTopo.insertAdjacentHTML(
      "beforeend",
      `<button type="button" class="ico" id="abrirAnamnese" aria-label="Fichas de anamnese" title="Fichas de anamnese">
        <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4.5" width="14" height="16" rx="2.5" /><path d="M9 3.5h6v2.5H9zM8.5 11h7M8.5 14.5h7M8.5 18h4" /></svg>
      </button>`,
    );
  }

  // [código, pergunta, pede "Qual?" quando a resposta é Sim]
  // Todas as perguntas são feitas para que "Sim" seja o caso que pede atenção.
  const PERGUNTAS = [
    ["alergia", "Tem alergia a metal (como níquel), látex, remédio ou antisséptico?", true],
    ["remedio", "Usa algum remédio todos os dias?", true],
    ["sangue", "Usa anticoagulante ou tem problema de coagulação?", true],
    ["diabetes", "Tem diabetes?", false],
    ["coracao", "Tem problema no coração ou pressão alta?", false],
    ["epilepsia", "Tem epilepsia ou já teve convulsão?", false],
    ["infeccao", "Tem hepatite, HIV ou outra doença transmitida pelo sangue?", false],
    ["gravidez", "Está grávida ou amamentando?", false],
    ["queloide", "Já teve queloide ou problema de cicatrização?", false],
    ["pele", "Tem alguma doença de pele no local do piercing?", true],
    ["desmaio", "Costuma passar mal ou desmaiar com agulha?", false],
    ["alcool", "Bebeu álcool ou usou drogas nas últimas 24 horas?", false],
    ["jejum", "Está sem comer há mais de 4 horas?", false],
  ];

  // ---------- funções de apoio ----------
  const esc = (t) =>
    String(t ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const hoje = () => new Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD, no horário local
  const dataBR = (iso) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");
  function idade(nasc) {
    if (!nasc) return null;
    const n = new Date(nasc + "T12:00"),
      h = new Date();
    let anos = h.getFullYear() - n.getFullYear();
    if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) anos--;
    return anos;
  }
  const xIcone = '<svg class="i" aria-hidden="true"><use href="#i-x" /></svg>';

  // ---------- banco de dados: uma lista de fichas no localStorage ----------
  function lerFichas() {
    try {
      return JSON.parse(localStorage.getItem(CHAVE) || "[]");
    } catch (e) {
      return [];
    }
  }
  function gravarFichas(lista) {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(lista));
      return true;
    } catch (e) {
      alert("Não deu para salvar: o espaço deste navegador acabou ou está bloqueado.");
      return false;
    }
  }
  // Só lê os nomes das clientes do app, para sugerir no campo Nome. Nunca grava lá.
  function clientesDoApp() {
    try {
      const dados = JSON.parse(localStorage.getItem("michelle-farias-plano-b") || "{}");
      return Object.values(dados.clientes || {})
        .map((c) => c.nome)
        .filter(Boolean)
        .sort();
    } catch (e) {
      return [];
    }
  }

  // ---------- a janela das fichas ----------
  const dlg = document.createElement("dialog");
  dlg.className = "an";
  dlg.setAttribute("aria-label", "Fichas de anamnese");
  document.body.append(dlg);
  let pad = null; // espaço da assinatura

  const alertas = (f) => PERGUNTAS.filter(([k]) => (f.saude[k] || {}).resposta === "sim").length;
  const item = (f) => {
    const n = alertas(f);
    return `<li data-nome="${esc(f.cliente.nome.toLowerCase())}"><button type="button" class="an-item" data-an="ver" data-id="${esc(f.id)}"><b>${esc(f.cliente.nome)}</b><span>${esc(f.procedimento.local)} · ${dataBR(f.procedimento.data)}${n ? ` · <em>${n} ${n === 1 ? "resposta Sim" : "respostas Sim"}</em>` : ""}</span></button></li>`;
  };

  function mostrarLista() {
    const fichas = lerFichas();
    pad = null;
    dlg.innerHTML = `
      <header class="an-topo"><h2>Fichas de anamnese</h2><button type="button" class="ico" data-an="fechar" aria-label="Fechar">${xIcone}</button></header>
      <div class="an-acoes">
        <button type="button" class="btn pri" data-an="nova">Nova ficha</button>
        <button type="button" class="btn" data-an="baixar"${fichas.length ? "" : " disabled"}>Baixar cópia</button>
      </div>
      <input type="search" class="an-busca" placeholder="Buscar pelo nome" aria-label="Buscar ficha pelo nome">
      <ul class="an-lista">${fichas.length ? fichas.map(item).join("") : '<li class="an-vazio">Nenhuma ficha ainda.</li>'}</ul>`;
    dlg.querySelector(".an-busca").addEventListener("input", (e) => {
      const q = e.target.value.trim().toLowerCase();
      dlg.querySelectorAll(".an-lista [data-nome]").forEach((li) => {
        li.hidden = !li.dataset.nome.includes(q);
      });
    });
  }

  function mostrarNova() {
    dlg.innerHTML = `
      <form class="an-form fm" novalidate>
        <header class="an-topo"><h2>Nova ficha</h2><button type="button" class="ico" data-an="lista" aria-label="Voltar para a lista">${xIcone}</button></header>
        <fieldset><legend>Cliente</legend>
          <label>Nome completo<input name="nome" list="an-clientes" autocomplete="off"></label>
          <datalist id="an-clientes">${clientesDoApp()
            .map((n) => `<option value="${esc(n)}">`)
            .join("")}</datalist>
          <div class="an-2">
            <label>Data de nascimento<input name="nascimento" type="date"></label>
            <label>Telefone<input name="telefone" type="tel" inputmode="tel"></label>
          </div>
          <label>Responsável (obrigatório para menores de 18 anos)<input name="responsavel"></label>
        </fieldset>
        <fieldset><legend>Procedimento</legend>
          <div class="an-2">
            <label>Local do piercing<input name="local" placeholder="Ex.: Helix"></label>
            <label>Joia (material)<input name="joia" placeholder="Ex.: Titânio"></label>
          </div>
          <label>Data<input name="data" type="date" value="${hoje()}"></label>
        </fieldset>
        <fieldset><legend>Saúde</legend>
          ${PERGUNTAS.map(
            ([k, p, qual]) => `
          <div class="an-perg" role="radiogroup" aria-labelledby="an-p-${k}">
            <p id="an-p-${k}">${esc(p)}</p>
            <label class="an-op"><input type="radio" name="${k}" value="sim">Sim</label>
            <label class="an-op"><input type="radio" name="${k}" value="nao">Não</label>
            ${qual ? `<label class="an-qual" hidden>Qual?<input name="${k}-qual"></label>` : ""}
          </div>`,
          ).join("")}
          <label>Observações<textarea name="obs" rows="3"></textarea></label>
        </fieldset>
        <fieldset><legend>Consentimento e assinatura</legend>
          <label class="ck"><input type="checkbox" name="consentimento">Declaro que as informações acima são verdadeiras e autorizo o estúdio a guardar estes dados de saúde para o meu atendimento.</label>
          <canvas class="an-ass" aria-label="Espaço para assinar com o dedo ou o mouse"></canvas>
          <button type="button" class="btn sm" data-an="limpar">Limpar assinatura</button>
        </fieldset>
        <p class="an-erro" role="alert"></p>
        <div class="an-acoes">
          <button type="submit" class="btn pri">Salvar ficha</button>
          <button type="button" class="btn" data-an="lista">Cancelar</button>
        </div>
      </form>`;
    const form = dlg.querySelector("form");
    const campo = (n) => form.elements.namedItem(n);
    pad = assinatura(dlg.querySelector(".an-ass"));

    // "Qual?" só aparece quando a resposta é Sim
    form.addEventListener("change", (e) => {
      const q = e.target.closest(".an-perg");
      const qual = q && q.querySelector(".an-qual");
      if (qual && e.target.type === "radio") qual.hidden = e.target.value !== "sim";
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = new FormData(form);
      const txt = (n) => String(d.get(n) || "").trim();
      const erro = form.querySelector(".an-erro");
      const falta = (msg, el) => {
        erro.textContent = msg;
        if (el && el.focus) el.focus();
      };
      if (!txt("nome")) return falta("Escreva o nome da cliente.", campo("nome"));
      if (!txt("nascimento")) return falta("Coloque a data de nascimento.", campo("nascimento"));
      const anos = idade(txt("nascimento"));
      if (anos !== null && anos < 18 && !txt("responsavel")) {
        return falta(
          "A cliente é menor de 18 anos: escreva o nome do responsável.",
          campo("responsavel"),
        );
      }
      if (!txt("local")) return falta("Escreva o local do piercing.", campo("local"));
      const semResposta = PERGUNTAS.find(([k]) => !d.get(k));
      if (semResposta)
        return falta(
          "Responda: " + semResposta[1],
          form.querySelector(`[name="${semResposta[0]}"]`),
        );
      if (!d.get("consentimento"))
        return falta("Marque o consentimento para salvar a ficha.", campo("consentimento"));
      if (pad.vazio()) return falta("Falta a assinatura da cliente ou do responsável.");

      const saude = {};
      PERGUNTAS.forEach(([k, , qual]) => {
        saude[k] = { resposta: d.get(k) };
        if (qual && d.get(k) === "sim") saude[k].qual = txt(k + "-qual");
      });
      const ficha = {
        id: "an-" + Date.now(),
        criada: new Date().toISOString(),
        cliente: {
          nome: txt("nome"),
          nascimento: txt("nascimento"),
          telefone: txt("telefone"),
          responsavel: txt("responsavel"),
        },
        procedimento: { local: txt("local"), joia: txt("joia"), data: txt("data") || hoje() },
        saude,
        obs: txt("obs"),
        consentimento: true,
        assinatura: pad.imagem(),
      };
      const lista = lerFichas();
      lista.unshift(ficha);
      if (gravarFichas(lista)) mostrarFicha(ficha.id);
    });
  }

  function mostrarFicha(id) {
    const f = lerFichas().find((x) => x.id === id);
    if (!f) return mostrarLista();
    const anos = idade(f.cliente.nascimento);
    const img = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(f.assinatura) ? f.assinatura : "";
    pad = null;
    dlg.innerHTML = `
      <article class="an-ficha">
        <header class="an-topo"><h2>Ficha de anamnese</h2><button type="button" class="ico" data-an="lista" aria-label="Voltar para a lista">${xIcone}</button></header>
        <p class="an-estudio">Michelle Farias · Piercing</p>
        <dl class="an-dados">
          <dt>Cliente</dt><dd>${esc(f.cliente.nome)}${anos !== null ? ` (${anos} anos)` : ""}</dd>
          <dt>Nascimento</dt><dd>${dataBR(f.cliente.nascimento)}</dd>
          ${f.cliente.telefone ? `<dt>Telefone</dt><dd>${esc(f.cliente.telefone)}</dd>` : ""}
          ${f.cliente.responsavel ? `<dt>Responsável</dt><dd>${esc(f.cliente.responsavel)}</dd>` : ""}
          <dt>Procedimento</dt><dd>${esc(f.procedimento.local)}${f.procedimento.joia ? " · " + esc(f.procedimento.joia) : ""}</dd>
          <dt>Data</dt><dd>${dataBR(f.procedimento.data)}</dd>
        </dl>
        <h3>Saúde</h3>
        <ul class="an-resps">${PERGUNTAS.map(([k, p]) => {
          const r = f.saude[k] || {};
          const sim = r.resposta === "sim";
          return `<li class="${sim ? "an-sim" : ""}"><span>${esc(p)}</span><b>${sim ? "Sim" : "Não"}${r.qual ? ": " + esc(r.qual) : ""}</b></li>`;
        }).join("")}</ul>
        ${f.obs ? `<h3>Observações</h3><p>${esc(f.obs)}</p>` : ""}
        <h3>Consentimento</h3>
        <p>A cliente declarou que as informações são verdadeiras e autorizou o estúdio a guardar estes dados de saúde para o atendimento.</p>
        ${img ? `<img class="an-ass-img" src="${img}" alt="Assinatura de ${esc(f.cliente.nome)}">` : ""}
        <p class="an-quando">Ficha preenchida em ${esc(new Date(f.criada).toLocaleString("pt-BR"))}</p>
        <div class="an-acoes">
          <button type="button" class="btn pri" data-an="imprimir">Imprimir</button>
          <button type="button" class="btn danger" data-an="apagar" data-id="${esc(f.id)}">Apagar ficha</button>
        </div>
      </article>`;
  }

  // ---------- assinatura com o dedo ou o mouse ----------
  function assinatura(canvas) {
    const ctx = canvas.getContext("2d");
    let desenhando = false,
      vazio = true;
    function preparar() {
      const r = canvas.getBoundingClientRect(),
        d = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * d);
      canvas.height = Math.round(r.height * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#60412F";
      vazio = true;
    }
    const ponto = (e) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    canvas.addEventListener("pointerdown", (e) => {
      desenhando = true;
      canvas.setPointerCapture(e.pointerId);
      const [x, y] = ponto(e);
      ctx.beginPath();
      ctx.moveTo(x, y);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!desenhando) return;
      const [x, y] = ponto(e);
      ctx.lineTo(x, y);
      ctx.stroke();
      vazio = false;
    });
    canvas.addEventListener("pointerup", () => (desenhando = false));
    canvas.addEventListener("pointercancel", () => (desenhando = false));
    preparar();
    return { limpar: preparar, vazio: () => vazio, imagem: () => canvas.toDataURL("image/png") };
  }

  // ---------- cópia de segurança das fichas ----------
  function baixar() {
    const blob = new Blob([JSON.stringify(lerFichas(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "fichas-anamnese-" + hoje() + ".json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ---------- botões ----------
  dlg.addEventListener("click", (e) => {
    const b = e.target.closest("[data-an]");
    if (!b) return;
    const acao = b.dataset.an;
    if (acao === "fechar") dlg.close();
    else if (acao === "lista") mostrarLista();
    else if (acao === "nova") mostrarNova();
    else if (acao === "ver") mostrarFicha(b.dataset.id);
    else if (acao === "imprimir") window.print();
    else if (acao === "baixar") baixar();
    else if (acao === "limpar" && pad) pad.limpar();
    else if (acao === "apagar" && confirm("Apagar esta ficha? Não dá para desfazer.")) {
      gravarFichas(lerFichas().filter((f) => f.id !== b.dataset.id));
      mostrarLista();
    }
  });

  // Botão da prancheta, no cabeçalho
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#abrirAnamnese")) return;
    mostrarLista();
    dlg.showModal();
  });
})();
