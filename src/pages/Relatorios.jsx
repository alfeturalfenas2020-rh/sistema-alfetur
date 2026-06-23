import React, { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { gerarRelatorioPDF, gerarRelatorioExcel, gerarRelatorioWord } from "../lib/exportUtils";

const RELATORIOS = [
  { key: "ativos", titulo: "Funcionários Ativos", descricao: "Lista de todos os funcionários com status Ativo." },
  { key: "desligados", titulo: "Funcionários Desligados", descricao: "Lista de funcionários desligados, com data de saída." },
  { key: "ferias", titulo: "Funcionários em Férias", descricao: "Lista de funcionários atualmente em férias." },
  { key: "afastados", titulo: "Funcionários Afastados", descricao: "Lista de funcionários atualmente afastados." },
  { key: "por_cargo", titulo: "Funcionários por Cargo", descricao: "Lista de funcionários agrupados por cargo." },
  { key: "aniversariantes", titulo: "Aniversariantes do Mês", descricao: "Funcionários que fazem aniversário no mês atual." },
  { key: "unidades", titulo: "Empresas / Unidades Cadastradas", descricao: "Lista de todas as unidades cadastradas no sistema." },
];

function Card({ children }) {
  return <div style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, padding: "18px 20px" }}>{children}</div>;
}

function BotaoExport({ label, onClick, variante }) {
  const cores = {
    primario: { bg: "#2F6B4F", color: "#fff", border: "none" },
    secundario: { bg: "#fff", color: "#2F6B4F", border: "1px solid #2F6B4F" },
  };
  const c = cores[variante] || cores.secundario;
  return (
    <button
      onClick={onClick}
      style={{ padding: "8px 14px", borderRadius: 7, border: c.border, background: c.bg, color: c.color, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
    >
      {label}
    </button>
  );
}

async function buscarDados(key) {
  if (key === "unidades") {
    const { data, error } = await supabase.from("unidades").select("*").order("nome");
    if (error) throw error;
    return {
      colunas: ["Unidade"],
      linhas: data.map((u) => [u.nome]),
    };
  }

  const { data, error } = await supabase
    .from("funcionarios")
    .select("matricula, nome_completo, status, data_nascimento, data_admissao, data_desligamento, telefone, email, cargos(nome), unidades(nome)");
  if (error) throw error;

  const formatarData = (d) => (d ? new Date(d).toLocaleDateString("pt-BR") : "—");

  switch (key) {
    case "ativos": {
      const lista = data.filter((f) => f.status === "Ativo");
      return {
        colunas: ["Matrícula", "Nome", "Cargo", "Unidade", "Admissão"],
        linhas: lista.map((f) => [f.matricula, f.nome_completo, f.cargos?.nome || "—", f.unidades?.nome || "—", formatarData(f.data_admissao)]),
      };
    }
    case "desligados": {
      const lista = data.filter((f) => f.status === "Desligado");
      return {
        colunas: ["Matrícula", "Nome", "Cargo", "Admissão", "Desligamento"],
        linhas: lista.map((f) => [f.matricula, f.nome_completo, f.cargos?.nome || "—", formatarData(f.data_admissao), formatarData(f.data_desligamento)]),
      };
    }
    case "ferias": {
      const lista = data.filter((f) => f.status === "Férias");
      return {
        colunas: ["Matrícula", "Nome", "Cargo", "Unidade", "Telefone"],
        linhas: lista.map((f) => [f.matricula, f.nome_completo, f.cargos?.nome || "—", f.unidades?.nome || "—", f.telefone || "—"]),
      };
    }
    case "afastados": {
      const lista = data.filter((f) => f.status === "Afastado");
      return {
        colunas: ["Matrícula", "Nome", "Cargo", "Unidade", "Telefone"],
        linhas: lista.map((f) => [f.matricula, f.nome_completo, f.cargos?.nome || "—", f.unidades?.nome || "—", f.telefone || "—"]),
      };
    }
    case "por_cargo": {
      // Lista cada funcionário, agrupado por cargo (ordenado alfabeticamente por cargo,
      // e dentro de cada cargo, por nome) — não é apenas uma contagem.
      const ordenado = [...data].sort((a, b) => {
        const cargoA = a.cargos?.nome || "Sem cargo definido";
        const cargoB = b.cargos?.nome || "Sem cargo definido";
        if (cargoA !== cargoB) return cargoA.localeCompare(cargoB, "pt-BR");
        return (a.nome_completo || "").localeCompare(b.nome_completo || "", "pt-BR");
      });
      return {
        colunas: ["Cargo", "Matrícula", "Nome", "Unidade", "Status"],
        linhas: ordenado.map((f) => [f.cargos?.nome || "Sem cargo definido", f.matricula, f.nome_completo, f.unidades?.nome || "—", f.status]),
      };
    }
    case "aniversariantes": {
      const mesAtual = new Date().getMonth();
      const lista = data
        .filter((f) => f.data_nascimento && new Date(f.data_nascimento).getMonth() === mesAtual)
        .sort((a, b) => new Date(a.data_nascimento).getDate() - new Date(b.data_nascimento).getDate());
      return {
        colunas: ["Nome", "Cargo", "Unidade", "Data de nascimento"],
        linhas: lista.map((f) => [f.nome_completo, f.cargos?.nome || "—", f.unidades?.nome || "—", formatarData(f.data_nascimento)]),
      };
    }
    default:
      return { colunas: [], linhas: [] };
  }
}

export default function Relatorios() {
  const [carregandoKey, setCarregandoKey] = useState(null);
  const [erro, setErro] = useState("");
  const [preview, setPreview] = useState(null); // { titulo, colunas, linhas }

  async function executar(rel, acao) {
    setCarregandoKey(rel.key + acao);
    setErro("");
    try {
      const { colunas, linhas } = await buscarDados(rel.key);

      if (linhas.length === 0) {
        setErro(`O relatório "${rel.titulo}" não encontrou nenhum registro para exibir.`);
        setCarregandoKey(null);
        return;
      }

      if (acao === "visualizar") {
        setPreview({ titulo: rel.titulo, colunas, linhas });
      } else if (acao === "pdf") {
        gerarRelatorioPDF({ titulo: rel.titulo, colunas, linhas, nomeArquivo: `${rel.key}.pdf` });
      } else if (acao === "excel") {
        gerarRelatorioExcel({ titulo: rel.titulo, colunas, linhas, nomeArquivo: `${rel.key}.xlsx` });
      } else if (acao === "word") {
        gerarRelatorioWord({ titulo: rel.titulo, colunas, linhas, nomeArquivo: `${rel.key}.doc` });
      }
    } catch (e) {
      setErro("Não foi possível gerar o relatório: " + e.message);
    } finally {
      setCarregandoKey(null);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 22, fontWeight: 700, color: "#16332A" }}>Relatórios</div>
        <div style={{ fontSize: 13, color: "#7E8C86", marginTop: 2 }}>Visualize ou exporte os dados do sistema em PDF, Excel ou Word.</div>
      </div>

      {erro && <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 13, padding: "10px 14px", borderRadius: 8 }}>{erro}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
        {RELATORIOS.map((rel) => (
          <Card key={rel.key}>
            <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 15, fontWeight: 600, color: "#16332A", marginBottom: 4 }}>
              {rel.titulo}
            </div>
            <div style={{ fontSize: 12.5, color: "#7E8C86", marginBottom: 14, lineHeight: 1.4 }}>{rel.descricao}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <BotaoExport
                label={carregandoKey === rel.key + "visualizar" ? "Carregando..." : "👁 Visualizar"}
                variante="primario"
                onClick={() => executar(rel, "visualizar")}
              />
              <BotaoExport label="PDF" onClick={() => executar(rel, "pdf")} />
              <BotaoExport label="Excel" onClick={() => executar(rel, "excel")} />
              <BotaoExport label="Word" onClick={() => executar(rel, "word")} />
            </div>
          </Card>
        ))}
      </div>

      {preview && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(22, 51, 42, 0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20 }}
          onClick={() => setPreview(null)}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, width: 760, maxWidth: "100%", maxHeight: "85vh", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,0.22)" }}>
            <div style={{ padding: "18px 22px", borderBottom: "1px solid #E4E9E6", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff" }}>
              <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 17, fontWeight: 600, color: "#16332A" }}>{preview.titulo}</div>
              <button onClick={() => setPreview(null)} style={{ background: "transparent", border: "none", fontSize: 18, color: "#8C9A93", cursor: "pointer" }}>×</button>
            </div>
            <div style={{ padding: 22 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: "#F6F8F7" }}>
                    {preview.colunas.map((c) => (
                      <th key={c} style={{ textAlign: "left", padding: "9px 12px", color: "#5C6B64", fontWeight: 700, borderBottom: "1px solid #E4E9E6" }}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.linhas.map((linha, i) => (
                    <tr key={i}>
                      {linha.map((valor, j) => (
                        <td key={j} style={{ padding: "8px 12px", borderBottom: "1px solid #F0F3F1", color: "#16332A" }}>{valor}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
