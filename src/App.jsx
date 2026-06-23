import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/AuthContext";
import Login from "./pages/Login";
import RedefinirSenha from "./pages/RedefinirSenha";
import Layout from "./pages/Layout";
import Dashboard from "./pages/Dashboard";
import Funcionarios from "./pages/Funcionarios";
import Empresas from "./pages/Empresas";
import Auditoria from "./pages/Auditoria";
import CnhVencimentos from "./pages/CnhVencimentos";
import Backup from "./pages/Backup";
import Relatorios from "./pages/Relatorios";
import Etiquetas from "./pages/Etiquetas";
import Recibos from "./pages/Recibos";
import ImportarExportar from "./pages/ImportarExportar";
import Configuracoes from "./pages/Configuracoes";
import Placeholder from "./pages/Placeholder";

function RotaProtegida({ children }) {
  const { session, carregando } = useAuth();
  if (carregando) {
    return (
      <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#8C9A93", fontFamily: "sans-serif" }}>
        Carregando...
      </div>
    );
  }
  if (!session) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  const { session } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/redefinir-senha" element={<RedefinirSenha />} />
      <Route
        path="/"
        element={
          <RotaProtegida>
            <Layout />
          </RotaProtegida>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="funcionarios" element={<Funcionarios />} />
        <Route path="empresas" element={<Empresas />} />
        <Route path="relatorios" element={<Relatorios />} />
        <Route path="etiquetas" element={<Etiquetas />} />
        <Route path="recibos" element={<Recibos />} />
        <Route path="importar" element={<ImportarExportar />} />
        <Route path="cnh" element={<CnhVencimentos />} />
        <Route path="backup" element={<Backup />} />
        <Route path="auditoria" element={<Auditoria />} />
        <Route path="configuracoes" element={<Configuracoes />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
