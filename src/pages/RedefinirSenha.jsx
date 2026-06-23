import React, { useState } from "react";
import { useAuth } from "../lib/AuthContext";

const DARK_GREEN = "#16332A";
const MID_GREEN = "#2F6B4F";

export default function RedefinirSenha() {
  const { atualizarSenha } = useAuth();
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");
    if (senha.length < 8) {
      setErro("A senha precisa ter ao menos 8 caracteres.");
      return;
    }
    if (senha !== confirmar) {
      setErro("As senhas não coincidem.");
      return;
    }
    setCarregando(true);
    const { error } = await atualizarSenha(senha);
    setCarregando(false);
    if (error) setErro("Não foi possível atualizar a senha. O link pode ter expirado.");
    else setSucesso(true);
  }

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: `linear-gradient(155deg, ${DARK_GREEN}, #0E211B)`,
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", padding: 20,
    }}>
      <div style={{ width: 380, background: "#fff", borderRadius: 14, padding: "36px 32px", boxShadow: "0 20px 60px rgba(0,0,0,0.35)" }}>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 17, fontWeight: 700, color: DARK_GREEN, marginBottom: 18 }}>
          Criar nova senha
        </div>

        {sucesso ? (
          <div>
            <div style={{ background: "#EAF7EF", color: "#1E8A4C", fontSize: 13, padding: "12px 14px", borderRadius: 8, marginBottom: 16 }}>
              Senha atualizada com sucesso. Você já pode acessar o sistema normalmente.
            </div>
            <a href="/" style={{ display: "block", textAlign: "center", padding: "11px 0", borderRadius: 8, background: MID_GREEN, color: "#fff", fontSize: 13.5, fontWeight: 700, textDecoration: "none" }}>
              Ir para o login
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <Campo label="Nova senha" value={senha} onChange={setSenha} />
            <Campo label="Confirmar nova senha" value={confirmar} onChange={setConfirmar} />
            {erro && (
              <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 12, padding: "9px 12px", borderRadius: 7, marginBottom: 14 }}>
                {erro}
              </div>
            )}
            <button
              type="submit"
              disabled={carregando}
              style={{
                width: "100%", padding: "11px 0", borderRadius: 8, border: "none",
                background: carregando ? "#A9BDB2" : MID_GREEN, color: "#fff", fontSize: 13.5, fontWeight: 700,
                cursor: carregando ? "default" : "pointer",
              }}
            >
              {carregando ? "Aguarde..." : "Salvar nova senha"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function Campo({ label, value, onChange }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12, color: "#5C6B64", marginBottom: 5, fontWeight: 600 }}>{label}</label>
      <input
        type="password"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="••••••••"
        style={{
          width: "100%", padding: "10px 12px", borderRadius: 7, border: "1px solid #DCE4E0",
          fontSize: 13.5, color: DARK_GREEN, outline: "none", boxSizing: "border-box", background: "#FBFCFB",
        }}
      />
    </div>
  );
}
