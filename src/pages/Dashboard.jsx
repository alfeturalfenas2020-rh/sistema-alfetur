import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

const ICON_BG = {
  total: "#EAF2EC", ativos: "#EAF7EF", afastados: "#FBF4E7",
  desligados: "#FCEAEA", aniversariantes: "#F1EAFB", cnh: "#FCEAEA",
};
const ICON_COLOR = {
  total: "#2F6B4F", ativos: "#1E8A4C", afastados: "#A8823E",
  desligados: "#D43D3D", aniversariantes: "#8A4FBF", cnh: "#D43D3D",
};

function IconCard({ icon, value, label, tone, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: "#fff", border: "1px solid #E4E9E6", borderRadius: 12, padding: "20px 18px",
        display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 8,
        cursor: onClick ? "pointer" : "default", transition: "box-shadow 0.15s",
      }}
      onMouseEnter={(e) => onClick && (e.currentTarget.style.boxShadow = "0 4px 14px rgba(0,0,0,0.08)")}
      onMouseLeave={(e) => onClick && (e.currentTarget.style.boxShadow = "none")}
    >
      <div style={{
        width: 44, height: 44, borderRadius: 10, background: ICON_BG[tone], color: ICON_COLOR[tone],
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19,
      }}>
        {icon}
      </div>
      <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 28, fontWeight: 700, color: "#16332A" }}>{value}</div>
      <div style={{ fontSize: 12, color: "#7E8C86" }}>{label}</div>
    </div>
  );
}

function ShortcutCard({ icon, title, subtitle, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: "#fff", border: "1px solid #E4E9E6", borderRadius: 12, padding: "18px 20px",
        display: "flex", alignItems: "center", gap: 14, cursor: "pointer", transition: "box-shadow 0.15s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.boxShadow = "0 4px 14px rgba(0,0,0,0.08)")}
      onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
    >
      <div style={{ width: 44, height: 44, borderRadius: 10, background: "#EAF2EC", color: "#2F6B4F", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19, flexShrink: 0 }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 14.5, fontWeight: 700, color: "#16332A" }}>{title}</div>
        <div style={{ fontSize: 12.5, color: "#7E8C86" }}>{subtitle}</div>
      </div>
    </div>
  );
}

function diasAteVencer(dataValidade) {
  if (!dataValidade) return null;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const validade = new Date(dataValidade);
  return Math.ceil((validade - hoje) / (1000 * 60 * 60 * 24));
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [contagens, setContagens] = useState({ total: 0, Ativo: 0, Desligado: 0, Férias: 0, Afastado: 0, aniversariantes: 0, cnhVencendo: 0 });

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    setCarregando(true);
    setErro("");
    const { data: funcionarios, error } = await supabase
      .from("funcionarios")
      .select("status, data_nascimento, cnh_validade");

    if (error) {
      setErro("Não foi possível carregar os dados do dashboard: " + error.message);
      setCarregando(false);
      return;
    }

    const lista = funcionarios || [];
    const novasContagens = { total: lista.length, Ativo: 0, Desligado: 0, Férias: 0, Afastado: 0, aniversariantes: 0, cnhVencendo: 0 };
    const mesAtual = new Date().getMonth();

    lista.forEach((f) => {
      if (novasContagens[f.status] !== undefined) novasContagens[f.status]++;
      if (f.data_nascimento && new Date(f.data_nascimento).getMonth() === mesAtual) novasContagens.aniversariantes++;
      if (f.cnh_validade) {
        const dias = diasAteVencer(f.cnh_validade);
        if (dias !== null && dias <= 90 && dias >= 0) novasContagens.cnhVencendo++;
      }
    });

    setContagens(novasContagens);
    setCarregando(false);
  }

  function handleBuscar(e) {
    e.preventDefault();
    navigate("/funcionarios" + (busca.trim() ? `?busca=${encodeURIComponent(busca.trim())}` : ""));
  }

  if (carregando) {
    return <div style={{ padding: 40, textAlign: "center", color: "#8C9A93" }}>Carregando painel...</div>;
  }

  const afastadosFerias = contagens.Afastado + contagens.Férias;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 24, fontWeight: 700, color: "#16332A" }}>Painel de Gestão</div>
          <div style={{ fontSize: 13.5, color: "#7E8C86", marginTop: 3 }}>Busque, consulte e gerencie os funcionários da empresa</div>
        </div>
        <button
          onClick={() => navigate("/funcionarios")}
          style={{ padding: "11px 20px", borderRadius: 8, border: "none", background: "#2F6B4F", color: "#fff", fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}
        >
          + Novo Funcionário
        </button>
      </div>

      {erro && <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 13, padding: "10px 14px", borderRadius: 8 }}>{erro}</div>}

      <form onSubmit={handleBuscar} style={{ position: "relative" }}>
        <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "#9AA8A1", fontSize: 15 }}>⌕</span>
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, matrícula, CPF, cargo ou escala..."
          style={{
            width: "100%", padding: "14px 16px 14px 42px", borderRadius: 10, border: "1px solid #DCE4E0",
            fontSize: 14, color: "#16332A", outline: "none", boxSizing: "border-box", background: "#fff",
          }}
        />
      </form>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 14 }}>
        <IconCard icon="👥" value={contagens.total} label="Total" tone="total" onClick={() => navigate("/funcionarios")} />
        <IconCard icon="✓" value={contagens.Ativo} label="Ativos" tone="ativos" onClick={() => navigate("/funcionarios")} />
        <IconCard icon="◑" value={afastadosFerias} label="Afastados / Férias" tone="afastados" onClick={() => navigate("/funcionarios")} />
        <IconCard icon="✕" value={contagens.Desligado} label="Desligados" tone="desligados" onClick={() => navigate("/funcionarios")} />
        <IconCard icon="🎂" value={contagens.aniversariantes} label="Aniversariantes" tone="aniversariantes" onClick={() => navigate("/relatorios")} />
        <IconCard icon="⚠" value={contagens.cnhVencendo} label="CNH a Vencer" tone="cnh" onClick={() => navigate("/cnh")} />
      </div>

      {contagens.cnhVencendo > 0 && (
        <div
          onClick={() => navigate("/cnh")}
          style={{
            background: "#FBF0E2", border: "1px solid #F0DDB8", borderRadius: 10, padding: "14px 18px",
            display: "flex", alignItems: "flex-start", gap: 12, cursor: "pointer",
          }}
        >
          <span style={{ color: "#A8823E", fontSize: 17, lineHeight: 1.3 }}>⚠</span>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: "#8A6A2E" }}>
              {contagens.cnhVencendo} CNH(s) a vencer em 90 dias
            </div>
            <div style={{ fontSize: 12.5, color: "#9C8552", marginTop: 2 }}>Acesse o painel de CNH para ver os detalhes.</div>
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <ShortcutCard icon="👥" title="Lista de Funcionários" subtitle="Ver todos os cadastros" onClick={() => navigate("/funcionarios")} />
        <ShortcutCard icon="📄" title="Relatórios" subtitle="Gerar e imprimir relatórios" onClick={() => navigate("/relatorios")} />
      </div>
    </div>
  );
}
