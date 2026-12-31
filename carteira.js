// A carteira em palavras simples: como está, o que perguntar e o que aprender. Nunca diz o que comprar ou vender.

import { abrirFolha, barrasDe, cemViraram, comSeta, desenho, emCadaCem, fileira, h, lerPercentual } from './tela.js';
import { leitor, linha, numeros, titulo } from './ler.js';

/** `rotulo` escreve o maior e o menor valor do desenho, ao lado dele. */
const grafico = (g, rotulo = (v) => v) => [h('h4', null, g.titulo), h('div.grafico', null,
  desenho('svg', { viewBox: '0 0 1000 300', preserveAspectRatio: 'none', role: 'img', 'aria-label': `${g.titulo}: de ${g.minimo} a ${g.maximo}` },
    ...(g.medio === undefined ? [] : [desenho('line', { class: 'medio', x1: 0, x2: 1000, y1: g.medio, y2: g.medio })]),
    ...(g.outra ? [desenho('polyline', { class: 'medio', points: g.outra })] : []),
    desenho('polyline', { points: g.linha })),
  h('div', null, h('span', null, rotulo(g.maximo)), h('span', null, rotulo(g.minimo))),
  h('p', null, h('span', null, g.inicio), h('span', null, g.fim)))];

const mesAMes = (meses, nome = 'Quanto mudou em cada mês, em %') => meses?.length && [h('h4', null, nome), h('div.meses', null, meses.map((m) => {
  const y = m.tamanho >= 0 ? 100 - m.tamanho : 100;
  return h('div', null, m.valor,
    desenho('svg', { viewBox: '0 0 10 200', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
      desenho('rect', { x: 1, y, width: 8, height: Math.abs(m.tamanho), fill: m.tamanho >= 0 ? '#000' : '#999' }),
      desenho('rect', { x: 0, y: 99, width: 10, height: 2, fill: '#000' })),
    m.nome);
}))];

const abrirAtivo = (a) => abrirFolha(
  h('h2', null, a.codigo), h('p.nota', null, a.nome),
  numeros([['Preço', a.preco], ['No dia', a.dia], ['Em 12 meses', a.ano], ['Abaixo do pico', a.topo], ['Desde a compra', a.ganho]]
    .filter(([, valor]) => valor).map(([nome, valor]) => ({ nome, valor: comSeta(valor) }))),
  a.medio && h('p.explica', null, `Você pagou ${a.medio}, em média. Cada US$ 100 viraram `, h('b', null, `US$ ${cemViraram(a.ganho)}`), '.'),
  a.graficos.map((g) => grafico(g, (v) => `${a.preco.split(' ')[0]} ${v}`)),
  a.medio && h('p.nota', null, 'Linha tracejada: o preço que você pagou. Acima dela, você ganha.'),
  mesAMes(a.meses),
  h('p.nota', null, 'Só o preço, sem dividendos.'));

const abrirNumeros = (a) => abrirFolha(
  h('h2', null, 'Mais números'),
  h('h4', null, 'Cada US$ 100 da sua carteira viraram'),
  numeros(a.medidas.map((m) => ({ nome: m.nome, valor: cemViraram(m.valor), nota: comSeta(m.valor) }))),
  mesAMes(a.semanas.map((s, i) => ({ ...s, nome: i % 2 ? s.nome : '' })), 'Quanto mudou em cada semana, em %'),
  titulo('Quanto US$ 100 viraram em cada carteira'),
  h('table.comparada', null,
    h('tr', null, ['Investidos há', '7 dias', '12 meses', '3 anos', 'Maior queda'].map((t) => h('th', null, t))),
    a.comparacao.map((l) => h('tr', null, [l.nome, cemViraram(l.semana), cemViraram(l.ano), cemViraram(l.tresAnos), comSeta(l.queda)].map((t) => h('td', null, t))))),
  h('p.nota', null, 'Acima de 100, ganhou; abaixo, perdeu. Maior queda: do ponto mais alto ao mais baixo, nos 3 anos. Permanente: ações dos EUA, títulos longos, ouro e caixa, 25% cada.'),
  h('p.nota', null, 'Simulação com os pesos de hoje, em dólar e com dividendos. Não é o seu retorno real.', a.aviso && ` ${a.aviso}`));

/** Os ativos que passaram dos limites que você mesmo escolheu. */
const passaram = (p) => p && [
  [p.quedas, `Caíram mais de ${p.quedas?.limite} desde a compra`, comSeta],
  [p.altas, `Subiram mais de ${p.altas?.limite} desde a compra`, comSeta],
  [p.pesados, `Passam de ${p.pesados?.limite} da carteira`, (v) => v],
].filter(([regra]) => regra?.itens.length).map(([regra, nome, mostrar]) => [titulo(nome), regra.itens.map((i) => linha(i.codigo, i.nome, mostrar(i.valor)))]);

/** A frase que resume tudo. */
const emUmaFrase = (a) => ['Em 7 dias, cada US$ 100 viraram ', h('b', null, `US$ ${cemViraram(a.semana)}`), '.'];

const emBarras = (itens) => barrasDe(itens.map((i) => ({ nome: i.nome, valor: emCadaCem(i.valor), tamanho: lerPercentual(i.valor) ?? 0, nota: i.codigo })));

const quemMexeu = (a) => abrirFolha(h('h1', null, 'O que mexeu na semana'),
  h('p.nota', null, 'Quanto cada um somou ou tirou de cada US$ 100 da carteira.'),
  titulo('Somaram'), a.ajudou.length ? emBarras(a.ajudou) : h('p', null, 'Nenhum.'),
  titulo('Tiraram'), a.atrapalhou.length ? emBarras(a.atrapalhou) : h('p', null, 'Nenhum.'));

const ondeEsta = (a) => abrirFolha(h('h1', null, 'Onde está o seu dinheiro'), h('p.nota', null, 'Quanto cada tipo pesa na carteira.'),
  barrasDe(a.classes.map((c) => ({ nome: c.nome, valor: c.valor, tamanho: lerPercentual(c.valor) ?? 0 }))));

/** Pergunta, o número já explicado e a aula que ensina o assunto. */
const revisao = (a, ler) => abrirFolha(h('h1', null, 'Revisão da carteira'),
  a.revisao.map((r) => h('section.pergunta', null, h('h3', null, r.pergunta), h('p', null, h('b', null, r.numero), ' ', r.frase),
    r.aula && h('button.aprenda', { type: 'button', onclick: () => ler.abrir(r.aula) }, `Aprenda: ${r.aula.titulo} ›`))),
  passaram(a.atencao),
  h('p.nota', null, 'É para aprender e pensar, não uma recomendação de compra ou venda. Para isso existe o consultor registrado na CVM.'));

const resultado = (x) => x.ganho ?? x.ano;
const emPerda = (x) => resultado(x)?.startsWith('-');
const doMaior = (itens) => itens.sort((a, b) => (lerPercentual(resultado(b)) ?? 0) - (lerPercentual(resultado(a)) ?? 0));
const separar = (carteira) => [doMaior(carteira.filter((x) => !emPerda(x))), doMaior(carteira.filter(emPerda)).reverse()];
const osAtivos = (carteira) => {
  const [ganho, perda] = separar(carteira);
  const lista = (nome, itens) => [titulo(`${nome}: ${itens.length}`, itens), itens.map((x) => (x.graficos?.length ? fileira(x.nome, x.codigo, () => abrirAtivo(x), comSeta(resultado(x))) : linha(x.nome, x.codigo, comSeta(resultado(x)))))];
  abrirFolha(h('h1', null, 'Seus ativos'), h('p.nota', null, carteira.some((x) => x.ganho) ? 'O ganho ou a perda desde a compra.' : 'A mudança em 12 meses.'),
    lista('No ganho', ganho), lista('Na perda', perda));
};

/** O fim de cada linha do gráfico, em palavras. */
const legenda = (a) => {
  const eua = a.comparacao?.find((c) => c.nome === 'S&P 500');
  const voce = a.comparacao?.[0];
  return voce && h('div.legenda', null,
    h('div', null, h('i.traco'), h('span', null, 'A sua carteira'), h('b', null, `US$ ${cemViraram(voce.ano)}`)),
    eua && h('div', null, h('i.traco.tracejado'), h('span', null, '500 maiores empresas dos EUA'), h('b', null, `US$ ${cemViraram(eua.ano)}`)));
};

export function telaDaCarteira(edicao, acoes) {
  const { indicadores, carteira, analise: a, aula } = edicao.conteudo.economia ?? {};
  const editar = fileira('Editar', 'ativos, metas e limites', () => acoes.ir('ajustes', 'carteira'));
  if (!carteira?.length) return [h('h1', null, 'Carteira'), h('p.nota', null, 'Sem carteira nesta edição.'), editar];
  const ler = leitor(edicao, acoes);
  return [
    h('h1', null, 'Carteira'),
    a && [h('p.frase', null, emUmaFrase(a)),
      grafico({ ...a.grafico, titulo: 'US$ 100 investidos há 12 meses viraram' }, (v) => `US$ ${cemViraram(v)}`),
      legenda(a),
      fileira('O que mexeu na semana', [a.ajudou[0] && `mais somou: ${a.ajudou[0].nome}`, a.atrapalhou[0] && `mais tirou: ${a.atrapalhou[0].nome}`].filter(Boolean).join(' · '), () => quemMexeu(a)),
      a.revisao && fileira('Revisão da carteira', `${a.revisao.length} perguntas, já com os seus números`, () => revisao(a, ler)),
      a.classes?.length > 0 && fileira('Onde está o seu dinheiro', `a maior parte: ${a.classes[0].nome}, ${a.classes[0].valor}`, () => ondeEsta(a))],
    fileira('Seus ativos', `${separar(carteira)[0].length} no ganho, ${separar(carteira)[1].length} na perda`, () => osAtivos(carteira), carteira.length),
    aula && fileira('Aula de hoje', aula.titulo, () => ler.abrir(aula)),
    indicadores?.length > 0 && fileira('No mercado', indicadores.slice(0, 2).map((i) => `${i.nome} ${i.valor}`).join(' · '), () => abrirFolha(h('h1', null, 'No mercado'), numeros(indicadores))),
    a && fileira('Mais números', 'mês a mês e comparações', () => abrirNumeros(a)),
    editar,
  ];
}
