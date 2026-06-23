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
function formatarMoeda(v) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);
}

export default function Configuracoes() {
  const { usuario, isAdmin } = useAuth();
  const [valorPassagem, setValorPassagem] = useState("");
  const [valorValeTransporte, setValorValeTransporte] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    setCarregando(true);
    setErro("");
    const { data, error } = await supabase.from("configuracoes").select("*");
    if (error) {
      setErro("Não foi possível carregar as configurações: " + error.message);
      setCarregando(false);
      return;
    }
    const mapa = {};
    (data || []).forEach((c) => { mapa[c.chave] = c.valor; });
    setValorPassagem(mapa.valor_passagem ?? 9.05);
    setValorValeTransporte(mapa.valor_vale_transporte ?? 3.9);
    setCarregando(false);
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  async function salvar() {
    setSalvando(true);
    setErro("");
    const atualizacoes = [
      { chave: "valor_passagem", valor: Number(valorPassagem), atualizado_por: usuario.id },
      { chave: "valor_vale_transporte", valor: Number(valorValeTransporte), atualizado_por: usuario.id },
    ];
    const { error } = await supabase.from("configuracoes").upsert(atualizacoes, { onConflict: "chave" });
    setSalvando(false);
    if (error) {
      setErro("Não foi possível salvar: " + error.message);
      return;
    }
    showToast("Valores atualizados com sucesso. Novos recibos já usarão os novos preços.");
  }

  if (carregando) {
    return <div style={{ padding: 40, textAlign: "center", color: "#8C9A93" }}>Carregando configurações...</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 22, fontWeight: 700, color: "#16332A" }}>Configurações</div>
        <div style={{ fontSize: 13, color: "#7E8C86", marginTop: 2 }}>Valores padrão usados ao criar um novo recibo.</div>
      </div>

      {erro && <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 13, padding: "10px 14px", borderRadius: 8 }}>{erro}</div>}

      {!isAdmin && (
        <div style={{ background: "#FBF4E7", color: "#A8823E", fontSize: 12.5, padding: "9px 14px", borderRadius: 8 }}>
          Apenas administradores podem alterar estes valores.
        </div>
      )}

      <div style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, padding: "20px 22px", maxWidth: 480 }}>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 16, fontWeight: 600, color: "#16332A", marginBottom: 16 }}>
          Preços dos Recibos
        </div>

        <div style={{ marginBottom: 16 }}>
          <FieldLabel>Valor da Passagem (REQUISIÇÃO FAMA)</FieldLabel>
          <input
            type="number" step="0.01" style={inputStyle} value={valorPassagem}
            onChange={(e) => setValorPassagem(e.target.value)} disabled={!isAdmin}
          />
          <div style={{ fontSize: 11.5, color: "#8C9A93", marginTop: 4 }}>Atual: {formatarMoeda(valorPassagem)}</div>
        </div>

        <div style={{ marginBottom: 8 }}>
          <FieldLabel>Valor do Vale Transporte</FieldLabel>
          <input
            type="number" step="0.01" style={inputStyle} value={valorValeTransporte}
            onChange={(e) => setValorValeTransporte(e.target.value)} disabled={!isAdmin}
          />
          <div style={{ fontSize: 11.5, color: "#8C9A93", marginTop: 4 }}>Atual: {formatarMoeda(valorValeTransporte)}</div>
        </div>

        {isAdmin && (
          <button
            onClick={salvar}
            disabled={salvando}
            style={{ marginTop: 14, padding: "10px 20px", borderRadius: 8, border: "none", background: salvando ? "#A9BDB2" : "#2F6B4F", color: "#fff", fontSize: 13, fontWeight: 700, cursor: salvando ? "default" : "pointer" }}
          >
            {salvando ? "Salvando..." : "Salvar alterações"}
          </button>
        )}
      </div>

      <p style={{ fontSize: 12, color: "#9AA8A1", maxWidth: 480 }}>
        Alterar estes valores não modifica recibos já emitidos — apenas os recibos criados a
        partir de agora usarão o novo preço como sugestão inicial (ainda pode ser ajustado
        manualmente em cada recibo, se precisar).
      </p>

      {toast && (
        <div style={{ position: "fixed", bottom: 24, right: 24, background: "#16332A", color: "#fff", padding: "12px 18px", borderRadius: 8, fontSize: 13, boxShadow: "0 6px 20px rgba(0,0,0,0.18)", zIndex: 60 }}>
          {toast}
        </div>
      )}
    </div>
  );
}
