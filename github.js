// Conversa com o projeto privado. A chave fica só neste aparelho e só vai para api.github.com.

const DONO = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : 'LegeNd-12';
const PROJETO = `https://api.github.com/repos/${DONO}/time-has-told-me`;
const CHAVE = 'chave';
const EDICAO = 'ultima-edicao';
const AJUSTES = 'ajustes';

export const chave = {
  ler: () => localStorage.getItem(CHAVE),
  guardar: (valor) => localStorage.setItem(CHAVE, valor),
  apagar: () => [CHAVE, EDICAO, AJUSTES, 'pedido', 'novo'].forEach((nome) => localStorage.removeItem(nome)),
};

export class ErroDeAcesso extends Error {}

async function pedir(caminho, { bruto, ...opcoes } = {}) {
  let resposta;
  try {
    resposta = await fetch(`${PROJETO}${caminho}`, {
      ...opcoes,
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${chave.ler()}`,
        Accept: bruto ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      },
    });
  } catch {
    throw new Error('Sem conexão com a internet.');
  }
  if (resposta.status === 401) throw new ErroDeAcesso('A chave não vale mais. Crie outra e cole aqui.');
  if (resposta.status === 409 || resposta.status === 422) throw new Error('Isso mudou em outro lugar. Descarte e tente de novo.');
  if (resposta.status === 403) throw new Error('A chave não tem permissão para isso.');
  if (resposta.status === 404) throw Object.assign(new Error('Não encontrei. Confira se a chave tem acesso ao projeto.'), { ausente: true });
  if (!resposta.ok) throw new Error(`O GitHub respondeu com erro ${resposta.status}.`);
  return resposta.status === 204 ? null : resposta.json();
}

const deBase64 = (texto) => new TextDecoder().decode(Uint8Array.from(atob(texto.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
const paraBase64 = (texto) => btoa(Array.from(new TextEncoder().encode(texto), (b) => String.fromCharCode(b)).join(''));

export async function lerConfig(nome) {
  const { content, sha } = await pedir(`/contents/config/${nome}.json?ref=main`);
  return { dados: JSON.parse(deBase64(content)), sha };
}

export async function salvarConfig(nome, dados, sha) {
  const { content } = await pedir(`/contents/config/${nome}.json`, {
    method: 'PUT',
    body: JSON.stringify({
      message: `App: ${nome}`, branch: 'main', sha, content: paraBase64(`${JSON.stringify(dados, null, 2)}\n`),
    }),
  });
  return content.sha;
}

const daEdicao = (nome) => pedir(`/contents/${nome}.json?ref=edicoes`, { bruto: true });

export async function listarEdicoes() {
  try {
    return await daEdicao('indice');
  } catch (erro) {
    if (erro.ausente) return [];
    throw erro;
  }
}

/** A última edição lida fica no aparelho, para abrir sem internet. */
export async function lerEdicao(nome, guardar) {
  const edicao = await daEdicao(nome);
  if (guardar) try { localStorage.setItem(EDICAO, JSON.stringify(edicao)); } catch { /* sem espaço */ }
  return edicao;
}
export const edicaoGuardada = () => JSON.parse(localStorage.getItem(EDICAO) ?? 'null');

/** Datas e ajustes da última vez, para o app abrir na hora: { datas, salvos }. */
export const ajustesGuardados = {
  ler: () => JSON.parse(localStorage.getItem(AJUSTES) ?? 'null'),
  guardar: (valor) => { try { localStorage.setItem(AJUSTES, JSON.stringify(valor)); } catch { /* sem espaço */ } },
};

/** O que foi pedido e ainda não ficou pronto: { enviar, inicio }. */
export const pedido = {
  ler: () => JSON.parse(localStorage.getItem('pedido') ?? 'null'),
  guardar: (valor) => localStorage.setItem('pedido', JSON.stringify(valor)),
  apagar: () => localStorage.removeItem('pedido'),
};

/** Hora do último jornal criado sem enviar. Vale só no dia: depois disso, já é velho. */
export const novo = {
  ler: () => {
    const quando = new Date(localStorage.getItem('novo') ?? NaN);
    return quando.toDateString() === new Date().toDateString()
      ? quando.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : null;
  },
  guardar: (quando) => (quando ? localStorage.setItem('novo', quando) : localStorage.removeItem('novo')),
};

export const gerar = (testar) => pedir('/actions/workflows/jornal.yml/dispatches', {
  method: 'POST', body: JSON.stringify({ ref: 'main', inputs: { testar: String(testar) } }),
});

export const execucoes = async () =>
  (await pedir('/actions/workflows/jornal.yml/runs?per_page=15')).workflow_runs;
