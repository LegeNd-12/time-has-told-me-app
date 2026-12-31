// O Corpo: gráficos dos últimos 90 dias, para arrastar o dedo e ler cada dia.

import { abrirFolha, botao, desenho, fileira, guias, h, seletor } from './tela.js';
import { leitor, linha, numeros, titulo } from './ler.js';

const GRUPOS = { resumo: 'Resumo', sono: 'Sono', recuperacao: 'Recuperação', movimento: 'Movimento', treinos: 'Treinos' };
const PERIODOS = [7, 28, 90];
const SOMADOS = ['passos', 'kcal', 'andares', 'intensos', 'treino']; // contam do zero, então viram barras
const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

let grupo = 'resumo';
let dias = Number(localStorage.getItem('periodo')) || 28;

const bons = (valores) => valores.filter((v) => v !== null);
const mediaDe = (valores) => { const b = bons(valores); return b.length ? b.reduce((s, v) => s + v, 0) / b.length : null; };
const relogio = (v) => { const m = Math.round(((v + 12) % 24) * 60) % 1440; return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };
const duracao = (v) => { const m = Math.round(v * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };

/** Escreve um valor como gente: 7h39, 23h15, 6.500. */
export function escrever(s, v) {
  if (v === null) return '–';
  if (s.unidade === 'relógio') return relogio(v);
  if (s.unidade === 'horas') return duracao(v);
  return v.toLocaleString('pt-BR', { minimumFractionDigits: s.casas, maximumFractionDigits: s.casas });
}
const unidade = (s) => (['relógio', 'horas'].includes(s.unidade) || s.unidade === s.nome.toLowerCase() ? '' : ` ${s.unidade}`);

const dataDe = (inicio, i) => { const d = new Date(`${inicio}T12:00:00`); d.setDate(d.getDate() + i); return d; };
const escreverDia = (d) => d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replaceAll('.', '');

/** Gráfico que segue o dedo. `aoMarcar(i)` recebe o dia tocado, ou null quando solta. */
function graficoVivo(s, inicio, quantos, aoMarcar) {
  const comeco = s.valores.length - quantos;
  const valores = s.valores.slice(-quantos);
  const presentes = bons(valores);
  const barras = SOMADOS.includes(s.id);
  const [menor, maior] = barras ? [0, Math.max(1, ...presentes)] : [Math.min(...presentes), Math.max(...presentes)];
  const folga = barras ? 0 : (maior - menor || 1) * 0.12;
  const passo = 1000 / quantos;
  const x = (i) => (i + 0.5) * passo;
  const y = (v) => 300 - ((v - menor + folga) / (maior - menor + 2 * folga || 1)) * 300;
  const media = mediaDe(valores);
  const trechos = valores.reduce((t, v, i) => { if (v === null) t.push([]); else t.at(-1).push([x(i), y(v)]); return t; }, [[]]).filter((t) => t.length);
  const marcas = barras
    ? valores.map((v, i) => v !== null && desenho('rect', { x: i * passo + passo * 0.14, y: y(v), width: passo * 0.72, height: 300 - y(v) })).filter(Boolean)
    : trechos.map((t) => desenho('polyline', { points: (t.length > 1 ? t : [[t[0][0] - passo * 0.2, t[0][1]], [t[0][0] + passo * 0.2, t[0][1]]]).map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ') }));
  const cursor = h('i.cursor', { hidden: true });
  const ponto = h('i.ponto', { hidden: true });
  const area = h('div.area', {
    role: 'slider', tabindex: 0, 'aria-label': `${s.nome}, dia a dia`, 'aria-valuemin': 0, 'aria-valuemax': quantos - 1, 'aria-valuenow': quantos - 1,
  }, desenho('svg', { viewBox: '0 0 1000 300', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    ...marcas, desenho('line', { class: 'medio', x1: 0, x2: 1000, y1: y(media), y2: y(media) })), cursor, ponto);

  const marcar = (i) => {
    const v = i === null ? null : valores[i];
    cursor.hidden = i === null;
    ponto.hidden = v === null || barras;
    if (i === null) return;
    cursor.style.left = `${x(i) / 10}%`;
    ponto.style.left = `${x(i) / 10}%`;
    if (v !== null) ponto.style.top = `${y(v) / 3}%`;
    area.setAttribute('aria-valuenow', i);
    area.setAttribute('aria-valuetext', `${escreverDia(dataDe(inicio, comeco + i))}: ${escrever(s, v)}`);
  };
  let atual = null;
  const avisar = (i) => {
    if (i === atual) return;
    if (i !== null) localStorage.setItem('sabe-arrastar', 'sim');
    atual = i;
    aoMarcar(i);
  };
  const noDedo = (e) => { const r = area.getBoundingClientRect(); avisar(Math.max(0, Math.min(quantos - 1, Math.floor(((e.clientX - r.left) / r.width) * quantos)))); };
  area.addEventListener('pointerdown', (e) => { if (e.isPrimary) { area.setPointerCapture(e.pointerId); noDedo(e); } });
  area.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || area.hasPointerCapture(e.pointerId)) noDedo(e); });
  for (const fim of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) area.addEventListener(fim, () => avisar(null));
  area.addEventListener('keydown', (e) => {
    const anda = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!anda) return;
    e.preventDefault();
    avisar(Math.max(0, Math.min(quantos - 1, (atual ?? quantos - 1) + anda)));
  });
  return { marcar, valores, comeco, no: h('div.vivo', null, area,
    h('div.escala', null, h('span', null, escrever(s, Math.max(...presentes))), h('span', null, barras ? '0' : escrever(s, Math.min(...presentes)))),
    h('p', null, h('span', null, escreverDia(dataDe(inicio, comeco))), h('span', null, escreverDia(dataDe(inicio, s.valores.length - 1))))) };
}

/** Valor em destaque e a média; ao arrastar, mostra o dia tocado. */
function leituraDe(s, inicio, quantos) {
  const valores = s.valores.slice(-quantos);
  const ultimo = valores.findLastIndex((v) => v !== null);
  const media = mediaDe(valores);
  const antes = s.valores.slice(-2 * quantos, -quantos);
  const mediaAntes = bons(antes).length >= quantos / 2 ? mediaDe(antes) : null;
  const valor = h('strong');
  const nota = h('i');
  const mostrar = (i) => {
    const mostrado = i ?? ultimo;
    valor.replaceChildren(escrever(s, valores[mostrado]), h('small', null, unidade(s)));
    nota.textContent = i === null
      ? `média em ${quantos} dias: ${escrever(s, media)}${mediaAntes === null ? '' : ` · antes, ${escrever(s, mediaAntes)}`}`
      : escreverDia(dataDe(inicio, s.valores.length - quantos + i));
  };
  mostrar(null);
  return { valor, nota, mostrar };
}

/** Compara o último valor com o habitual: a média dos 28 dias anteriores, com a variação comum em torno dela. */
export function comparar(s) {
  // O que se soma ao longo do dia só vale com o dia completo: hoje fica de fora.
  const ultimo = (SOMADOS.includes(s.id) ? s.valores.slice(0, -1) : s.valores).findLastIndex((v) => v !== null);
  const antes = bons(s.valores.slice(Math.max(0, ultimo - 28), Math.max(0, ultimo)));
  if (ultimo < 0 || antes.length < 7) return null;
  const valor = s.valores[ultimo];
  const media = mediaDe(antes);
  const desvio = Math.sqrt(mediaDe(antes.map((v) => (v - media) ** 2)));
  const diferenca = valor - media;
  const [menor, maior] = [Math.min(valor, ...antes), Math.max(valor, ...antes)];
  const lugar = (v) => ((Math.max(menor, Math.min(maior, v)) - menor) * 100) / (maior - menor || 1);
  const minutos = Math.round(Math.abs(diferenca) * 60);
  const tempo = minutos < 60 ? `${minutos} min` : duracao(Math.abs(diferenca));
  const numero = escrever(s, Math.abs(diferenca));
  const nada = ['horas', 'relógio'].includes(s.unidade) ? minutos === 0 : !/[1-9]/.test(numero);
  const quanto = s.unidade === 'relógio' ? `${tempo} mais ${diferenca > 0 ? 'tarde' : 'cedo'}`
    : `${s.unidade === 'horas' ? tempo : s.unidade === 'de 100' ? `${numero} ${numero === '1' ? 'ponto' : 'pontos'}` : numero + unidade(s)} a ${diferenca > 0 ? 'mais' : 'menos'}`;
  const atraso = s.valores.length - 1 - ultimo;
  return {
    fora: !nada && Math.abs(diferenca) > desvio, habitual: escrever(s, media), texto: escrever(s, valor), atraso,
    frase: nada ? 'igual ao seu habitual' : `${quanto} que o seu habitual`,
    regua: () => {
      const faixa = h('i.faixa');
      const ponto = h('i.agora');
      faixa.style.left = `${lugar(media - desvio)}%`;
      faixa.style.right = `${100 - lugar(media + desvio)}%`;
      ponto.style.left = `${lugar(valor)}%`;
      return h('span.regua', { 'aria-hidden': 'true' }, faixa, ponto);
    },
  };
}
const quando = (c, series) => (c.atraso === 0 ? '' : c.atraso === 1 ? 'ontem, ' : `${escreverDia(dataDe(series.inicio, 89 - c.atraso))}, `);

/** O que é cada medida que não se explica pelo nome. */
const O_QUE_E = {
  nota: 'Nota que o Garmin dá para a noite, de 0 a 100.',
  vfc: 'Variabilidade da frequência cardíaca: quanto muda o intervalo entre as batidas durante o sono, em milissegundos.',
  repouso: 'Batidas do coração por minuto quando você está em repouso.',
  energia: 'Body Battery: a estimativa do Garmin para a sua reserva de energia, de 0 a 100. Aqui, o ponto mais alto do dia.',
  estresse: 'Estimativa do Garmin a partir da variação das batidas, de 0 a 100. Mede o corpo, não o que você sente.',
  intensos: 'Minutos de atividade moderada ou forte, contados pelo Garmin.',
};

const temDados = (s) => bons(s.valores.slice(-dias)).length > 1;

const periodos = (aoMudar) => h('div.trocar.fino', { role: 'group', 'aria-label': 'Período' }, PERIODOS.map((n) =>
  botao(`${n} dias`, () => { dias = n; localStorage.setItem('periodo', n); aoMudar(); }, '', { 'aria-pressed': String(dias === n) })));

function cartao(s, series) {
  const leitura = leituraDe(s, series.inicio, dias);
  const g = graficoVivo(s, series.inicio, dias, (i) => { g.marcar(i); leitura.mostrar(i); });
  return h('section.medida', null,
    h('button', { type: 'button', onclick: () => abrirMedida(s, series) }, h('span', null, h('h3', null, s.nome), leitura.nota), leitura.valor),
    g.no,
    !localStorage.getItem('sabe-arrastar') && h('p.nota', null, 'Arraste o dedo no gráfico para ver cada dia.'));
}

/** Nome, valor, onde ele cai no seu habitual e a diferença em palavras. Tocar abre o gráfico. */
const emLinha = ({ s, c }, series) => h('button.comparado', { type: 'button', onclick: () => abrirMedida(s, series) },
  h('span', null, h('b', null, s.nome), h('b', null, valorDe({ s, c }))),
  c?.regua(), h('i', null, c ? quando(c, series) + c.frase : 'Ainda faltam dias para saber o seu habitual.'));

const valorDe = ({ s, c }) => (c?.texto ?? escrever(s, bons(s.valores).at(-1))) + (s.unidade === 'de 100' ? '' : unidade(s));

/** Uma linha de tabela para o que está como de costume. */
const comoSempre = ({ s, c }, series) => h('button.simples', { type: 'button', onclick: () => abrirMedida(s, series) },
  h('span', null, s.nome), h('b', null, valorDe({ s, c })), h('small', null, c ? `habitual ${c.habitual}` : 'sem habitual ainda'));

const legendaDaRegua = () => h('p.nota.legenda-regua', null, h('i.amostra-faixa'), 'o seu habitual ', h('i.amostra-ponto'), 'agora');

const juntarNomes = (nomes) => (nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0]);

/** A tela inteira em uma frase. */
function emUmaFrase(medidas) {
  const [{ s, c }] = medidas;
  if (s.id === 'sono' && c) return [`Você dormiu ${c.texto}, `, h('b', null, c.frase), '.'];
  const comparadas = medidas.filter((m) => m.c);
  if (!comparadas.length) return null;
  const fora = comparadas.filter((m) => m.c.fora).map((m) => m.s.nome);
  if (!fora.length) return 'Tudo dentro do seu habitual.';
  return fora.length > 3 ? `${fora.length} medidas fora do seu habitual.` : `Fora do seu habitual: ${juntarNomes(fora)}.`;
}

function abrirMedida(s, series) {
  const lugar = h('div');
  const outras = series.itens.filter((o) => o !== s && temDados(o));
  let outra = null;
  const desenhar = () => {
    const juntas = [s, outra].filter(Boolean);
    // Medidas diferentes ficam em gráficos separados, um sobre o outro, com o mesmo cursor.
    const partes = juntas.map((m) => ({ m, leitura: leituraDe(m, series.inicio, dias) }));
    for (const p of partes) p.g = graficoVivo(p.m, series.inicio, dias, (i) => partes.forEach((q) => { q.g.marcar(i); q.leitura.mostrar(i); }));
    const valores = s.valores.slice(-dias);
    const semana = SEMANA.map((nome, d) => ({ nome, valor: escrever(s, mediaDe(s.valores.filter((_, i) => dataDe(series.inicio, i).getDay() === d))) }));
    const c = comparar(s);
    lugar.replaceChildren(
      c ? h('div.comparado.solto', null, h('span', null, h('b', null, c.texto), h('i', null, `habitual: ${c.habitual}`)), c.regua(), h('i', null, quando(c, series) + c.frase)) : '',
      O_QUE_E[s.id] ? h('p.nota', null, O_QUE_E[s.id]) : '',
      periodos(desenhar),
      ...partes.map(({ m, leitura, g }) => h('section.medida.grande-medida', null, h('div.cabeca', null, h('span.nome', null, juntas.length > 1 && h('h3', null, m.nome), leitura.nota), leitura.valor), g.no)),
      seletor('Comparar com', outra?.id ?? '', [['', 'Nada'], ...outras.map((o) => [o.id, o.nome])], (id) => { outra = outras.find((o) => o.id === id); desenhar(); }),
      titulo(`Em ${dias} dias`),
      h('div.tres', null, numeros([['Média', mediaDe(valores)], ['Maior', Math.max(...bons(valores))], ['Menor', Math.min(...bons(valores))]].map(([nome, v]) => ({ nome, valor: escrever(s, v) })))),
      titulo('Média em cada dia da semana'), h('div.sete', null, semana.map((d) => h('div', null, h('small', null, d.nome), h('b', null, d.valor)))),
      h('details', null, h('summary', null, 'Ver todos os números'),
        ...valores.map((v, i) => linha(escreverDia(dataDe(series.inicio, s.valores.length - dias + i)), null, escrever(s, v))).reverse()));
  };
  desenhar();
  abrirFolha(h('h2', null, s.nome), lugar);
}

export function telaCorpo(edicao, config, acoes, redesenhar) {
  const { corpo, treino } = edicao.conteudo;
  if (!corpo && !treino) return [h('h1', null, 'O Corpo'), h('p.nota', null, 'Esta edição veio sem dados do relógio. Confira se O Corpo está ligado em Ajustes, Seções.')];
  const { TIPOS } = leitor(edicao, acoes);
  const series = corpo?.series;
  const fora = config.jornal.app?.semGraficos ?? [];
  const medidasDe = (id) => series?.itens.filter((s) => s.grupo === id && !fora.includes(s.id) && temDados(s)).map((s) => ({ s, c: comparar(s) })) ?? [];
  const blocos = corpo && TIPOS.corpo(corpo);
  const doTreino = treino && TIPOS.treino(treino);
  const abrir = (id) => { grupo = id; redesenhar(); };

  const noAlto = [h('h1', null, 'O Corpo'), guias(Object.entries(GRUPOS), grupo, abrir)];
  if (grupo === 'resumo') {
    const bloco = (id, frase, detalhe) => frase && h('button.resumido', { type: 'button', onclick: () => { abrir(id); scrollTo(0, 0); } },
      h('h4', null, GRUPOS[id]), h('p.frase', null, frase), detalhe && h('p', null, detalhe), h('small', null, 'Ver mais ›'));
    const daSerie = (id) => {
      const medidas = medidasDe(id);
      return medidas.length > 0 && bloco(id, emUmaFrase(medidas) ?? 'Ainda faltam dias para comparar.',
        (medidas[0].c?.atraso === 1 ? 'Ontem. ' : '') + medidas.filter(({ s }) => s.id !== 'sono').slice(0, 3).map(({ s, c }) => `${s.nome}: ${valorDe({ s, c })}`).join(' · '));
    };
    const semSerie = !medidasDe('sono').length && corpo?.sono;
    return [noAlto,
      semSerie ? bloco('sono', `${corpo.sono.total} de sono.`, corpo.sono.detalhe) : daSerie('sono'),
      daSerie('recuperacao'), daSerie('movimento'),
      treino && bloco('treinos', `${treino.resumo.total} de treino em 7 dias.`, [treino.resumo.detalhe, treino.resumo.habitual].filter(Boolean).join(' · '))];
  }
  if (grupo === 'treinos') return [noAlto, doTreino ? [doTreino.resumo, doTreino.treinos,
    fileira('Mais sobre a semana', 'zonas, passos e condicionamento', () => abrirFolha(h('h1', null, 'Sua semana'), doTreino.medidas, doTreino.zonas, doTreino.condicionamento))]
    : h('p.nota', null, 'Sem treinos nesta edição.')];

  const medidas = medidasDe(grupo);
  if (!medidas.length) return [noAlto, blocos ? [grupo === 'sono' && [blocos.sono, blocos.fases], grupo === 'recuperacao' && blocos.medidas,
    h('p.nota', null, series ? 'Sem medidas neste período.' : 'Os gráficos chegam com o próximo jornal.')] : h('p.nota', null, 'Sem medidas nesta edição.')];
  const [principal, ...outras] = medidas;
  const mudaram = outras.filter((m) => m.c?.fora);
  const iguais = outras.filter((m) => !m.c?.fora);
  return [noAlto,
    h('p.frase', null, emUmaFrase(medidas)),
    mudaram.length > 0 && h('section', null, h('h4', null, 'O que mudou'), legendaDaRegua(), mudaram.map((m) => emLinha(m, series))),
    h('section', null, h('h4', null, 'Dia a dia'), cartao(principal.s, series), periodos(redesenhar)),
    grupo === 'sono' && blocos && fileira('Como foi a noite', corpo.sono?.detalhe, () => abrirFolha(h('h1', null, 'Como foi a noite'), Object.values(blocos))),
    iguais.length > 0 && h('section', null, h('h4', null, 'Como de costume'), iguais.map((m) => comoSempre(m, series))),
  ];
}
