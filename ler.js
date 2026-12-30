// A edição na tela do iPhone.

import { botao, cemViraram, comSeta, desenho, emCadaCem, foto, h, linkSeguro } from './tela.js';

const folha = document.querySelector('#folha');
const dia = (iso, opcoes) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', opcoes);
export const diaCurto = (iso) => dia(iso, { weekday: 'short', day: 'numeric', month: 'short' }).replaceAll('.', '');

export function abrirFolha(...conteudo) {
  folha.replaceChildren(h('div', null, h('div.fechar', null, botao('‹ Voltar', () => folha.close())), conteudo));
  if (!folha.open) folha.showModal();
  folha.scrollTop = 0;
}

/** `rotulo` escreve o maior e o menor valor do desenho, ao lado dele. */
const grafico = (g, rotulo = (v) => v) => [h('h4', null, g.titulo), h('div.grafico', null,
  desenho('svg', { viewBox: '0 0 1000 300', preserveAspectRatio: 'none', role: 'img', 'aria-label': `${g.titulo}: de ${g.minimo} a ${g.maximo}` },
    ...(g.medio === undefined ? [] : [desenho('line', { class: 'medio', x1: 0, x2: 1000, y1: g.medio, y2: g.medio })]),
    ...(g.outra ? [desenho('polyline', { class: 'medio', points: g.outra })] : []),
    desenho('polyline', { points: g.linha })),
  h('div', null, h('span', null, rotulo(g.maximo)), h('span', null, rotulo(g.minimo))),
  h('p', null, h('span', null, g.inicio), h('span', null, g.fim)))];

const mesAMes = (meses, titulo = 'Quanto mudou em cada mês, em %') => meses?.length && [h('h4', null, titulo), h('div.meses', null, meses.map((m) => {
  const y = m.tamanho >= 0 ? 100 - m.tamanho : 100;
  return h('div', null, m.valor,
    desenho('svg', { viewBox: '0 0 10 200', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
      desenho('rect', { x: 1, y, width: 8, height: Math.abs(m.tamanho), fill: m.tamanho >= 0 ? '#000' : '#999' }),
      desenho('rect', { x: 0, y: 99, width: 10, height: 2, fill: '#000' })),
    m.nome);
}))];

export function desenharEdicao(edicao, jornal, aoGostar) {
  const materia = (n) => edicao.materias?.[n.materia];

  const abrir = (n) => {
    const m = materia(n);
    const link = linkSeguro(n.link);
    const gostar = (lado) => async (e) => {
      const botoes = [...e.target.parentElement.children];
      botoes.forEach((b) => { b.disabled = true; });
      if (!await aoGostar(lado, n.titulo)) botoes.forEach((b) => { b.disabled = false; });
    };
    abrirFolha(
      h('small', null, n.fonte),
      h('h2', null, n.titulo),
      m ? m.paragrafos.map((p) => h('p.texto', null, p)) : [
        n.resumo && h('p.texto', null, n.resumo),
        h('p.nota', null, 'O jornal não liberou o texto inteiro. Se você assina, abra no site.')],
      h('div.gosto', null, botao('Mais disso', gostar('mais')), botao('Menos disso', gostar('menos'))),
      link && h('a.botao.cheio.largo', { href: link, target: '_blank', rel: 'noopener noreferrer' }, 'Abrir no site'),
    );
  };

  const noticia = (n, { imagem, resumo = true } = {}) => h('button.noticia', { type: 'button', onclick: () => abrir(n) },
    imagem && foto(n.imagem),
    h('small', null, [n.fonte, n.editoria !== n.fonte && !n.fonte?.includes(n.editoria) && n.editoria].filter(Boolean).join(' · ')),
    h('h3', null, n.titulo), resumo && n.resumo && h('p', null, n.resumo));
  const abrirAtivo = (a) => abrirFolha(
    h('h2', null, a.codigo), h('p.nota', null, a.nome),
    numeros([['Preço', a.preco], ['No dia', a.dia], ['Em 12 meses', a.ano], ['Abaixo do pico', a.topo], ['Desde a compra', a.ganho]]
      .filter(([, valor]) => valor).map(([nome, valor]) => ({ nome, valor: comSeta(valor) }))),
    a.medio && h('p.explica', null, `Você pagou ${a.medio}, em média. Cada US$ 100 viraram `, h('b', null, `US$ ${cemViraram(a.ganho)}`), '.'),
    a.graficos.map((g) => grafico(g, (v) => `${a.preco.split(' ')[0]} ${v}`)),
    a.medio && h('p.nota', null, 'Linha tracejada: o preço que você pagou. Acima dela, você ganha.'),
    mesAMes(a.meses),
    h('p.nota', null, 'Só o preço, sem dividendos.'));
  const ativosDe = (nome, itens, mostrar = (v) => v) => [h('h4', null, nome),
    itens.length ? itens.map((i) => linha(i.codigo, i.nome, mostrar(i.valor))) : h('p.nota', null, 'Nenhum.')];
  /** Só fatos e as regras escolhidas na aba Carteira; nunca o que comprar ou vender. */
  const pontosDeAtencao = (p) => p && h('div.atencao', null,
    h('h3', null, 'Pontos de atenção'),
    titulo('Distância das suas metas, em pontos', p.metas),
    p.metas.map((m) => linha(m.nome, `hoje ${m.atual}, sua meta é ${m.meta}`, m.diferenca)),
    titulo('Repetição', p.repetidos),
    p.repetidos.map((r) => h('p', null, h('b', null, r.ativos.join(', ').replace(/, ([^,]*)$/, ' e $1')), ` andaram praticamente iguais em 12 meses. Juntos, são ${r.juntos} da carteira.`)),
    p.quedas && ativosDe(`Caíram mais de ${p.quedas.limite} desde a compra`, p.quedas.itens, comSeta),
    p.altas && ativosDe(`Subiram mais de ${p.altas.limite} desde a compra`, p.altas.itens, comSeta),
    p.pesados && ativosDe(`Passam de ${p.pesados.limite} da carteira`, p.pesados.itens),
    ativosDe('Os três maiores', p.maiores.itens), h('p.nota', null, `Juntos, ${p.maiores.soma} da carteira.`),
    p.custo && [ativosDe('Maiores taxas por ano', p.custo.itens),
      h('p.nota', null, `Cada US$ 100 da carteira pagam US$ ${p.custo.cemPagam} por ano em taxas.`, p.custo.semTaxa.length > 0 && ` Sem taxa anotada: ${p.custo.semTaxa.join(', ')}.`)],
    !p.metas.length && !p.quedas && !p.altas && !p.pesados && h('p', null, 'Você ainda não escolheu metas nem limites. Eles ficam na aba Carteira.'),
    h('p.nota', null, 'São fatos e regras suas, não uma recomendação de compra ou venda.'));
  const abrirAnalise = (a) => abrirFolha(
    h('h2', null, 'Sua carteira'),
    h('h4', null, 'Cada US$ 100 da sua carteira viraram'),
    numeros(a.medidas.map((m) => ({ nome: m.nome, valor: cemViraram(m.valor), nota: comSeta(m.valor) }))),
    pontosDeAtencao(a.atencao),
    mesAMes(a.semanas.map((s, i) => ({ ...s, nome: i % 2 ? s.nome : '' })), 'Quanto mudou em cada semana, em %'),
    grafico({ ...a.grafico, titulo: 'US$ 100 investidos há 12 meses' }, (v) => `US$ ${cemViraram(v)}`),
    h('p.nota', null, `Linha cheia: sua carteira, que chegou a US$ ${cemViraram(a.comparacao[0].ano)}. Tracejada: as 500 maiores empresas dos EUA (S&P 500), que chegaram a US$ ${cemViraram(a.comparacao[1].ano)}.`),
    titulo('Mais somaram em 7 dias', a.ajudou), a.ajudou.map((i) => linha(i.codigo, i.nome, emCadaCem(i.valor))),
    titulo('Mais tiraram em 7 dias', a.atrapalhou), a.atrapalhou.map((i) => linha(i.codigo, i.nome, emCadaCem(i.valor))),
    h('p.nota', null, 'Quanto cada um somou ou tirou de cada US$ 100 da carteira.'),
    titulo('Quanto US$ 100 viraram em cada carteira', a.comparacao),
    h('table.comparada', null,
      h('tr', null, ['Investidos há', '7 dias', '12 meses', '3 anos', 'Maior queda'].map((t) => h('th', null, t))),
      a.comparacao.map((l) => h('tr', null, [l.nome, cemViraram(l.semana), cemViraram(l.ano), cemViraram(l.tresAnos), comSeta(l.queda)].map((t) => h('td', null, t))))),
    h('p.nota', null, 'Acima de 100, ganhou; abaixo, perdeu. Maior queda: do ponto mais alto ao mais baixo, nos 3 anos. Permanente: ações dos EUA, títulos longos, ouro e caixa, 25% cada.'),
    titulo('Onde está o seu dinheiro', a.classes), a.classes.map((c) => linha(c.nome, null, c.valor)),
    h('p.nota', null, 'Simulação com os pesos de hoje, em dólar e com dividendos. Não é o seu retorno real.', a.aviso && ` ${a.aviso}`));
  const ativo = (a) => {
    const conteudo = linha(a.codigo, a.nome, [a.preco, h('br'), comSeta(a.dia), ' no dia', h('br'), comSeta(a.ganho ?? a.ano), a.ganho ? ' desde a compra' : ' em 12 meses']);
    return a.graficos?.length ? h('button.ativo', { type: 'button', onclick: () => abrirAtivo(a) }, conteudo) : conteudo;
  };
  const titulo = (texto, itens) => (itens?.length ? h('h4', null, texto) : null);
  const numeros = (medidas) => (medidas?.length ? h('div.numeros', null, medidas.map((m) =>
    h('div', null, h('strong', null, m.valor), h('small', null, m.nome), h('i', null, m.unidade ?? m.variacao ?? m.nota ?? m.habitual)))) : null);
  const linha = (nome, detalhe, valor) => h('div.linha', null, h('div', null, h('b', null, nome), detalhe && h('i', null, detalhe)), h('span', null, valor));
  const barras = (semana) => {
    if (!semana) return null;
    const maior = Math.max(1, ...semana.barras.map((b) => b.valor));
    const NS = 'http://www.w3.org/2000/svg';
    return [h('h4', null, semana.titulo), h('div.barras', null, semana.barras.map((b, i) => {
      const svg = document.createElementNS(NS, 'svg');
      const barra = document.createElementNS(NS, 'rect');
      const altura = (b.valor / maior) * 60;
      svg.setAttribute('viewBox', '0 0 10 60');
      svg.setAttribute('preserveAspectRatio', 'none');
      for (const [k, v] of Object.entries({ x: 0, y: 60 - altura, width: 10, height: altura, fill: i === semana.barras.length - 1 ? '#000' : '#bbb' })) barra.setAttribute(k, v);
      svg.append(barra);
      return h('div', null, b.rotulo, svg, b.dia);
    }))];
  };
  const faixas = (partes) => numeros(partes?.map((p) => ({ nome: p.nome, valor: p.minutos, unidade: 'min' })));

  const TIPOS = {
    capa: ({ manchete, principal, tambem }) => [
      noticia({ ...principal, titulo: manchete, resumo: principal.texto?.[0] }, { imagem: true }),
      titulo('Como os outros deram', principal.outras), principal.outras?.map((n) => noticia(n, { resumo: false })),
      titulo('Também hoje', tambem), tambem?.map((n) => noticia(n, { resumo: false }))],
    comparacao: ({ fatos, exclusivas }) => [
      titulo('A mesma notícia, em cada jornal', fatos),
      fatos.map((f) => h('div.fato', null, f.map((n) => noticia(n, { resumo: false })))),
      titulo('Só um publicou', exclusivas), exclusivas?.map((n) => noticia(n))],
    noticias: ({ indicadores, carteira, analise, destaque, itens }) => [
      numeros(indicadores),
      titulo('Sua carteira', carteira),
      carteira?.length && h('p.nota', null, 'Toque em um ativo para ver os gráficos.'),
      analise && h('button.ativo', { type: 'button', onclick: () => abrirAnalise(analise) },
        linha('Carteira inteira', 'análise completa', [comSeta(analise.dia), ' no dia', h('br'), comSeta(analise.semana), ' em 7 dias'])),
      carteira?.map(ativo),
      destaque && noticia(destaque, { imagem: true }), itens?.map((n) => noticia(n))],
    agenda: ({ hoje, proximos }) => [
      hoje.length ? hoje.map((e) => linha(e.titulo, e.local, e.inicio ? `${e.inicio} – ${e.fim}` : 'Dia todo')) : h('p.nota', null, 'Nenhum compromisso hoje.'),
      titulo('Vem aí', proximos), proximos.map((e) => linha(e.titulo, null, [e.dia, e.hora].filter(Boolean).join(' ')))],
    corpo: ({ sono, medidas, tabela, semana }) => [
      sono && [h('p.grande', null, sono.total), h('p.nota', null, `${sono.noite}, ${sono.detalhe}`), faixas(sono.fases)],
      numeros(medidas), barras(semana),
      tabela?.map((l) => linha(l.nome, l.habitual && l.habitual !== '–' && `habitual: ${l.habitual}`, l.valor))],
    treino: ({ resumo, medidas, zonas, semana, treinos, condicionamento }) => [
      h('p.grande', null, resumo.total), h('p.nota', null, `Em 7 dias: ${resumo.detalhe}`),
      numeros(medidas), barras(semana), titulo('Zonas cardíacas', zonas), faixas(zonas),
      titulo('Treinos recentes', treinos), treinos?.map((t) => linha(t.tipo, [t.quando, t.detalhe].filter(Boolean).join(' · '), t.duracao)),
      numeros(condicionamento)],
    almanaque: ({ frase, palavra, album }) => [
      frase && [h('h4', null, 'Frase do dia'), h('blockquote', null, frase.texto), h('b', null, frase.autor), h('p.nota', null, frase.nota)],
      palavra && [h('h4', null, 'Palavra do dia'), h('h2', null, palavra.termo), h('p', null, palavra.definicao)],
      album && [h('h4', null, 'Álbum do dia'), h('div.album', null, foto(album.imagem) ?? h('div'),
        h('div', null, h('h3', null, album.titulo), h('b', null, album.artista), h('p.nota', null, album.detalhe)))]],
  };

  return [
    h('p.nota', null, `${dia(edicao.data, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Nº ${edicao.numero}`),
    jornal.secoes.filter((s) => edicao.conteudo[s.id] && TIPOS[s.tipo]).map((s) => h('section.secao', null,
      s.tipo !== 'capa' && h('header', null, h('h1', null, s.titulo)), TIPOS[s.tipo](edicao.conteudo[s.id]))),
  ];
}
