/*
 * Michelle Farias · Gestão (protótipo B)
 * Ficha de anamnese: arquivo único e separado do app (não mexe no app.js).
 * Ele mesmo coloca o visual da ficha e o botão da prancheta no cabeçalho.
 *
 * Só a Michelle abre. As fichas têm dados de saúde (LGPD, art. 11), então:
 *  - ficam trancadas com uma senha que só a Michelle sabe;
 *  - a senha vira uma chave (PBKDF2 com SHA-256) e nunca é guardada;
 *  - as fichas ficam criptografadas (AES-GCM) no IndexedDB deste aparelho,
 *    no banco "mf-b-anamnese". Sem a senha, ninguém consegue ler;
 *  - ao fechar a janela, ou depois de 10 minutos sem uso, elas trancam de novo;
 *  - quem preenche uma ficha nova não vê as outras: depois de salvar ou sair,
 *    as fichas trancam e só abrem de novo com a senha.
 */
(() => {
  const BANCO = "mf-b-anamnese"; // banco do IndexedDB onde fica o cofre das fichas
  const ANTIGA = "mf-b-anamnese"; // chave do localStorage da versão sem senha
  const VOLTAS = 310000; // voltas do PBKDF2: deixa cada tentativa de senha mais lenta
  const MIN_SENHA = 6;
  const MINUTOS_SEM_USO = 10;
  const TROCADA = "As fichas mudaram em outra janela. Digite a senha de novo.";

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
        height: fit-content;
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
    .an-cadeado {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: -6px 0 16px;
      color: var(--mute);
      font-size: 14px;
    }
    .an-cadeado .i {
      width: 18px;
      height: 18px;
    }
    .an-senha {
      max-width: 460px;
    }
    .an-senha p {
      margin: 0;
    }
    .an .an-senha .an-cadeado {
      margin: -6px 0 0;
    }
    .an-senha .btn.ghost {
      justify-self: center;
    }
    .an-ok {
      display: flex;
      align-items: center;
      gap: 10px;
      font: 500 26px/1.2 var(--serif);
    }
    .an-ok .i {
      width: 28px;
      height: 28px;
      color: var(--blush);
    }
    .an-acoes {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin: 8px 0 16px;
    }
    .an-aviso {
      margin: 0 0 14px;
      padding: 10px 14px;
      border-radius: 14px;
      background: var(--tint);
      font-size: 14px;
    }
    .an-aviso:empty {
      display: none;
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
    .an-rodape {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 22px;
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
      .an .an-topo .ico,
      .an .an-cadeado,
      .an .an-aviso,
      .an .an-rodape {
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
  const dataBR = (iso) =>
    typeof iso === "string" && iso ? iso.slice(0, 10).split("-").reverse().join("/") : "";
  function idade(nasc) {
    if (typeof nasc !== "string" || !nasc) return null;
    const n = new Date(nasc + "T12:00"),
      h = new Date();
    if (isNaN(n)) return null;
    let anos = h.getFullYear() - n.getFullYear();
    if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) anos--;
    return anos;
  }
  // tira acento e maiúscula, para a busca achar "Thaís" escrevendo "thais"
  const simples = (t) =>
    String(t ?? "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();
  const desenho = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const xIcone = '<svg class="i" aria-hidden="true"><use href="#i-x" /></svg>';
  const certo = '<svg class="i" aria-hidden="true"><use href="#i-check" /></svg>';
  const fechado = desenho(
    '<rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />',
  );
  const aberto = desenho(
    '<rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.9-.8" />',
  );
  const ehTexto = (x) => typeof x === "string";
  const ehObjeto = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  const fichaValida = (f) =>
    ehObjeto(f) &&
    ehTexto(f.id) &&
    ehTexto(f.criada) &&
    ehObjeto(f.cliente) &&
    ehTexto(f.cliente.nome) &&
    ehObjeto(f.procedimento) &&
    ehObjeto(f.saude);

  // ---------- cofre: as fichas criptografadas, no IndexedDB ----------
  function banco() {
    return new Promise((ok, falhou) => {
      const r = indexedDB.open(BANCO, 1);
      r.onupgradeneeded = () => r.result.createObjectStore("cofre");
      r.onsuccess = () => ok(r.result);
      r.onerror = () => falhou(r.error);
      r.onblocked = () => falhou(new Error("banco bloqueado"));
    });
  }
  async function noCofre(modo, fazer) {
    const db = await banco();
    try {
      return await new Promise((ok, falhou) => {
        const t = db.transaction("cofre", modo);
        const pedido = fazer(t.objectStore("cofre"));
        t.oncomplete = () => ok(pedido.result);
        t.onerror = t.onabort = () => falhou(t.error || new Error("não gravou"));
      });
    } finally {
      db.close();
    }
  }
  const lerCofre = () => noCofre("readonly", (s) => s.get("fichas")).then((c) => c || null);
  const gravarCofre = (cofre) => noCofre("readwrite", (s) => s.put(cofre, "fichas"));
  const apagarCofre = () => noCofre("readwrite", (s) => s.delete("fichas"));

  // ---------- a senha vira a chave que tranca e destranca as fichas ----------
  const cripto = window.isSecureContext && window.crypto && window.crypto.subtle;
  const bytes = (t) => new TextEncoder().encode(t);
  const sorteio = (n) => window.crypto.getRandomValues(new Uint8Array(n));
  async function derivar(senha, sal, voltas) {
    const base = await cripto.importKey("raw", bytes(senha), "PBKDF2", false, ["deriveKey"]);
    return cripto.deriveKey(
      { name: "PBKDF2", salt: sal, iterations: voltas, hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
  }
  async function trancarLista(lista, chave, sal, voltas) {
    const iv = sorteio(12);
    const dados = await cripto.encrypt(
      { name: "AES-GCM", iv },
      chave,
      bytes(JSON.stringify(lista)),
    );
    return { v: 1, sal, voltas, iv, dados };
  }
  // Com a senha errada, o AES-GCM recusa e isto dá erro.
  async function abrirLista(cofre, chave) {
    const claro = await cripto.decrypt({ name: "AES-GCM", iv: cofre.iv }, chave, cofre.dados);
    const lista = JSON.parse(new TextDecoder().decode(claro));
    return Array.isArray(lista) ? lista : [];
  }
  const mesmoSal = (a, b) =>
    !!a && !!b && a.length === b.length && Array.prototype.every.call(a, (x, i) => x === b[i]);
  // Fichas que a versão sem senha deixou no localStorage: entram no cofre ao criar a senha.
  function fichasAntigas() {
    try {
      const v = JSON.parse(localStorage.getItem(ANTIGA) || "[]");
      return Array.isArray(v) ? v.filter(fichaValida) : [];
    } catch (e) {
      return [];
    }
  }

  // ---------- fichas abertas: só na memória, e só enquanto a Michelle usa ----------
  let sessao = null; // { chave, sal, voltas }
  let fichas = [];
  let pad = null; // espaço da assinatura
  let ultimoUso = 0;
  function abrirSessao(chave, sal, voltas, lista) {
    sessao = { chave, sal, voltas };
    fichas = lista;
    ultimoUso = Date.now();
  }
  function trancar() {
    sessao = null;
    fichas = [];
    pad = null;
  }
  // Lê o cofre de novo antes de gravar (outra janela pode ter mudado), aplica a mudança e grava.
  async function salvar(mudar) {
    if (!sessao) return "trocada";
    try {
      const atual = await lerCofre();
      if (!atual || !mesmoSal(atual.sal, sessao.sal)) return "trocada";
      const lista = mudar(await abrirLista(atual, sessao.chave));
      await gravarCofre(await trancarLista(lista, sessao.chave, sessao.sal, sessao.voltas));
      if (sessao) fichas = lista;
      return "ok";
    } catch (e) {
      return "erro";
    }
  }

  // ---------- a janela das fichas ----------
  const dlg = document.createElement("dialog");
  dlg.className = "an";
  dlg.setAttribute("aria-label", "Fichas de anamnese");
  document.body.append(dlg);

  function pintar(html) {
    dlg.innerHTML = html;
    dlg.scrollTop = 0;
    const foco = dlg.querySelector("[autofocus]");
    if (foco && dlg.open) foco.focus();
  }
  const topo = (titulo, acao, rotulo) =>
    `<header class="an-topo"><h2>${titulo}</h2><button type="button" class="ico" data-an="${acao}" aria-label="${rotulo}">${xIcone}</button></header>`;
  const aviso = (msg) => (msg ? `<p class="callout">${esc(msg)}</p>` : "");

  // Decide o que mostrar: criar a senha (primeira vez) ou pedir a senha.
  async function entrar(msg = "") {
    trancar();
    const fechar = topo("Fichas de anamnese", "fechar", "Fechar");
    if (!cripto || !window.indexedDB) {
      return pintar(
        `${fechar}<p class="callout bad">Para proteger as fichas, abra o app pelo endereço seguro, que começa com <b>https://</b>, num navegador atualizado.</p>`,
      );
    }
    let cofre;
    try {
      cofre = await lerCofre();
    } catch (e) {
      return pintar(
        `${fechar}<p class="callout bad">Este navegador não deixou abrir o espaço das fichas. Saia do modo anônimo ou use o Chrome ou o Safari atualizados.</p>`,
      );
    }
    if (cofre) mostrarSenha(msg);
    else mostrarCriar(msg);
  }

  function mostrarCriar(msg = "") {
    pintar(`${topo("Fichas de anamnese", "fechar", "Fechar")}
      <form class="an-senha fm" data-an-form="criar" novalidate>
        <p class="an-cadeado">${fechado}Só a Michelle abre</p>
        ${aviso(msg)}
        <p>As fichas guardam dados de saúde das clientes, por isso ficam trancadas com uma senha. <b>Quem cria a senha é a Michelle</b>, e só ela deve saber.</p>
        <label>Crie a senha (pelo menos ${MIN_SENHA} letras ou números)<input name="senha" type="password" autocomplete="new-password" autofocus></label>
        <label>Repita a senha<input name="repetir" type="password" autocomplete="new-password"></label>
        <p class="callout">Guarde bem esta senha: se ela for esquecida, ninguém consegue abrir as fichas. Se a equipe usa este aparelho e o navegador oferecer para salvar a senha, toque em <b>Nunca</b>.</p>
        <p class="an-erro" role="alert"></p>
        <button type="submit" class="btn pri wide">Criar senha e abrir</button>
      </form>`);
  }

  function mostrarSenha(msg = "") {
    pintar(`${topo("Fichas de anamnese", "fechar", "Fechar")}
      <form class="an-senha fm" data-an-form="entrar" novalidate>
        <p class="an-cadeado">${fechado}Só a Michelle abre</p>
        ${aviso(msg)}
        <label>Senha da Michelle<input name="senha" type="password" autocomplete="current-password" autofocus></label>
        <p class="an-erro" role="alert"></p>
        <button type="submit" class="btn pri wide">Abrir as fichas</button>
        <button type="button" class="btn ghost sm" data-an="esqueci">Esqueci a senha</button>
      </form>`);
  }

  function mostrarEsqueci() {
    pintar(`${topo("Esqueceu a senha?", "entrar", "Voltar")}
      <div class="an-senha fm">
        <p>A senha não tem como ser recuperada. As fichas ficam trancadas (criptografadas) com ela, e sem ela ninguém consegue abrir, nem quem fez o app.</p>
        <p>Se existir uma cópia baixada das fichas (o arquivo <b>fichas-anamnese</b> com a data), dá para recomeçar: apagar as fichas deste aparelho, criar uma senha nova e tocar em <b>Restaurar cópia</b>.</p>
        <label>Para apagar, escreva APAGAR<input name="confirma" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
        <p class="an-erro" role="alert"></p>
        <button type="button" class="btn danger wide" data-an="apagarTudo">Apagar as fichas deste aparelho</button>
        <button type="button" class="btn" data-an="entrar">Voltar</button>
      </div>`);
  }

  function mostrarTrocar() {
    pintar(`${topo("Trocar a senha", "lista", "Voltar para a lista")}
      <form class="an-senha fm" data-an-form="trocar" novalidate>
        <label>Senha atual<input name="atual" type="password" autocomplete="current-password" autofocus></label>
        <label>Senha nova (pelo menos ${MIN_SENHA} letras ou números)<input name="senha" type="password" autocomplete="new-password"></label>
        <label>Repita a senha nova<input name="repetir" type="password" autocomplete="new-password"></label>
        <p class="an-erro" role="alert"></p>
        <button type="submit" class="btn pri wide">Trocar a senha</button>
        <button type="button" class="btn" data-an="lista">Cancelar</button>
      </form>`);
  }

  function mostrarSalva(nome) {
    const primeiro = String(nome).trim().split(/\s+/)[0];
    pintar(`${topo("Ficha salva", "fechar", "Fechar")}
      <div class="an-senha fm">
        <p class="an-ok">${certo}Obrigada, ${esc(primeiro)}!</p>
        <p>A ficha foi salva e trancada. Agora é só devolver o aparelho para a Michelle.</p>
        <button type="button" class="btn pri wide" data-an="entrar">Michelle: abrir as fichas</button>
      </div>`);
  }

  const alertas = (f) => PERGUNTAS.filter(([k]) => (f.saude[k] || {}).resposta === "sim").length;
  const item = (f) => {
    const n = alertas(f);
    return `<li data-nome="${esc(simples(f.cliente.nome))}"><button type="button" class="an-item" data-an="ver" data-id="${esc(f.id)}"><b>${esc(f.cliente.nome)}</b><span>${esc(f.procedimento.local)} · ${dataBR(f.procedimento.data)}${n ? ` · <em>${n} ${n === 1 ? "resposta Sim" : "respostas Sim"}</em>` : ""}</span></button></li>`;
  };

  function mostrarLista(msg = "") {
    pad = null;
    pintar(`${topo("Fichas de anamnese", "fechar", "Fechar e trancar")}
      <p class="an-cadeado">${aberto}Abertas só para a Michelle. Ao fechar, as fichas trancam de novo.</p>
      <div class="an-acoes">
        <button type="button" class="btn pri" data-an="nova">Nova ficha</button>
        <button type="button" class="btn" data-an="baixar"${fichas.length ? "" : " disabled"}>Baixar cópia</button>
        <button type="button" class="btn" data-an="restaurar">Restaurar cópia</button>
        <input type="file" class="an-arquivo" accept=".json,application/json" hidden>
      </div>
      <p class="an-aviso" role="status">${esc(msg)}</p>
      <input type="search" class="an-busca" placeholder="Buscar pelo nome" aria-label="Buscar ficha pelo nome">
      <ul class="an-lista">${
        fichas.length
          ? fichas.map(item).join("") +
            '<li class="an-vazio an-nada" hidden>Nenhuma ficha com esse nome.</li>'
          : '<li class="an-vazio">Nenhuma ficha ainda.</li>'
      }</ul>
      <div class="an-rodape">
        <button type="button" class="btn sm" data-an="trocar">Trocar a senha</button>
        <button type="button" class="btn sm" data-an="fechar">${fechado}Trancar</button>
      </div>`);
    const busca = dlg.querySelector(".an-busca");
    busca.addEventListener("input", () => {
      const q = simples(busca.value.trim());
      let achou = 0;
      dlg.querySelectorAll(".an-lista [data-nome]").forEach((li) => {
        li.hidden = !li.dataset.nome.includes(q);
        if (!li.hidden) achou++;
      });
      const nada = dlg.querySelector(".an-nada");
      if (nada) nada.hidden = achou > 0;
    });
    dlg.querySelector(".an-arquivo").addEventListener("change", (e) => {
      const arquivo = e.target.files[0];
      if (arquivo) restaurar(arquivo);
    });
  }

  function mostrarNova() {
    pintar(`
      <form class="an-form fm" novalidate>
        ${topo("Nova ficha", "sairNova", "Sair sem salvar")}
        <p class="an-cadeado">${fechado}Seus dados de saúde ficam guardados com segurança: só a Michelle vê.</p>
        <fieldset><legend>Cliente</legend>
          <label>Nome completo<input name="nome" autocomplete="off"></label>
          <div class="an-2">
            <label>Data de nascimento<input name="nascimento" type="date"></label>
            <label>Telefone<input name="telefone" type="tel" inputmode="tel" autocomplete="off"></label>
          </div>
          <label>Responsável (obrigatório para menores de 18 anos)<input name="responsavel" autocomplete="off"></label>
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
          <button type="button" class="btn" data-an="sairNova">Cancelar</button>
        </div>
      </form>`);
    const form = dlg.querySelector("form");
    const campo = (n) => form.elements.namedItem(n);
    pad = assinatura(dlg.querySelector(".an-ass"));

    // "Qual?" só aparece quando a resposta é Sim
    form.addEventListener("change", (e) => {
      const q = e.target.closest(".an-perg");
      const qual = q && q.querySelector(".an-qual");
      if (qual && e.target.type === "radio") qual.hidden = e.target.value !== "sim";
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const botao = form.querySelector('[type="submit"]');
      if (botao.disabled) return;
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
      if (!pad || pad.vazio()) return falta("Falta a assinatura da cliente ou do responsável.");

      const saude = {};
      PERGUNTAS.forEach(([k, , qual]) => {
        saude[k] = { resposta: d.get(k) };
        if (qual && d.get(k) === "sim") saude[k].qual = txt(k + "-qual");
      });
      const ficha = {
        id: "an-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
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
      erro.textContent = "";
      botao.disabled = true;
      botao.textContent = "Salvando…";
      const r = await salvar((lista) => [ficha, ...lista]);
      if (r === "ok") {
        trancar(); // quem preencheu não vê as outras fichas
        return mostrarSalva(ficha.cliente.nome);
      }
      if (r === "trocada") return entrar(TROCADA);
      botao.disabled = false;
      botao.textContent = "Salvar ficha";
      falta(
        "Não deu para salvar: o espaço deste aparelho pode ter acabado. Peça para a Michelle baixar uma cópia das fichas.",
      );
    });
  }

  function mostrarFicha(id) {
    const f = fichas.find((x) => x.id === id);
    if (!f) return mostrarLista();
    const anos = idade(f.cliente.nascimento);
    const img = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(f.assinatura) ? f.assinatura : "";
    const quando = new Date(f.criada);
    pad = null;
    pintar(`
      <article class="an-ficha">
        ${topo("Ficha de anamnese", "lista", "Voltar para a lista")}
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
        ${isNaN(quando) ? "" : `<p class="an-quando">Ficha preenchida em ${esc(quando.toLocaleString("pt-BR"))}</p>`}
        <div class="an-acoes">
          <button type="button" class="btn pri" data-an="imprimir">Imprimir</button>
          <button type="button" class="btn danger" data-an="apagar" data-id="${esc(f.id)}">Apagar ficha</button>
        </div>
      </article>`);
  }

  // ---------- assinatura com o dedo ou o mouse ----------
  function assinatura(canvas) {
    const ctx = canvas.getContext("2d");
    let desenhando = false,
      vazio = true,
      escala = 1;
    function preparar() {
      const r = canvas.getBoundingClientRect();
      escala = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * escala);
      canvas.height = Math.round(r.height * escala);
      ctx.setTransform(escala, 0, 0, escala, 0, 0);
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
    return {
      limpar: preparar,
      vazio: () => vazio,
      // Se a tela girar, o espaço muda de tamanho: limpa para não entortar a assinatura.
      ajustar() {
        const largura = Math.round(canvas.getBoundingClientRect().width * escala);
        if (canvas.isConnected && Math.abs(largura - canvas.width) > 2) preparar();
      },
      // Imagem com no máximo 600 px de largura, para as fichas ocuparem pouco espaço.
      imagem() {
        if (canvas.width <= 600) return canvas.toDataURL("image/png");
        const menor = document.createElement("canvas");
        menor.width = 600;
        menor.height = Math.round((canvas.height * 600) / canvas.width);
        menor.getContext("2d").drawImage(canvas, 0, 0, menor.width, menor.height);
        return menor.toDataURL("image/png");
      },
    };
  }
  window.addEventListener("resize", () => pad && pad.ajustar());

  // ---------- cópia de segurança das fichas ----------
  function baixar() {
    const blob = new Blob([JSON.stringify(fichas, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "fichas-anamnese-" + hoje() + ".json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    const status = dlg.querySelector(".an-aviso");
    if (status)
      status.textContent =
        "Cópia baixada. Ela não tem senha: guarde num lugar seguro, que só a Michelle use.";
  }

  async function restaurar(arquivo) {
    let lista = null;
    try {
      lista = JSON.parse(await arquivo.text());
    } catch (e) {}
    if (!Array.isArray(lista) || !lista.length || !lista.every(fichaValida)) {
      return mostrarLista("Esse arquivo não é uma cópia das fichas de anamnese.");
    }
    let novas = 0;
    const r = await salvar((atual) => {
      const ids = new Set(atual.map((f) => f.id));
      const extra = lista.filter((f) => !ids.has(f.id) && ids.add(f.id));
      novas = extra.length;
      return atual.concat(extra).sort((a, b) => b.criada.localeCompare(a.criada));
    });
    if (r === "trocada") return entrar(TROCADA);
    if (r !== "ok")
      return mostrarLista("Não deu para restaurar: o espaço deste aparelho pode ter acabado.");
    mostrarLista(
      novas === 0
        ? "Essas fichas já estavam aqui."
        : novas === 1
          ? "1 ficha restaurada."
          : novas + " fichas restauradas.",
    );
  }

  async function apagarTudo() {
    const campo = dlg.querySelector('[name="confirma"]');
    const erro = dlg.querySelector(".an-erro");
    if (!campo || campo.value.trim().toUpperCase() !== "APAGAR") {
      if (erro) erro.textContent = "Para apagar, escreva APAGAR no campo acima.";
      if (campo) campo.focus();
      return;
    }
    try {
      await apagarCofre();
      mostrarCriar("As fichas deste aparelho foram apagadas. Crie uma senha nova.");
    } catch (e) {
      if (erro) erro.textContent = "Não deu para apagar. Tente de novo.";
    }
  }

  // ---------- botões ----------
  dlg.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-an]");
    if (!b || b.disabled) return;
    const acao = b.dataset.an;
    if (acao === "fechar") {
      trancar();
      dlg.innerHTML = ""; // tira as fichas da tela na hora
      dlg.close();
    } else if (acao === "entrar") entrar();
    else if (acao === "esqueci") mostrarEsqueci();
    else if (acao === "apagarTudo") apagarTudo();
    // daqui para baixo, só com as fichas abertas
    else if (!sessao) entrar();
    else if (acao === "lista") mostrarLista();
    else if (acao === "nova") mostrarNova();
    else if (acao === "sairNova") {
      if (confirm("Sair sem salvar esta ficha? As fichas vão trancar e pedir a senha de novo."))
        entrar("A ficha não foi salva. Para ver as fichas, digite a senha.");
    } else if (acao === "ver") mostrarFicha(b.dataset.id);
    else if (acao === "trocar") mostrarTrocar();
    else if (acao === "imprimir") window.print();
    else if (acao === "baixar") baixar();
    else if (acao === "restaurar") dlg.querySelector(".an-arquivo").click();
    else if (acao === "limpar" && pad) pad.limpar();
    else if (acao === "apagar" && confirm("Apagar esta ficha? Não dá para desfazer.")) {
      const id = b.dataset.id;
      const r = await salvar((lista) => lista.filter((f) => f.id !== id));
      if (r === "ok") mostrarLista("Ficha apagada.");
      else if (r === "trocada") entrar(TROCADA);
      else alert("Não deu para apagar a ficha. Tente de novo.");
    }
  });

  // ---------- senhas: criar, abrir e trocar ----------
  dlg.addEventListener("submit", async (e) => {
    const form = e.target;
    const tipo = form.dataset.anForm;
    if (!tipo) return; // a ficha nova cuida do próprio envio
    e.preventDefault();
    const botao = form.querySelector('[type="submit"]');
    if (botao.disabled) return;
    const val = (n) => (form.elements.namedItem(n) || {}).value || "";
    const erro = form.querySelector(".an-erro");
    const texto = botao.textContent;
    const falha = (msg, nome) => {
      erro.textContent = msg;
      botao.disabled = false;
      botao.textContent = texto;
      const c = nome && form.elements.namedItem(nome);
      if (c) {
        c.focus();
        c.select();
      }
    };
    const ocupado = (t) => {
      erro.textContent = "";
      botao.disabled = true;
      botao.textContent = t;
    };
    try {
      if (tipo === "entrar") {
        const senha = val("senha");
        if (!senha) return falha("Digite a senha.", "senha");
        ocupado("Abrindo…");
        const cofre = await lerCofre();
        if (!cofre) return entrar();
        const voltas = cofre.voltas || VOLTAS;
        const chave = await derivar(senha, cofre.sal, voltas);
        let lista;
        try {
          lista = await abrirLista(cofre, chave);
        } catch (err) {
          return falha("Senha errada. Tente de novo.", "senha");
        }
        if (!dlg.open) return;
        abrirSessao(chave, cofre.sal, voltas, lista);
        mostrarLista();
      } else if (tipo === "criar") {
        const senha = val("senha");
        if (senha.length < MIN_SENHA)
          return falha(`A senha precisa ter pelo menos ${MIN_SENHA} letras ou números.`, "senha");
        if (senha !== val("repetir"))
          return falha("As duas senhas estão diferentes. Escreva de novo.", "repetir");
        ocupado("Criando…");
        if (await lerCofre()) return entrar("Já existe uma senha para as fichas deste aparelho.");
        const sal = sorteio(16);
        const chave = await derivar(senha, sal, VOLTAS);
        const lista = fichasAntigas();
        await gravarCofre(await trancarLista(lista, chave, sal, VOLTAS));
        try {
          localStorage.removeItem(ANTIGA);
        } catch (err) {}
        // pede ao navegador para não apagar este espaço sozinho
        if (navigator.storage && navigator.storage.persist)
          navigator.storage.persist().catch(() => {});
        if (!dlg.open) return;
        abrirSessao(chave, sal, VOLTAS, lista);
        mostrarLista("Senha criada. A partir de agora, as fichas só abrem com ela.");
      } else if (tipo === "trocar") {
        const atual = val("atual"),
          nova = val("senha");
        if (!atual) return falha("Digite a senha atual.", "atual");
        if (nova.length < MIN_SENHA)
          return falha(
            `A senha nova precisa ter pelo menos ${MIN_SENHA} letras ou números.`,
            "senha",
          );
        if (nova !== val("repetir"))
          return falha("As duas senhas novas estão diferentes. Escreva de novo.", "repetir");
        ocupado("Trocando…");
        const cofre = await lerCofre();
        if (!cofre || !sessao || !mesmoSal(cofre.sal, sessao.sal)) return entrar(TROCADA);
        const voltas = cofre.voltas || VOLTAS;
        let lista;
        try {
          lista = await abrirLista(cofre, await derivar(atual, cofre.sal, voltas));
        } catch (err) {
          return falha("A senha atual está errada.", "atual");
        }
        const sal = sorteio(16);
        const chave = await derivar(nova, sal, VOLTAS);
        await gravarCofre(await trancarLista(lista, chave, sal, VOLTAS));
        if (!dlg.open) return;
        abrirSessao(chave, sal, VOLTAS, lista);
        mostrarLista("Senha trocada. A senha antiga não abre mais as fichas.");
      }
    } catch (err) {
      falha("Algo deu errado neste navegador. Feche as fichas e tente de novo.");
    }
  });

  // A mensagem de erro some assim que a pessoa volta a escrever.
  dlg.addEventListener("input", (e) => {
    const erro = e.target.form && e.target.form.querySelector(".an-erro");
    if (erro) erro.textContent = "";
  });

  // ---------- tranca sozinho ----------
  // Fechar a janela (no X, em Trancar ou com Esc) tranca e apaga as fichas da tela.
  dlg.addEventListener("close", () => {
    trancar();
    dlg.innerHTML = "";
  });
  // Sem uso por 10 minutos, tranca também.
  ["pointerdown", "keydown", "input", "wheel", "scroll"].forEach((t) =>
    dlg.addEventListener(t, () => (ultimoUso = Date.now()), true),
  );
  function conferirUso() {
    if (!sessao || Date.now() - ultimoUso < MINUTOS_SEM_USO * 60000) return;
    if (dlg.open)
      entrar(`As fichas trancaram sozinhas depois de ${MINUTOS_SEM_USO} minutos sem uso.`);
    else trancar();
  }
  setInterval(conferirUso, 20000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) conferirUso();
  });

  // Botão da prancheta, no cabeçalho
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#abrirAnamnese") || dlg.open) return;
    dlg.innerHTML =
      topo("Fichas de anamnese", "fechar", "Fechar") + '<p class="an-vazio">Abrindo…</p>';
    dlg.showModal();
    entrar();
  });
})();
