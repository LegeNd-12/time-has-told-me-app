// A edição na tela do iPhone.

import { botao, foto, h, linkSeguro } from './tela.js';

const folha = document.querySelector('#folha');
const dia = (iso, opcoes) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', opcoes);
export const diaCurto = (iso) => dia(iso, { weekday: 'short', day: 'numeric', month: 'short' }).replaceAll('.', '');

export function abrirFolha(...conteudo) {
  folha.replaceChildren(h('div', null, h('div.fechar', null, botao('‹ Voltar', () => folha.close())), conteudo));
  if (!folha.open) folha.showModal();
  folha.scrollTop = 0;
}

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
    noticias: ({ indicadores, carteira, destaque, itens }) => [
      numeros(indicadores),
      titulo('Sua carteira', carteira),
      carteira?.map((a) => linha(a.codigo, a.nome, `${a.preco} · dia ${a.dia} · ano ${a.ano}`)),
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
