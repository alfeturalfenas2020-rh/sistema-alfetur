import React, { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import { useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../lib/AuthContext";

const STATUS_LISTA = ["Ativo", "Desligado", "Férias", "Afastado"];
const SEXO_LISTA = ["Masculino", "Feminino", "Outro"];
const ESTADO_CIVIL_LISTA = ["Solteiro(a)", "Casado(a)", "Divorciado(a)", "Viúvo(a)", "União estável"];
const ESCALA_LISTA = ["6x1", "5x2", "12x36", "Plantão", "Administrativa (seg-sex)"];
const CNH_CATEGORIA_LISTA = ["A", "B", "AB", "C", "D", "E"];

const inputStyle = {
  width: "100%", padding: "9px 12px", borderRadius: 7, border: "1px solid #DCE4E0",
  fontSize: 13.5, color: "#16332A", outline: "none", boxSizing: "border-box", background: "#FBFCFB", fontFamily: "inherit",
};

function StatusBadge({ status }) {
  const map = {
    Ativo: { color: "#1E8A4C", bg: "#EAF7EF" },
    Desligado: { color: "#D43D3D", bg: "#FCEAEA" },
    Férias: { color: "#A8823E", bg: "#FBF4E7" },
    Afastado: { color: "#9C4A3A", bg: "#F8EDEA" },
  };
  const t = map[status] || { color: "#16332A", bg: "#F0F3F1" };
  return (
    <span style={{ fontSize: 11.5, fontWeight: 700, color: t.color, background: t.bg, padding: "3px 10px", borderRadius: 12, whiteSpace: "nowrap" }}>
      ● {(status || "").toUpperCase()}
    </span>
  );
}

function Modal({ title, onClose, children, width = 640 }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(22, 51, 42, 0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20 }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, width, maxWidth: "100%", maxHeight: "88vh", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,0.22)" }}>
        <div style={{ padding: "18px 22px", borderBottom: "1px solid #E4E9E6", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff" }}>
          <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 17, fontWeight: 600, color: "#16332A" }}>{title}</div>
          <button onClick={onClose} style={{ background: "transparent", border: "none", fontSize: 18, color: "#8C9A93", cursor: "pointer" }}>×</button>
        </div>
        <div style={{ padding: 22 }}>{children}</div>
      </div>
    </div>
  );
}

function FieldLabel({ children }) {
  return <label style={{ display: "block", fontSize: 12, color: "#5C6B64", marginBottom: 5, fontWeight: 600 }}>{children}</label>;
}

const FORM_TABS = [
  { key: "pessoais", label: "Dados Pessoais" },
  { key: "profissionais", label: "Dados Profissionais" },
  { key: "cnh", label: "CNH" },
  { key: "documentos", label: "Documentos" },
];

const FUNCIONARIO_VAZIO = {
  matricula: "", nome_completo: "", nome_cracha: "", cpf: "", rg: "", pis: "",
  data_nascimento: "", sexo: SEXO_LISTA[0], estado_civil: ESTADO_CIVIL_LISTA[0],
  endereco: "", telefone: "", email: "", nome_pai: "", nome_mae: "",
  cargo_id: "", unidade_id: "", escala: ESCALA_LISTA[0],
  data_admissao: "", data_desligamento: "", status: "Ativo",
  cnh_numero: "", cnh_categoria: CNH_CATEGORIA_LISTA[1], cnh_emissao: "", cnh_validade: "",
  ctps: "", observacoes: "",
};

function FuncionarioForm({ initial, cargos, unidades, onCancel, onSave, salvando }) {
  const [form, setForm] = useState(initial);
  const [tab, setTab] = useState("pessoais");
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const canSave = form.nome_completo && form.matricula;

  return (
    <div>
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid #E4E9E6", marginBottom: 18 }}>
        {FORM_TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            padding: "9px 14px", border: "none", background: "none", cursor: "pointer",
            fontSize: 12.5, fontWeight: 700, color: tab === t.key ? "#16332A" : "#9AA8A1",
            borderBottom: tab === t.key ? "2px solid #2F6B4F" : "2px solid transparent", marginBottom: -1,
          }}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "pessoais" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div><FieldLabel>Matrícula</FieldLabel><input style={inputStyle} value={form.matricula} onChange={set("matricula")} placeholder="Ex: 0312" /></div>
            <div><FieldLabel>Nome do crachá</FieldLabel><input style={inputStyle} value={form.nome_cracha || ""} onChange={set("nome_cracha")} placeholder="Nome reduzido" /></div>
          </div>
          <div style={{ marginTop: 14 }}><FieldLabel>Nome completo</FieldLabel><input style={inputStyle} value={form.nome_completo} onChange={set("nome_completo")} placeholder="Nome completo do funcionário" /></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginTop: 14 }}>
            <div><FieldLabel>CPF</FieldLabel><input style={inputStyle} value={form.cpf || ""} onChange={set("cpf")} placeholder="000.000.000-00" /></div>
            <div><FieldLabel>RG</FieldLabel><input style={inputStyle} value={form.rg || ""} onChange={set("rg")} placeholder="00.000.000" /></div>
            <div><FieldLabel>PIS</FieldLabel><input style={inputStyle} value={form.pis || ""} onChange={set("pis")} placeholder="000.0000.000-0" /></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 14 }}>
            <div><FieldLabel>Data de nascimento</FieldLabel><input type="date" style={inputStyle} value={form.data_nascimento || ""} onChange={set("data_nascimento")} /></div>
            <div><FieldLabel>Sexo</FieldLabel><select style={inputStyle} value={form.sexo || ""} onChange={set("sexo")}>{SEXO_LISTA.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
          </div>
          <div style={{ marginTop: 14 }}><FieldLabel>Estado civil</FieldLabel><select style={inputStyle} value={form.estado_civil || ""} onChange={set("estado_civil")}>{ESTADO_CIVIL_LISTA.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
          <div style={{ marginTop: 14 }}><FieldLabel>Endereço completo</FieldLabel><input style={inputStyle} value={form.endereco || ""} onChange={set("endereco")} placeholder="Rua, número, bairro, cidade/UF, CEP" /></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 14 }}>
            <div><FieldLabel>Telefone</FieldLabel><input style={inputStyle} value={form.telefone || ""} onChange={set("telefone")} placeholder="(00) 00000-0000" /></div>
            <div><FieldLabel>E-mail</FieldLabel><input style={inputStyle} value={form.email || ""} onChange={set("email")} placeholder="nome@empresa.com.br" /></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 14 }}>
            <div><FieldLabel>Nome do pai</FieldLabel><input style={inputStyle} value={form.nome_pai || ""} onChange={set("nome_pai")} placeholder="Nome completo do pai" /></div>
            <div><FieldLabel>Nome da mãe</FieldLabel><input style={inputStyle} value={form.nome_mae || ""} onChange={set("nome_mae")} placeholder="Nome completo da mãe" /></div>
          </div>
        </div>
      )}

      {tab === "profissionais" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div>
              <FieldLabel>Cargo</FieldLabel>
              <select style={inputStyle} value={form.cargo_id || ""} onChange={set("cargo_id")}>
                <option value="">Selecione...</option>
                {cargos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel>Escala</FieldLabel>
              <select style={inputStyle} value={form.escala || ""} onChange={set("escala")}>{ESCALA_LISTA.map((e) => <option key={e} value={e}>{e}</option>)}</select>
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <FieldLabel>Unidade</FieldLabel>
            <select style={inputStyle} value={form.unidade_id || ""} onChange={set("unidade_id")}>
              <option value="">Selecione...</option>
              {unidades.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
            </select>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginTop: 14 }}>
            <div><FieldLabel>Data de admissão</FieldLabel><input type="date" style={inputStyle} value={form.data_admissao || ""} onChange={set("data_admissao")} /></div>
            <div><FieldLabel>Data de desligamento</FieldLabel><input type="date" style={inputStyle} value={form.data_desligamento || ""} onChange={set("data_desligamento")} /></div>
            <div><FieldLabel>Status</FieldLabel><select style={inputStyle} value={form.status} onChange={set("status")}>{STATUS_LISTA.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
          </div>
        </div>
      )}

      {tab === "cnh" && (
        <div>
          <p style={{ fontSize: 12, color: "#8C9A93", marginTop: 0, marginBottom: 16 }}>Preencha apenas se o funcionário possuir CNH.</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div><FieldLabel>Número da CNH</FieldLabel><input style={inputStyle} value={form.cnh_numero || ""} onChange={set("cnh_numero")} placeholder="00000000000" /></div>
            <div><FieldLabel>Categoria</FieldLabel><select style={inputStyle} value={form.cnh_categoria || ""} onChange={set("cnh_categoria")}>{CNH_CATEGORIA_LISTA.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 14 }}>
            <div><FieldLabel>Data de emissão</FieldLabel><input type="date" style={inputStyle} value={form.cnh_emissao || ""} onChange={set("cnh_emissao")} /></div>
            <div><FieldLabel>Data de validade</FieldLabel><input type="date" style={inputStyle} value={form.cnh_validade || ""} onChange={set("cnh_validade")} /></div>
          </div>
        </div>
      )}

      {tab === "documentos" && (
        <div>
          <div><FieldLabel>Carteira de Trabalho</FieldLabel><input style={inputStyle} value={form.ctps || ""} onChange={set("ctps")} placeholder="Número, série e UF" /></div>
          <div style={{ marginTop: 14 }}>
            <FieldLabel>Observações</FieldLabel>
            <textarea style={{ ...inputStyle, minHeight: 110, resize: "vertical" }} value={form.observacoes || ""} onChange={set("observacoes")} placeholder="Informações complementares" />
          </div>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 24, borderTop: "1px solid #F0F3F1", paddingTop: 18 }}>
        <button onClick={onCancel} style={{ padding: "9px 18px", borderRadius: 7, border: "1px solid #DCE4E0", background: "#fff", color: "#5C6B64", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>Cancelar</button>
        <button
          onClick={() => onSave(form)}
          disabled={!canSave || salvando}
          style={{ padding: "9px 20px", borderRadius: 7, border: "none", background: !canSave || salvando ? "#A9BDB2" : "#2F6B4F", color: "#fff", fontSize: 13, cursor: !canSave || salvando ? "default" : "pointer", fontWeight: 600 }}
        >
          {salvando ? "Salvando..." : "Salvar funcionário"}
        </button>
      </div>
    </div>
  );
}

function ConfirmDelete({ nome, onCancel, onConfirm, excluindo }) {
  return (
    <div>
      <p style={{ fontSize: 13.5, color: "#3C4944", lineHeight: 1.5 }}>
        Tem certeza que deseja excluir <strong style={{ color: "#16332A" }}>{nome}</strong>? Esta ação é registrada na auditoria e não pode ser desfeita por aqui.
      </p>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
        <button onClick={onCancel} style={{ padding: "9px 18px", borderRadius: 7, border: "1px solid #DCE4E0", background: "#fff", color: "#5C6B64", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>Cancelar</button>
        <button onClick={onConfirm} disabled={excluindo} style={{ padding: "9px 18px", borderRadius: 7, border: "none", background: "#D43D3D", color: "#fff", fontSize: 13, cursor: excluindo ? "default" : "pointer", fontWeight: 600 }}>
          {excluindo ? "Excluindo..." : "Excluir"}
        </button>
      </div>
    </div>
  );
}

function gerarFichaIndividualPDF(f) {
  const doc = new jsPDF();
  doc.setFont("times", "normal");
  const fd = (d) => (d ? new Date(d).toLocaleDateString("pt-BR") : "—");

  doc.setFontSize(15);
  doc.setTextColor(22, 51, 42);
  doc.text("ALFETUR — Alfenas Transportes e Turismo", 14, 18);

  doc.setFontSize(12);
  doc.setTextColor(47, 107, 79);
  doc.text("Ficha Individual do Funcionário", 14, 26);

  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(`Emitida em ${new Date().toLocaleString("pt-BR")}`, 14, 32);

  doc.setDrawColor(47, 107, 79);
  doc.line(14, 36, 196, 36);

  let y = 46;
  const secao = (titulo) => {
    doc.setFontSize(11);
    doc.setTextColor(22, 51, 42);
    doc.setFont("times", "bold");
    doc.text(titulo, 14, y);
    doc.setFont("times", "normal");
    y += 7;
  };
  const campo = (label, valor) => {
    doc.setFontSize(9.5);
    doc.setTextColor(90, 90, 90);
    doc.text(`${label}:`, 14, y);
    doc.setTextColor(30, 30, 30);
    doc.text(String(valor ?? "—") || "—", 60, y);
    y += 6;
  };

  secao("Dados Pessoais");
  campo("Matrícula", f.matricula);
  campo("Nome completo", f.nome_completo);
  campo("Nome do crachá", f.nome_cracha);
  campo("CPF", f.cpf);
  campo("RG", f.rg);
  campo("PIS", f.pis);
  campo("Data de nascimento", fd(f.data_nascimento));
  campo("Sexo", f.sexo);
  campo("Estado civil", f.estado_civil);
  campo("Endereço", f.endereco);
  campo("Telefone", f.telefone);
  campo("E-mail", f.email);
  campo("Nome do pai", f.nome_pai);
  campo("Nome da mãe", f.nome_mae);

  y += 4;
  secao("Dados Profissionais");
  campo("Cargo", f.cargos?.nome);
  campo("Unidade", f.unidades?.nome);
  campo("Escala", f.escala);
  campo("Data de admissão", fd(f.data_admissao));
  campo("Data de desligamento", fd(f.data_desligamento));
  campo("Status", f.status);

  y += 4;
  secao("CNH");
  campo("Número", f.cnh_numero);
  campo("Categoria", f.cnh_categoria);
  campo("Emissão", fd(f.cnh_emissao));
  campo("Validade", fd(f.cnh_validade));

  y += 4;
  secao("Documentos");
  campo("Carteira de Trabalho", f.ctps);
  if (f.observacoes) {
    y += 2;
    doc.setFontSize(9.5);
    doc.setTextColor(90, 90, 90);
    doc.text("Observações:", 14, y);
    y += 6;
    doc.setTextColor(30, 30, 30);
    const linhas = doc.splitTextToSize(f.observacoes, 180);
    doc.text(linhas, 14, y);
    y += linhas.length * 5;
  }

  y += 16;
  doc.setDrawColor(200, 200, 200);
  doc.line(20, y, 90, y);
  doc.line(120, y, 190, y);
  doc.setFontSize(8.5);
  doc.setTextColor(120, 120, 120);
  doc.text("Assinatura do funcionário", 30, y + 5);
  doc.text("Assinatura do responsável (RH)", 128, y + 5);

  doc.save(`ficha-${f.matricula}-${(f.nome_completo || "").split(" ")[0].toLowerCase()}.pdf`);
}

export default function Funcionarios() {
  const { usuario, isAdmin, podeEditar } = useAuth();
  const [lista, setLista] = useState([]);
  const [cargos, setCargos] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [searchParams] = useSearchParams();
  const [busca, setBusca] = useState(searchParams.get("busca") || "");
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    carregarTudo();
  }, []);

  async function carregarTudo() {
    setCarregando(true);
    setErro("");
    const [funcRes, cargosRes, unidadesRes] = await Promise.all([
      supabase.from("funcionarios").select("*, cargos(nome), unidades(nome)").order("nome_completo"),
      supabase.from("cargos").select("*").order("nome"),
      supabase.from("unidades").select("*").order("nome"),
    ]);
    if (funcRes.error) setErro("Não foi possível carregar os funcionários: " + funcRes.error.message);
    else setLista(funcRes.data || []);
    setCargos(cargosRes.data || []);
    setUnidades(unidadesRes.data || []);
    setCarregando(false);
  }

  const filtrada = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return lista;
    return lista.filter((f) =>
      f.nome_completo?.toLowerCase().includes(q) ||
      f.matricula?.includes(q) ||
      f.cpf?.includes(q) ||
      f.cargos?.nome?.toLowerCase().includes(q)
    );
  }, [lista, busca]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  async function handleSaveNovo(form) {
    setSalvando(true);
    const payload = { ...form, criado_por: usuario.id, atualizado_por: usuario.id };
    delete payload.id;
    delete payload.cargos;
    delete payload.unidades;
    const { error } = await supabase.from("funcionarios").insert(payload);
    setSalvando(false);
    if (error) {
      showToast("Erro ao salvar: " + (error.message.includes("duplicate") ? "matrícula ou CPF já cadastrados." : error.message));
      return;
    }
    setModal(null);
    showToast("Funcionário cadastrado com sucesso.");
    carregarTudo();
  }

  async function handleSaveEdit(form) {
    setSalvando(true);
    const payload = { ...form, atualizado_por: usuario.id };
    const id = payload.id;
    delete payload.id;
    delete payload.cargos;
    delete payload.unidades;
    delete payload.criado_por;
    delete payload.criado_em;
    const { error } = await supabase.from("funcionarios").update(payload).eq("id", id);
    setSalvando(false);
    if (error) {
      showToast("Erro ao atualizar: " + error.message);
      return;
    }
    setModal(null);
    showToast("Cadastro atualizado com sucesso.");
    carregarTudo();
  }

  async function handleDelete(row) {
    setExcluindo(true);
    const { error } = await supabase.from("funcionarios").delete().eq("id", row.id);
    setExcluindo(false);
    if (error) {
      showToast(isAdmin ? "Erro ao excluir: " + error.message : "Apenas administradores podem excluir funcionários.");
      return;
    }
    setModal(null);
    showToast(`${row.nome_completo} foi excluído.`);
    carregarTudo();
  }

  if (carregando) {
    return <div style={{ padding: 40, textAlign: "center", color: "#8C9A93" }}>Carregando funcionários...</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 22, fontWeight: 700, color: "#16332A" }}>Funcionários</div>
          <div style={{ fontSize: 13, color: "#7E8C86", marginTop: 2 }}>{lista.length} cadastrados · {filtrada.length} exibidos</div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {podeEditar && (
            <>
              <a
                href="/importar"
                style={{ padding: "10px 16px", borderRadius: 8, border: "1px solid #2F6B4F", background: "#fff", color: "#2F6B4F", fontSize: 13, fontWeight: 700, textDecoration: "none", display: "flex", alignItems: "center", gap: 7 }}
              >
                ⇄ Importar (Excel / PDF)
              </a>
              <button onClick={() => setModal("novo")} style={{ padding: "10px 18px", borderRadius: 8, border: "none", background: "#2F6B4F", color: "#fff", fontSize: 13, cursor: "pointer", fontWeight: 700 }}>
                + Adicionar funcionário
              </button>
            </>
          )}
        </div>
      </div>

      {erro && <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 13, padding: "10px 14px", borderRadius: 8 }}>{erro}</div>}

      <div style={{ position: "relative", maxWidth: 420 }}>
        <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9AA8A1", fontSize: 13 }}>⌕</span>
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar por nome, matrícula, CPF ou cargo..." style={{ ...inputStyle, paddingLeft: 34, background: "#fff" }} />
      </div>

      <div style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "#F6F8F7" }}>
              {["Matrícula", "Nome", "Cargo", "Unidade", "Status", "Ações"].map((h) => (
                <th key={h} style={{ textAlign: "left", padding: "11px 16px", color: "#5C6B64", fontWeight: 700, borderBottom: "1px solid #E4E9E6", fontSize: 12 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtrada.map((f) => (
              <tr key={f.id}>
                <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#5C6B64" }}>{f.matricula}</td>
                <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#16332A", fontWeight: 500 }}>{f.nome_completo}</td>
                <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#5C6B64" }}>{f.cargos?.nome || "—"}</td>
                <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#5C6B64" }}>{f.unidades?.nome || "—"}</td>
                <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1" }}><StatusBadge status={f.status} /></td>
                <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1" }}>
                  <div style={{ display: "flex", gap: 14 }}>
                    <button onClick={() => gerarFichaIndividualPDF(f)} style={{ background: "none", border: "none", color: "#5C6B64", cursor: "pointer", fontSize: 12.5, fontWeight: 700, padding: 0 }}>Ficha PDF</button>
                    {podeEditar && (
                      <button onClick={() => setModal({ edit: f })} style={{ background: "none", border: "none", color: "#2F6B4F", cursor: "pointer", fontSize: 12.5, fontWeight: 700, padding: 0 }}>Editar</button>
                    )}
                    {isAdmin && (
                      <button onClick={() => setModal({ delete: f })} style={{ background: "none", border: "none", color: "#D43D3D", cursor: "pointer", fontSize: 12.5, fontWeight: 700, padding: 0 }}>Excluir</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtrada.length === 0 && (
              <tr><td colSpan={6} style={{ padding: "30px 16px", textAlign: "center", color: "#9AA8A1", fontSize: 13 }}>Nenhum funcionário encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {modal === "novo" && (
        <Modal title="Adicionar funcionário" onClose={() => setModal(null)}>
          <FuncionarioForm initial={FUNCIONARIO_VAZIO} cargos={cargos} unidades={unidades} onCancel={() => setModal(null)} onSave={handleSaveNovo} salvando={salvando} />
        </Modal>
      )}
      {modal && modal.edit && (
        <Modal title="Editar funcionário" onClose={() => setModal(null)}>
          <FuncionarioForm initial={modal.edit} cargos={cargos} unidades={unidades} onCancel={() => setModal(null)} onSave={handleSaveEdit} salvando={salvando} />
        </Modal>
      )}
      {modal && modal.delete && (
        <Modal title="Excluir funcionário" onClose={() => setModal(null)} width={440}>
          <ConfirmDelete nome={modal.delete.nome_completo} onCancel={() => setModal(null)} onConfirm={() => handleDelete(modal.delete)} excluindo={excluindo} />
        </Modal>
      )}

      {toast && (
        <div style={{ position: "fixed", bottom: 24, right: 24, background: "#16332A", color: "#fff", padding: "12px 18px", borderRadius: 8, fontSize: 13, boxShadow: "0 6px 20px rgba(0,0,0,0.18)", zIndex: 60 }}>
          {toast}
        </div>
      )}
    </div>
  );
}
