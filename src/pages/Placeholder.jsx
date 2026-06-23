import React from "react";
import { useLocation } from "react-router-dom";

const TITULOS = {
  "/importar": "Importar / Exportar",
};

export default function Placeholder() {
  const location = useLocation();
  const titulo = TITULOS[location.pathname] || "Em construção";
  return (
    <div style={{ background: "#fff", border: "1px dashed #D7DED9", borderRadius: 10, padding: "60px 30px", textAlign: "center", color: "#8C9A93" }}>
      <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 18, color: "#16332A", marginBottom: 8 }}>{titulo}</div>
      <div style={{ fontSize: 13 }}>Este módulo está na arquitetura aprovada e será conectado ao banco de dados na próxima etapa.</div>
    </div>
  );
}
