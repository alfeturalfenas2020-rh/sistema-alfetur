import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../lib/AuthContext";

const inputStyle = {
  width: "100%", padding: "9px 12px", borderRadius: 7, border: "1px solid #DCE4E0",
  fontSize: 13.5, color: "#16332A", outline: "none", boxSizing: "border-box", background: "#FBFCFB", fontFamily: "inherit",
};

function FieldLabel({ children }) {
  return <label style={{ display: "block", fontSize: 12, color: "#5C6B64", marginBottom: 5, fontWeight: 600 }}>{children}</label>;
}

function Modal({ title, onClose, children, width = 560 }) {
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

function UnidadeForm({ initial, onCancel, onSave, salvando }) {
  const [nome, setNome] = useState(initial.nome || "");
  const [cnpj, setCnpj] = useState(initial.cnpj || "");
  const [ie, setIe] = useState(initial.ie || "");
  const [endereco, setEndereco] = useState(initial.endereco || "");
  const [bairro, setBairro] = useState(initial.bairro || "");
  const [cidade, setCidade] = useState(initial.cidade || "Alfenas");
  const [estado, setEstado] = useState(initial.estado || "MG");
  const [cep, setCep] = useState(initial.cep || "");

  function handleSalvar() {
    onSave({
      nome: nome.trim(),
      cnpj: cnpj.trim() || null,
      ie: ie.trim() || null,
      endereco: endereco.trim() || null,
      bairro: bairro.trim() || null,
      cidade: cidade.trim() || null,
      estado: estado.trim() || null,
      cep: cep.trim() || null,
    });
  }

  return (
    <div>
      <p style={{ fontSize: 12.5, color: "#7E8C86", marginTop: 0, marginBottom: 16 }}>
        Esta mesma lista é usada como filial/garagem da ALFETUR e também como cadastro de
        empresas clientes — os dados abaixo preenchem automaticamente o "Comprador" na tela de Recibos.
      </p>

      <FieldLabel>Nome da unidade / empresa cliente</FieldLabel>
      <input style={inputStyle} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Filial Guaxupé ou Nome do cliente" autoFocus />

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 14, marginTop: 14 }}>
        <div><FieldLabel>CNPJ</FieldLabel><input style={inputStyle} value={cnpj} onChange={(e) => setCnpj(e.target.value)} placeholder="00.000.000/0001-00" /></div>
        <div><FieldLabel>IE</FieldLabel><input style={inputStyle} value={ie} onChange={(e) => setIe(e.target.value)} /></div>
      </div>

      <div style={{ marginTop: 14 }}>
        <FieldLabel>Endereço</FieldLabel>
        <input style={inputStyle} value={endereco} onChange={(e) => setEndereco(e.target.value)} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 14, marginTop: 14 }}>
        <div><FieldLabel>Bairro</FieldLabel><input style={inputStyle} value={bairro} onChange={(e) => setBairro(e.target.value)} /></div>
        <div><FieldLabel>Cidade</FieldLabel><input style={inputStyle} value={cidade} onChange={(e) => setCidade(e.target.value)} /></div>
        <div><FieldLabel>Estado</FieldLabel><input style={inputStyle} value={estado} onChange={(e) => setEstado(e.target.value)} /></div>
        <div><FieldLabel>CEP</FieldLabel><input style={inputStyle} value={cep} onChange={(e) => setCep(e.target.value)} /></div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 22 }}>
        <button onClick={onCancel} style={{ padding: "9px 18px", borderRadius: 7, border: "1px solid #DCE4E0", background: "#fff", color: "#5C6B64", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>Cancelar</button>
        <button
          onClick={handleSalvar}
          disabled={!nome.trim() || salvando}
          style={{ padding: "9px 20px", borderRadius: 7, border: "none", background: !nome.trim() || salvando ? "#A9BDB2" : "#2F6B4F", color: "#fff", fontSize: 13, cursor: !nome.trim() || salvando ? "default" : "pointer", fontWeight: 600 }}
        >
          {salvando ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </div>
  );
}

function ConfirmDelete({ nome, vinculados, onCancel, onConfirm, excluindo }) {
  return (
    <div>
      {vinculados > 0 ? (
        <p style={{ fontSize: 13.5, color: "#3C4944", lineHeight: 1.5 }}>
          <strong style={{ color: "#D43D3D" }}>{nome}</strong> não pode ser excluída agora porque há{" "}
          <strong>{vinculados} funcionário(s)</strong> vinculados a ela. Mova esses funcionários para outra
          unidade antes de excluir.
        </p>
      ) : (
        <p style={{ fontSize: 13.5, color: "#3C4944", lineHeight: 1.5 }}>
          Tem certeza que deseja excluir <strong style={{ color: "#16332A" }}>{nome}</strong>?
        </p>
      )}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
        <button onClick={onCancel} style={{ padding: "9px 18px", borderRadius: 7, border: "1px solid #DCE4E0", background: "#fff", color: "#5C6B64", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>
          {vinculados > 0 ? "Entendi" : "Cancelar"}
        </button>
        {vinculados === 0 && (
          <button onClick={onConfirm} disabled={excluindo} style={{ padding: "9px 18px", borderRadius: 7, border: "none", background: "#D43D3D", color: "#fff", fontSize: 13, cursor: excluindo ? "default" : "pointer", fontWeight: 600 }}>
            {excluindo ? "Excluindo..." : "Excluir"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Empresas() {
  const { isAdmin } = useAuth();
  const [unidades, setUnidades] = useState([]);
  const [contagens, setContagens] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [modal, setModal] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [toast, setToast] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    setCarregando(true);
    setErro("");
    const { data: unidadesData, error: errU } = await supabase.from("unidades").select("*").order("nome");
    if (errU) {
      setErro("Não foi possível carregar as unidades: " + errU.message);
      setCarregando(false);
      return;
    }
    const { data: funcData } = await supabase.from("funcionarios").select("unidade_id");
    const mapa = {};
    (funcData || []).forEach((f) => {
      if (f.unidade_id) mapa[f.unidade_id] = (mapa[f.unidade_id] || 0) + 1;
    });
    setUnidades(unidadesData || []);
    setContagens(mapa);
    setCarregando(false);
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  async function handleSaveNovo(dados) {
    setSalvando(true);
    const { error } = await supabase.from("unidades").insert(dados);
    setSalvando(false);
    if (error) {
      showToast(error.message.includes("duplicate") ? "Já existe uma unidade/empresa com esse nome." : "Erro ao salvar: " + error.message);
      return;
    }
    setModal(null);
    showToast("Cadastro salvo com sucesso.");
    carregar();
  }

  async function handleSaveEdit(dados) {
    setSalvando(true);
    const { error } = await supabase.from("unidades").update(dados).eq("id", modal.edit.id);
    setSalvando(false);
    if (error) {
      showToast("Erro ao atualizar: " + error.message);
      return;
    }
    setModal(null);
    showToast("Cadastro atualizado com sucesso.");
    carregar();
  }

  async function handleDelete(row) {
    setExcluindo(true);
    const { error } = await supabase.from("unidades").delete().eq("id", row.id);
    setExcluindo(false);
    if (error) {
      showToast("Erro ao excluir: " + error.message);
      return;
    }
    setModal(null);
    showToast(`${row.nome} foi excluída.`);
    carregar();
  }

  if (carregando) {
    return <div style={{ padding: 40, textAlign: "center", color: "#8C9A93" }}>Carregando unidades...</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 22, fontWeight: 700, color: "#16332A" }}>Empresas / Unidades</div>
          <div style={{ fontSize: 13, color: "#7E8C86", marginTop: 2 }}>
            {unidades.length} cadastradas — filiais da ALFETUR e empresas clientes (usadas nos Recibos)
          </div>
        </div>
        {isAdmin && (
          <button onClick={() => setModal("novo")} style={{ padding: "10px 18px", borderRadius: 8, border: "none", background: "#2F6B4F", color: "#fff", fontSize: 13, cursor: "pointer", fontWeight: 700 }}>
            + Adicionar
          </button>
        )}
      </div>

      {erro && <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 13, padding: "10px 14px", borderRadius: 8 }}>{erro}</div>}

      {!isAdmin && (
        <div style={{ background: "#FBF4E7", color: "#A8823E", fontSize: 12.5, padding: "9px 14px", borderRadius: 8 }}>
          Apenas administradores podem criar, editar ou excluir unidades/empresas.
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
        {unidades.map((u) => (
          <div key={u.id} style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, padding: "18px 20px" }}>
            <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 15, fontWeight: 600, color: "#16332A", marginBottom: 6 }}>
              {u.nome}
            </div>
            <div style={{ fontSize: 12, color: "#8C9A93", marginBottom: 4 }}>
              {u.cnpj ? `CNPJ: ${u.cnpj}` : "Sem CNPJ cadastrado"}
            </div>
            <div style={{ fontSize: 12.5, color: "#7E8C86", marginBottom: 14 }}>
              {contagens[u.id] || 0} funcionário(s) vinculado(s)
            </div>
            {isAdmin && (
              <div style={{ display: "flex", gap: 14 }}>
                <button onClick={() => setModal({ edit: u })} style={{ background: "none", border: "none", color: "#2F6B4F", cursor: "pointer", fontSize: 12.5, fontWeight: 700, padding: 0 }}>Editar</button>
                <button onClick={() => setModal({ delete: u })} style={{ background: "none", border: "none", color: "#D43D3D", cursor: "pointer", fontSize: 12.5, fontWeight: 700, padding: 0 }}>Excluir</button>
              </div>
            )}
          </div>
        ))}
        {unidades.length === 0 && (
          <div style={{ gridColumn: "1 / -1", textAlign: "center", color: "#9AA8A1", fontSize: 13, padding: "30px 0" }}>
            Nenhuma unidade/empresa cadastrada ainda.
          </div>
        )}
      </div>

      {modal === "novo" && (
        <Modal title="Adicionar unidade / empresa cliente" onClose={() => setModal(null)}>
          <UnidadeForm initial={{}} onCancel={() => setModal(null)} onSave={handleSaveNovo} salvando={salvando} />
        </Modal>
      )}
      {modal && modal.edit && (
        <Modal title="Editar unidade / empresa cliente" onClose={() => setModal(null)}>
          <UnidadeForm initial={modal.edit} onCancel={() => setModal(null)} onSave={handleSaveEdit} salvando={salvando} />
        </Modal>
      )}
      {modal && modal.delete && (
        <Modal title="Excluir unidade" onClose={() => setModal(null)} width={440}>
          <ConfirmDelete
            nome={modal.delete.nome}
            vinculados={contagens[modal.delete.id] || 0}
            onCancel={() => setModal(null)}
            onConfirm={() => handleDelete(modal.delete)}
            excluindo={excluindo}
          />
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
