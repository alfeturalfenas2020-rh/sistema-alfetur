import React, { useMemo, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../lib/AuthContext";
import { lerArquivoPlanilha, normalizarData, capitalizarNome } from "../lib/importUtils";
import { gerarRelatorioExcel, gerarRelatorioWord } from "../lib/exportUtils";

const CAMPOS_SISTEMA = [
  { key: "matricula", label: "Matrícula", obrigatorio: true },
  { key: "nome_completo", label: "Nome completo", obrigatorio: true },
  { key: "nome_cracha", label: "Nome do crachá", obrigatorio: false },
  { key: "cpf", label: "CPF", obrigatorio: false },
  { key: "rg", label: "RG", obrigatorio: false },
  { key: "pis", label: "PIS", obrigatorio: false },
  { key: "data_nascimento", label: "Data de nascimento", obrigatorio: false, tipo: "data" },
  { key: "telefone", label: "Telefone", obrigatorio: false },
  { key: "email", label: "E-mail", obrigatorio: false },
  { key: "cargo_nome", label: "Cargo", obrigatorio: false },
  { key: "escala", label: "Escala", obrigatorio: false },
  { key: "data_admissao", label: "Data de admissão", obrigatorio: false, tipo: "data" },
  { key: "ctps", label: "Carteira de Trabalho", obrigatorio: false },
  { key: "ignorar", label: "— Não importar esta coluna —", obrigatorio: false },
];

function inferirMapeamentoInicial(colunas) {
  const normalizado = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");
  const sugestoes = {
    mat: "matricula", matricula: "matricula",
    nomecompleto: "nome_completo", nome: "nome_completo",
    nomecracha: "nome_cracha", cracha: "nome_cracha",
    cpf: "cpf", rg: "rg", pis: "pis",
    dtnascimento: "data_nascimento", datanascimento: "data_nascimento", nascimento: "data_nascimento",
    telefone: "telefone", fone: "telefone", celular: "telefone",
    email: "email",
    cargo: "cargo_nome", funcao: "cargo_nome",
    escala: "escala",
    dtadmissao: "data_admissao", dadmissao: "data_admissao", admissao: "data_admissao",
    ctps: "ctps", carteiradetrabalho: "ctps",
  };
  const mapa = {};
  colunas.forEach((col) => {
    const chave = normalizado(col);
    mapa[col] = sugestoes[chave] || "ignorar";
  });
  return mapa;
}

const inputStyle = {
  padding: "9px 12px", borderRadius: 7, border: "1px solid #DCE4E0",
  fontSize: 13, color: "#16332A", outline: "none", background: "#FBFCFB", fontFamily: "inherit",
};

function Passo({ numero, titulo, ativo, concluido }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, opacity: ativo || concluido ? 1 : 0.45 }}>
      <div style={{
        width: 22, height: 22, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 11, fontWeight: 700, background: concluido ? "#2F6B4F" : ativo ? "#16332A" : "#E4E9E6",
        color: concluido || ativo ? "#fff" : "#8C9A93",
      }}>
        {concluido ? "✓" : numero}
      </div>
      <span style={{ fontSize: 12.5, fontWeight: ativo ? 700 : 500, color: ativo ? "#16332A" : "#7E8C86" }}>{titulo}</span>
    </div>
  );
}

export default function ImportarExportar() {
  const { usuario, podeEditar } = useAuth();
  const fileInputRef = useRef(null);

  // Fluxo de importação
  const [etapa, setEtapa] = useState("upload"); // upload | mapeamento | preview | resultado
  const [nomeArquivo, setNomeArquivo] = useState("");
  const [colunasArquivo, setColunasArquivo] = useState([]);
  const [linhasArquivo, setLinhasArquivo] = useState([]);
  const [mapeamento, setMapeamento] = useState({});
  const [analisadas, setAnalisadas] = useState([]); // linhas com classificação
  const [erroGeral, setErroGeral] = useState("");
  const [processando, setProcessando] = useState(false);
  const [resultado, setResultado] = useState(null);

  // Exportação
  const [exportando, setExportando] = useState(false);
  const [erroExport, setErroExport] = useState("");

  async function handleArquivoSelecionado(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErroGeral("");
    try {
      const { colunas, linhas } = await lerArquivoPlanilha(file);
      if (colunas.length === 0 || linhas.length === 0) {
        setErroGeral("O arquivo parece estar vazio ou não foi possível ler as colunas.");
        return;
      }
      setNomeArquivo(file.name);
      setColunasArquivo(colunas);
      setLinhasArquivo(linhas);
      setMapeamento(inferirMapeamentoInicial(colunas));
      setEtapa("mapeamento");
    } catch (err) {
      setErroGeral("Não foi possível ler o arquivo: " + err.message);
    }
  }

  function atualizarMapeamento(coluna, campo) {
    setMapeamento((m) => ({ ...m, [coluna]: campo }));
  }

  const mapeamentoValido = useMemo(() => {
    const camposMapeados = Object.values(mapeamento);
    return CAMPOS_SISTEMA.filter((c) => c.obrigatorio).every((c) => camposMapeados.includes(c.key));
  }, [mapeamento]);

  async function avancarParaPreview() {
    setProcessando(true);
    setErroGeral("");

    // Monta objetos a partir do mapeamento
    const colunaParaCampo = mapeamento;
    const indiceColuna = {};
    colunasArquivo.forEach((c, i) => (indiceColuna[c] = i));

    const registros = linhasArquivo.map((linha) => {
      const obj = {};
      colunasArquivo.forEach((col) => {
        const campo = colunaParaCampo[col];
        if (campo && campo !== "ignorar") obj[campo] = linha[indiceColuna[col]];
      });
      return obj;
    });

    // Busca dados existentes para identificar Novo / Atualização
    const { data: existentes, error: errExist } = await supabase.from("funcionarios").select("id, matricula, cpf");
    if (errExist) {
      setErroGeral("Não foi possível verificar dados existentes: " + errExist.message);
      setProcessando(false);
      return;
    }
    const porMatricula = new Map(existentes.map((f) => [f.matricula, f]));
    const porCpf = new Map(existentes.filter((f) => f.cpf).map((f) => [f.cpf, f]));

    const { data: cargosExistentes } = await supabase.from("cargos").select("id, nome");
    const cargosMap = new Map((cargosExistentes || []).map((c) => [c.nome.toLowerCase(), c]));

    const analise = registros.map((r, idx) => {
      const erros = [];
      if (!r.matricula || !String(r.matricula).trim()) erros.push("Matrícula ausente");
      if (!r.nome_completo || !String(r.nome_completo).trim()) erros.push("Nome completo ausente");

      let dataNascimento = null, dataAdmissao = null;
      if (r.data_nascimento) {
        dataNascimento = normalizarData(r.data_nascimento);
        if (!dataNascimento) erros.push(`Data de nascimento inválida: "${r.data_nascimento}"`);
      }
      if (r.data_admissao) {
        dataAdmissao = normalizarData(r.data_admissao);
        if (!dataAdmissao) erros.push(`Data de admissão inválida: "${r.data_admissao}"`);
      }

      const matricula = r.matricula ? String(r.matricula).trim() : null;
      const cpf = r.cpf ? String(r.cpf).trim() : null;
      const existente = (matricula && porMatricula.get(matricula)) || (cpf && porCpf.get(cpf));
      const cargoNome = r.cargo_nome ? String(r.cargo_nome).trim() : null;
      const cargoExiste = cargoNome ? cargosMap.has(cargoNome.toLowerCase()) : true;

      return {
        linha: idx + 2, // +2 porque a linha 1 é o cabeçalho
        matricula,
        nome_completo: r.nome_completo ? capitalizarNome(r.nome_completo) : null,
        nome_cracha: r.nome_cracha || null,
        cpf,
        rg: r.rg || null,
        pis: r.pis || null,
        data_nascimento: dataNascimento,
        telefone: r.telefone || null,
        email: r.email || null,
        cargo_nome: cargoNome,
        cargo_novo: cargoNome && !cargoExiste,
        escala: r.escala || null,
        data_admissao: dataAdmissao,
        ctps: r.ctps || null,
        situacao: erros.length > 0 ? "Erro" : existente ? "Atualização" : "Novo",
        idExistente: existente?.id || null,
        erros,
      };
    });

    setAnalisadas(analise);
    setEtapa("preview");
    setProcessando(false);
  }

  async function confirmarImportacao() {
    setProcessando(true);
    setErroGeral("");

    const validas = analisadas.filter((a) => a.situacao !== "Erro");
    const nomesCargosNovos = [...new Set(validas.filter((a) => a.cargo_novo).map((a) => a.cargo_nome))];

    try {
      // 1) Backup automático antes de qualquer alteração
      const { data: backupFuncionarios } = await supabase.from("funcionarios").select("*");
      const pacoteBackup = { gerado_em: new Date().toISOString(), motivo: "pré-importação", funcionarios: backupFuncionarios };
      const blob = new Blob([JSON.stringify(pacoteBackup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `backup-pre-importacao-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // 2) Cria cargos novos, se houver
      let cargosMap = new Map();
      const { data: cargosAtuais } = await supabase.from("cargos").select("id, nome");
      (cargosAtuais || []).forEach((c) => cargosMap.set(c.nome.toLowerCase(), c));

      for (const nomeCargo of nomesCargosNovos) {
        const { data: novoCargo, error: errCargo } = await supabase.from("cargos").insert({ nome: nomeCargo }).select().single();
        if (!errCargo && novoCargo) cargosMap.set(novoCargo.nome.toLowerCase(), novoCargo);
      }

      // 3) Processa cada linha válida
      let criados = 0, atualizados = 0, comErro = 0;
      const detalheErros = [];

      for (const reg of validas) {
        const payload = {
          matricula: reg.matricula,
          nome_completo: reg.nome_completo,
          nome_cracha: reg.nome_cracha,
          cpf: reg.cpf,
          rg: reg.rg,
          pis: reg.pis,
          data_nascimento: reg.data_nascimento,
          telefone: reg.telefone,
          email: reg.email,
          cargo_id: reg.cargo_nome ? cargosMap.get(reg.cargo_nome.toLowerCase())?.id || null : null,
          escala: reg.escala,
          data_admissao: reg.data_admissao,
          ctps: reg.ctps,
        };

        if (reg.idExistente) {
          const { error } = await supabase.from("funcionarios").update({ ...payload, atualizado_por: usuario.id }).eq("id", reg.idExistente);
          if (error) { comErro++; detalheErros.push({ linha: reg.linha, erro: error.message }); }
          else atualizados++;
        } else {
          const { error } = await supabase.from("funcionarios").insert({ ...payload, status: "Ativo", criado_por: usuario.id, atualizado_por: usuario.id });
          if (error) { comErro++; detalheErros.push({ linha: reg.linha, erro: error.message }); }
          else criados++;
        }
      }

      // 4) Registra histórico da importação
      await supabase.from("importacoes").insert({
        nome_arquivo: nomeArquivo,
        total_linhas: analisadas.length,
        total_criados: criados,
        total_atualizados: atualizados,
        total_erros: comErro + analisadas.filter((a) => a.situacao === "Erro").length,
        detalhe_erros: detalheErros,
        usuario_id: usuario.id,
      });

      setResultado({
        criados, atualizados, comErro,
        erroValidacao: analisadas.filter((a) => a.situacao === "Erro").length,
        cargosNovos: nomesCargosNovos,
      });
      setEtapa("resultado");
    } catch (err) {
      setErroGeral("Erro durante a importação: " + err.message);
    } finally {
      setProcessando(false);
    }
  }

  function reiniciar() {
    setEtapa("upload");
    setNomeArquivo("");
    setColunasArquivo([]);
    setLinhasArquivo([]);
    setMapeamento({});
    setAnalisadas([]);
    setResultado(null);
    setErroGeral("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function exportarTudo(formato) {
    setExportando(true);
    setErroExport("");
    try {
      const { data, error } = await supabase
        .from("funcionarios")
        .select("matricula, nome_completo, cpf, status, cargos(nome), unidades(nome), data_admissao");
      if (error) throw error;

      const colunas = ["Matrícula", "Nome", "CPF", "Status", "Cargo", "Unidade", "Admissão"];
      const linhas = data.map((f) => [
        f.matricula, f.nome_completo, f.cpf || "—", f.status, f.cargos?.nome || "—", f.unidades?.nome || "—",
        f.data_admissao ? new Date(f.data_admissao).toLocaleDateString("pt-BR") : "—",
      ]);

      if (formato === "excel") gerarRelatorioExcel({ titulo: "Funcionários — Exportação Completa", colunas, linhas, nomeArquivo: "funcionarios-exportacao.xlsx" });
      if (formato === "word") gerarRelatorioWord({ titulo: "Funcionários — Exportação Completa", colunas, linhas, nomeArquivo: "funcionarios-exportacao.doc" });
      if (formato === "csv") {
        const csv = [colunas.join(";"), ...linhas.map((l) => l.join(";"))].join("\n");
        const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "funcionarios-exportacao.csv";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      setErroExport("Não foi possível exportar: " + err.message);
    } finally {
      setExportando(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 22, fontWeight: 700, color: "#16332A" }}>Importar / Exportar</div>
        <div style={{ fontSize: 13, color: "#7E8C86", marginTop: 2 }}>Importe funcionários de uma planilha do sistema antigo ou exporte os dados atuais.</div>
      </div>

      {/* ============ IMPORTAÇÃO ============ */}
      {podeEditar ? (
      <div style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, padding: "20px 22px" }}>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 16, fontWeight: 600, color: "#16332A", marginBottom: 16 }}>
          Importar Funcionários
        </div>

        <div style={{ display: "flex", gap: 22, marginBottom: 20, flexWrap: "wrap" }}>
          <Passo numero={1} titulo="Enviar arquivo" ativo={etapa === "upload"} concluido={etapa !== "upload"} />
          <Passo numero={2} titulo="Mapear colunas" ativo={etapa === "mapeamento"} concluido={["preview", "resultado"].includes(etapa)} />
          <Passo numero={3} titulo="Conferir e confirmar" ativo={etapa === "preview"} concluido={etapa === "resultado"} />
          <Passo numero={4} titulo="Resultado" ativo={etapa === "resultado"} concluido={false} />
        </div>

        {erroGeral && <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 13, padding: "10px 14px", borderRadius: 8, marginBottom: 16 }}>{erroGeral}</div>}

        {etapa === "upload" && (
          <div>
            <p style={{ fontSize: 13, color: "#5C6B64", marginTop: 0 }}>
              Envie um arquivo <strong>.csv</strong>, <strong>.xlsx</strong> ou <strong>.xls</strong> com cabeçalho na primeira linha.
              As colunas serão mapeadas no próximo passo.
            </p>
            <input ref={fileInputRef} type="file" accept=".csv,.txt,.xlsx,.xls" onChange={handleArquivoSelecionado} style={{ display: "none" }} id="arquivo-importacao" />
            <label htmlFor="arquivo-importacao" style={{ display: "inline-block", padding: "10px 20px", borderRadius: 8, background: "#2F6B4F", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
              Escolher arquivo
            </label>
          </div>
        )}

        {etapa === "mapeamento" && (
          <div>
            <p style={{ fontSize: 13, color: "#5C6B64", marginTop: 0 }}>
              Arquivo <strong>{nomeArquivo}</strong> — {linhasArquivo.length} linha(s) encontrada(s). Indique a qual campo do
              sistema cada coluna corresponde.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12, marginTop: 12 }}>
              {colunasArquivo.map((col) => (
                <div key={col}>
                  <label style={{ display: "block", fontSize: 12, color: "#5C6B64", marginBottom: 5, fontWeight: 600 }}>
                    Coluna do arquivo: <span style={{ color: "#16332A" }}>{col}</span>
                  </label>
                  <select style={{ ...inputStyle, width: "100%" }} value={mapeamento[col] || "ignorar"} onChange={(e) => atualizarMapeamento(col, e.target.value)}>
                    {CAMPOS_SISTEMA.map((c) => <option key={c.key} value={c.key}>{c.label}{c.obrigatorio ? " *" : ""}</option>)}
                  </select>
                </div>
              ))}
            </div>
            {!mapeamentoValido && (
              <div style={{ marginTop: 14, fontSize: 12.5, color: "#A8823E" }}>
                Mapeie ao menos os campos obrigatórios: Matrícula e Nome completo.
              </div>
            )}
            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button onClick={reiniciar} style={{ padding: "9px 18px", borderRadius: 7, border: "1px solid #DCE4E0", background: "#fff", color: "#5C6B64", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>Cancelar</button>
              <button
                onClick={avancarParaPreview}
                disabled={!mapeamentoValido || processando}
                style={{ padding: "9px 20px", borderRadius: 7, border: "none", background: !mapeamentoValido || processando ? "#A9BDB2" : "#2F6B4F", color: "#fff", fontSize: 13, cursor: !mapeamentoValido || processando ? "default" : "pointer", fontWeight: 600 }}
              >
                {processando ? "Analisando..." : "Avançar para conferência"}
              </button>
            </div>
          </div>
        )}

        {etapa === "preview" && (
          <div>
            <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
              <Contador label="Novos" valor={analisadas.filter((a) => a.situacao === "Novo").length} cor="#1E8A4C" bg="#EAF7EF" />
              <Contador label="Atualizações" valor={analisadas.filter((a) => a.situacao === "Atualização").length} cor="#A8823E" bg="#FBF4E7" />
              <Contador label="Com erro" valor={analisadas.filter((a) => a.situacao === "Erro").length} cor="#D43D3D" bg="#FCEAEA" />
            </div>

            <p style={{ fontSize: 12.5, color: "#5C6B64" }}>
              Funcionários já existentes (por matrícula ou CPF) serão <strong>atualizados</strong>; os demais serão{" "}
              <strong>criados</strong>. Um backup será baixado automaticamente antes de qualquer alteração ser salva.
            </p>

            <div style={{ border: "1px solid #E4E9E6", borderRadius: 8, overflow: "hidden", maxHeight: 360, overflowY: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: "#F6F8F7", position: "sticky", top: 0 }}>
                    {["Linha", "Matrícula", "Nome", "Cargo", "Situação", "Observações"].map((h) => (
                      <th key={h} style={{ textAlign: "left", padding: "9px 12px", color: "#5C6B64", fontWeight: 700, borderBottom: "1px solid #E4E9E6" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {analisadas.map((a) => (
                    <tr key={a.linha}>
                      <td style={{ padding: "8px 12px", borderBottom: "1px solid #F0F3F1", color: "#8C9A93" }}>{a.linha}</td>
                      <td style={{ padding: "8px 12px", borderBottom: "1px solid #F0F3F1", color: a.matricula ? "#16332A" : "#D43D3D" }}>{a.matricula || "ausente"}</td>
                      <td style={{ padding: "8px 12px", borderBottom: "1px solid #F0F3F1", color: "#16332A" }}>{a.nome_completo || "—"}</td>
                      <td style={{ padding: "8px 12px", borderBottom: "1px solid #F0F3F1", color: "#16332A" }}>
                        {a.cargo_nome || "—"} {a.cargo_novo && <span style={{ fontSize: 10.5, color: "#8A4FBF", fontWeight: 700 }}>(novo)</span>}
                      </td>
                      <td style={{ padding: "8px 12px", borderBottom: "1px solid #F0F3F1" }}>
                        <SituacaoBadge situacao={a.situacao} />
                      </td>
                      <td style={{ padding: "8px 12px", borderBottom: "1px solid #F0F3F1", color: "#D43D3D", fontSize: 11.5 }}>
                        {a.erros.join("; ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button onClick={reiniciar} style={{ padding: "9px 18px", borderRadius: 7, border: "1px solid #DCE4E0", background: "#fff", color: "#5C6B64", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>
                Cancelar importação
              </button>
              <button
                onClick={confirmarImportacao}
                disabled={processando || analisadas.every((a) => a.situacao === "Erro")}
                style={{ padding: "9px 20px", borderRadius: 7, border: "none", background: processando ? "#A9BDB2" : "#2F6B4F", color: "#fff", fontSize: 13, cursor: processando ? "default" : "pointer", fontWeight: 600 }}
              >
                {processando ? "Importando..." : "Confirmar importação"}
              </button>
            </div>
          </div>
        )}

        {etapa === "resultado" && resultado && (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ fontSize: 36, color: "#1E8A4C", marginBottom: 10 }}>✓</div>
            <p style={{ fontSize: 14, color: "#16332A", fontWeight: 600, marginBottom: 6 }}>Importação concluída</p>
            <p style={{ fontSize: 13, color: "#5C6B64", maxWidth: 480, margin: "0 auto 16px" }}>
              {resultado.criados} cadastro(s) criado(s), {resultado.atualizados} atualizado(s).
              {resultado.comErro > 0 && ` ${resultado.comErro} linha(s) falharam ao salvar.`}
              {resultado.erroValidacao > 0 && ` ${resultado.erroValidacao} linha(s) não foram importadas por erro de validação.`}
              {resultado.cargosNovos.length > 0 && ` Cargo(s) criado(s) automaticamente: ${resultado.cargosNovos.join(", ")}.`}
            </p>
            <button onClick={reiniciar} style={{ padding: "10px 20px", borderRadius: 8, border: "none", background: "#2F6B4F", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
              Importar outro arquivo
            </button>
          </div>
        )}
      </div>
      ) : (
        <div style={{ background: "#FBF4E7", color: "#A8823E", fontSize: 12.5, padding: "12px 16px", borderRadius: 8 }}>
          Apenas administradores e usuários podem importar funcionários. Você pode exportar os dados normalmente abaixo.
        </div>
      )}

      {/* ============ EXPORTAÇÃO ============ */}
      <div style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, padding: "20px 22px" }}>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 16, fontWeight: 600, color: "#16332A", marginBottom: 6 }}>
          Exportar Dados
        </div>
        <p style={{ fontSize: 13, color: "#5C6B64", marginTop: 0, marginBottom: 14 }}>
          Exporte todos os funcionários cadastrados em CSV, Excel ou Word.
        </p>
        {erroExport && <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 13, padding: "10px 14px", borderRadius: 8, marginBottom: 14 }}>{erroExport}</div>}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button onClick={() => exportarTudo("csv")} disabled={exportando} style={{ padding: "10px 18px", borderRadius: 8, border: "none", background: "#2F6B4F", color: "#fff", fontSize: 13, fontWeight: 700, cursor: exportando ? "default" : "pointer" }}>
            CSV — Todos
          </button>
          <button onClick={() => exportarTudo("excel")} disabled={exportando} style={{ padding: "10px 18px", borderRadius: 8, border: "1px solid #2F6B4F", background: "#fff", color: "#2F6B4F", fontSize: 13, fontWeight: 700, cursor: exportando ? "default" : "pointer" }}>
            Excel — Todos
          </button>
          <button onClick={() => exportarTudo("word")} disabled={exportando} style={{ padding: "10px 18px", borderRadius: 8, border: "1px solid #2F6B4F", background: "#fff", color: "#2F6B4F", fontSize: 13, fontWeight: 700, cursor: exportando ? "default" : "pointer" }}>
            Word — Todos
          </button>
        </div>
      </div>
    </div>
  );
}

function Contador({ label, valor, cor, bg }) {
  return (
    <div style={{ padding: "8px 16px", borderRadius: 8, background: bg }}>
      <div style={{ fontSize: 18, fontWeight: 700, color: cor, fontFamily: "'Source Serif Pro', Georgia, serif" }}>{valor}</div>
      <div style={{ fontSize: 11, color: cor }}>{label}</div>
    </div>
  );
}

function SituacaoBadge({ situacao }) {
  const map = {
    Novo: { color: "#1E8A4C", bg: "#EAF7EF" },
    "Atualização": { color: "#A8823E", bg: "#FBF4E7" },
    Erro: { color: "#D43D3D", bg: "#FCEAEA" },
  };
  const t = map[situacao] || { color: "#16332A", bg: "#F0F3F1" };
  return <span style={{ fontSize: 11, fontWeight: 700, color: t.color, background: t.bg, padding: "2px 9px", borderRadius: 10 }}>{situacao}</span>;
}
