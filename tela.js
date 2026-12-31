// Peças de tela. Tudo entra como texto, nunca como HTML: o conteúdo vem de fora.

export function h(nome, atributos, ...filhos) {
  const [tag, ...classes] = nome.split('.');
  const no = document.createElement(tag || 'div');
  if (classes.length) no.className = classes.join(' ');
  for (const [chave, valor] of Object.entries(atributos ?? {})) {
    if (valor === undefined || valor === null || valor === false) continue;
    if (chave.startsWith('on')) no.addEventListener(chave.slice(2), valor);
    else if (['value', 'checked'].includes(chave)) no[chave] = valor;
    else no.setAttribute(chave, valor === true ? '' : valor);
  }
  no.append(...filhos.flat(Infinity).filter((f) => f !== null && f !== undefined && f !== false && f !== '').map((f) => (f instanceof Node ? f : String(f))));
  return no;
}

export const botao = (texto, aoTocar, classe = '', atributos = {}) =>
  h(`button.botao${classe}`, { type: 'button', onclick: aoTocar, ...atributos }, texto);

/* Porcentagens fáceis de ler. Chegam como "+1,2%", ou "–" sem dado. */

export const lerPercentual = (t) => (/^[+-]?[\d.]+,\d+%$/.test(t ?? '') ? Number(t.replace(/[%.]/g, '').replace(',', '.')) : null);

export const desenho = (tag, atributos, ...filhos) => {
  const no = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(atributos)) no.setAttribute(k, v);
  no.append(...filhos);
  return no;
};

/** Seta cheia para cima ou vazia para baixo, no lugar do sinal. */
export function comSeta(t) {
  const v = lerPercentual(t);
  if (!v) return t ?? '–';
  return h('span.mudou', null,
    desenho('svg', { class: 'seta', viewBox: '0 0 10 10', role: 'img', 'aria-label': v > 0 ? 'subiu' : 'caiu' },
      desenho('polygon', { points: v > 0 ? '5,1 9.5,9 .5,9' : '.5,1 9.5,1 5,9', fill: v > 0 ? '#000' : '#fff', stroke: '#000' })),
    t.replace(/^[+-]/, ''));
}

/** "+0,5%" vira "100,50": quanto valem agora US$ 100 do começo do período. */
export function cemViraram(t) {
  const v = lerPercentual(t);
  return v === null ? '–' : (100 + v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** "+0,39%" da carteira vira "+US$ 0,39" em cada US$ 100. */
export const emCadaCem = (t) => t.replace(/^([+-]?)(.*)%$/, '$1US$ $2');

let relogio;
export function avisar(texto) {
  const aviso = document.querySelector('#aviso');
  aviso.textContent = texto;
  // Aberto de novo a cada aviso, para ficar por cima de qualquer folha.
  if (aviso.showPopover && aviso.matches(':popover-open')) aviso.hidePopover();
  aviso.showPopover?.();
  aviso.classList.add('visivel');
  clearTimeout(relogio);
  relogio = setTimeout(() => { aviso.classList.remove('visivel'); aviso.hidePopover?.(); }, 4500);
}

/* Folhas: telas que sobem por cima. Cada uma entra no histórico, então o gesto de voltar do iPhone fecha. */

export const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const folha = document.querySelector('#folha');
const progresso = h('i.progresso');
const pilha = [];
let saindo;

function mostrarFolha() {
  clearTimeout(saindo);
  folha.classList.remove('saindo');
  folha.replaceChildren(pilha.at(-1).no);
  if (!folha.open) folha.showModal();
  folha.scrollTop = pilha.at(-1).rolagem;
  medirLeitura();
}

export function abrirFolha(...conteudo) {
  if (pilha.length) pilha.at(-1).rolagem = folha.scrollTop;
  pilha.push({ rolagem: 0, no: h('div.pagina', null, h('div.fechar', null, botao('‹ Voltar', () => history.back())), conteudo) });
  mostrarFolha();
  history.pushState({ ...history.state, folha: pilha.length }, '');
}

/** Volta até restarem `quantas` folhas abertas. */
export function voltarFolhas(quantas) {
  if (pilha.length <= quantas) return;
  pilha.length = quantas;
  if (quantas) { mostrarFolha(); return; }
  folha.classList.add('saindo');
  saindo = setTimeout(() => { folha.close(); folha.classList.remove('saindo'); folha.replaceChildren(); }, semMovimento() ? 0 : 230);
}

/** A linha preta no alto mostra quanto já foi lido. */
function medirLeitura() {
  const barra = folha.querySelector('.fechar');
  if (barra && !barra.contains(progresso)) barra.append(progresso);
  const total = folha.scrollHeight - folha.clientHeight;
  progresso.style.transform = `scaleX(${total > 40 ? Math.min(1, folha.scrollTop / total) : 0})`;
}
folha.addEventListener('scroll', medirLeitura, { passive: true });
folha.addEventListener('cancel', (e) => { e.preventDefault(); history.back(); });

/* Tamanho da letra das matérias, guardado neste aparelho. */
const TAMANHOS = [17, 19, 21, 24];
const letra = () => Number(localStorage.getItem('letra')) || 19;
export const aplicarLetra = () => document.documentElement.style.setProperty('--leitura', `${letra()}px`);
export const botoesDeLetra = () => h('div.letras', null, [[-1, 'A', 'Diminuir a letra'], [1, 'A', 'Aumentar a letra']].map(([passo, texto, nome]) =>
  botao(texto, () => {
    const i = TAMANHOS.indexOf(letra()) + passo;
    localStorage.setItem('letra', TAMANHOS[Math.max(0, Math.min(TAMANHOS.length - 1, i))]);
    aplicarLetra();
  }, '.miudo', { 'aria-label': nome })));

/** Ordem e blocos escondidos valem no Kindle e aqui. */
export const emOrdem = (blocos, { ordem = [], ocultar = [] } = {}) =>
  [...ordem.filter((n) => n in blocos), ...Object.keys(blocos).filter((n) => !ordem.includes(n))].filter((n) => !ocultar.includes(n));

/** Linha que abre mais: nome, um detalhe curto e, à direita, um valor ou desenho. */
export const fileira = (nome, detalhe, aoTocar, direita) => h('button.fileira', { type: 'button', onclick: aoTocar },
  h('span', null, h('b', null, nome), detalhe && h('i', null, detalhe)), direita && h('span.direita', null, direita), h('span.seta-abrir', { 'aria-hidden': 'true' }, '›'));

/** Partes de um todo: uma barra só e, embaixo, quanto vale cada parte. */
export const partes = (lista) => {
  const total = lista.reduce((s, p) => s + p.tamanho, 0);
  return total > 0 && h('div.partes', null,
    h('div.barra-inteira', { 'aria-hidden': 'true' }, lista.map((p) => { const i = h('i'); i.style.flexGrow = p.tamanho; return i; })),
    lista.map((p) => h('div.linha', null, h('b', null, h('i.amostra', { 'aria-hidden': 'true' }), p.nome), h('span', null, p.valor, h('small', null, ` ${Math.round((p.tamanho * 100) / total)}%`)))));
};

/** Lista com barras, a maior primeiro, para comparar de relance. */
export const barrasDe = (lista) => {
  const maior = Math.max(...lista.map((p) => Math.abs(p.tamanho)));
  return h('div.comparar', null, lista.map((p) => {
    const barra = h('i.barra', { 'aria-hidden': 'true' });
    barra.style.width = `${maior ? (Math.abs(p.tamanho) * 100) / maior : 0}%`;
    return h('div', null, h('span', null, h('b', null, p.nome), h('b', null, p.valor)), barra, p.nota && h('small', null, p.nota));
  }));
};

/** Um assunto por vez: nomes lado a lado, presos no alto enquanto você lê. */
export function guias(lista, atual, aoTocar) {
  const barra = h('nav.guias', { 'aria-label': 'Assuntos' }, lista.map(([id, nome]) =>
    h('button', { type: 'button', 'aria-current': id === atual ? 'true' : null, onclick: () => { aoTocar(id); scrollTo(0, 0); } }, nome)));
  requestAnimationFrame(() => {
    const aqui = barra.querySelector('[aria-current]');
    if (aqui) barra.scrollLeft = aqui.offsetLeft - (barra.clientWidth - aqui.offsetWidth) / 2;
  });
  return barra;
}

export const linkSeguro = (link) => (/^https?:\/\//.test(link ?? '') ? link : undefined);

export const foto = (src) => (/^https:\/\//.test(src ?? '')
  ? h('img', { src, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: (e) => e.target.remove() }) : null);

export const campo = (rotulo, valor, aoMudar, atributos = {}) =>
  h('label', null, h('span.rotulo', null, rotulo),
    h(atributos.linhas ? 'textarea' : 'input', { value: valor ?? '', oninput: (e) => aoMudar(e.target.value), ...atributos, linhas: null }));

export const seletor = (rotulo, valor, opcoes, aoMudar) => {
  const lista = opcoes.map((o) => (Array.isArray(o) ? o : [o, o]));
  if (!lista.some(([v]) => String(v) === String(valor))) lista.unshift([valor, valor]);
  return h('label', null, h('span.rotulo', null, rotulo),
    h('select', { onchange: (e) => aoMudar(e.target.value) },
      lista.map(([v, nome]) => h('option', { value: v, selected: String(v) === String(valor) }, nome))));
};

/** Quantidade com − e +. */
export function contador(nome, valor, [menor, maior], aoMudar) {
  const numero = h('b', { 'aria-live': 'polite' }, valor);
  const botoes = [-1, 1].map((passo) => botao(passo < 0 ? '−' : '+', () => {
    valor = Math.max(menor, Math.min(maior, valor + passo));
    numero.textContent = valor;
    limites();
    aoMudar(valor);
  }, '.miudo', { 'aria-label': `${passo < 0 ? 'Menos' : 'Mais'}: ${nome}` }));
  const limites = () => { botoes[0].disabled = valor <= menor; botoes[1].disabled = valor >= maior; };
  limites();
  return h('div.opcao.contador', null, h('span', null, nome), botoes[0], numero, botoes[1]);
}

/** Setas que mudam a posição de um item na lista. */
export const setas = (lista, i, nome, mudou, primeiro = 0) => [[-1, '↑', 'Subir'], [1, '↓', 'Descer']].map(([passo, seta, verbo]) =>
  botao(seta, () => { lista.splice(i + passo, 0, lista.splice(i, 1)[0]); mudou(); }, '.miudo', {
    disabled: passo < 0 ? i <= primeiro : i >= lista.length - 1, 'aria-label': `${verbo} ${nome}` }));

export const chaveLiga = (ligado, aoMudar, nome) =>
  h('input.chave', { type: 'checkbox', checked: ligado, 'aria-label': nome, onchange: (e) => aoMudar(e.target.checked) });

export const opcao = (nome, ligado, aoMudar) => h('label.opcao', null, h('span', null, nome), chaveLiga(ligado, aoMudar, nome));

/** Linha para juntar um item novo. `aoJuntar` devolve um texto de erro, ou nada se deu certo. */
export function juntar(dica, aoJuntar, nome = 'Adicionar') {
  const entrada = h('input', { placeholder: dica, 'aria-label': dica, enterkeyhint: 'done' });
  const ir = async () => {
    const valor = entrada.value.trim();
    if (!valor) return;
    const erro = await aoJuntar(valor);
    if (erro) avisar(erro);
  };
  entrada.addEventListener('keydown', (e) => { if (e.key === 'Enter') ir(); });
  return h('div.juntar', null, entrada, botao(nome, ir));
}

/** Lista de textos com adicionar e tirar. */
export const listaDeTextos = (rotulo, itens, dica, mudou) => h('div.grupo', null,
  rotulo && h('span.rotulo', null, rotulo),
  itens.map((texto, i) => h('div.item', null, h('span', null, texto),
    botao('✕', () => { itens.splice(i, 1); mudou(); }, '.miudo', { 'aria-label': `Tirar ${texto}` }))),
  juntar(dica, (texto) => {
    if (itens.includes(texto)) return 'Já está na lista.';
    itens.push(texto);
    mudou();
  }));
