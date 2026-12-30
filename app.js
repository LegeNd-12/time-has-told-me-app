import { telaCarteira, telaEnvio, telaFontes, telaSecoes } from './ajustes.js';
import { chave, edicaoGuardada, ErroDeAcesso, execucoes, gerar, lerConfig, lerEdicao, listarEdicoes, novo, pedido, salvarConfig } from './github.js';
import { desenharEdicao, diaCurto } from './ler.js';
import { avisar, botao, campo, h } from './tela.js';

const [tela, abas, barra] = ['#tela', '#abas', '#salvar'].map((s) => document.querySelector(s));
const ARQUIVOS = ['jornal', 'fontes', 'carteira', 'preferencias', 'musica'];
const CRIAR_CHAVE = `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({
  name: 'App do jornal', expires_in: 365, contents: 'write', actions: 'write',
})}`;
const ABAS = { jornal: 'Jornal', secoes: 'Seções', fontes: 'Fontes', carteira: 'Carteira', envio: 'Envio' };

let aba = 'jornal';
let config = {}; // o que está na tela
let salvos = {}; // nome -> { texto, sha }, como está no GitHub
let datas = [];
let edicao;
let lendo;
let salvando = false;

const mudados = () => ARQUIVOS.filter((n) => salvos[n] && JSON.stringify(config[n]) !== salvos[n].texto);

function desenharBarra() {
  barra.hidden = !mudados().length;
  barra.replaceChildren(
    botao('Descartar', () => { for (const n of mudados()) config[n] = JSON.parse(salvos[n].texto); desenhar(); }, '', { disabled: salvando }),
    botao(salvando ? 'Salvando…' : 'Salvar', salvar, '.cheio', { disabled: salvando }));
}

async function gravar(nome) {
  const texto = JSON.stringify(config[nome]);
  const sha = await salvarConfig(nome, JSON.parse(texto), salvos[nome].sha);
  salvos[nome] = { texto, sha };
}

async function salvar() {
  salvando = true;
  desenharBarra();
  try {
    for (const nome of mudados()) await gravar(nome); // um por vez: cada um é uma versão nova
    avisar('Salvo. Vale a partir do próximo jornal.');
  } catch (erro) {
    falhou(erro);
  } finally {
    salvando = false;
    desenharBarra();
  }
}

/** "Mais disso" e "Menos disso" salvam na hora. */
async function gostar(lado, titulo) {
  const outro = lado === 'mais' ? 'menos' : 'mais';
  const antes = JSON.stringify(config.preferencias);
  const { preferencias } = config;
  if (!preferencias || salvando) return false;
  preferencias[outro] = preferencias[outro].filter((t) => t !== titulo);
  preferencias[lado] = [...preferencias[lado].filter((t) => t !== titulo), titulo].slice(-60);
  salvando = true;
  try {
    await gravar('preferencias');
    avisar(lado === 'mais' ? 'Anotado: mais notícias assim.' : 'Anotado: menos notícias assim.');
    return true;
  } catch (erro) {
    config.preferencias = JSON.parse(antes);
    falhou(erro);
    return false;
  } finally {
    salvando = false;
    desenharBarra();
  }
}

function falhou(erro) {
  avisar(erro.message);
  if (erro instanceof ErroDeAcesso) conectar(erro.message);
}

async function escolherEdicao(nome) {
  lendo = nome;
  desenhar();
  try {
    edicao = await lerEdicao(nome, nome === datas[0]);
  } catch (erro) {
    falhou(erro);
  }
  if (aba === 'jornal' && chave.ler()) desenhar();
}

const telaJornal = () => [
  criar,
  h('div.edicoes', null, [...(novo.ler() ? ['previa'] : []), ...datas].map((d) =>
    botao(d === 'previa' ? `Novo, ${novo.ler()}` : diaCurto(d), () => escolherEdicao(d), '', { 'aria-pressed': String(d === lendo) }))),
  edicao ? desenharEdicao(edicao, config.jornal, gostar)
    : h('p.nota', null, datas.length ? 'Abrindo…' : 'O próximo jornal aparece aqui.'),
];

/* Jornal novo: pedidos ao GitHub e acompanhamento */

const ESTADOS = { success: 'Pronto', failure: 'Falhou', cancelled: 'Cancelado', timed_out: 'Demorou demais' };
const DEMORA = 15 * 60_000;
let acompanhando;
const criar = h('div.criar'); // na tela Jornal
const painel = h('div.bloco'); // na tela Envio

function desenharCriar(andando) {
  const pedir = (enviar) => async () => {
    if (mudados().length) return avisar('Salve ou descarte as mudanças antes.');
    if (enviar && !confirm('Criar um jornal novo e enviar ao Kindle?')) return;
    desenharCriar(true);
    try {
      await gerar(!enviar);
      pedido.guardar({ enviar, inicio: Date.now() });
      acompanhar();
    } catch (erro) {
      desenharCriar(false);
      falhou(erro);
    }
  };
  criar.replaceChildren(
    h('div', null,
      botao('Criar jornal novo', pedir(false), '', { disabled: andando }),
      botao('Criar e enviar ao Kindle', pedir(true), '.cheio', { disabled: andando })),
    andando ? h('p.nota', null, 'Montando o jornal. Leva uns 2 minutos.') : '');
}

async function desenharPainel() {
  let lista = [];
  try {
    lista = await execucoes();
  } catch (erro) {
    if (aba === 'envio') falhou(erro);
  }
  desenharCriar(Boolean(pedido.ler()) || lista.some((e) => e.status !== 'completed'));
  // As execuções automáticas que não eram na hora duram segundos; só as de verdade interessam.
  const duracao = (e) => (new Date(e.updated_at) - new Date(e.run_started_at)) / 1000;
  const reais = lista.filter((e) => e.event !== 'schedule' || duracao(e) > 45 || (e.status === 'completed' && e.conclusion === 'failure')).slice(0, 5);
  painel.replaceChildren(
    h('h3', null, 'Últimos pedidos'),
    ...reais.map((e) => h('div.linha', null,
      h('div', null, new Date(e.run_started_at).toLocaleString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })),
      h('span', null, e.status === 'completed' ? ESTADOS[e.conclusion] ?? 'Terminou' : 'Montando…'))));
  return lista;
}

/** Espera o último pedido ficar pronto, mesmo que o app seja fechado e aberto no meio. */
function acompanhar() {
  clearInterval(acompanhando);
  if (!pedido.ler()) return desenharPainel();
  const olhar = async () => {
    const atual = pedido.ler();
    if (!atual) return clearInterval(acompanhando);
    const lista = await desenharPainel();
    // Folga de relógio entre o aparelho e o GitHub.
    const este = lista.find((e) => e.event === 'workflow_dispatch' && new Date(e.run_started_at) > atual.inicio - 60_000);
    const pronto = este?.status === 'completed';
    if ((!pronto && Date.now() - atual.inicio < DEMORA) || !pedido.ler()) return;
    clearInterval(acompanhando);
    pedido.apagar();
    desenharPainel();
    if (!pronto) return avisar('Está demorando mais que o normal. Veja em Envio.');
    if (este.conclusion !== 'success') return avisar('Não deu certo desta vez. Tente de novo.');
    novo.guardar(atual.enviar ? null : este.updated_at);
    datas = await listarEdicoes().catch(() => datas);
    avisar(atual.enviar ? 'Enviado ao Kindle. Chega em uns minutos.' : 'O jornal novo está pronto.');
    if (aba !== 'jornal') return;
    edicao = null;
    escolherEdicao(atual.enviar ? datas[0] : 'previa');
  };
  acompanhando = setInterval(olhar, 8000);
  return olhar();
}

const TELAS = {
  jornal: telaJornal,
  secoes: () => telaSecoes(config, desenharBarra, desenhar),
  fontes: () => telaFontes(config, desenharBarra, desenhar),
  carteira: () => telaCarteira(config, desenharBarra, desenhar),
  envio: () => telaEnvio(config, desenharBarra, desenhar, { pedidos: painel, desconectar: () => { chave.apagar(); location.reload(); } }),
};

function desenhar() {
  abas.hidden = false;
  abas.replaceChildren(...Object.entries(ABAS).map(([id, nome]) => h('button', {
    type: 'button', 'aria-current': aba === id ? 'page' : null,
    onclick: () => { aba = id; desenhar(); scrollTo(0, 0); if (id === 'envio') desenharPainel(); },
  }, nome)));
  tela.replaceChildren(...[TELAS[aba]()].flat(Infinity).filter(Boolean));
  desenharBarra();
}

function conectar(motivo) {
  let valor = '';
  abas.hidden = true;
  barra.hidden = true;
  tela.replaceChildren(
    h('h1', null, 'Conectar'),
    h('p', null, motivo ?? 'O app abre seu projeto privado com uma chave sua, que fica só neste aparelho.'),
    h('div.bloco', null, h('h3', null, '1. Crie a chave'),
      h('p', null, 'Em "Repository access", marque "Only select repositories" e escolha time-has-told-me. O resto já vai preenchido. Toque em "Generate token" e copie.'),
      h('a.botao.largo', { href: CRIAR_CHAVE, target: '_blank', rel: 'noopener noreferrer' }, 'Criar no GitHub')),
    h('h3', null, '2. Cole aqui'),
    campo('Chave', '', (v) => { valor = v.trim(); }, { type: 'password', autocomplete: 'off', autocapitalize: 'none', placeholder: 'github_pat_' }),
    botao('Entrar', () => {
      if (!/^github_pat_\w+$/.test(valor)) return avisar('A chave começa com github_pat_. Copie inteira.');
      chave.guardar(valor);
      iniciar();
    }, '.cheio.largo'));
}

async function iniciar() {
  if (!chave.ler()) return conectar();
  desenharCriar(Boolean(pedido.ler()));
  tela.replaceChildren(h('p.nota', null, 'Abrindo…'));
  try {
    const lidos = await Promise.all([listarEdicoes(), ...ARQUIVOS.map(lerConfig)]);
    datas = lidos.shift();
    ARQUIVOS.forEach((nome, i) => {
      config[nome] = lidos[i].dados;
      salvos[nome] = { texto: JSON.stringify(lidos[i].dados), sha: lidos[i].sha };
    });
    if (datas.length || novo.ler()) escolherEdicao(novo.ler() ? 'previa' : datas[0]);
    else desenhar();
    acompanhar();
  } catch (erro) {
    if (erro instanceof ErroDeAcesso || erro.ausente) return conectar(erro.message);
    const guardada = edicaoGuardada();
    tela.replaceChildren(
      h('p.nota', null, `${erro.message} ${guardada ? 'Esta é a última edição que você abriu.' : ''}`),
      botao('Tentar de novo', iniciar, '.largo'),
      ...(guardada ? desenharEdicao(guardada, SEM_REDE, async () => { avisar('Precisa de internet.'); return false; }).flat(Infinity) : []));
  }
}

/** Ordem e títulos para ler sem internet. */
const SEM_REDE = { secoes: [
  ['capa', 'capa', 'Capa'], ['mundo', 'comparacao', 'O Mundo'], ['ciencia', 'noticias', 'O Laboratório'], ['economia', 'noticias', 'O Mercado'],
  ['agenda', 'agenda', 'O Dia'], ['corpo', 'corpo', 'O Corpo'], ['treino', 'treino', 'O Treino'], ['almanaque', 'almanaque', 'O Almanaque'],
].map(([id, tipo, titulo]) => ({ id, tipo, titulo })) };

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {}); // sem ele, só falta abrir sem internet

// Aberto de novo depois de horas: busca o jornal do dia, sem perder mudanças não salvas.
let saiu = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saiu = Date.now();
  else if (saiu && Date.now() - saiu > 36e5 && chave.ler() && !mudados().length) iniciar();
});

iniciar();
