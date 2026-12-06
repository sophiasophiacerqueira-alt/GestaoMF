/*
 * Michelle Farias · Gestão (protótipo B)
 * Modo escuro: o botão da lua, no cabeçalho, troca entre o modo claro e o escuro.
 * A escolha fica guardada neste aparelho (localStorage).
 * Este arquivo é carregado no <head> para a página já abrir na cor certa, sem piscar.
 */
(() => {
  const CHAVE = "mf-b-tema";
  const pagina = document.documentElement;

  const ler = () => {
    try {
      return localStorage.getItem(CHAVE);
    } catch (e) {
      return null;
    }
  };
  const gravar = (valor) => {
    try {
      localStorage.setItem(CHAVE, valor);
    } catch (e) {}
  };

  function aplicar(tema) {
    const escuro = tema === "escuro";
    if (escuro) pagina.dataset.tema = "escuro";
    else delete pagina.dataset.tema;
    // cor da barra do navegador no celular
    const cor = document.querySelector('meta[name="theme-color"]');
    if (cor) cor.content = escuro ? "#211a1d" : "#ede3e3";
    const botao = document.getElementById("tema");
    if (!botao) return;
    botao.setAttribute("aria-pressed", String(escuro));
    botao.title = escuro ? "Voltar para o modo claro" : "Modo escuro";
    botao.querySelector("use").setAttribute("href", escuro ? "#i-sol" : "#i-lua");
  }

  aplicar(ler()); // antes de a página aparecer
  document.addEventListener("DOMContentLoaded", () => aplicar(ler())); // acerta o ícone do botão

  document.addEventListener("click", (e) => {
    if (!e.target.closest("#tema")) return;
    const novo = pagina.dataset.tema === "escuro" ? "claro" : "escuro";
    gravar(novo);
    aplicar(novo);
  });
})();
