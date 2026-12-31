// Telas de ajuste. Cada uma muda `config` e chama `mudou()`; quem salva é app.js.

import { BLOCOS_DE_HOJE } from './hoje.js';
import { abrirMateria } from './ler.js';
import { avisar, botao, campo, chaveLiga, contador, emOrdem, fileira, h, juntar, listaDeTextos, opcao, seletor, setas } from './tela.js';

const numerosDe = (de, ate) => Array.from({ length: ate - de + 1 }, (_, i) => de + i);

/* O que cada tipo de seção tem: blocos, quantidades e números que dá para esconder. */
const BLOCOS = {
  capa: { foto: 'Foto', outras: 'Como os outros deram', tambem: 'Também hoje', agenda: 'O dia pela frente' },
  comparacao: { fatos: 'A mesma notícia, em cada jornal', exclusivas: 'Só um publicou' },
  economia: { indicadores: 'Dólar, euro, Selic e IPCA', carteira: 'Sua carteira', aula: 'Aula de hoje', noticias: 'Notícias de economia' },
  agenda: { hoje: 'Compromissos de hoje', semana: 'Sua semana', proximos: 'Vem aí' },
  corpo: { sono: 'Total da noite', fases: 'Fases do sono', medidas: 'Números principais', semana: 'Gráfico de 7 noites', detalhe: 'Em detalhe', tendencia: 'Gráficos de 28 dias' },
  treino: { resumo: 'Total da semana', medidas: 'Números principais', semana: 'Passos em 7 dias', zonas: 'Zonas cardíacas', treinos: 'Treinos recentes', condicionamento: 'Condicionamento', tendencia: 'Gráficos de 28 dias' },
  almanaque: { frase: 'Frase do dia', palavra: 'Palavra do dia', filme: 'Filme do dia', album: 'Álbum do dia' },
};
const QUANTIDADES = {
  capa: [['outras', 'Outros jornais na manchete', 4, [0, 6]]],
  mundo: [['fatos', 'Assuntos comparados', 4, [1, 10]], ['jornaisPorFato', 'Jornais em cada assunto', 4, [2, 8]], ['quantidade', 'Notícias que só um deu', 8, [0, 20]]],
  economia: [['quantidade', 'Notícias na lista', 5, [0, 15]]],
  agenda: [['minimo', 'Compromissos para ter página própria', 2, [1, 6]]],
};
const NUMEROS = {
  economia: ['Dólar', 'Euro', 'Selic', 'IPCA'],
  corpo: ['Nota do sono', 'FC em repouso', 'VFC', 'Body Battery', 'Sono ideal', 'Acordado', 'Despertares', 'Profundo', 'REM', 'FC dormindo', 'Respiração', 'Oxigênio', 'Estresse à noite', 'Cochilos', 'VFC semanal', 'Estresse ontem'],
  treino: ['Passos ontem', 'Kcal ativas', 'Andares ontem', 'Min. intensos', 'VO₂ máximo', 'Idade física', 'Peso', 'Gordura'],
};
const GRAFICOS = {
  sono: 'Horas de sono', nota: 'Nota do sono', profundo: 'Sono profundo', rem: 'Sono REM', leve: 'Sono leve', acordado: 'Tempo acordado', dormiu: 'Hora de dormir', acordou: 'Hora de acordar', respiracao: 'Respiração', oxigenio: 'Oxigênio',
  vfc: 'VFC', repouso: 'FC em repouso', energia: 'Body Battery', estresse: 'Estresse', passos: 'Passos', kcal: 'Calorias ativas', andares: 'Andares', intensos: 'Minutos intensos', treino: 'Tempo de treino', peso: 'Peso',
};

const alternar = (dono, chave, nome, mostrar) => {
  const fora = (dono[chave] ?? []).filter((n) => n !== nome);
  dono[chave] = mostrar ? fora : [...fora, nome];
};

/** Blocos com chave e setas. A capa tem desenho fixo, então nela só dá para tirar. */
function editorDeBlocos(dono, nomes, mudou, comOrdem = true) {
  const ordem = emOrdem(nomes, { ordem: dono.ordem });
  return h('div.grupo', null, h('span.rotulo', null, 'O que aparece'), ordem.map((id, i) => h(`div.item${dono.ocultar?.includes(id) ? '.apagada' : ''}`, null,
    h('span.nome', null, nomes[id]),
    comOrdem && setas(ordem, i, nomes[id], () => { dono.ordem = ordem; mudou(); }),
    chaveLiga(!dono.ocultar?.includes(id), (v) => { alternar(dono, 'ocultar', id, v); mudou(); }, nomes[id]))));
}

/* Seções */

function telaSecoes({ config, mudou, redesenhar, ir }) {
  const { secoes } = config.jornal;
  const refazer = () => { mudou(); redesenhar(); };
  return [
    h('p.nota', null, 'Toque no nome para mudar tudo dentro dela. As setas mudam a ordem, no Kindle e aqui.'),
    secoes.map((s, i) => h(`div.cabeca.item${s.ativa ? '' : '.apagada'}`, null,
      h('button.nome', { type: 'button', onclick: () => ir('ajustes', `secao:${s.id}`) }, s.titulo, s.tipo === 'capa' && h('small', null, 'sempre a primeira')),
      s.tipo !== 'capa' && [setas(secoes, i, s.titulo, refazer, 1), chaveLiga(s.ativa, (v) => { s.ativa = v; refazer(); }, s.titulo)])),
    h('div.bloco', null, h('h3', null, 'Nova seção'),
      h('p.nota', null, 'Escolha um assunto, os jornais e as palavras que a notícia precisa ter.'),
      juntar('Nome da seção', (nome) => {
        const id = `minha-${nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
        if (id === 'minha-') return 'Use letras no nome.';
        if (secoes.some((s) => s.id === id)) return 'Já existe uma seção com esse nome.';
        secoes.push({ id, tipo: 'noticias', minha: true, ativa: true, titulo: nome, linhaFina: '', chamada: 'Destaques', palavras: [], temas: [], quantidade: 6 });
        config.fontes[id] = [];
        mudou();
        ir('ajustes', `secao:${id}`);
      })),
  ];
}

/** Jornais já cadastrados, para usar na seção nova com um toque. */
function jornaisDaSecao(config, id, refazer) {
  const usados = config.fontes[id] ??= [];
  const outros = [...config.fontes.mundo, ...config.fontes.economia].filter((f, i, l) => l.findIndex((g) => g.feed === f.feed) === i);
  return [h('div.grupo', null, h('span.rotulo', null, 'Jornais desta seção'),
    outros.map((f) => opcao(f.nome, usados.some((u) => u.feed === f.feed), (v) => {
      if (v) usados.push({ nome: f.nome, idioma: f.idioma, ativa: true, feed: f.feed });
      else usados.splice(usados.findIndex((u) => u.feed === f.feed), 1);
      refazer();
    }))),
  jornais(usados.filter((u) => !outros.some((f) => f.feed === u.feed)), refazer, () => {}, usados)];
}

function telaSecao({ config, mudou, redesenhar, ir }, id) {
  const { secoes } = config.jornal;
  const s = secoes.find((x) => x.id === id);
  if (!s) return h('p.nota', null, 'Essa seção não existe mais.');
  const refazer = () => { mudou(); redesenhar(); };
  const nomes = BLOCOS[s.id] ?? (s.minha ? null : BLOCOS[s.tipo]);
  const quantidades = s.minha ? [['quantidade', 'Notícias', 6, [1, 20]]] : QUANTIDADES[s.id] ?? [];
  return [
    s.tipo !== 'capa' && [
      campo('Título', s.titulo, (v) => { s.titulo = v; mudou(); }),
      campo('Frase ao lado do título', s.linhaFina, (v) => { s.linhaFina = v; mudou(); }, { linhas: true })],
    s.id === 'ciencia' && [botao('Áreas de estudo', () => ir('ajustes', 'areas'), '.largo'), botao('Revistas científicas', () => ir('ajustes', 'fontes:area'), '.largo')],
    nomes && editorDeBlocos(s, nomes, refazer, s.tipo !== 'capa'),
    quantidades.length > 0 && h('div.grupo', null, h('span.rotulo', null, 'Quantidades'),
      quantidades.map(([chave, nome, padrao, faixa]) => contador(nome, s[chave] ?? padrao, faixa, (v) => { s[chave] = v; mudou(); }))),
    s.minha && listaDeTextos('Só notícias com uma destas palavras (vazio: todas)', s.palavras ??= [], 'Palavra', refazer),
    s.temas && listaDeTextos('Assuntos que sobem', s.temas, 'Novo assunto', refazer),
    NUMEROS[s.id] && h('details', null, h('summary', null, 'Escolher cada número'), NUMEROS[s.id].map((nome) =>
      opcao(nome, !s.ocultar?.includes(nome), (v) => { alternar(s, 'ocultar', nome, v); mudou(); }))),
    s.minha && [jornaisDaSecao(config, s.id, refazer),
      botao('Apagar esta seção', () => {
        if (!confirm(`Apagar ${s.titulo}?`)) return;
        secoes.splice(secoes.indexOf(s), 1);
        delete config.fontes[s.id];
        mudou();
        history.back();
      }, '.largo')],
  ];
}

/* Áreas de estudo */

function telaAreas({ config, mudou, redesenhar, ir }) {
  const secao = config.jornal.secoes.find((s) => s.id === 'ciencia');
  const areas = secao.areas ??= [];
  const refazer = () => { mudou(); redesenhar(); };
  return [
    h('p.nota', null, 'O Laboratório procura, em cada área, os estudos mais novos e mais fortes. Um estudo já publicado não volta.'),
    areas.map((a, i) => h(`div.cabeca.item${a.ativa === false ? '.apagada' : ''}`, null,
      h('button.nome', { type: 'button', onclick: () => ir('ajustes', `area:${i}`) }, a.nome, h('small', null, `até ${a.quantidade ?? 3} por dia`)),
      setas(areas, i, a.nome, refazer),
      chaveLiga(a.ativa !== false, (v) => { if (v) delete a.ativa; else a.ativa = false; refazer(); }, a.nome))),
    h('div.bloco', null, h('h3', null, 'Nova área'), juntar('Nome, como "Sono e insônia"', (nome) => {
      if (areas.some((a) => a.nome === nome)) return 'Essa área já existe.';
      areas.push({ nome, quantidade: 3, assuntos: [], temas: [] });
      mudou();
      ir('ajustes', `area:${areas.length - 1}`);
    })),
    botao('Revistas científicas', () => ir('ajustes', 'fontes:area'), '.largo'),
  ];
}

function telaArea({ config, mudou, redesenhar }, posicao) {
  const areas = config.jornal.secoes.find((s) => s.id === 'ciencia').areas ?? [];
  const a = areas[Number(posicao)];
  if (!a) return h('p.nota', null, 'Essa área não existe mais.');
  const refazer = () => { mudou(); redesenhar(); };
  const base = config.fontes.ciencia[a.base ?? 'area'].periodicos.filter((p) => p.ativa !== false);
  return [
    campo('Nome', a.nome, (v) => { a.nome = v; mudou(); }),
    contador('Estudos por dia', a.quantidade ?? 3, [0, 10], (v) => { a.quantidade = v; mudou(); }),
    seletor('Procurar nas revistas de', a.base ?? 'area', [['area', 'Psicologia'], ['saude', 'Saúde geral']], (v) => { if (v === 'area') delete a.base; else a.base = v; delete a.revistas; refazer(); }),
    opcao('Aceitar textos de opinião e teoria', Boolean(a.debate), (v) => { if (v) a.debate = true; else delete a.debate; mudou(); }),
    listaDeTextos('Palavras do estudo, em inglês', a.assuntos ??= [], 'insomnia', refazer),
    h('p.nota', null, 'O estudo precisa ter pelo menos uma. Sem nenhuma, vale tudo o que sair nas revistas.'),
    listaDeTextos('O que sobe primeiro, com suas palavras', a.temas ??= [], 'tratamento da insônia', refazer),
    h('details', null, h('summary', null, a.revistas?.length ? `Só ${a.revistas.length} revistas` : 'Todas as revistas'), base.map((p) => opcao(p.nome, Boolean(a.revistas?.includes(p.nome)), (v) => {
      a.revistas = v ? [...(a.revistas ?? []), p.nome] : a.revistas.filter((n) => n !== p.nome);
      if (!a.revistas.length) delete a.revistas;
      mudou();
    })), h('p.nota', null, 'Nenhuma marcada: procura em todas.')),
    botao('Apagar esta área', () => { if (confirm(`Apagar ${a.nome}?`)) { areas.splice(areas.indexOf(a), 1); mudou(); history.back(); } }, '.largo'),
  ];
}

/* Fontes */

const PESOS = [[2, 'Muito importante'], [1.5, 'Importante'], [1, 'Normal'], [0.5, 'Pouco']];

/** `todos` é a lista completa, quando só uma parte dela aparece. */
function jornais(lista, mudou, redesenhar, todos = lista) {
  const novo = { nome: '', feed: '', idioma: 'pt' };
  return [
    h('p.nota', null, 'Jornal preferido tem mais peso na escolha das notícias.'),
    lista.map((f) => h('div.bloco', null,
      h(`div.cabeca${f.ativa ? '' : '.apagada'}`, null, h('span.nome', null, f.nome),
        botao('✕', () => { if (confirm(`Tirar ${f.nome}?`)) { todos.splice(todos.indexOf(f), 1); mudou(); redesenhar(); } }, '.miudo', { 'aria-label': `Tirar ${f.nome}` }),
        chaveLiga(f.ativa, (v) => { f.ativa = v; mudou(); redesenhar(); }, f.nome)),
      f.ativa && opcao('Preferido', Boolean(f.base), (v) => { if (v) f.base = true; else delete f.base; mudou(); }))),
    h('div.bloco', null, h('h3', null, 'Novo jornal'),
      h('p.nota', null, 'Precisa do endereço do feed (RSS) do jornal. Se ele não funcionar, o jornal só não aparece.'),
      campo('Nome', '', (v) => { novo.nome = v.trim(); }),
      campo('Endereço do feed', '', (v) => { novo.feed = v.trim(); }, { type: 'url', inputmode: 'url', autocapitalize: 'none', placeholder: 'https://' }),
      seletor('Idioma', 'pt', [['pt', 'Português'], ['en', 'Inglês']], (v) => { novo.idioma = v; }),
      botao('Adicionar', () => {
        if (!novo.nome || !/^https:\/\/\S+\.\S+/.test(novo.feed)) return avisar('Falta o nome ou um endereço que comece com https://');
        if (todos.some((f) => f.feed === novo.feed || f.nome === novo.nome)) return avisar('Esse jornal já está na lista.');
        todos.push({ nome: novo.nome, idioma: novo.idioma, ativa: true, feed: novo.feed });
        mudou();
        redesenhar();
      }, '.largo')),
  ];
}

async function existeNoPubmed(nome) {
  const busca = new URLSearchParams({ db: 'pubmed', retmode: 'json', retmax: 0, term: `"${nome}"[jour]` });
  const resposta = await fetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?${busca}`);
  return Number((await resposta.json()).esearchresult.count) > 0;
}

function periodicos(parte, mudou, redesenhar) {
  const lista = parte.periodicos;
  return [
    seletor('Procurar estudos dos últimos', parte.dias, [[7, '7 dias'], [14, '14 dias'], [30, '30 dias'], [45, '45 dias'], [60, '60 dias'], [90, '90 dias']], (v) => { parte.dias = Number(v); mudou(); }),
    lista.map((p, i) => h('div.bloco', null,
      h(`div.cabeca${p.ativa === false ? '.apagada' : ''}`, null, h('span.nome', null, p.nome),
        botao('✕', () => { if (confirm(`Tirar ${p.nome}?`)) { lista.splice(i, 1); mudou(); redesenhar(); } }, '.miudo', { 'aria-label': `Tirar ${p.nome}` }),
        chaveLiga(p.ativa !== false, (v) => { if (v) delete p.ativa; else p.ativa = false; mudou(); redesenhar(); }, p.nome)),
      p.ativa !== false && seletor('Peso', p.peso, PESOS, (v) => { p.peso = Number(v); mudou(); }))),
    h('div.bloco', null, h('h3', null, 'Nova revista'),
      h('p.nota', null, 'Escreva o nome em inglês. Eu confiro no PubMed antes de adicionar.'),
      juntar('Nome da revista', async (nome) => {
        const limpo = nome.replaceAll('"', '');
        if (lista.some((p) => [p.nome, p.pubmed].some((n) => n.toLowerCase() === limpo.toLowerCase()))) return 'Essa revista já está na lista.';
        try {
          if (!await existeNoPubmed(limpo)) return 'O PubMed não conhece essa revista. Confira o nome.';
        } catch {
          return 'Não consegui consultar o PubMed agora.';
        }
        lista.push({ nome: limpo, pubmed: limpo, peso: 1 });
        mudou();
        redesenhar();
      })),
  ];
}

const FONTES = { mundo: 'Mundo', economia: 'Economia', area: 'Psicologia', saude: 'Saúde' };

function telaFontes({ config: { fontes }, mudou, redesenhar, trocar }, grupo = 'mundo') {
  return [
    h('div.trocar', null, Object.entries(FONTES).map(([id, nome]) => botao(nome, () => trocar(`fontes:${id}`), '', { 'aria-pressed': String(grupo === id) }))),
    ['area', 'saude'].includes(grupo) ? periodicos(fontes.ciencia[grupo], mudou, redesenhar) : jornais(fontes[grupo], mudou, redesenhar),
  ];
}

/* Seu gosto */

const telaGosto = ({ config: { preferencias }, mudou, redesenhar }) => [
  h('p.nota', null, 'Notícias parecidas com estes exemplos sobem ou somem. "Mais disso" e "Menos disso", nas matérias, entram aqui.'),
  listaDeTextos('Quero mais', preferencias.mais, 'Assunto ou exemplo', () => { mudou(); redesenhar(); }),
  listaDeTextos('Quero menos', preferencias.menos, 'Assunto ou exemplo', () => { mudou(); redesenhar(); })];

const telaMusica = ({ config: { musica }, mudou, redesenhar }) => [
  h('p.nota', null, 'O álbum do dia parte destes artistas.'),
  listaDeTextos(null, musica.artistas, 'Nome do artista', () => { mudou(); redesenhar(); })];

async function procurarFilmes(texto) {
  const busca = new URLSearchParams({ action: 'wbsearchentities', search: texto, language: 'pt', uselang: 'pt', type: 'item', limit: 20, format: 'json', origin: '*' });
  const { search } = await (await fetch(`https://www.wikidata.org/w/api.php?${busca}`)).json();
  return search.filter((f) => /\b(filme|film|movie|longa)/i.test(f.description ?? '')).slice(0, 8);
}

function telaFilmes({ config: { filmes }, mudou, redesenhar }) {
  const refazer = () => { mudou(); redesenhar(); };
  const achados = h('div', { 'aria-live': 'polite' });
  const lista = (nome, itens) => h('div.grupo', null, h('span.rotulo', null, nome), itens.map((f, i) => h('div.item', null, h('span', null, f.titulo, f.ano && h('small', null, f.ano)),
    botao('✕', () => { itens.splice(i, 1); refazer(); }, '.miudo', { 'aria-label': `Tirar ${f.titulo}` }))));
  const juntarEm = (itens, f) => {
    if ([...filmes.favoritos, ...filmes.vistos].some((x) => x.id === f.id)) return avisar('Esse filme já está na lista.');
    itens.push({ id: f.id, titulo: f.label, ...(f.description?.match(/\b(19|20)\d\d\b/) && { ano: f.description.match(/\b(19|20)\d\d\b/)[0] }) });
    refazer();
  };
  return [
    h('p.nota', null, 'Coloque os seus 5 preferidos. A cada dia o jornal parte de um deles e indica outro, do mesmo diretor, roteirista ou estilo.'),
    juntar('Nome do filme', async (texto) => {
      achados.replaceChildren(h('p.nota', null, 'Procurando…'));
      try {
        const encontrados = await procurarFilmes(texto);
        achados.replaceChildren(...(encontrados.length ? encontrados.map((f) => h('div.achado', null,
          h('div', null, h('b', null, f.label), h('small', null, f.description)),
          filmes.favoritos.length < 5 && botao('Preferido', () => juntarEm(filmes.favoritos, f), '.cheio'),
          botao('Já vi', () => juntarEm(filmes.vistos, f)))) : [h('p.nota', null, 'Não achei. Tente o título original.')]));
      } catch {
        achados.replaceChildren();
        return 'Não consegui procurar agora.';
      }
    }, 'Procurar'),
    achados,
    lista(`Seus preferidos, ${filmes.favoritos.length} de 5`, filmes.favoritos),
    filmes.vistos.length > 0 && lista('Já vistos, não aparecem', filmes.vistos)];
}

const telaAulas = ({ config: { aulas }, mudou, redesenhar }) => [
  h('p.nota', null, 'Uma aula por dia em O Mercado, nesta ordem, de fontes oficiais: CVM e SEC. Desligue as que não quiser.'),
  aulas.aulas.map((a, i) => h(`div.item${a.ativa === false ? '.apagada' : ''}`, null, h('span.nome', null, a.titulo),
    setas(aulas.aulas, i, a.titulo, () => { mudou(); redesenhar(); }),
    chaveLiga(a.ativa !== false, (v) => { if (v) delete a.ativa; else a.ativa = false; mudou(); redesenhar(); }, a.titulo)))];

function telaGuardados({ config: { guardados }, acoes }) {
  if (!guardados.itens.length) return h('p.nota', null, 'Nada guardado ainda. Ao ler uma matéria, toque em Guardar.');
  return guardados.itens.map((n) => h('button.noticia', { type: 'button', onclick: () => abrirMateria(n, n.paragrafos, acoes) }, h('small', null, n.fonte), h('h3', null, n.titulo)));
}

/* Aparência */

function telaKindle({ config: { jornal }, mudou }) {
  jornal.leitura ??= { ativa: true };
  return [
    seletor('Tamanho da letra', jornal.letra ?? 1, [[1, 'Normal'], [1.1, 'Grande'], [1.2, 'Muito grande']], (v) => { jornal.letra = Number(v); mudou(); }),
    opcao('Abrir a matéria com um toque', jornal.leitura.ativa, (v) => { jornal.leitura.ativa = v; mudou(); }),
    contador('Páginas por matéria, no máximo', jornal.leitura.paginas ?? 1, [1, 8], (v) => { jornal.leitura.paginas = v; mudou(); }),
    h('p.nota', null, 'O jornal tem quantas páginas precisar. Para encurtar, tire blocos ou diminua as quantidades em Seções.')];
}

function telaDoApp({ config: { jornal }, mudou, redesenhar }) {
  const app = jornal.app ??= {};
  const hoje = app.hoje ??= {};
  return [
    campo('Como o app chama você', app.nome, (v) => { app.nome = v.trim(); mudou(); }, { placeholder: 'Seu nome', autocomplete: 'off' }),
    h('h3.espaco', null, 'Tela Hoje'), editorDeBlocos(hoje, BLOCOS_DE_HOJE, () => { mudou(); redesenhar(); }),
    h('h3.espaco', null, 'Gráficos de O Corpo'),
    Object.entries(GRAFICOS).map(([id, nome]) => opcao(nome, !app.semGraficos?.includes(id), (v) => { alternar(app, 'semGraficos', id, v); mudou(); }))];
}

/* Carteira */

/** "1.234,56" ou "1234.56" vira número; vazio ou inválido, nada. */
const precoDe = (texto) => {
  const limpo = texto.includes(',') ? texto.replaceAll('.', '').replace(',', '.') : texto;
  const valor = Number(limpo.trim());
  return valor > 0 ? valor : undefined;
};
const campoMedio = (valor, aoMudar) => campo('Seu preço médio (opcional)', valor ? String(valor).replace('.', ',') : '', aoMudar, { placeholder: '30,50', inputmode: 'decimal', autocomplete: 'off' });

const CLASSES = ['Outros', 'Ações Brasil', 'Ações EUA', 'Ações globais', 'Ações fora dos EUA', 'Fundo de ações', 'Setorial', 'Renda fixa', 'Caixa', 'Ouro', 'Imóveis', 'Cripto'];

/** Muda o peso de um ativo e ajusta os outros, para a soma continuar em 100%. */
function mudarPeso(ativos, ativo, texto) {
  const peso = precoDe(texto);
  if (!texto.trim()) { delete ativo.peso; delete ativo.pesoEm; return; }
  if (!peso || peso >= 100) return;
  const outros = ativos.filter((a) => a !== ativo && a.peso > 0);
  const soma = outros.reduce((s, a) => s + a.peso, 0);
  for (const a of outros) a.peso = Math.round((a.peso * (100 - peso) / soma) * 1e4) / 1e4;
  ativo.peso = peso;
  ativo.pesoEm = new Date().toLocaleDateString('sv-SE');
}

let ativoAberto;

const TAXA = /^\d{1,2}([.,]\d+)?$/;
const emTexto = (v) => (v === undefined ? '' : String(Math.round(v * 100) / 100).replace('.', ','));

/** Linha com um número em %; vazio apaga a regra. */
const campoDeRegra = (nome, detalhe, regras, chave, mudar) => h('label.opcao.regra', null,
  h('span', null, nome, detalhe && h('small', null, detalhe)),
  h('input', { value: emTexto(regras[chave]), inputmode: 'decimal', autocomplete: 'off', placeholder: '–', 'aria-label': `${nome}, em %`,
    oninput: (e) => {
      const texto = e.target.value.trim();
      if (TAXA.test(texto) || texto === '100') regras[chave] = Number(texto.replace(',', '.'));
      else delete regras[chave];
      mudar();
    } }), '%');

/** Regras da revisão da carteira. Começam vazias: quem escolhe é você. */
function regrasDaCarteira(carteira, mudar) {
  const metas = { ...carteira.metas };
  const limites = { ...carteira.limites };
  const soma = h('p.nota');
  const somar = () => {
    const total = Object.values(metas).reduce((s, v) => s + v, 0);
    soma.textContent = total ? `Suas metas somam ${emTexto(total)}%${total > 100.05 ? ', mais do que 100%.' : '.'}` : '';
  };
  const guardar = () => {
    for (const [nome, regras] of Object.entries({ metas, limites })) if (Object.keys(regras).length) carteira[nome] = regras; else delete carteira[nome];
    somar();
    mudar('carteira');
  };
  const pesos = new Map();
  for (const a of carteira.ativos) pesos.set(a.classe ?? 'Outros', (pesos.get(a.classe ?? 'Outros') ?? 0) + (a.peso ?? 0));
  const tipos = [...new Set([...[...pesos].sort((a, b) => b[1] - a[1]).map(([nome]) => nome), ...Object.keys(metas)])];
  somar();
  return [
    h('div.bloco', null, h('h3', null, 'Suas metas'),
      h('p.nota', null, 'Quanto você quer ter em cada tipo. O jornal mostra a distância na Revisão da carteira. Deixe vazio o que não quiser acompanhar.'),
      tipos.map((nome) => campoDeRegra(nome, pesos.get(nome) > 0 && `anotado: ${emTexto(Math.round(pesos.get(nome) * 10) / 10)}%`, metas, nome, guardar)), soma),
    h('div.bloco', null, h('h3', null, 'Seus limites'),
      h('p.nota', null, 'O jornal avisa quando um ativo passar deles.'),
      campoDeRegra('Caiu mais de', 'desde a compra', limites, 'queda', guardar),
      campoDeRegra('Subiu mais de', 'desde a compra', limites, 'alta', guardar),
      campoDeRegra('Pesa mais de', 'da carteira', limites, 'peso', guardar)),
  ];
}

function telaCarteira({ config: { carteira }, mudou: mudar, redesenhar }) {
  const { ativos } = carteira;
  const novo = { codigo: '', nome: '', medio: '' };
  const mudou = () => { mudar('carteira'); redesenhar(); };
  const guardar = (a, chave, valor) => {
    if (valor) a[chave] = valor; else delete a[chave];
    mudar('carteira');
  };
  return [
    h('p.nota', null, 'Toque em um ativo para mudar o nome ou o preço médio. Com o preço médio, O Mercado mostra o seu ganho. Notícias que citam um ativo vêm primeiro.'),
    ativos.map((a, i) => h('div', null,
      h('div.cabeca.item', null,
        h('button.nome', {
          type: 'button', 'aria-expanded': String(ativoAberto === a.codigo),
          onclick: () => { ativoAberto = ativoAberto === a.codigo ? null : a.codigo; redesenhar(); },
        }, a.sigla ?? a.codigo, h('small', null, a.nome)),
        botao('↑', () => { ativos.splice(i - 1, 0, ativos.splice(i, 1)[0]); mudou(); }, '.miudo', { disabled: i === 0, 'aria-label': `Subir ${a.codigo}` }),
        botao('✕', () => { ativos.splice(i, 1); mudou(); }, '.miudo', { 'aria-label': `Tirar ${a.codigo}` })),
      ativoAberto === a.codigo && h('div.dentro', null,
        campo('Nome, como sai nas notícias', a.nome, (v) => guardar(a, 'nome', v.trim())),
        campoMedio(a.medio, (v) => guardar(a, 'medio', precoDe(v))),
        campo('Peso na carteira, em % (opcional)', a.peso ? String(Math.round(a.peso * 100) / 100).replace('.', ',') : '', (v) => { mudarPeso(ativos, a, v); mudar('carteira'); }, { placeholder: '10', inputmode: 'decimal', autocomplete: 'off' }),
        h('p.nota', null, 'Na Avenue: valor atual do ativo ÷ total da carteira × 100. Os outros se ajustam sozinhos.'),
        seletor('Tipo', a.classe ?? 'Outros', CLASSES, (v) => guardar(a, 'classe', v)),
        campo('Taxa do fundo por ano, em % (0 para ação)', emTexto(a.taxa), (v) => {
          if (TAXA.test(v.trim())) a.taxa = Number(v.trim().replace(',', '.')); else delete a.taxa;
          mudar('carteira');
        }, { placeholder: '0,50', inputmode: 'decimal', autocomplete: 'off' })))),
    regrasDaCarteira(carteira, mudar),
    h('div.bloco', null, h('h3', null, 'Nova ação ou ETF'),
      campo('Código', '', (v) => { novo.codigo = v.trim().toUpperCase(); }, { placeholder: 'PETR4, BOVA11, AAPL', autocapitalize: 'characters', autocorrect: 'off' }),
      campo('Nome, como sai nas notícias', '', (v) => { novo.nome = v.trim(); }, { placeholder: 'Petrobras' }),
      campoMedio('', (v) => { novo.medio = v; }),
      botao('Adicionar', () => {
        if (!/^[A-Z0-9.^=-]{1,12}$/.test(novo.codigo)) return avisar('Confira o código do ativo.');
        if (ativos.some((a) => a.codigo === novo.codigo)) return avisar('Esse ativo já está na carteira.');
        const medio = precoDe(novo.medio);
        if (novo.medio.trim() && !medio) return avisar('Confira o preço médio.');
        ativos.push({ codigo: novo.codigo, ...(novo.nome && { nome: novo.nome }), ...(medio && { medio }) });
        mudou();
      }, '.largo')),
  ];
}

/* Envio */

const DIAS = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];
const HORAS = numerosDe(0, 20).map((i) => {
  const minutos = 6 * 60 + 20 + i * 10;
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
});

function telaEnvio({ config: { jornal }, mudou: mudar, redesenhar, pedidos }) {
  const mudou = () => { mudar(); redesenhar(); };
  jornal.entrega ??= { ativa: true, hora: '07:20', dias: [0, 1, 2, 3, 4, 5, 6] };
  const { entrega } = jornal;
  return [
    pedidos,
    h('div.bloco', null, h('h3', null, 'Todo dia'),
      opcao('Enviar sozinho', entrega.ativa, (v) => { entrega.ativa = v; mudou(); }),
      entrega.ativa && [
        seletor('Chegar perto das', entrega.hora, HORAS, (v) => { entrega.hora = v; mudou(); }),
        h('div.escolha', null, DIAS.map(([dia, nome]) => botao(nome, () => {
          entrega.dias = entrega.dias.includes(dia) ? entrega.dias.filter((d) => d !== dia) : [...entrega.dias, dia].sort();
          mudou();
        }, '', { 'aria-pressed': String(entrega.dias.includes(dia)) })))]),
  ];
}

const telaAparelho = ({ desconectar }) => [
  h('p', null, 'A chave fica guardada só neste iPhone. Desconectar apaga a chave e tudo o que o app guardou aqui; o jornal continua saindo.'),
  botao('Desconectar', () => { if (confirm('Apagar a chave deste aparelho?')) desconectar(); }, '.largo')];

/* Menu */

const TELAS = {
  secoes: ['Seções', 'ordem, blocos e quantidades', telaSecoes],
  areas: ['Áreas de estudo', 'o que entra em O Laboratório', telaAreas],
  fontes: ['Jornais e revistas', 'de onde vêm as notícias', telaFontes],
  gosto: ['Mais e menos', 'assuntos que sobem ou somem', telaGosto],
  filmes: ['Filmes', 'seus preferidos e os já vistos', telaFilmes],
  musica: ['Música', 'artistas do álbum do dia', telaMusica],
  carteira: ['Carteira', 'ativos, metas e limites', telaCarteira],
  aulas: ['Aulas de investimento', 'ordem e quais entram', telaAulas],
  guardados: ['Matérias guardadas', 'para ler quando quiser', telaGuardados],
  kindle: ['Kindle', 'letra e páginas por matéria', telaKindle],
  app: ['Este app', 'seu nome, tela Hoje e gráficos', telaDoApp],
  envio: ['Envio', 'horário e últimos pedidos', telaEnvio],
  aparelho: ['Este iPhone', 'desconectar', telaAparelho],
};
const MENU = {
  'O jornal': ['secoes', 'areas', 'fontes', 'gosto'],
  'Seu gosto': ['filmes', 'musica', 'guardados'],
  Investimentos: ['carteira', 'aulas'],
  Aparelhos: ['kindle', 'envio', 'app', 'aparelho'],
};
const DENTRO = {
  secao: [(c, id) => c.jornal.secoes.find((s) => s.id === id)?.titulo ?? 'Seção', telaSecao],
  area: [(c, i) => c.jornal.secoes.find((s) => s.id === 'ciencia')?.areas?.[i]?.nome ?? 'Área', telaArea],
};

/** `sub` é o nome da tela, com o item depois de dois-pontos: "secao:mundo". */
export function telaAjustes(sub, contexto) {
  if (!sub) return [h('h1', null, 'Ajustes'), h('nav.menu', null, Object.entries(MENU).map(([grupo, ids]) => [h('h4', null, grupo),
    ids.map((id) => fileira(TELAS[id][0], TELAS[id][1], () => contexto.ir('ajustes', id)))]))];
  const [nome, ...resto] = sub.split(':');
  const item = resto.join(':') || undefined;
  const [titulo, tela] = DENTRO[nome] ? [DENTRO[nome][0](contexto.config, item), DENTRO[nome][1]] : [TELAS[nome][0], TELAS[nome][2]];
  return [h('div.volta', null, botao('‹ Voltar', () => history.back())), h('h1', null, titulo), tela(contexto, item)];
}
