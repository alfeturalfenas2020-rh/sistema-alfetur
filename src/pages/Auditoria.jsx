import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const ACAO_LABELS = {
  INSERT: { label: "Inclusão", color: "#1E8A4C", bg: "#EAF7EF" },
  UPDATE: { label: "Alteração", color: "#A8823E", bg: "#FBF4E7" },
  DELETE: { label: "Exclusão", color: "#D43D3D", bg: "#FCEAEA" },
};

function AcaoBadge({ acao }) {
  const t = ACAO_LABELS[acao] || { label: acao, color: "#16332A", bg: "#F0F3F1" };
  return (
    <span style={{ fontSize: 11.5, fontWeight: 700, color: t.color, background: t.bg, padding: "3px 10px", borderRadius: 12, whiteSpace: "nowrap" }}>
      {t.label}
    </span>
  );
}

export default function Auditoria() {
  const [registros, setRegistros] = useState([]);
  const [usuariosMap, setUsuariosMap] = useState({});
  const [funcionariosMap, setFuncionariosMap] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [filtroAcao, setFiltroAcao] = useState("todas");
  const [pagina, setPagina] = useState(0);
  const PAGE_SIZE = 25;

  useEffect(() => {
    carregar();
  }, [pagina, filtroAcao]);

  async function carregar() {
    setCarregando(true);
    setErro("");

    let query = supabase
      .from("auditoria")
      .select("*", { count: "exact" })
      .order("criado_em", { ascending: false })
      .range(pagina * PAGE_SIZE, pagina * PAGE_SIZE + PAGE_SIZE - 1);

    if (filtroAcao !== "todas") query = query.eq("acao", filtroAcao);

    const { data, error } = await query;
    if (error) {
      setErro("Não foi possível carregar a auditoria: " + error.message);
      setCarregando(false);
      return;
    }

    setRegistros(data || []);

    // Carrega nomes de funcionários referenciados (mesmo que já tenham sido excluídos, tentamos buscar os que ainda existem)
    const idsFuncionarios = [...new Set((data || []).filter((r) => r.tabela === "funcionarios").map((r) => r.registro_id))];
    if (idsFuncionarios.length > 0) {
      const { data: funcs } = await supabase.from("funcionarios").select("id, nome_completo").in("id", idsFuncionarios);
      const mapa = {};
      (funcs || []).forEach((f) => (mapa[f.id] = f.nome_completo));
      setFuncionariosMap(mapa);
    }

    setCarregando(false);
  }

  function formatarData(iso) {
    const d = new Date(iso);
    return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 22, fontWeight: 700, color: "#16332A" }}>Histórico e Auditoria</div>
        <div style={{ fontSize: 13, color: "#7E8C86", marginTop: 2 }}>
          Registro automático de inclusões, alterações e exclusões no sistema.
        </div>
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        {[
          { key: "todas", label: "Todas" },
          { key: "INSERT", label: "Inclusões" },
          { key: "UPDATE", label: "Alterações" },
          { key: "DELETE", label: "Exclusões" },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => { setFiltroAcao(f.key); setPagina(0); }}
            style={{
              padding: "7px 14px", borderRadius: 20, border: "1px solid " + (filtroAcao === f.key ? "#2F6B4F" : "#DCE4E0"),
              background: filtroAcao === f.key ? "#2F6B4F" : "#fff", color: filtroAcao === f.key ? "#fff" : "#5C6B64",
              fontSize: 12.5, fontWeight: 600, cursor: "pointer",
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {erro && <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 13, padding: "10px 14px", borderRadius: 8 }}>{erro}</div>}

      <div style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "#F6F8F7" }}>
              {["Data e hora", "Ação", "Registro", "Tabela"].map((h) => (
                <th key={h} style={{ textAlign: "left", padding: "11px 16px", color: "#5C6B64", fontWeight: 700, borderBottom: "1px solid #E4E9E6", fontSize: 12 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {carregando ? (
              <tr><td colSpan={4} style={{ padding: "30px 16px", textAlign: "center", color: "#9AA8A1" }}>Carregando...</td></tr>
            ) : registros.length === 0 ? (
              <tr><td colSpan={4} style={{ padding: "30px 16px", textAlign: "center", color: "#9AA8A1" }}>Nenhum registro encontrado.</td></tr>
            ) : (
              registros.map((r) => (
                <tr key={r.id}>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#5C6B64" }}>{formatarData(r.criado_em)}</td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1" }}><AcaoBadge acao={r.acao} /></td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#16332A", fontWeight: 500 }}>
                    {r.tabela === "funcionarios" ? (funcionariosMap[r.registro_id] || "(registro excluído)") : r.registro_id}
                  </td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#5C6B64" }}>{r.tabela}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <button
          onClick={() => setPagina((p) => Math.max(0, p - 1))}
          disabled={pagina === 0}
          style={{ padding: "7px 14px", borderRadius: 7, border: "1px solid #DCE4E0", background: "#fff", color: pagina === 0 ? "#C7D1CC" : "#5C6B64", fontSize: 12.5, fontWeight: 600, cursor: pagina === 0 ? "default" : "pointer" }}
        >
          ← Anterior
        </button>
        <span style={{ fontSize: 12.5, color: "#8C9A93" }}>Página {pagina + 1}</span>
        <button
          onClick={() => setPagina((p) => p + 1)}
          disabled={registros.length < PAGE_SIZE}
          style={{ padding: "7px 14px", borderRadius: 7, border: "1px solid #DCE4E0", background: "#fff", color: registros.length < PAGE_SIZE ? "#C7D1CC" : "#5C6B64", fontSize: 12.5, fontWeight: 600, cursor: registros.length < PAGE_SIZE ? "default" : "pointer" }}
        >
          Próxima →
        </button>
      </div>
    </div>
  );
}
