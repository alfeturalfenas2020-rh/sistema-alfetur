import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";

function diasAteVencer(dataValidade) {
  if (!dataValidade) return null;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const validade = new Date(dataValidade);
  return Math.ceil((validade - hoje) / (1000 * 60 * 60 * 24));
}

function UrgenciaBadge({ dias }) {
  let color, bg, label;
  if (dias < 0) { color = "#D43D3D"; bg = "#FCEAEA"; label = "VENCIDA"; }
  else if (dias <= 30) { color = "#9C4A3A"; bg = "#F8EDEA"; label = `${dias} DIA(S)`; }
  else if (dias <= 60) { color = "#A8823E"; bg = "#FBF4E7"; label = `${dias} DIAS`; }
  else { color = "#2F6B4F"; bg = "#EAF2EC"; label = `${dias} DIAS`; }
  return (
    <span style={{ fontSize: 11.5, fontWeight: 700, color, background: bg, padding: "3px 10px", borderRadius: 12, whiteSpace: "nowrap" }}>
      ● {label}
    </span>
  );
}

const FILTROS = [
  { key: "30", label: "Vencendo em 30 dias", max: 30 },
  { key: "60", label: "Vencendo em 60 dias", max: 60 },
  { key: "90", label: "Vencendo em 90 dias", max: 90 },
  { key: "vencidas", label: "Já vencidas", max: null },
  { key: "todas", label: "Todas com CNH", max: null },
];

export default function CnhVencimentos() {
  const [funcionarios, setFuncionarios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [filtro, setFiltro] = useState("90");

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    setCarregando(true);
    setErro("");
    const { data, error } = await supabase
      .from("funcionarios")
      .select("id, nome_completo, matricula, cnh_numero, cnh_categoria, cnh_validade, status, cargos(nome), unidades(nome)")
      .not("cnh_validade", "is", null)
      .order("cnh_validade");

    if (error) setErro("Não foi possível carregar os dados de CNH: " + error.message);
    else setFuncionarios(data || []);
    setCarregando(false);
  }

  const listaComDias = useMemo(
    () => funcionarios.map((f) => ({ ...f, dias: diasAteVencer(f.cnh_validade) })),
    [funcionarios]
  );

  const filtrada = useMemo(() => {
    if (filtro === "vencidas") return listaComDias.filter((f) => f.dias < 0);
    if (filtro === "todas") return listaComDias;
    const max = FILTROS.find((f) => f.key === filtro).max;
    return listaComDias.filter((f) => f.dias >= 0 && f.dias <= max);
  }, [listaComDias, filtro]);

  const contagens = useMemo(() => ({
    "30": listaComDias.filter((f) => f.dias >= 0 && f.dias <= 30).length,
    "60": listaComDias.filter((f) => f.dias >= 0 && f.dias <= 60).length,
    "90": listaComDias.filter((f) => f.dias >= 0 && f.dias <= 90).length,
    vencidas: listaComDias.filter((f) => f.dias < 0).length,
    todas: listaComDias.length,
  }), [listaComDias]);

  function imprimir() {
    window.print();
  }

  if (carregando) {
    return <div style={{ padding: 40, textAlign: "center", color: "#8C9A93" }}>Carregando dados de CNH...</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        @media print {
          .nao-imprimir { display: none !important; }
          .alfetur-print-header { display: block !important; margin-bottom: 16px; }
          body { background: #fff; }
        }
      `}</style>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }} className="nao-imprimir">
        <div>
          <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 22, fontWeight: 700, color: "#16332A" }}>CNH — Vencimentos</div>
          <div style={{ fontSize: 13, color: "#7E8C86", marginTop: 2 }}>{filtrada.length} funcionário(s) na lista atual</div>
        </div>
        <button onClick={imprimir} style={{ padding: "10px 18px", borderRadius: 8, border: "1px solid #2F6B4F", background: "#fff", color: "#2F6B4F", fontSize: 13, cursor: "pointer", fontWeight: 700 }}>
          🖶 Imprimir relatório
        </button>
      </div>

      {erro && <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 13, padding: "10px 14px", borderRadius: 8 }} className="nao-imprimir">{erro}</div>}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} className="nao-imprimir">
        {FILTROS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFiltro(f.key)}
            style={{
              padding: "8px 14px", borderRadius: 20, border: "1px solid " + (filtro === f.key ? "#2F6B4F" : "#DCE4E0"),
              background: filtro === f.key ? "#2F6B4F" : "#fff", color: filtro === f.key ? "#fff" : "#5C6B64",
              fontSize: 12.5, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
            }}
          >
            {f.label}
            <span style={{
              fontSize: 10.5, fontWeight: 700, padding: "1px 6px", borderRadius: 10,
              background: filtro === f.key ? "rgba(255,255,255,0.25)" : "#F0F3F1",
              color: filtro === f.key ? "#fff" : "#7E8C86",
            }}>
              {contagens[f.key]}
            </span>
          </button>
        ))}
      </div>

      <div className="alfetur-print-header" style={{ display: "none" }}>
        <h2 style={{ fontFamily: "Georgia, serif", color: "#16332A" }}>ALFETUR — Relatório de CNH ({FILTROS.find(f => f.key === filtro)?.label})</h2>
        <p style={{ fontSize: 12, color: "#5C6B64" }}>Emitido em {new Date().toLocaleDateString("pt-BR")}</p>
      </div>

      <div style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "#F6F8F7" }}>
              {["Funcionário", "Matrícula", "Cargo", "Unidade", "Categoria", "Validade", "Situação"].map((h) => (
                <th key={h} style={{ textAlign: "left", padding: "11px 16px", color: "#5C6B64", fontWeight: 700, borderBottom: "1px solid #E4E9E6", fontSize: 12 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtrada.length === 0 ? (
              <tr><td colSpan={7} style={{ padding: "30px 16px", textAlign: "center", color: "#9AA8A1" }}>Nenhum funcionário nesta faixa de vencimento.</td></tr>
            ) : (
              filtrada.map((f) => (
                <tr key={f.id}>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#16332A", fontWeight: 500 }}>{f.nome_completo}</td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#5C6B64" }}>{f.matricula}</td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#5C6B64" }}>{f.cargos?.nome || "—"}</td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#5C6B64" }}>{f.unidades?.nome || "—"}</td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#5C6B64" }}>{f.cnh_categoria || "—"}</td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#5C6B64" }}>
                    {f.cnh_validade ? new Date(f.cnh_validade).toLocaleDateString("pt-BR") : "—"}
                  </td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1" }}><UrgenciaBadge dias={f.dias} /></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
