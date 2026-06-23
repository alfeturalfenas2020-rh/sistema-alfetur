import React, { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../lib/AuthContext";

function Card({ children }) {
  return <div style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, padding: "20px 22px" }}>{children}</div>;
}

export default function Backup() {
  const { isAdmin } = useAuth();
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState("");
  const [ultimoBackup, setUltimoBackup] = useState(null);

  async function gerarBackup() {
    setGerando(true);
    setErro("");
    try {
      const [funcionarios, unidades, cargos, avisos] = await Promise.all([
        supabase.from("funcionarios").select("*"),
        supabase.from("unidades").select("*"),
        supabase.from("cargos").select("*"),
        supabase.from("avisos").select("*"),
      ]);

      const algumErro = [funcionarios, unidades, cargos, avisos].find((r) => r.error);
      if (algumErro) throw new Error(algumErro.error.message);

      const pacote = {
        gerado_em: new Date().toISOString(),
        sistema: "ALFETUR — Sistema de Gestão",
        funcionarios: funcionarios.data,
        unidades: unidades.data,
        cargos: cargos.data,
        avisos: avisos.data,
      };

      const blob = new Blob([JSON.stringify(pacote, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const dataFormatada = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `backup-alfetur-${dataFormatada}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setUltimoBackup(new Date());
    } catch (e) {
      setErro("Não foi possível gerar o backup: " + e.message);
    } finally {
      setGerando(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 760 }}>
      <div>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 22, fontWeight: 700, color: "#16332A" }}>Backup</div>
        <div style={{ fontSize: 13, color: "#7E8C86", marginTop: 2 }}>Cópias de segurança dos dados do sistema.</div>
      </div>

      <Card>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 16, fontWeight: 600, color: "#16332A", marginBottom: 8 }}>
          Backup manual (download imediato)
        </div>
        <p style={{ fontSize: 13, color: "#5C6B64", lineHeight: 1.5, marginTop: 0 }}>
          Gera um arquivo com todos os funcionários, unidades, cargos e avisos cadastrados até agora,
          em formato JSON. Guarde esse arquivo em local seguro (ex: pasta da empresa no Google Drive).
        </p>

        {erro && <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 12.5, padding: "9px 12px", borderRadius: 7, marginBottom: 12 }}>{erro}</div>}
        {ultimoBackup && !erro && (
          <div style={{ background: "#EAF7EF", color: "#1E8A4C", fontSize: 12.5, padding: "9px 12px", borderRadius: 7, marginBottom: 12 }}>
            Backup gerado às {ultimoBackup.toLocaleTimeString("pt-BR")} e baixado para o seu computador.
          </div>
        )}

        <button
          onClick={gerarBackup}
          disabled={gerando}
          style={{ padding: "10px 20px", borderRadius: 8, border: "none", background: gerando ? "#A9BDB2" : "#2F6B4F", color: "#fff", fontSize: 13, fontWeight: 700, cursor: gerando ? "default" : "pointer" }}
        >
          {gerando ? "Gerando backup..." : "⬇ Gerar e baixar backup agora"}
        </button>
      </Card>

      <Card>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 16, fontWeight: 600, color: "#16332A", marginBottom: 8 }}>
          Backup automático (feito pelo Supabase)
        </div>
        <p style={{ fontSize: 13, color: "#5C6B64", lineHeight: 1.5, marginTop: 0, marginBottom: 10 }}>
          Além do backup manual acima, o banco de dados deste sistema (hospedado no Supabase) já mantém
          cópias de segurança automáticas nos bastidores, mesmo no plano gratuito. Para configurações
          avançadas de retenção e restauração ponto-a-ponto, acesse:
        </p>
        <p style={{ fontSize: 12.5, color: "#7E8C86", marginTop: 0 }}>
          Painel do Supabase → seu projeto → <strong>Database → Backups</strong>
        </p>
        {!isAdmin && (
          <p style={{ fontSize: 12, color: "#A8823E", marginTop: 10 }}>
            O acesso ao painel do Supabase é feito por quem criou o projeto (geralmente o administrador
            do sistema), não por esta tela.
          </p>
        )}
      </Card>

      <Card>
        <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 16, fontWeight: 600, color: "#16332A", marginBottom: 8 }}>
          Restauração
        </div>
        <p style={{ fontSize: 13, color: "#5C6B64", lineHeight: 1.5, marginTop: 0 }}>
          A restauração a partir de um arquivo de backup JSON é uma operação sensível (pode sobrescrever
          dados atuais) e ainda não está disponível por esta tela. Se for necessário restaurar dados,
          isso deve ser feito com apoio técnico direto no banco de dados, usando o arquivo de backup
          como referência.
        </p>
      </Card>
    </div>
  );
}
