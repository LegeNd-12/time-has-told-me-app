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

const lerPercentual = (t) => (/^[+-]?[\d.]+,\d+%$/.test(t ?? '') ? Number(t.replace(/[%.]/g, '').replace(',', '.')) : null);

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
  aviso.classList.add('visivel');
  clearTimeout(relogio);
  relogio = setTimeout(() => aviso.classList.remove('visivel'), 4500);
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

export const chaveLiga = (ligado, aoMudar, nome) =>
  h('input.chave', { type: 'checkbox', checked: ligado, 'aria-label': nome, onchange: (e) => aoMudar(e.target.checked) });

export const opcao = (nome, ligado, aoMudar) => h('label.opcao', null, h('span', null, nome), chaveLiga(ligado, aoMudar, nome));

/** Linha para juntar um item novo. `aoJuntar` devolve um texto de erro, ou nada se deu certo. */
export function juntar(dica, aoJuntar) {
  const entrada = h('input', { placeholder: dica, 'aria-label': dica, enterkeyhint: 'done' });
  const ir = async () => {
    const valor = entrada.value.trim();
    if (!valor) return;
    const erro = await aoJuntar(valor);
    if (erro) avisar(erro);
  };
  entrada.addEventListener('keydown', (e) => { if (e.key === 'Enter') ir(); });
  return h('div.juntar', null, entrada, botao('Adicionar', ir));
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
