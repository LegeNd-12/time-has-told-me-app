// A edição na tela do iPhone. `leitor` sabe desenhar cada parte dela; as outras telas reaproveitam.

import { abrirFolha, botao, botoesDeLetra, emOrdem, fileira, foto, h, linkSeguro, partes } from './tela.js';

const dia = (iso, opcoes) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', opcoes);
export const diaCurto = (iso) => dia(iso, { weekday: 'short', day: 'numeric', month: 'short' }).replaceAll('.', '');
export const diaLongo = (iso) => dia(iso, { weekday: 'long', day: 'numeric', month: 'long' });

export const titulo = (texto, itens = [1]) => (itens?.length ? h('h4', null, texto) : null);
export const mancheteDe = ({ manchete, principal }) => ({ ...principal, titulo: manchete, resumo: principal.texto?.[0] });
export const linha = (nome, detalhe, valor) => h('div.linha', null, h('div', null, h('b', null, nome), detalhe && h('i', null, detalhe)), h('span', null, valor));
export const numeros = (medidas) => (medidas?.length ? h('div.numeros', null, medidas.map((m) =>
  h('div', null, h('strong', null, m.valor), h('small', null, m.nome), h('i', null, m.unidade ?? m.variacao ?? m.nota ?? m.habitual)))) : null);
const emHoras = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`);
const faixas = (lista) => lista?.length && partes(lista.map((p) => ({ nome: p.nome, valor: emHoras(p.minutos), tamanho: p.minutos })));
const minutosDeLeitura = (texto) => Math.max(1, Math.round(texto.join(' ').split(/\s+/).length / 200));

/** Matéria aberta. `texto` são os parágrafos, quando o jornal liberou. */
export function abrirMateria(n, texto, { gostar, guardar, guardada }) {
  const link = linkSeguro(n.link);
  const opinar = (lado) => async (e) => {
    const botoes = [...e.currentTarget.parentElement.children];
    botoes.forEach((b) => { b.disabled = true; });
    if (!await gostar(lado, n.titulo)) botoes.forEach((b) => { b.disabled = false; });
  };
  const nome = () => (guardada(n) ? 'Guardada ✓' : 'Guardar');
  abrirFolha(
    h('div.alto', null, h('small', null, n.fonte, texto && ` · ${minutosDeLeitura(texto)} min de leitura`), botoesDeLetra()),
    h('h2', null, n.titulo),
    texto ? texto.map((p) => h('p.texto', null, p)) : [
      n.resumo && h('p.texto', null, n.resumo),
      h('p.nota', null, 'O jornal não liberou o texto inteiro. Se você assina, abra no site.')],
    link && botao(nome(), async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      await guardar(n, texto);
      b.textContent = nome();
      b.disabled = false;
    }, '.largo'),
    h('div.gosto', null, botao('Mais disso', opinar('mais')), botao('Menos disso', opinar('menos'))),
    link && h('a.botao.cheio.largo', { href: link, target: '_blank', rel: 'noopener noreferrer' }, 'Abrir no site'));
}

/** `acoes`: gostar, guardar e guardada, de app.js; `ir`, para mudar de tela. */
export function leitor(edicao, acoes) {
  const abrir = (n) => abrirMateria(n, edicao.materias?.[n.materia]?.paragrafos, acoes);
  const origem = (n) => h('small', null, [n.fonte, n.editoria !== n.fonte && !n.fonte?.includes(n.editoria) && n.editoria].filter(Boolean).join(' · '));
  /** Título e o começo do texto. A foto vai grande no alto ou pequena ao lado. */
  const noticia = (n, { imagem } = {}) => h(`button.noticia${imagem ? '.aberta' : ''}`, { type: 'button', onclick: () => abrir(n) },
    imagem && foto(n.imagem),
    h('span', null, origem(n), h('h3', null, n.titulo), n.resumo && h('p', null, n.resumo)),
    !imagem && foto(n.imagem));

  const cadaJornal = (fato) => abrirFolha(h('h1', null, 'Em cada jornal'), fato.map((n) => noticia(n)));
  /** Um cartão por assunto, para passar com o dedo. */
  const carta = ({ n, area, fato }) => h('button.carta', { type: 'button', onclick: () => (fato ? cadaJornal(fato) : abrir(n)) },
    foto(n.imagem),
    area && h('span.etiqueta', null, area),
    !n.estudo && origem(n),
    h('h3', null, n.titulo),
    n.estudo && n.resumo && h('small', null, 'Conclusão'),
    n.resumo && h('p', null, n.resumo),
    h('b.pe', null, fato ? `Ver como ${fato.length} jornais deram ›` : n.estudo ? n.fonte : 'Ler ›'));

  const filme = (f) => [titulo('Filme do dia'), h('div.album.filme', null, foto(f.imagem) ?? h('div'),
    h('div', null, h('h3', null, f.titulo), h('b', null, f.diretor), h('p.nota', null, f.detalhe), h('p', null, f.resumo), h('p.nota', null, f.motivo),
      acoes.viFilme && botao('Já vi', async (e) => { const b = e.currentTarget; b.disabled = true; if (await acoes.viFilme(f)) b.textContent = 'Já vi ✓'; else b.disabled = false; })))];
  const aula = (a) => h('button.noticia.aula', { type: 'button', onclick: () => abrir(a) },
    h('span.etiqueta', null, 'Aula de hoje'), h('h3', null, a.titulo), h('small', null, a.fonte));

  const abrirFilme = (f) => abrirFolha(filme(f));

  /** Os blocos de cada tipo de seção, com os mesmos nomes do Kindle. */
  const TIPOS = {
    capa: ({ manchete, principal, tambem }) => ({
      principal: noticia(mancheteDe({ manchete, principal }), { imagem: true }),
      outras: principal.outras?.length && [titulo('Como os outros deram'), principal.outras.map((n) => noticia(n))],
      tambem: tambem?.length && [titulo('Também hoje'), tambem.map((n) => noticia(n))] }),
    comparacao: ({ fatos, exclusivas }) => ({
      fatos: fatos?.length && [titulo('A mesma notícia, em cada jornal'), fatos.map((f) => h('details.fato', null, h('summary', null, h('b', null, f[0].titulo), h('small', null, `${f.length} jornais`)), f.map((n) => noticia(n))))],
      exclusivas: exclusivas?.length && [titulo('Só um publicou'), exclusivas.map((n) => noticia(n))] }),
    noticias: ({ indicadores, carteira, aula: a, grupos, chamada, destaque, itens }) => ({
      indicadores: numeros(indicadores),
      carteira: carteira?.length && acoes.ir && botao('Ver sua carteira', () => acoes.ir('carteira'), '.largo'),
      aula: a && aula(a),
      grupos: grupos?.map((g) => [titulo(g.nome), g.itens.map((n) => noticia(n))]),
      noticias: (destaque || itens?.length > 0) && [titulo(chamada), destaque && noticia(destaque, { imagem: true }), itens?.map((n) => noticia(n))] }),
    agenda: ({ hoje, proximos }) => ({
      hoje: hoje.length ? hoje.map((e) => linha(e.titulo, e.local, e.inicio ? `${e.inicio} – ${e.fim}` : 'Dia todo')) : h('p.nota', null, 'Nenhum compromisso hoje.'),
      proximos: proximos?.length && [titulo('Vem aí'), proximos.map((e) => linha(e.titulo, null, [e.dia, e.hora].filter(Boolean).join(' ')))] }),
    corpo: ({ sono, medidas, tabela }) => ({
      sono: sono && [h('p.grande', null, sono.total), h('p.nota', null, `${sono.noite}, ${sono.detalhe}`)],
      fases: faixas(sono?.fases),
      medidas: numeros(medidas),
      detalhe: tabela?.map((l) => linha(l.nome, l.habitual && l.habitual !== '–' && `habitual: ${l.habitual}`, l.valor)) }),
    treino: ({ resumo, medidas, zonas, treinos, condicionamento }) => ({
      resumo: [h('p.grande', null, resumo.total), h('p.nota', null, `em 7 dias: ${resumo.detalhe}`, resumo.habitual && h('br'), resumo.habitual)],
      medidas: numeros(medidas),
      zonas: zonas?.length && [titulo('Zonas cardíacas'), faixas(zonas)],
      treinos: treinos?.length && [titulo('Treinos recentes'), treinos.map((t) => linha(t.tipo, [t.quando, t.detalhe].filter(Boolean).join(' · '), t.duracao))],
      condicionamento: numeros(condicionamento) }),
    almanaque: ({ frase, palavra, album, filme: f }) => ({
      frase: frase && [titulo('Frase do dia'), h('blockquote', null, frase.texto), h('b', null, frase.autor), h('p.nota', null, frase.nota)],
      palavra: palavra && [titulo('Palavra do dia'), h('h2', null, palavra.termo), h('p', null, palavra.definicao)],
      filme: f && filme(f),
      album: album && [titulo('Álbum do dia'), h('div.album', null, foto(album.imagem) ?? h('div'),
        h('div', null, h('h3', null, album.titulo), h('b', null, album.artista), h('p.nota', null, album.detalhe)))] }),
  };
  const blocos = (s) => {
    const partes = TIPOS[s.tipo](edicao.conteudo[s.id]);
    return emOrdem(partes, s).map((nome) => partes[nome]);
  };
  return { abrir, noticia, carta, abrirFilme, aula, TIPOS, blocos };
}

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/** Uma linha que resume as seções de dados; o conteúdo abre no toque. */
const RESUMOS = {
  corpo: ({ sono }) => sono && `${sono.total} de sono`,
  treino: ({ resumo }) => `${resumo.total} em 7 dias`,
  agenda: ({ hoje }) => (hoje.length ? plural(hoje.length, 'compromisso', 'compromissos') : 'Nada marcado hoje'),
  almanaque: ({ frase, palavra, filme, album }) => [frase && 'frase', palavra && 'palavra', filme && 'filme', album && 'álbum'].filter(Boolean).join(', '),
};

/** Tudo o que a seção tem, um cartão para cada, os mais importantes primeiro. */
function cartasDe(s, dados) {
  const tem = (bloco) => !s.ocultar?.includes(bloco);
  if (s.tipo === 'comparacao') return [...(tem('fatos') ? dados.fatos ?? [] : []).map((fato) => ({ n: fato[0], fato })), ...(tem('exclusivas') ? dados.exclusivas ?? [] : []).map((n) => ({ n, area: 'Só um publicou' }))];
  const grupos = (tem('grupos') ? dados.grupos ?? [] : []).map((g) => g.itens.map((n) => ({ n, area: g.nome })));
  const soltas = (tem('noticias') ? [dados.destaque, ...(dados.itens ?? [])] : []).filter(Boolean).map((n) => ({ n }));
  return [...grupos.flatMap((g) => g.slice(0, 1)), ...grupos.flatMap((g) => g.slice(1)), ...soltas];
}

export function telaDaEdicao(edicao, jornal, acoes) {
  const { TIPOS, blocos, noticia, carta } = leitor(edicao, acoes);
  return jornal.secoes.filter((s) => edicao.conteudo[s.id] && TIPOS[s.tipo]).map((s) => {
    const dados = edicao.conteudo[s.id];
    if (s.tipo === 'capa') {
      const mais = Object.values(TIPOS.capa(dados)).slice(1).some(Boolean);
      return h('section.secao', null, noticia(mancheteDe(dados), { imagem: !s.ocultar?.includes('foto') }),
        mais && fileira('Mais da capa', 'como os outros jornais deram', () => abrirFolha(h('h1', null, 'Capa'), blocos({ ...s, ocultar: [...(s.ocultar ?? []), 'principal'] }))));
    }
    const abrir = () => abrirFolha(h('h1', null, s.titulo), blocos(s));
    if (RESUMOS[s.tipo]) return fileira(s.titulo, RESUMOS[s.tipo](dados), abrir);
    const cartas = cartasDe(s, dados);
    return h('section.secao', null,
      h('button.titulo', { type: 'button', onclick: abrir }, h('h1', null, s.titulo), h('span', null, cartas.length > 1 ? `Ver os ${cartas.length} ›` : 'Ver tudo ›')),
      cartas.length > 0 && h('div.trilho', null, cartas.map(carta)));
  });
}
