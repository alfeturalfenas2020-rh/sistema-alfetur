import React, { useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";
import {
  LayoutDashboard, Users, Building2, FileBarChart, Tags, Receipt,
  ArrowLeftRight, ShieldAlert, DatabaseBackup, History, Settings,
} from "lucide-react";

const NAV_ITEMS = [
  { key: "dashboard", path: "/", label: "Dashboard", Icon: LayoutDashboard },
  { key: "funcionarios", path: "/funcionarios", label: "Funcionários", Icon: Users },
  { key: "empresas", path: "/empresas", label: "Empresas / Unidades", Icon: Building2 },
  { key: "relatorios", path: "/relatorios", label: "Relatórios", Icon: FileBarChart },
  { key: "etiquetas", path: "/etiquetas", label: "Etiquetas", Icon: Tags },
  { key: "recibos", path: "/recibos", label: "Recibos", Icon: Receipt },
  { key: "importar", path: "/importar", label: "Importar / Exportar", Icon: ArrowLeftRight },
  { key: "cnh", path: "/cnh", label: "CNH — Vencimentos", Icon: ShieldAlert },
  { key: "backup", path: "/backup", label: "Backup", Icon: DatabaseBackup },
  { key: "auditoria", path: "/auditoria", label: "Auditoria", Icon: History },
  { key: "configuracoes", path: "/configuracoes", label: "Configurações", Icon: Settings },
];

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const { perfil, usuario, sair, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const iniciais = (perfil?.nome_completo || usuario?.email || "?")
    .split(" ").slice(0, 2).map((p) => p[0]).join("").toUpperCase();

  return (
    <div style={{ display: "flex", height: "100vh", width: "100%", fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", background: "#F6F8F7", overflow: "hidden" }}>
      <aside style={{
        width: collapsed ? 72 : 240, background: "#16332A", color: "#EFF5F1",
        display: "flex", flexDirection: "column", transition: "width 0.2s ease", flexShrink: 0, height: "100%",
      }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          padding: collapsed ? "22px 0" : "22px 20px", justifyContent: collapsed ? "center" : "flex-start",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}>
          <div style={{
            width: 34, height: 34, borderRadius: 6,
            background: "linear-gradient(155deg, #2F6B4F, #16332A)", border: "1px solid rgba(255,255,255,0.18)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "'Source Serif Pro', Georgia, serif", fontWeight: 700, fontSize: 14, flexShrink: 0,
          }}>
            AF
          </div>
          {!collapsed && (
            <div style={{ lineHeight: 1.15 }}>
              <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 14.5, fontWeight: 600 }}>ALFETUR</div>
              <div style={{ fontSize: 10.5, color: "#9FB9AB", letterSpacing: 0.3 }}>ALFENAS TRANSPORTES E TURISMO</div>
            </div>
          )}
        </div>

        <nav style={{ flex: 1, padding: "14px 10px", overflowY: "auto" }}>
          {NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.key}
                onClick={() => navigate(item.path)}
                title={collapsed ? item.label : undefined}
                style={{
                  width: "100%", display: "flex", alignItems: "center", gap: 12,
                  padding: collapsed ? "11px 0" : "11px 14px", justifyContent: collapsed ? "center" : "flex-start",
                  marginBottom: 4, borderRadius: 7, border: "none", cursor: "pointer",
                  background: isActive ? "rgba(255,255,255,0.12)" : "transparent",
                  color: isActive ? "#FFFFFF" : "#C7D9CD", fontSize: 13.5, fontFamily: "inherit", textAlign: "left",
                  borderLeft: isActive ? "3px solid #C9A567" : "3px solid transparent",
                }}
              >
                <span style={{ width: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <item.Icon size={17} strokeWidth={1.8} />
                </span>
                {!collapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div style={{ padding: 14, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <button
            onClick={() => setCollapsed(!collapsed)}
            style={{ width: "100%", background: "transparent", border: "1px solid rgba(255,255,255,0.18)", color: "#C7D9CD", borderRadius: 6, padding: "8px 0", cursor: "pointer", fontSize: 12 }}
          >
            {collapsed ? "»" : "« Recolher menu"}
          </button>
        </div>
      </aside>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <header style={{ height: 64, background: "#FFFFFF", borderBottom: "1px solid #E4E9E6", display: "flex", alignItems: "center", padding: "0 24px", gap: 20, flexShrink: 0 }}>
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ textAlign: "right", lineHeight: 1.2 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#16332A" }}>{perfil?.nome_completo || usuario?.email}</div>
              <div style={{ fontSize: 11, color: "#7E8C86" }}>{isAdmin ? "Administrador" : "Usuário"}</div>
            </div>
            <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#2F6B4F", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, fontFamily: "'Source Serif Pro', Georgia, serif" }}>
              {iniciais}
            </div>
            <button onClick={sair} style={{ background: "none", border: "1px solid #DCE4E0", color: "#5C6B64", fontSize: 12, fontWeight: 600, padding: "7px 12px", borderRadius: 7, cursor: "pointer" }}>
              Sair
            </button>
          </div>
        </header>
        <main style={{ flex: 1, overflowY: "auto", padding: 24 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
