// A edição na tela do iPhone. `leitor` sabe desenhar cada parte dela; as outras telas reaproveitam.

import { abrirFolha, botao, botoesDeLetra, emOrdem, fileira, foto, guias, h, linkSeguro, partes } from './tela.js';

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
  /** O principal de um grupo: título e o trecho que importa. Nos estudos, a conclusão. */
  const principal = (n, { imagem, fato } = {}) => h('button.principal', { type: 'button', onclick: () => (fato ? cadaJornal(fato) : abrir(n)) },
    imagem && foto(n.imagem),
    h('h2', null, n.titulo),
    n.resumo && h('p', null, n.estudo && h('b', null, 'Conclusão: '), n.resumo),
    fato ? h('small', null, `Veja como ${fato.length} jornais deram ›`) : origem(n));
  /** Os outros: só o título e de onde veio. */
  const curta = (n, fato) => h('button.curta', { type: 'button', onclick: () => (fato ? cadaJornal(fato) : abrir(n)) },
    h('h3', null, n.titulo), fato ? h('small', null, `${fato.length} jornais deram ›`) : origem(n));
  const grupo = (nome, itens, opcoes) => itens.length > 0 && h('section.grupo-lido', null, nome && h('h4', null, nome), principal(itens[0], opcoes), itens.slice(1).map((n) => curta(n)));

  const filme = (f) => [titulo('Filme do dia'), h('div.album.filme', null, foto(f.imagem) ?? h('div'),
    h('div', null, h('h3', null, f.titulo), h('b', null, f.diretor), h('p.nota', null, f.detalhe), h('p', null, f.resumo), h('p.nota', null, f.motivo),
      acoes.viFilme && botao('Já vi', async (e) => { const b = e.currentTarget; b.disabled = true; if (await acoes.viFilme(f)) b.textContent = 'Já vi ✓'; else b.disabled = false; })))];
  const aula = (a) => h('section.grupo-lido', null, h('h4', null, 'Aula de hoje'), curta(a));

  const abrirFilme = (f) => abrirFolha(filme(f));

  /** Os blocos de cada tipo de seção, com os mesmos nomes do Kindle. */
  const TIPOS = {
    capa: ({ manchete, principal, tambem }) => ({
      principal: noticia(mancheteDe({ manchete, principal }), { imagem: true }),
      outras: principal.outras?.length && [titulo('Como os outros deram'), principal.outras.map((n) => noticia(n))],
      tambem: tambem?.length && [titulo('Também hoje'), tambem.map((n) => noticia(n))] }),
    comparacao: ({ fatos, exclusivas }) => ({
      fatos: fatos?.length && h('section.grupo-lido', null, h('h4', null, 'A mesma notícia, em cada jornal'), principal(fatos[0][0], { imagem: true, fato: fatos[0] }), fatos.slice(1).map((f) => curta(f[0], f))),
      exclusivas: exclusivas?.length && grupo('Só um publicou', exclusivas) }),
    noticias: ({ indicadores, carteira, aula: a, grupos, chamada, destaque, itens }) => ({
      indicadores: numeros(indicadores),
      carteira: carteira?.length && acoes.ir && botao('Ver sua carteira', () => acoes.ir('carteira'), '.largo'),
      aula: a && aula(a),
      grupos: grupos?.map((g) => grupo(g.nome, g.itens)),
      noticias: (destaque || itens?.length > 0) && grupo(chamada, [destaque, ...(itens ?? [])].filter(Boolean), { imagem: true }) }),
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
  return { abrir, noticia, principal, curta, abrirFilme, aula, TIPOS, blocos };
}

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/** Uma linha que resume as seções de dados; o conteúdo abre no toque. */
const RESUMOS = {
  corpo: ({ sono }) => sono && `${sono.total} de sono`,
  treino: ({ resumo }) => `${resumo.total} em 7 dias`,
  agenda: ({ hoje }) => (hoje.length ? plural(hoje.length, 'compromisso', 'compromissos') : 'Nada marcado hoje'),
  almanaque: ({ frase, palavra, filme, album }) => [frase && 'frase', palavra && 'palavra', filme && 'filme', album && 'álbum'].filter(Boolean).join(', '),
};

/** O que abre a seção no resumo e quantos itens ela tem ao todo. */
function resumoDe(s, dados) {
  const tem = (bloco) => !s.ocultar?.includes(bloco);
  if (s.tipo === 'comparacao') {
    const fatos = tem('fatos') ? dados.fatos ?? [] : [];
    return [...fatos.map((fato) => ({ n: fato[0], fato })), ...(tem('exclusivas') ? dados.exclusivas ?? [] : []).map((n) => ({ n }))];
  }
  const grupos = tem('grupos') ? dados.grupos ?? [] : [];
  return [...grupos.flatMap((g) => g.itens.slice(0, 1)), ...grupos.flatMap((g) => g.itens.slice(1)), ...(tem('noticias') ? [dados.destaque, ...(dados.itens ?? [])] : [])]
    .filter(Boolean).map((n) => ({ n }));
}

let aberta = 'resumo';

/** Uma seção por vez; o resumo junta o principal de todas. */
export function telaDaEdicao(edicao, jornal, acoes, redesenhar) {
  const { TIPOS, blocos, noticia, principal, curta } = leitor(edicao, acoes);
  const secoes = jornal.secoes.filter((s) => edicao.conteudo[s.id] && TIPOS[s.tipo]);
  const deLer = secoes.filter((s) => s.tipo !== 'capa' && !RESUMOS[s.tipo]);
  const deVer = secoes.filter((s) => RESUMOS[s.tipo]);
  const capa = secoes.find((s) => s.tipo === 'capa');
  if (!secoes.some((s) => s.id === aberta)) aberta = 'resumo';
  const abrir = (id) => { aberta = id; redesenhar(); };
  const barra = guias([['resumo', 'Resumo'], ...[capa, ...deLer, ...deVer].filter(Boolean).map((s) => [s.id, s.titulo])], aberta, abrir);
  const ver = (id) => { abrir(id); scrollTo(0, 0); };

  const secao = secoes.find((s) => s.id === aberta);
  if (secao) return [barra, h('div.aberta-secao', null, blocos(secao))];
  return [barra,
    capa && noticia(mancheteDe(edicao.conteudo[capa.id]), { imagem: !capa.ocultar?.includes('foto') }),
    deLer.map((s) => {
      const itens = resumoDe(s, edicao.conteudo[s.id]);
      if (!itens.length) return fileira(s.titulo, null, () => ver(s.id));
      const [primeiro, ...outros] = itens;
      return h('section.secao', null, h('h1', null, s.titulo),
        principal(primeiro.n, { fato: primeiro.fato }),
        outros.slice(0, 2).map(({ n, fato }) => curta(n, fato)),
        botao(itens.length > 3 ? `Ver tudo (${itens.length})` : 'Ver tudo', () => ver(s.id), '.largo'));
    }),
    deVer.length > 0 && h('section.secao', null, h('h4', null, 'O seu dia'), deVer.map((s) => fileira(s.titulo, RESUMOS[s.tipo](edicao.conteudo[s.id]), () => ver(s.id)))),
  ];
}
