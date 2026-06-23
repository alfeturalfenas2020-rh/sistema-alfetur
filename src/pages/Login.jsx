import React, { useState } from "react";
import { useAuth } from "../lib/AuthContext";

const DARK_GREEN = "#16332A";
const MID_GREEN = "#2F6B4F";

export default function Login() {
  const { entrar, recuperarSenha } = useAuth();
  const [modo, setModo] = useState("login"); // 'login' | 'recuperar'
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    const { error } = await entrar(email, senha);
    setCarregando(false);
    if (error) {
      setErro(
        error.message.includes("Invalid login")
          ? "E-mail ou senha incorretos."
          : "Não foi possível entrar. Tente novamente."
      );
    }
  }

  async function handleRecuperar(e) {
    e.preventDefault();
    setErro("");
    setMensagem("");
    setCarregando(true);
    const { error } = await recuperarSenha(email);
    setCarregando(false);
    if (error) {
      setErro("Não foi possível enviar o link de recuperação. Verifique o e-mail digitado.");
    } else {
      setMensagem("Enviamos um link de redefinição de senha para o seu e-mail.");
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: `linear-gradient(155deg, ${DARK_GREEN}, #0E211B)`,
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        padding: 20,
      }}
    >
      <div style={{ width: 380, background: "#fff", borderRadius: 14, padding: "36px 32px", boxShadow: "0 20px 60px rgba(0,0,0,0.35)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
          <div
            style={{
              width: 42, height: 42, borderRadius: 8,
              background: `linear-gradient(155deg, ${MID_GREEN}, ${DARK_GREEN})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff", fontFamily: "'Source Serif Pro', Georgia, serif", fontWeight: 700, fontSize: 17,
            }}
          >
            AF
          </div>
          <div>
            <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 16, fontWeight: 700, color: DARK_GREEN }}>ALFETUR</div>
            <div style={{ fontSize: 10.5, color: "#8C9A93", letterSpacing: 0.3 }}>SISTEMA INTERNO DE GESTÃO</div>
          </div>
        </div>

        {modo === "login" ? (
          <form onSubmit={handleLogin}>
            <Campo label="E-mail" type="email" value={email} onChange={setEmail} placeholder="seu.nome@alfetur.com.br" />
            <Campo label="Senha" type="password" value={senha} onChange={setSenha} placeholder="••••••••" />
            {erro && <Aviso tipo="erro">{erro}</Aviso>}
            <BotaoPrimario carregando={carregando}>Entrar</BotaoPrimario>
            <button
              type="button"
              onClick={() => { setModo("recuperar"); setErro(""); setMensagem(""); }}
              style={linkStyle}
            >
              Esqueci minha senha
            </button>
          </form>
        ) : (
          <form onSubmit={handleRecuperar}>
            <p style={{ fontSize: 12.5, color: "#5C6B64", marginTop: 0, marginBottom: 16 }}>
              Digite o e-mail cadastrado. Enviaremos um link para você criar uma nova senha.
            </p>
            <Campo label="E-mail" type="email" value={email} onChange={setEmail} placeholder="seu.nome@alfetur.com.br" />
            {erro && <Aviso tipo="erro">{erro}</Aviso>}
            {mensagem && <Aviso tipo="ok">{mensagem}</Aviso>}
            <BotaoPrimario carregando={carregando}>Enviar link de recuperação</BotaoPrimario>
            <button type="button" onClick={() => { setModo("login"); setErro(""); setMensagem(""); }} style={linkStyle}>
              Voltar ao login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function Campo({ label, type, value, onChange, placeholder }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12, color: "#5C6B64", marginBottom: 5, fontWeight: 600 }}>{label}</label>
      <input
        type={type}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: "100%", padding: "10px 12px", borderRadius: 7, border: "1px solid #DCE4E0",
          fontSize: 13.5, color: DARK_GREEN, outline: "none", boxSizing: "border-box", background: "#FBFCFB",
        }}
      />
    </div>
  );
}

function BotaoPrimario({ children, carregando }) {
  return (
    <button
      type="submit"
      disabled={carregando}
      style={{
        width: "100%", padding: "11px 0", borderRadius: 8, border: "none",
        background: carregando ? "#A9BDB2" : MID_GREEN, color: "#fff", fontSize: 13.5, fontWeight: 700,
        cursor: carregando ? "default" : "pointer", marginTop: 6,
      }}
    >
      {carregando ? "Aguarde..." : children}
    </button>
  );
}

function Aviso({ children, tipo }) {
  const cor = tipo === "erro" ? "#D43D3D" : "#1E8A4C";
  const bg = tipo === "erro" ? "#FCEAEA" : "#EAF7EF";
  return (
    <div style={{ background: bg, color: cor, fontSize: 12, padding: "9px 12px", borderRadius: 7, marginBottom: 14 }}>
      {children}
    </div>
  );
}

const linkStyle = {
  display: "block", width: "100%", textAlign: "center", marginTop: 14, background: "none",
  border: "none", color: MID_GREEN, fontSize: 12.5, fontWeight: 600, cursor: "pointer",
};
