import * as XLSX from "xlsx";

/**
 * Lê um arquivo CSV ou Excel e retorna { colunas: string[], linhas: string[][] }.
 * Detecta automaticamente o separador do CSV (; ou ,) já que planilhas brasileiras
 * exportadas do Excel costumam usar ponto-e-vírgula.
 */
export async function lerArquivoPlanilha(file) {
  const nome = file.name.toLowerCase();

  if (nome.endsWith(".csv") || nome.endsWith(".txt")) {
    const texto = await file.text();
    return parsearCSV(texto);
  }

  // .xlsx / .xls
  const buffer = await file.arrayBuffer();
  const livro = XLSX.read(buffer, { type: "array", cellDates: true });
  const primeiraAba = livro.SheetNames[0];
  const planilha = livro.Sheets[primeiraAba];
  const linhasBrutas = XLSX.utils.sheet_to_json(planilha, { header: 1, raw: false, defval: "" });

  if (linhasBrutas.length === 0) return { colunas: [], linhas: [] };
  const colunas = linhasBrutas[0].map((c) => String(c).trim());
  const linhas = linhasBrutas.slice(1).filter((l) => l.some((v) => String(v).trim() !== ""));
  return { colunas, linhas: linhas.map((l) => colunas.map((_, i) => String(l[i] ?? "").trim())) };
}

function detectarSeparador(primeiraLinha) {
  const candidatos = [";", ",", "\t"];
  let melhor = ";";
  let maiorContagem = -1;
  for (const sep of candidatos) {
    const contagem = primeiraLinha.split(sep).length;
    if (contagem > maiorContagem) {
      maiorContagem = contagem;
      melhor = sep;
    }
  }
  return melhor;
}

function parsearCSV(texto) {
  const linhasTexto = texto.split(/\r\n|\n|\r/).filter((l) => l.trim() !== "");
  if (linhasTexto.length === 0) return { colunas: [], linhas: [] };

  const separador = detectarSeparador(linhasTexto[0]);
  const parsearLinha = (linha) => linha.split(separador).map((v) => v.trim().replace(/^"|"$/g, ""));

  const colunas = parsearLinha(linhasTexto[0]);
  const linhas = linhasTexto.slice(1).map(parsearLinha);
  return { colunas, linhas };
}

/**
 * Converte uma data em texto (dd/mm/aaaa, dd-mm-aaaa, ou aaaa-mm-dd) para o formato
 * aaaa-mm-dd esperado pelo banco. Retorna null se não conseguir interpretar.
 */
export function normalizarData(valor) {
  if (!valor) return null;
  const v = String(valor).trim();
  if (!v) return null;

  // já está em aaaa-mm-dd
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;

  // dd/mm/aaaa ou dd-mm-aaaa
  const match = v.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (match) {
    const [, dia, mes, ano] = match;
    return `${ano}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
  }

  return null;
}

/**
 * Normaliza um texto de cargo/nome para comparação (maiúsculas, sem espaços extras).
 * Não decide sinônimos (ex: TROCADOR vs TROCADORA) — isso fica a critério do usuário
 * na tela de mapeamento, que pode unificar manualmente se quiser.
 */
export function normalizarTexto(valor) {
  return String(valor || "").trim();
}

/**
 * Capitaliza um nome próprio (primeira letra de cada palavra em maiúscula),
 * preservando conectores comuns em minúsculas (de, da, do, dos, das, e).
 */
export function capitalizarNome(valor) {
  const conectores = new Set(["de", "da", "do", "das", "dos", "e"]);
  return String(valor || "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((palavra, i) => (i > 0 && conectores.has(palavra) ? palavra : palavra.charAt(0).toUpperCase() + palavra.slice(1)))
    .join(" ");
}
