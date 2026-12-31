// Hoje: o seu dia em uma tela. Cada parte abre a tela completa.

import { comparar } from './corpo.js';
import { diaLongo, leitor, mancheteDe } from './ler.js';
import { abrirFolha, cemViraram, emOrdem, fileira, foto, h } from './tela.js';

export const BLOCOS_DE_HOJE = {
  sono: 'Sua noite', carteira: 'Sua carteira', agenda: 'Compromissos', manchete: 'Manchete', estudo: 'Estudo da sua área', aula: 'Aula de investimento', filme: 'Filme do dia', album: 'Álbum do dia', frase: 'Frase do dia',
};

function saudacao(nome) {
  const hora = new Date().getHours();
  return `${hora < 5 ? 'Boa noite' : hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite'}${nome ? `, ${nome}` : ''}.`;
}

export function telaHoje(edicao, config, acoes) {
  const { jornal } = config;
  const hoje = new Date().toLocaleDateString('sv-SE');
  const alto = [h('h1', null, saudacao(jornal.app?.nome)), h('p.nota', null, diaLongo(hoje),
    edicao && edicao.data !== hoje && `. Jornal de ${diaLongo(edicao.data)}.`)];
  if (!edicao) return [alto, h('p.nota', null, 'O próximo jornal aparece aqui.'), acoes.criar];

  const { corpo, agenda, economia, capa, ciencia, almanaque } = edicao.conteudo;
  const ler = leitor(edicao, acoes);
  const quadro = (nome, valor, detalhe, aoTocar, regua) => ({ grupo: 'quadros', no: h('button.quadro', { type: 'button', onclick: aoTocar }, h('small', null, nome), h('strong', null, valor), regua, h('i', null, detalhe)) });
  const linha = (nome, titulo, aoTocar, detalhe, imagem) => ({ grupo: 'lista', no: h('button.fileira.com-rotulo', { type: 'button', onclick: aoTocar }, h('span', null, h('small', null, nome), h('b', null, titulo), detalhe && h('i', null, detalhe)), foto(imagem), h('span.seta-abrir', { 'aria-hidden': 'true' }, '›')) });
  const proximo = agenda?.hoje[0];
  const estudo = ciencia?.grupos?.[0]?.itens[0];
  const horas = corpo?.series?.itens.find((s) => s.id === 'sono');
  const noite = horas && comparar(horas);
  const semana = economia?.analise?.semana;
  const doAlmanaque = almanaque ? ler.TIPOS.almanaque(almanaque) : {};
  const blocos = {
    sono: corpo?.sono && quadro('Sua noite', corpo.sono.total, noite?.atraso === 0 ? noite.frase : corpo.sono.detalhe, () => acoes.ir('corpo'), noite?.atraso === 0 && noite.regua()),
    carteira: semana && quadro('Sua carteira', `US$ ${cemViraram(semana)}`, 'eram US$ 100 há 7 dias', () => acoes.ir('carteira')),
    agenda: agenda && quadro('Compromissos', proximo ? proximo.titulo : 'Dia livre',
      proximo ? [proximo.inicio || 'dia todo', agenda.hoje.length > 1 && `mais ${agenda.hoje.length - 1} hoje`].filter(Boolean).join(' · ') : 'nada marcado',
      () => abrirFolha(h('h1', null, 'Compromissos'), Object.values(ler.TIPOS.agenda(agenda)))),
    manchete: capa && { grupo: 'manchete', no: ler.noticia(mancheteDe(capa), { imagem: true }) },
    estudo: estudo && linha('Novo na sua área', estudo.titulo, () => ler.abrir(estudo), estudo.resumo),
    aula: economia?.aula && linha('Aula de hoje', economia.aula.titulo, () => ler.abrir(economia.aula), economia.aula.fonte),
    filme: almanaque?.filme && linha('Filme do dia', almanaque.filme.titulo, () => ler.abrirFilme(almanaque.filme), [almanaque.filme.diretor, almanaque.filme.detalhe].filter(Boolean).join(' · '), almanaque.filme.imagem),
    album: almanaque?.album && linha('Álbum do dia', almanaque.album.titulo, () => abrirFolha(doAlmanaque.album), [almanaque.album.artista, almanaque.album.detalhe].filter(Boolean).join(' · '), almanaque.album.imagem),
    frase: almanaque?.frase && { grupo: 'frase-do-dia', no: h('button', { type: 'button', onclick: () => abrirFolha(doAlmanaque.frase) }, h('blockquote', null, almanaque.frase.texto), h('small', null, almanaque.frase.autor)) },
  };
  // Vizinhos do mesmo tipo ficam juntos, na ordem que você escolheu.
  const grupos = [];
  for (const { grupo, no } of emOrdem(blocos, jornal.app?.hoje).map((nome) => blocos[nome]).filter(Boolean)) {
    if (grupos.at(-1)?.grupo !== grupo) grupos.push({ grupo, nos: [] });
    grupos.at(-1).nos.push(no);
  }
  const guardadas = config.guardados?.itens.length;
  return [
    alto,
    grupos.map(({ grupo, nos }) => h(`div.${grupo}`, null, nos)),
    guardadas > 0 && fileira('Matérias guardadas', null, () => acoes.ir('ajustes', 'guardados'), guardadas),
    acoes.criar,
  ];
}
