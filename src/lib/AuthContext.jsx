import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) carregarPerfil(data.session.user.id);
      else setCarregando(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (newSession) carregarPerfil(newSession.user.id);
      else {
        setPerfil(null);
        setCarregando(false);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function carregarPerfil(userId) {
    const { data } = await supabase.from("perfis").select("*").eq("id", userId).single();
    setPerfil(data);
    setCarregando(false);
  }

  async function entrar(email, senha) {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    return { error };
  }

  async function sair() {
    await supabase.auth.signOut();
  }

  async function recuperarSenha(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/redefinir-senha",
    });
    return { error };
  }

  async function atualizarSenha(novaSenha) {
    const { error } = await supabase.auth.updateUser({ password: novaSenha });
    return { error };
  }

  const value = {
    session,
    usuario: session?.user || null,
    perfil,
    isAdmin: perfil?.papel === "administrador",
    isVisualizador: perfil?.papel === "visualizador",
    podeEditar: perfil?.papel !== "visualizador",
    carregando,
    entrar,
    sair,
    recuperarSenha,
    atualizarSenha,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de <AuthProvider>");
  return ctx;
}
