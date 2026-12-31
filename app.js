import { telaAjustes } from './ajustes.js';
import { telaDaCarteira } from './carteira.js';
import { telaCorpo } from './corpo.js';
import { ajustesGuardados, chave, edicaoGuardada, ErroDeAcesso, execucoes, gerar, lerConfig, lerEdicao, listarEdicoes, novo, pedido, salvarConfig } from './github.js';
import { telaHoje } from './hoje.js';
import { diaCurto, telaDaEdicao } from './ler.js';
import { abrirFolha, aplicarLetra, avisar, botao, campo, h, semMovimento, voltarFolhas } from './tela.js';

const [tela, abas, barra, topo] = ['#tela', '#abas', '#salvar', '#topo'].map((s) => document.querySelector(s));
const ARQUIVOS = ['jornal', 'fontes', 'carteira', 'preferencias', 'musica', 'filmes', 'aulas', 'guardados'];
const CRIAR_CHAVE = `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({
  name: 'App do jornal', expires_in: 365, contents: 'write', actions: 'write',
})}`;
const ABAS = { hoje: 'Hoje', jornal: 'Jornal', corpo: 'Corpo', carteira: 'Carteira', ajustes: 'Ajustes' };
const MAXIMO_GUARDADAS = 60;

let rota = { aba: 'hoje', sub: null };
let config = {}; // o que está na tela
let salvos = {}; // nome -> { texto, sha }, como está no GitHub
let datas = [];
let ultima; // a edição mais nova: Hoje, Corpo e Carteira
let lida; // a edição aberta em Jornal
let lendo;
let salvando = false;

const mudou = (n) => salvos[n] && JSON.stringify(config[n]) !== salvos[n].texto;
const mudados = () => ARQUIVOS.filter(mudou);

/** Campos que versões antigas dos ajustes não têm. Assim, abrir uma tela não conta como mudança. */
function completar(nome, dados) {
  if (nome !== 'jornal') return dados;
  dados.app ??= {};
  dados.app.hoje ??= {};
  dados.leitura ??= { ativa: true };
  dados.entrega ??= { ativa: true, hora: '07:20', dias: [0, 1, 2, 3, 4, 5, 6] };
  for (const s of dados.secoes) {
    for (const a of s.areas ?? []) { a.assuntos ??= []; a.temas ??= []; }
    if (s.minha) s.palavras ??= [];
  }
  return dados;
}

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
  ajustesGuardados.guardar({ datas, salvos });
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

/** Muda e salva na hora, sem passar pela barra. Se falhar, desfaz. */
async function salvarJa(nome, mudar, aviso) {
  if (!config[nome] || salvando) return false;
  const antes = JSON.stringify(config[nome]);
  mudar(config[nome]);
  salvando = true;
  try {
    await gravar(nome);
    avisar(aviso);
    return true;
  } catch (erro) {
    config[nome] = JSON.parse(antes);
    falhou(erro);
    return false;
  } finally {
    salvando = false;
    desenharBarra();
  }
}

const acoes = {
  gostar: (lado, titulo) => salvarJa('preferencias', (p) => {
    const outro = lado === 'mais' ? 'menos' : 'mais';
    p[outro] = p[outro].filter((t) => t !== titulo);
    p[lado] = [...p[lado].filter((t) => t !== titulo), titulo].slice(-60);
  }, lado === 'mais' ? 'Anotado: mais notícias assim.' : 'Anotado: menos notícias assim.'),
  guardada: (n) => Boolean(config.guardados?.itens.some((g) => g.link === n.link)),
  guardar: (n, paragrafos) => {
    const tirar = acoes.guardada(n);
    return salvarJa('guardados', (g) => {
      g.itens = g.itens.filter((x) => x.link !== n.link);
      if (!tirar) g.itens = [{ titulo: n.titulo, fonte: n.fonte, link: n.link, resumo: n.resumo, paragrafos }, ...g.itens].slice(0, MAXIMO_GUARDADAS);
    }, tirar ? 'Tirada das guardadas.' : 'Guardada em Ajustes, Matérias guardadas.');
  },
  viFilme: (f) => salvarJa('filmes', (x) => { if (!x.vistos.some((v) => v.id === f.id)) x.vistos.push({ id: f.id, titulo: f.titulo }); }, 'Anotado. Esse não volta.'),
  ir: (...destino) => ir(...destino),
};

function falhou(erro) {
  avisar(erro.message);
  if (erro instanceof ErroDeAcesso) conectar(erro.message);
}

async function escolherEdicao(nome) {
  lendo = nome;
  if (nome === daVez()) { lida = ultima; desenhar(); return; }
  lida = null;
  desenhar();
  try {
    const aberta = await lerEdicao(nome);
    if (lendo !== nome) return; // já tocou em outra
    lida = aberta;
  } catch (erro) {
    falhou(erro);
  }
  if (rota.aba === 'jornal' && chave.ler()) desenhar();
}

const esqueleto = () => h('div.esqueleto', { 'aria-label': 'Abrindo' }, [1, 2, 3, 4, 5, 6].map(() => h('i')));

const telaJornal = () => [
  h('div.edicoes', null, [...(novo.ler() ? ['previa'] : []), ...datas].map((d) =>
    botao(d === 'previa' ? `Novo, ${novo.ler()}` : diaCurto(d), () => escolherEdicao(d), '', { 'aria-pressed': String(d === lendo) }))),
  lida ? telaDaEdicao(lida, config.jornal, acoes, desenhar) : datas.length ? esqueleto() : h('p.nota', null, 'O próximo jornal aparece aqui.'),
];

/* Jornal novo: pedidos ao GitHub e acompanhamento */

const ESTADOS = { success: 'Pronto', failure: 'Falhou', cancelled: 'Cancelado', timed_out: 'Demorou demais' };
const DEMORA = 15 * 60_000;
let acompanhando;
const criar = h('div.criar'); // na tela Hoje
const painel = h('div.bloco'); // em Ajustes, Envio

function desenharCriar(andando) {
  const pedir = (enviar) => async () => {
    if (mudados().length) return avisar('Salve ou descarte as mudanças antes.');
    history.back(); // fecha a folha da escolha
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
  const escolher = () => abrirFolha(h('h1', null, 'Novo jornal'), h('p.nota', null, 'Fica pronto em uns 2 minutos.'),
    botao('Criar e enviar ao Kindle', pedir(true), '.cheio.largo'), botao('Só criar, para ler aqui', pedir(false), '.largo'));
  criar.replaceChildren(andando ? h('p.nota', null, 'Montando o jornal. Leva uns 2 minutos.') : botao('Novo jornal', escolher, '.largo'));
}

async function desenharPainel() {
  let lista = [];
  try {
    lista = await execucoes();
  } catch (erro) {
    if (rota.sub === 'envio') falhou(erro);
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
    if (!pronto) return avisar('Está demorando mais que o normal. Veja em Ajustes, Envio.');
    if (este.conclusion !== 'success') return avisar('Não deu certo desta vez. Tente de novo.');
    novo.guardar(atual.enviar ? null : este.updated_at);
    avisar(atual.enviar ? 'Enviado ao Kindle. Chega em uns minutos.' : 'O jornal novo está pronto.');
    atualizar();
  };
  acompanhando = setInterval(olhar, 8000);
  return olhar();
}

/* Telas e navegação. Só as telas de dentro dos Ajustes e as folhas entram no histórico. */

const contexto = () => ({
  config, mudou: desenharBarra, redesenhar: desenhar, ir, acoes, pedidos: painel,
  trocar: (sub) => { rota = { ...rota, sub }; history.replaceState(rota, ''); desenhar(); },
  desconectar: () => { chave.apagar(); location.reload(); },
});
const TELAS = {
  hoje: () => telaHoje(ultima, config, { ...acoes, criar }),
  jornal: telaJornal,
  corpo: () => (ultima ? telaCorpo(ultima, config, acoes, desenhar) : esqueleto()),
  carteira: () => (ultima ? telaDaCarteira(ultima, acoes) : esqueleto()),
  ajustes: () => telaAjustes(rota.sub, contexto()),
};

function desenhar() {
  abas.hidden = false;
  abas.replaceChildren(...Object.entries(ABAS).map(([id, nome]) => h('button', {
    type: 'button', 'aria-current': rota.aba === id ? 'page' : null, onclick: () => ir(id),
  }, nome)));
  tela.replaceChildren(...[TELAS[rota.aba]()].flat(Infinity).filter(Boolean));
  desenharBarra();
}

const rolagens = {};
const endereco = () => [rota.aba, rota.sub].filter(Boolean).join('/');

/** Troca de tela com uma passagem curta: `dentro`, `fora` ou `troca`. */
function mostrar(nova, passagem) {
  rolagens[endereco()] = scrollY;
  rota = nova;
  const trocar = () => { desenhar(); scrollTo(0, passagem === 'dentro' ? 0 : rolagens[endereco()] ?? 0); };
  if (rota.sub === 'envio') desenharPainel();
  if (!document.startViewTransition || document.hidden || semMovimento()) return trocar();
  document.documentElement.dataset.passagem = passagem;
  document.startViewTransition(trocar).ready.catch(() => {}); // outro toque no meio interrompe a passagem
}

function ir(aba, sub = null) {
  if (aba === rota.aba && sub === rota.sub) return scrollTo({ top: 0, behavior: 'smooth' });
  const nova = { aba, sub };
  history[sub ? 'pushState' : 'replaceState'](nova, '');
  mostrar(nova, sub ? 'dentro' : 'troca');
}

addEventListener('popstate', ({ state }) => {
  voltarFolhas(state?.folha ?? 0);
  const { aba = 'hoje', sub = null } = state ?? {};
  if (chave.ler() && config.jornal && (aba !== rota.aba || sub !== rota.sub)) mostrar({ aba, sub }, 'fora');
});

function conectar(motivo) {
  let valor = '';
  abas.hidden = true;
  barra.hidden = true;
  voltarFolhas(0);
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

const daVez = () => (novo.ler() ? 'previa' : datas[0]);

/** Busca o que há de novo sem travar a tela, e só redesenha se algo mudou. */
let buscando = false;
async function atualizar() {
  if (buscando || salvando) return;
  buscando = true;
  topo.classList.add('buscando');
  try {
    const [novasDatas, ...lidos] = await Promise.all([listarEdicoes(), ...ARQUIVOS.map(lerConfig)]);
    let diferente = JSON.stringify(novasDatas) !== JSON.stringify(datas) || !config.jornal;
    datas = novasDatas;
    if (!salvando) ARQUIVOS.forEach((nome, i) => {
      const dados = completar(nome, lidos[i].dados);
      const texto = JSON.stringify(dados);
      if (mudou(nome)) {
        // Você está mexendo nisso: fica o seu, e só avisa ao salvar se mudou em outro lugar.
        if (salvos[nome].texto === texto) salvos[nome].sha = lidos[i].sha;
        return;
      }
      if (salvos[nome]?.texto !== texto) { config[nome] = dados; diferente = true; }
      salvos[nome] = { texto, sha: lidos[i].sha };
    });
    ajustesGuardados.guardar({ datas, salvos });
    const nome = daVez();
    if (nome) {
      const antes = JSON.stringify(ultima);
      const nova = await lerEdicao(nome, true);
      const seguindo = !lendo || lida === ultima || !lida;
      if (JSON.stringify(nova) !== antes) { diferente = true; ultima = nova; if (seguindo) { lendo = nome; lida = nova; } }
      else if (seguindo) { lendo = nome; lida = ultima; }
    }
    // Não redesenha embaixo de quem está escrevendo.
    if (chave.ler() && diferente && !tela.contains(document.activeElement?.closest('input, textarea, select'))) desenhar();
  } catch (erro) {
    if (erro instanceof ErroDeAcesso || (erro.ausente && !config.jornal)) conectar(erro.message);
    else if (config.jornal) avisar(`${erro.message} Você está vendo o que já estava guardado.`);
    else tela.replaceChildren(h('p.nota', null, erro.message), botao('Tentar de novo', iniciar, '.largo'));
  } finally {
    buscando = false;
    topo.classList.remove('buscando');
  }
}

async function iniciar() {
  if (!chave.ler()) return conectar();
  desenharCriar(Boolean(pedido.ler()));
  history.replaceState(rota, '');
  const guardados = ajustesGuardados.ler();
  if (guardados && ARQUIVOS.every((n) => guardados.salvos[n])) {
    ({ datas, salvos } = guardados);
    for (const n of ARQUIVOS) config[n] = JSON.parse(salvos[n].texto);
    ultima = edicaoGuardada();
    lida = ultima;
    lendo = daVez();
    desenhar();
  } else tela.replaceChildren(esqueleto());
  await atualizar();
  if (chave.ler() && config.jornal) acompanhar();
}

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {}); // sem ele, só falta abrir sem internet

// Aberto de novo: busca o jornal do dia, sem perder mudanças não salvas.
let saiu = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saiu = Date.now();
  else if (saiu && Date.now() - saiu > 5 * 60_000 && chave.ler()) atualizar();
});

history.scrollRestoration = 'manual';
aplicarLetra();
iniciar();
