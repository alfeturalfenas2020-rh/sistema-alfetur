import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

const VERDE_ESCURO = [22, 51, 42];
const VERDE_MEDIO = [47, 107, 79];
const CINZA_TEXTO = [60, 73, 68];

/**
 * Gera um PDF de relatório tabular com cabeçalho padrão ALFETUR.
 * @param {Object} opts
 * @param {string} opts.titulo - Título do relatório
 * @param {string[]} opts.colunas - Cabeçalhos das colunas
 * @param {Array<Array<string>>} opts.linhas - Linhas de dados
 * @param {string} [opts.subtitulo] - Texto auxiliar abaixo do título
 * @param {string} [opts.nomeArquivo] - Nome do arquivo a ser salvo
 */
export function gerarRelatorioPDF({ titulo, colunas, linhas, subtitulo, nomeArquivo }) {
  const doc = new jsPDF({ orientation: linhas.length && colunas.length > 6 ? "landscape" : "portrait" });
  doc.setFont("times", "normal");

  doc.setFontSize(16);
  doc.setTextColor(...VERDE_ESCURO);
  doc.text("ALFETUR — Alfenas Transportes e Turismo", 14, 18);

  doc.setFontSize(12);
  doc.setTextColor(...VERDE_MEDIO);
  doc.text(titulo, 14, 26);

  doc.setFontSize(9);
  doc.setTextColor(...CINZA_TEXTO);
  const dataEmissao = `Emitido em ${new Date().toLocaleString("pt-BR")}`;
  doc.text(subtitulo ? `${subtitulo}  ·  ${dataEmissao}` : dataEmissao, 14, 32);

  autoTable(doc, {
    startY: 38,
    head: [colunas],
    body: linhas,
    styles: { font: "times", cellPadding: 3 },
    headStyles: { fillColor: VERDE_ESCURO, textColor: 255, fontSize: 9, font: "times" },
    bodyStyles: { fontSize: 8.5, textColor: CINZA_TEXTO, font: "times" },
    alternateRowStyles: { fillColor: [240, 243, 241] },
  });

  const totalPaginas = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPaginas; i++) {
    doc.setPage(i);
    doc.setFont("times", "normal");
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Página ${i} de ${totalPaginas}`, doc.internal.pageSize.getWidth() - 30, doc.internal.pageSize.getHeight() - 8);
  }

  doc.save(nomeArquivo || `${slugify(titulo)}.pdf`);
}

/**
 * Gera uma planilha Excel (.xlsx) a partir de colunas e linhas.
 */
export function gerarRelatorioExcel({ titulo, colunas, linhas, nomeArquivo }) {
  const dados = [colunas, ...linhas];
  const planilha = XLSX.utils.aoa_to_sheet(dados);
  const livro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(livro, planilha, "Relatório");
  XLSX.writeFile(livro, nomeArquivo || `${slugify(titulo)}.xlsx`);
}

/**
 * Gera um documento Word (.doc) simples via HTML — compatível com Microsoft Word.
 */
export function gerarRelatorioWord({ titulo, colunas, linhas, subtitulo, nomeArquivo }) {
  const linhasHtml = linhas
    .map((linha) => `<tr>${linha.map((c) => `<td style="border:1px solid #ccc;padding:6px;font-size:12px;">${escapeHtml(c)}</td>`).join("")}</tr>`)
    .join("");
  const colunasHtml = colunas
    .map((c) => `<th style="border:1px solid #16332A;background:#16332A;color:#fff;padding:6px;font-size:12px;text-align:left;">${escapeHtml(c)}</th>`)
    .join("");

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"><title>${escapeHtml(titulo)}</title></head>
    <body style="font-family: 'Times New Roman', Times, serif;">
      <h2 style="color:#16332A;">ALFETUR — Alfenas Transportes e Turismo</h2>
      <h3 style="color:#2F6B4F;">${escapeHtml(titulo)}</h3>
      <p style="font-size:11px;color:#666;">${subtitulo ? escapeHtml(subtitulo) + " · " : ""}Emitido em ${new Date().toLocaleString("pt-BR")}</p>
      <table style="border-collapse:collapse;width:100%;">
        <thead><tr>${colunasHtml}</tr></thead>
        <tbody>${linhasHtml}</tbody>
      </table>
    </body>
    </html>`;

  const blob = new Blob(["\ufeff", html], { type: "application/msword" });
  downloadBlob(blob, nomeArquivo || `${slugify(titulo)}.doc`);
}

export function downloadBlob(blob, nomeArquivo) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function slugify(texto) {
  return (texto || "relatorio")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function escapeHtml(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
