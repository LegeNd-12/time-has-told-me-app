// Telas de ajuste. Cada uma muda `config` e chama `mudou()`; quem salva é app.js.

import { avisar, botao, campo, chaveLiga, h, juntar, listaDeTextos, opcao, seletor } from './tela.js';

const OCULTAVEIS = {
  noticias: { economia: ['Dólar', 'Euro', 'Selic', 'IPCA'] },
  corpo: ['fases', 'semana', 'Nota do sono', 'FC em repouso', 'VFC', 'Body Battery', 'Sono ideal', 'Acordado', 'Despertares', 'Profundo', 'REM',
    'FC dormindo', 'Respiração', 'Oxigênio', 'Estresse à noite', 'Cochilos', 'VFC semanal', 'Estresse ontem'],
  treino: ['semana', 'zonas', 'treinos', 'Passos ontem', 'Kcal ativas', 'Andares ontem', 'Min. intensos', 'VO₂ máximo', 'Idade física', 'Peso', 'Gordura'],
  almanaque: ['frase', 'palavra', 'album'],
};
const NOMES = { fases: 'Fases do sono', semana: 'Gráfico da semana', zonas: 'Zonas cardíacas', treinos: 'Treinos recentes', frase: 'Frase do dia', palavra: 'Palavra do dia', album: 'Álbum do dia' };
const ocultaveis = (s) => (s.tipo === 'noticias' ? OCULTAVEIS.noticias[s.id] : OCULTAVEIS[s.tipo]) ?? [];
const numerosDe = (de, ate) => Array.from({ length: ate - de + 1 }, (_, i) => de + i);

let aberta; // seção aberta na lista

function detalhes(s, mudou, redesenhar) {
  const texto = (chave) => (valor) => { s[chave] = valor; mudou(); };
  const numero = (chave) => (valor) => { s[chave] = Number(valor); mudou(); };
  const lista = () => { mudou(); redesenhar(); };
  return h('div.dentro', null,
    campo('Título', s.titulo, texto('titulo')),
    'linhaFina' in s && campo('Frase ao lado do título', s.linhaFina, texto('linhaFina'), { linhas: true }),
    s.id === 'mundo' && seletor('Notícias que só um jornal deu', s.quantidade ?? 5, numerosDe(0, 8), numero('quantidade')),
    s.id === 'economia' && seletor('Notícias na lista', s.quantidade ?? 5, numerosDe(1, 8), numero('quantidade')),
    s.id === 'ciencia' && [
      seletor('Estudos de psicologia', s.quantidade ?? 5, numerosDe(1, 8), numero('quantidade')),
      seletor('Estudos de saúde geral', s.quantidadeSaude ?? 2, numerosDe(0, 6), numero('quantidadeSaude'))],
    (s.quantidade !== undefined || ['mundo', 'economia', 'ciencia'].includes(s.id)) && h('p.nota', null, 'No Kindle entra até o que couber na página.'),
    s.temas && listaDeTextos(s.id === 'ciencia' ? 'Temas de psicologia que sobem' : 'Temas que sobem', s.temas, 'Novo tema', lista),
    s.temasSaude && listaDeTextos('Temas de saúde que sobem', s.temasSaude, 'Novo tema', lista),
    ocultaveis(s).length > 0 && h('div.grupo', null, h('span.rotulo', null, 'O que aparece'),
      ocultaveis(s).map((nome) => opcao(NOMES[nome] ?? nome, !s.ocultar?.includes(nome), (mostrar) => {
        const fora = (s.ocultar ?? []).filter((n) => n !== nome);
        s.ocultar = mostrar ? fora : [...fora, nome];
        mudou();
      }))));
}

export function telaSecoes({ jornal }, mudar, redesenhar) {
  const mudou = () => mudar('jornal');
  const { secoes } = jornal;
  const mover = (i, para) => { secoes.splice(para, 0, secoes.splice(i, 1)[0]); mudou(); redesenhar(); };
  return [
    h('h1', null, 'Seções'),
    h('p.nota', null, 'Toque no nome para editar. As setas mudam a ordem.'),
    secoes.map((s, i) => {
      const fixa = s.tipo === 'capa';
      return h('div', null,
        h(`div.cabeca.item${s.ativa ? '' : '.apagada'}`, null,
          h('button.nome', {
            type: 'button', 'aria-expanded': String(aberta === s.id), disabled: fixa,
            onclick: () => { aberta = aberta === s.id ? null : s.id; redesenhar(); },
          }, s.titulo, fixa && h('small', null, 'sempre a primeira')),
          !fixa && [
            botao('↑', () => mover(i, i - 1), '.miudo', { disabled: i <= 1, 'aria-label': `Subir ${s.titulo}` }),
            botao('↓', () => mover(i, i + 1), '.miudo', { disabled: i === secoes.length - 1, 'aria-label': `Descer ${s.titulo}` }),
            chaveLiga(s.ativa, (v) => { s.ativa = v; mudou(); redesenhar(); }, s.titulo)]),
        aberta === s.id && detalhes(s, mudou, redesenhar));
    }),
  ];
}

let grupo = 'mundo';
const GRUPOS = { mundo: 'Mundo', economia: 'Economia', area: 'Psicologia', saude: 'Saúde', gosto: 'Meu gosto', musica: 'Música' };
const PESOS = [[2, 'Muito importante'], [1.5, 'Importante'], [1, 'Normal'], [0.5, 'Pouco']];

function jornais(lista, mudou, redesenhar) {
  const novo = { nome: '', feed: '', idioma: 'pt' };
  return [
    h('p.nota', null, 'Jornal preferido tem mais peso na escolha das notícias.'),
    lista.map((f, i) => h('div.bloco', null,
      h(`div.cabeca${f.ativa ? '' : '.apagada'}`, null, h('span.nome', null, f.nome),
        botao('✕', () => { if (confirm(`Tirar ${f.nome}?`)) { lista.splice(i, 1); mudou(); redesenhar(); } }, '.miudo', { 'aria-label': `Tirar ${f.nome}` }),
        chaveLiga(f.ativa, (v) => { f.ativa = v; mudou(); redesenhar(); }, f.nome)),
      f.ativa && opcao('Preferido', Boolean(f.base), (v) => { if (v) f.base = true; else delete f.base; mudou(); }))),
    h('div.bloco', null, h('h3', null, 'Novo jornal'),
      h('p.nota', null, 'Precisa do endereço do feed (RSS) do jornal. Se ele não funcionar, o jornal só não aparece.'),
      campo('Nome', '', (v) => { novo.nome = v.trim(); }),
      campo('Endereço do feed', '', (v) => { novo.feed = v.trim(); }, { type: 'url', inputmode: 'url', autocapitalize: 'none', placeholder: 'https://' }),
      seletor('Idioma', 'pt', [['pt', 'Português'], ['en', 'Inglês']], (v) => { novo.idioma = v; }),
      botao('Adicionar', () => {
        if (!novo.nome || !/^https:\/\/\S+\.\S+/.test(novo.feed)) return avisar('Falta o nome ou um endereço que comece com https://');
        if (lista.some((f) => f.feed === novo.feed || f.nome === novo.nome)) return avisar('Esse jornal já está na lista.');
        lista.push({ nome: novo.nome, idioma: novo.idioma, ativa: true, feed: novo.feed });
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

export function telaFontes({ fontes, musica, preferencias }, mudar, redesenhar) {
  const lista = (arquivo) => () => { mudar(arquivo); redesenhar(); };
  const mudou = () => mudar('fontes');
  const partes = {
    mundo: () => jornais(fontes.mundo, mudou, redesenhar),
    economia: () => jornais(fontes.economia, mudou, redesenhar),
    area: () => periodicos(fontes.ciencia.area, mudou, redesenhar),
    saude: () => periodicos(fontes.ciencia.saude, mudou, redesenhar),
    gosto: () => [
      h('p.nota', null, 'Notícias parecidas com estes exemplos sobem ou somem. "Mais disso" e "Menos disso", nas matérias, entram aqui.'),
      listaDeTextos('Quero mais', preferencias.mais, 'Assunto ou exemplo', lista('preferencias')),
      listaDeTextos('Quero menos', preferencias.menos, 'Assunto ou exemplo', lista('preferencias'))],
    musica: () => [
      h('p.nota', null, 'O álbum do dia parte destes artistas.'),
      listaDeTextos(null, musica.artistas, 'Nome do artista', lista('musica'))],
  };
  return [
    h('h1', null, 'Fontes'),
    h('div.escolha', null, Object.entries(GRUPOS).map(([id, nome]) =>
      botao(nome, () => { grupo = id; redesenhar(); }, '', { 'aria-pressed': String(grupo === id) }))),
    partes[grupo](),
  ];
}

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

/** Regras dos "Pontos de atenção". Começam vazias: quem escolhe é você. */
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
      h('p.nota', null, 'Quanto você quer ter em cada tipo. O jornal mostra a distância em Pontos de atenção. Deixe vazio o que não quiser acompanhar.'),
      tipos.map((nome) => campoDeRegra(nome, pesos.get(nome) > 0 && `anotado: ${emTexto(Math.round(pesos.get(nome) * 10) / 10)}%`, metas, nome, guardar)), soma),
    h('div.bloco', null, h('h3', null, 'Seus limites'),
      h('p.nota', null, 'O jornal avisa quando um ativo passar deles.'),
      campoDeRegra('Caiu mais de', 'desde a compra', limites, 'queda', guardar),
      campoDeRegra('Subiu mais de', 'desde a compra', limites, 'alta', guardar),
      campoDeRegra('Pesa mais de', 'da carteira', limites, 'peso', guardar)),
  ];
}

export function telaCarteira({ carteira }, mudar, redesenhar) {
  const { ativos } = carteira;
  const novo = { codigo: '', nome: '', medio: '' };
  const mudou = () => { mudar('carteira'); redesenhar(); };
  const guardar = (a, chave, valor) => {
    if (valor) a[chave] = valor; else delete a[chave];
    mudar('carteira');
  };
  return [
    h('h1', null, 'Carteira'),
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
      campo('Código', '', (v) => { novo.codigo = v.trim().toUpperCase(); }, { placeholder: 'PETR4, IVVB11, VOO', autocapitalize: 'characters', autocorrect: 'off' }),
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

const DIAS = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];
const HORAS = numerosDe(0, 20).map((i) => {
  const minutos = 6 * 60 + 20 + i * 10;
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
});

export function telaEnvio({ jornal }, mudar, redesenhar, { pedidos, desconectar }) {
  const mudou = () => { mudar('jornal'); redesenhar(); };
  jornal.entrega ??= { ativa: true, hora: '07:20', dias: [0, 1, 2, 3, 4, 5, 6] };
  jornal.leitura ??= { ativa: true };
  const { entrega } = jornal;
  return [
    h('h1', null, 'Envio'),
    pedidos,
    h('div.bloco', null, h('h3', null, 'Todo dia'),
      opcao('Enviar sozinho', entrega.ativa, (v) => { entrega.ativa = v; mudou(); }),
      entrega.ativa && [
        seletor('Chegar perto das', entrega.hora, HORAS, (v) => { entrega.hora = v; mudou(); }),
        h('div.escolha', null, DIAS.map(([dia, nome]) => botao(nome, () => {
          entrega.dias = entrega.dias.includes(dia) ? entrega.dias.filter((d) => d !== dia) : [...entrega.dias, dia].sort();
          mudou();
        }, '', { 'aria-pressed': String(entrega.dias.includes(dia)) })))]),
    h('div.bloco', null, h('h3', null, 'No Kindle'),
      opcao('Abrir a matéria com um toque', jornal.leitura.ativa, (v) => { jornal.leitura.ativa = v; mudou(); })),
    h('div.bloco', null, h('h3', null, 'Este iPhone'),
      h('p.nota', null, 'A chave fica guardada só aqui. Desconectar apaga a chave deste aparelho; o jornal continua saindo.'),
      botao('Desconectar', () => { if (confirm('Apagar a chave deste aparelho?')) desconectar(); }, '.largo')),
  ];
}
