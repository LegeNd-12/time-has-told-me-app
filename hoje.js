// Hoje: o seu dia em uma tela. Cada parte abre a tela completa.

import { emUmaFrase } from './carteira.js';
import { miniatura } from './corpo.js';
import { diaLongo, leitor, linha } from './ler.js';
import { emOrdem, h } from './tela.js';

export const BLOCOS_DE_HOJE = {
  sono: 'Sua noite', agenda: 'Compromissos', carteira: 'Sua carteira', manchete: 'Manchete', estudo: 'Estudos da sua área', aula: 'Aula de investimento', filme: 'Filme do dia', frase: 'Frase do dia', album: 'Álbum do dia',
};

function saudacao(nome) {
  const hora = new Date().getHours();
  return `${hora < 5 ? 'Boa noite' : hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite'}${nome ? `, ${nome}` : ''}.`;
}

export function telaHoje(edicao, config, acoes) {
  const { jornal } = config;
  const cartao = (nome, destino, ...conteudo) => h('section.cartao', null,
    h('button.titulo', { type: 'button', onclick: () => acoes.ir(...destino) }, h('h4', null, nome), h('span', { 'aria-hidden': 'true' }, '›')), conteudo);
  const alto = [h('h1', null, saudacao(jornal.app?.nome)), h('p.nota', null, diaLongo(new Date().toLocaleDateString('sv-SE')))];
  if (!edicao) return [alto, acoes.criar, h('p.nota', null, 'O próximo jornal aparece aqui.')];

  const { corpo, agenda, economia, capa, ciencia, almanaque } = edicao.conteudo;
  const ler = leitor(edicao, acoes);
  const velha = edicao.data !== new Date().toLocaleDateString('sv-SE');
  const sono = corpo?.series?.itens.find((s) => s.id === 'sono');
  const estudos = ciencia?.grupos?.map((g) => g.itens[0]).slice(0, 3) ?? [];
  const doAlmanaque = almanaque ? ler.TIPOS.almanaque(almanaque) : {};
  const blocos = {
    sono: corpo?.sono && cartao('Sua noite', ['corpo'],
      h('div.noite', null, h('div', null, h('p.grande', null, corpo.sono.total), h('p.nota', null, corpo.sono.detalhe)), sono && miniatura(sono)),
      corpo.medidas?.length > 0 && h('p.miudos', null, corpo.medidas.slice(0, 4).map((m) => h('span', null, h('b', null, m.valor), ` ${m.nome}`)))),
    agenda: agenda && cartao('Compromissos', ['jornal'],
      agenda.hoje.length ? agenda.hoje.map((e) => linha(e.titulo, e.local, e.inicio || 'Dia todo')) : h('p', null, 'Nada marcado para hoje.'),
      agenda.proximos[0] && h('p.nota', null, `Depois: ${agenda.proximos[0].titulo}, ${[agenda.proximos[0].dia, agenda.proximos[0].hora].filter(Boolean).join(' ')}`)),
    carteira: economia?.analise && cartao('Sua carteira', ['carteira'], h('p.frase', null, emUmaFrase(economia.analise))),
    manchete: capa && cartao('No jornal', ['jornal'], ler.noticia({ ...capa.principal, titulo: capa.manchete, resumo: capa.principal.texto?.[0] }, { imagem: true })),
    estudo: estudos.length > 0 && cartao('Novo na sua área', ['jornal'], estudos.map((n) => ler.noticia(n, { resumo: false }))),
    aula: economia?.aula && h('section.cartao', null, ler.aula(economia.aula)),
    filme: doAlmanaque.filme && h('section.cartao', null, doAlmanaque.filme),
    frase: doAlmanaque.frase && h('section.cartao', null, doAlmanaque.frase),
    album: doAlmanaque.album && h('section.cartao', null, doAlmanaque.album),
  };
  return [
    alto,
    velha && h('p.recado', null, `Este é o jornal de ${diaLongo(edicao.data)}.`),
    acoes.criar,
    emOrdem(blocos, jornal.app?.hoje).map((nome) => blocos[nome]),
    config.guardados?.itens.length > 0 && h('button.linha-menu', { type: 'button', onclick: () => acoes.ir('ajustes', 'guardados') },
      h('span', null, h('b', null, 'Matérias guardadas')), h('i', null, config.guardados.itens.length), '›'),
  ];
}
