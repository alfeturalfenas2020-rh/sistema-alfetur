import React, { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import { supabase } from "../lib/supabaseClient";

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

// Medida de etiqueta fornecida: 100 x 25 mm (10cm x 2,5cm) — folha adesiva A4 pronta com 20 etiquetas (2 colunas x 10 linhas)
// SEM margem calculada: a etiqueta começa exatamente na borda da página, porque a folha
// adesiva física já vem com suas posições fixas — qualquer margem extra aqui desalinha a impressão.
const ETQ_LARGURA = 100;
const ETQ_ALTURA = 25;
const COLUNAS = 2;
const LINHAS = 10;
const MARGEM_X = 0;
const MARGEM_Y = 0;

function gerarEtiquetasPDF(funcionarios, mesReferencia) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setFont("times", "normal");
  const porPagina = COLUNAS * LINHAS;
  const totalPaginas = Math.ceil(funcionarios.length / porPagina) || 1;

  for (let pagina = 0; pagina < totalPaginas; pagina++) {
    if (pagina > 0) doc.addPage();
    const inicio = pagina * porPagina;
    const doPagina = funcionarios.slice(inicio, inicio + porPagina);

    doPagina.forEach((f, idx) => {
      const col = idx % COLUNAS;
      const row = Math.floor(idx / COLUNAS);
      const x = MARGEM_X + col * ETQ_LARGURA;
      const y = MARGEM_Y + row * ETQ_ALTURA;

      // Borda sutil para corte/visualização (não imprime em etiqueta adesiva real, mas ajuda em papel comum)
      doc.setDrawColor(225, 225, 225);
      doc.rect(x, y, ETQ_LARGURA, ETQ_ALTURA);

      const padX = x + 4;
      let py = y + 6;

      doc.setFontSize(9);
      doc.setFont("times", "bold");
      doc.setTextColor(22, 51, 42);
      doc.text(f.nome_completo || "—", padX, py, { maxWidth: ETQ_LARGURA - 8 });

      py += 5.5;
      doc.setFontSize(7.5);
      doc.setFont("times", "normal");
      doc.setTextColor(70, 80, 76);
      doc.text(`Mat. ${f.matricula || "—"}  ·  ${f.cargos?.nome || "—"}`, padX, py);

      py += 4.5;
      doc.text(`${f.ctps || f.cpf || "—"}`, padX, py);

      py += 4.5;
      doc.setFontSize(7);
      doc.setTextColor(120, 130, 126);
      doc.text(`${f.unidades?.nome || "—"}`, padX, py, { maxWidth: ETQ_LARGURA - 8 });

      doc.setFontSize(7);
      doc.setTextColor(47, 107, 79);
      doc.setFont("times", "bold");
      doc.text(mesReferencia, x + ETQ_LARGURA - 4, y + ETQ_ALTURA - 3, { align: "right" });
    });
  }

  doc.save(`etiquetas-ponto-${mesReferencia.toLowerCase().replace("/", "-")}.pdf`);
}

function EtiquetaPreview({ f, mesReferencia }) {
  return (
    <div style={{
      width: "100%", aspectRatio: `${ETQ_LARGURA} / ${ETQ_ALTURA}`, border: "1px solid #DCE4E0", borderRadius: 4,
      padding: "6px 8px", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#fff",
    }}>
      <div>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#16332A", lineHeight: 1.2 }}>{f.nome_completo}</div>
        <div style={{ fontSize: 9, color: "#5C6B64", marginTop: 2 }}>Mat. {f.matricula} · {f.cargos?.nome || "—"}</div>
        <div style={{ fontSize: 9, color: "#5C6B64" }}>{f.ctps || f.cpf || "—"}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ fontSize: 8.5, color: "#8C9A93" }}>{f.unidades?.nome || "—"}</div>
        <div style={{ fontSize: 8.5, fontWeight: 700, color: "#2F6B4F" }}>{mesReferencia}</div>
      </div>
    </div>
  );
}

export default function Etiquetas() {
  const hoje = new Date();
  const [funcionarios, setFuncionarios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [mes, setMes] = useState(MESES[hoje.getMonth()]);
  const [ano, setAno] = useState(hoje.getFullYear());
  const [selecionados, setSelecionados] = useState(new Set());
  const [mostrarPreview, setMostrarPreview] = useState(false);

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    setCarregando(true);
    setErro("");
    const { data, error } = await supabase
      .from("funcionarios")
      .select("id, matricula, nome_completo, cpf, ctps, status, cargos(nome), unidades(nome)")
      .eq("status", "Ativo")
      .order("nome_completo");
    if (error) setErro("Não foi possível carregar os funcionários: " + error.message);
    else setFuncionarios(data || []);
    setCarregando(false);
  }

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return funcionarios;
    return funcionarios.filter((f) => f.nome_completo?.toLowerCase().includes(q) || f.matricula?.includes(q));
  }, [funcionarios, busca]);

  const todosVisiveisSelecionados = filtrados.length > 0 && filtrados.every((f) => selecionados.has(f.id));

  function alternarSelecao(id) {
    const novo = new Set(selecionados);
    if (novo.has(id)) novo.delete(id);
    else novo.add(id);
    setSelecionados(novo);
  }

  function selecionarTodosVisiveis() {
    const novo = new Set(selecionados);
    if (todosVisiveisSelecionados) {
      filtrados.forEach((f) => novo.delete(f.id));
    } else {
      filtrados.forEach((f) => novo.add(f.id));
    }
    setSelecionados(novo);
  }

  const listaSelecionada = useMemo(
    () => funcionarios.filter((f) => selecionados.has(f.id)),
    [funcionarios, selecionados]
  );

  const mesReferencia = `${mes}/${ano}`;

  function imprimirOuGerar() {
    if (listaSelecionada.length === 0) return;
    gerarEtiquetasPDF(listaSelecionada, mesReferencia);
  }

  if (carregando) {
    return <div style={{ padding: 40, textAlign: "center", color: "#8C9A93" }}>Carregando funcionários...</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 22, fontWeight: 700, color: "#16332A" }}>Etiquetas para Cartão de Ponto</div>
        <div style={{ fontSize: 13, color: "#7E8C86", marginTop: 2 }}>
          Folha A4 com 20 etiquetas ({ETQ_LARGURA}mm × {ETQ_ALTURA}mm cada, 2 colunas × 10 linhas),
          sem margens adicionadas — alinhado para folha adesiva já pré-cortada.
        </div>
      </div>

      {erro && <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 13, padding: "10px 14px", borderRadius: 8 }}>{erro}</div>}

      <div style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, padding: "16px 18px", display: "flex", gap: 16, alignItems: "flex-end", flexWrap: "wrap" }}>
        <div>
          <label style={{ display: "block", fontSize: 12, color: "#5C6B64", marginBottom: 5, fontWeight: 600 }}>Mês de referência</label>
          <select value={mes} onChange={(e) => setMes(e.target.value)} style={selectStyle}>
            {MESES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display: "block", fontSize: 12, color: "#5C6B64", marginBottom: 5, fontWeight: 600 }}>Ano</label>
          <input type="number" value={ano} onChange={(e) => setAno(e.target.value)} style={{ ...selectStyle, width: 90 }} />
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 260, maxWidth: 420 }}>
          <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9AA8A1", fontSize: 13 }}>⌕</span>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar funcionários ativos..."
            style={{ ...selectStyle, width: "100%", paddingLeft: 34, boxSizing: "border-box" }}
          />
        </div>
        <button onClick={selecionarTodosVisiveis} style={botaoSecundario}>
          {todosVisiveisSelecionados ? `Desmarcar ${filtrados.length}` : `Selecionar ${filtrados.length}`}
        </button>
        <button onClick={() => setMostrarPreview(true)} disabled={listaSelecionada.length === 0} style={listaSelecionada.length === 0 ? botaoDesabilitado : botaoSecundario}>
          👁 Pré-visualizar
        </button>
        <button onClick={imprimirOuGerar} disabled={listaSelecionada.length === 0} style={listaSelecionada.length === 0 ? botaoDesabilitado : botaoPrimario}>
          🖶 Gerar PDF / Imprimir ({listaSelecionada.length})
        </button>
      </div>

      <div style={{ fontSize: 12.5, color: "#7E8C86" }}>
        {selecionados.size} de {funcionarios.length} selecionado(s)
      </div>

      <div style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, maxHeight: 420, overflowY: "auto" }}>
        {filtrados.length === 0 ? (
          <div style={{ padding: "30px 16px", textAlign: "center", color: "#9AA8A1", fontSize: 13 }}>Nenhum funcionário ativo encontrado.</div>
        ) : (
          filtrados.map((f) => (
            <label
              key={f.id}
              style={{
                display: "flex", alignItems: "center", gap: 12, padding: "11px 18px",
                borderBottom: "1px solid #F0F3F1", cursor: "pointer",
              }}
            >
              <input type="checkbox" checked={selecionados.has(f.id)} onChange={() => alternarSelecao(f.id)} style={{ width: 16, height: 16, accentColor: "#2F6B4F" }} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#16332A" }}>{f.nome_completo}</div>
                <div style={{ fontSize: 11.5, color: "#8C9A93" }}>{f.matricula} · {f.cargos?.nome || "—"}</div>
              </div>
            </label>
          ))
        )}
      </div>

      {mostrarPreview && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(22, 51, 42, 0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20 }} onClick={() => setMostrarPreview(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, width: 760, maxWidth: "100%", maxHeight: "85vh", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,0.22)" }}>
            <div style={{ padding: "18px 22px", borderBottom: "1px solid #E4E9E6", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff" }}>
              <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 17, fontWeight: 600, color: "#16332A" }}>
                Pré-visualização ({listaSelecionada.length} etiqueta(s))
              </div>
              <button onClick={() => setMostrarPreview(false)} style={{ background: "transparent", border: "none", fontSize: 18, color: "#8C9A93", cursor: "pointer" }}>×</button>
            </div>
            <div style={{ padding: 22, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {listaSelecionada.map((f) => <EtiquetaPreview key={f.id} f={f} mesReferencia={mesReferencia} />)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const selectStyle = {
  padding: "9px 12px", borderRadius: 7, border: "1px solid #DCE4E0", fontSize: 13.5,
  color: "#16332A", outline: "none", background: "#FBFCFB", fontFamily: "inherit",
};
const botaoPrimario = { padding: "10px 18px", borderRadius: 8, border: "none", background: "#2F6B4F", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" };
const botaoSecundario = { padding: "10px 16px", borderRadius: 8, border: "1px solid #2F6B4F", background: "#fff", color: "#2F6B4F", fontSize: 13, fontWeight: 700, cursor: "pointer" };
const botaoDesabilitado = { ...botaoPrimario, background: "#C7D1CC", cursor: "default" };
