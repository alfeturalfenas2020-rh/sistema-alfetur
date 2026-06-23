import React, { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../lib/AuthContext";
import { valorPorExtenso } from "../lib/numeroPorExtenso";
import { CABECALHO_ALFETUR_BASE64, CABECALHO_PROPORCAO } from "../assets/cabecalhoImage";

const VALOR_PADRAO_FALLBACK = { Passagem: 9.05, "Vale Transporte": 3.9 };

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
function fd(d) {
  return d ? new Date(d).toLocaleDateString("pt-BR") : "—";
}

function Modal({ title, onClose, children, width = 560 }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(22, 51, 42, 0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20 }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, width, maxWidth: "100%", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,0.22)" }}>
        <div style={{ padding: "18px 22px", borderBottom: "1px solid #E4E9E6", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff", zIndex: 1 }}>
          <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 17, fontWeight: 600, color: "#16332A" }}>{title}</div>
          <button onClick={onClose} style={{ background: "transparent", border: "none", fontSize: 18, color: "#8C9A93", cursor: "pointer" }}>×</button>
        </div>
        <div style={{ padding: 22 }}>{children}</div>
      </div>
    </div>
  );
}

function blocoVazio() {
  return { id: Math.random().toString(36).slice(2), cartInicial: "", cartFinal: "", numeroInicial: "", numeroFinal: "", totalItem: "" };
}

function gerarReciboPDF(r) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setFont("times", "normal");
  const margemEsq = 14;
  const largura = 182;
  let y = 10;

  const alturaImg = largura / CABECALHO_PROPORCAO;
  doc.addImage(CABECALHO_ALFETUR_BASE64, "JPEG", margemEsq, y, largura, alturaImg);
  y += alturaImg + 3;

  // Texto fixo da empresa, em negrito, abaixo do cabeçalho com logo
  doc.setFontSize(8);
  doc.setFont("times", "bold");
  doc.setTextColor(40, 40, 40);
  const textoEmpresa = "Somos a prestadora de serviços: ALFETUR ALFENAS TRANSPORTES E TURISMO LTDA, CNPJ 18.935.650/0001-94, Rua Joaquim Manoel de Macedo, 140, Jardim São Carlos, Alfenas/MG.";
  const linhasEmpresa = doc.splitTextToSize(textoEmpresa, largura);
  doc.text(linhasEmpresa, margemEsq, y);
  y += linhasEmpresa.length * 3.6 + 3;

  doc.setFont("times", "normal");
  doc.setDrawColor(47, 107, 79);
  doc.line(margemEsq, y, margemEsq + largura, y);
  y += 8;

  doc.setFontSize(15);
  doc.setFont("times", "bold");
  doc.setTextColor(22, 51, 42);
  doc.text(`RECIBO`, margemEsq, y);
  doc.setFontSize(13);
  doc.text(r.tipo === "Vale Transporte" ? "Vale Transporte" : "Passagem", margemEsq + 28, y);

  doc.setFontSize(10);
  doc.setFont("times", "normal");
  doc.text(`Número: ${String(r.numero).padStart(5, "0")}`, margemEsq + 110, y - 4);
  doc.text(fd(r.data_compra), margemEsq + 160, y - 4);
  doc.setFontSize(14);
  doc.setFont("times", "bold");
  doc.text(formatarMoeda(r.valor_total), margemEsq + 110, y + 3);
  y += 10;

  doc.setFont("times", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(60, 70, 66);

  const linhaCampo = (label, valor, x = margemEsq) => {
    doc.text(`${label}`, x, y);
    doc.setFont("times", "bold");
    doc.text(String(valor || "—"), x + 32, y);
    doc.setFont("times", "normal");
  };

  linhaCampo("Recebemos de:", r.recebemos_de || "ALFETUR - ESCRITÓRIO");
  if (r.codigo) doc.text(`Cód.: ${r.codigo}`, margemEsq + 150, y);
  y += 7;

  linhaCampo("Endereço:", r.endereco);
  y += 6;
  linhaCampo("Bairro:", r.bairro);
  y += 6;
  doc.text("Cidade:", margemEsq, y);
  doc.setFont("times", "bold"); doc.text(String(r.cidade || "—"), margemEsq + 32, y); doc.setFont("times", "normal");
  doc.text("Estado:", margemEsq + 90, y);
  doc.setFont("times", "bold"); doc.text(String(r.estado || "—"), margemEsq + 112, y); doc.setFont("times", "normal");
  doc.text("Cep:", margemEsq + 140, y);
  doc.setFont("times", "bold"); doc.text(String(r.cep || "—"), margemEsq + 155, y); doc.setFont("times", "normal");
  y += 8;

  linhaCampo("Comprador:", r.comprador_nome || r.cliente_nome);
  doc.text("CNPJ:", margemEsq + 110, y);
  doc.setFont("times", "bold"); doc.text(String(r.comprador_cnpj || r.cliente_cpf || "—"), margemEsq + 125, y); doc.setFont("times", "normal");
  y += 6;
  linhaCampo("IE:", r.comprador_ie, margemEsq);
  y += 10;

  doc.setDrawColor(200, 200, 200);
  doc.line(margemEsq, y, margemEsq + largura, y);
  y += 5;
  doc.setFontSize(8.5);
  doc.setTextColor(90, 90, 90);
  doc.text("Tipo Recibo", margemEsq, y);
  doc.text("Descrição", margemEsq + 25, y);
  doc.text("Vl. Unitário", margemEsq + 95, y);
  doc.text("Quantidade", margemEsq + 120, y);
  doc.text("Sub Total", margemEsq + 145, y);
  doc.text("Desconto", margemEsq + 165, y);
  y += 5;
  doc.setDrawColor(220, 220, 220);
  doc.line(margemEsq, y - 2, margemEsq + largura, y - 2);

  doc.setFontSize(9.5);
  doc.setTextColor(30, 30, 30);
  doc.text(r.tipo === "Vale Transporte" ? "V.T." : "REQ", margemEsq, y);
  doc.text(String(r.descricao || "—"), margemEsq + 25, y, { maxWidth: 65 });
  doc.text(formatarMoeda(r.valor_unitario), margemEsq + 95, y);
  doc.text(String(r.quantidade), margemEsq + 120, y);
  doc.text(formatarMoeda(r.subtotal ?? r.valor_unitario * r.quantidade), margemEsq + 145, y);
  const descontoTexto = r.desconto_valor > 0
    ? `${formatarMoeda(r.desconto_valor)} (${(r.desconto_percentual || 0).toFixed(1)}%)`
    : formatarMoeda(0);
  doc.text(descontoTexto, margemEsq + 165, y, { maxWidth: 20 });
  y += 10;

  doc.setFontSize(11);
  doc.setFont("times", "bold");
  doc.text(`Total: ${formatarMoeda(r.valor_total)}`, margemEsq, y);
  y += 6;
  doc.setFontSize(9.5);
  doc.setFont("times", "italic");
  doc.text(`Extenso: ${valorPorExtenso(r.valor_total)}`, margemEsq, y, { maxWidth: largura });
  y += 10;
  doc.setFont("times", "normal");

  if (r.tipo === "Vale Transporte") {
    doc.setFontSize(8.5);
    doc.setTextColor(70, 80, 76);
    doc.text("Vale transporte válido para o período:", margemEsq, y);
    y += 5;
    doc.text("Por beneficiário.", margemEsq, y);
    y += 5;
    doc.text("Recibo de venda de Vale Transporte. Lei 7.418 de 16/12/85", margemEsq, y);
    y += 8;
  }

  if (r.observacoes) {
    doc.setFontSize(8.5);
    doc.setTextColor(90, 90, 90);
    doc.text("Observação:", margemEsq, y);
    y += 5;
    doc.setTextColor(30, 30, 30);
    const linhas = doc.splitTextToSize(r.observacoes, largura);
    doc.text(linhas, margemEsq, y);
    y += linhas.length * 5 + 4;
  }

  y += 6;
  doc.setDrawColor(180, 180, 180);
  doc.line(margemEsq + 90, y, margemEsq + largura, y);
  doc.setFontSize(8.5);
  doc.setTextColor(120, 120, 120);
  doc.text("Assinatura", margemEsq + 120, y + 4);
  y += 12;

  const blocos = Array.isArray(r.blocos_serie) ? r.blocos_serie : [];
  if (blocos.length > 0) {
    doc.setFontSize(9.5);
    doc.setTextColor(30, 30, 30);
    doc.setFont("times", "bold");
    doc.text("Número de Série dos Vales", margemEsq, y);
    y += 6;
    doc.setFont("times", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(90, 90, 90);
    doc.text("Cart. Inicial", margemEsq, y);
    doc.text("Cart. Final", margemEsq + 30, y);
    doc.text("Número Inicial", margemEsq + 60, y);
    doc.text("Número Final", margemEsq + 100, y);
    doc.text("Total do Item", margemEsq + 140, y);
    y += 5;
    doc.line(margemEsq, y - 2, margemEsq + largura, y - 2);

    doc.setTextColor(30, 30, 30);
    let somaTotal = 0;
    blocos.forEach((b) => {
      doc.text(String(b.cartInicial || "—"), margemEsq, y);
      doc.text(String(b.cartFinal || "—"), margemEsq + 30, y);
      doc.text(String(b.numeroInicial || "—"), margemEsq + 60, y);
      doc.text(String(b.numeroFinal || "—"), margemEsq + 100, y);
      doc.text(String(b.totalItem || "0"), margemEsq + 140, y);
      somaTotal += Number(b.totalItem) || 0;
      y += 6;
    });
    doc.setFont("times", "bold");
    doc.text(`Total: ${somaTotal}`, margemEsq + 140, y);
    y += 10;
    doc.setFont("times", "normal");
  }

  if (r.forma_pagamento || r.data_pagamento) {
    doc.setFontSize(9);
    doc.setTextColor(70, 80, 76);
    doc.text("Forma e data do Pagamento:", margemEsq, y);
    y += 6;
    [" À Vista", " Depósito Bancário", " Boleto Bancário"].forEach((opcao) => {
      const marcado = r.forma_pagamento === opcao.trim();
      doc.text(`(${marcado ? "x" : " "})${opcao}`, margemEsq, y);
      if (marcado && r.data_pagamento) doc.text(fd(r.data_pagamento), margemEsq + 60, y);
      y += 6;
    });
  }

  doc.save(`recibo-${r.tipo.toLowerCase().replace(" ", "-")}-${r.numero}.pdf`);
}

function ReciboForm({ onCancel, onPreview, onSalvarDireto, salvando, unidades, valoresPadrao }) {
  const [tipo, setTipo] = useState("Passagem");
  const [unidadeSelecionadaId, setUnidadeSelecionadaId] = useState("");
  const [recebemosDe, setRecebemosDe] = useState("ALFETUR - ESCRITÓRIO");
  const [codigo, setCodigo] = useState("");
  const [enderecoComprador, setEnderecoComprador] = useState("");
  const [bairro, setBairro] = useState("");
  const [cidade, setCidade] = useState("Alfenas");
  const [estado, setEstado] = useState("MG");
  const [cep, setCep] = useState("");
  const [compradorNome, setCompradorNome] = useState("");
  const [compradorCnpj, setCompradorCnpj] = useState("");
  const [compradorIe, setCompradorIe] = useState("");
  const [clienteNome, setClienteNome] = useState("");
  const [clienteCpf, setClienteCpf] = useState("");
  const [clienteTelefone, setClienteTelefone] = useState("");
  const [descricao, setDescricao] = useState("REQUISIÇÃO FAMA");
  const [quantidade, setQuantidade] = useState(1);
  const [valorUnitario, setValorUnitario] = useState(valoresPadrao.Passagem);
  const [descontoValor, setDescontoValor] = useState(0);
  const [descontoPercentual, setDescontoPercentual] = useState(0);
  const [dataCompra, setDataCompra] = useState(new Date().toISOString().slice(0, 10));
  const [dataRecebimento, setDataRecebimento] = useState("");
  const [formaPagamento, setFormaPagamento] = useState("");
  const [dataPagamento, setDataPagamento] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [blocos, setBlocos] = useState([blocoVazio()]);

  function trocarTipo(novoTipo) {
    setTipo(novoTipo);
    setValorUnitario(valoresPadrao[novoTipo]);
  }

  function selecionarEmpresa(id) {
    setUnidadeSelecionadaId(id);
    if (!id) return;
    const u = unidades.find((x) => x.id === id);
    if (!u) return;
    setCompradorNome(u.nome || "");
    setCompradorCnpj(u.cnpj || "");
    setCompradorIe(u.ie || "");
    setEnderecoComprador(u.endereco || "");
    setBairro(u.bairro || "");
    setCidade(u.cidade || "Alfenas");
    setEstado(u.estado || "MG");
    setCep(u.cep || "");
  }

  const subtotal = (Number(quantidade) || 0) * (Number(valorUnitario) || 0);

  function alterarDescontoValor(novoValor) {
    setDescontoValor(novoValor);
    const v = Number(novoValor) || 0;
    setDescontoPercentual(subtotal > 0 ? Number(((v / subtotal) * 100).toFixed(2)) : 0);
  }
  function alterarDescontoPercentual(novoPercentual) {
    setDescontoPercentual(novoPercentual);
    const p = Number(novoPercentual) || 0;
    setDescontoValor(Number(((subtotal * p) / 100).toFixed(2)));
  }

  const valorTotal = Math.max(0, subtotal - (Number(descontoValor) || 0));

  const somaBlocos = useMemo(
    () => blocos.reduce((acc, b) => acc + (Number(b.totalItem) || 0), 0),
    [blocos]
  );

  function atualizarBloco(id, campo, valor) {
    setBlocos((bs) => bs.map((b) => (b.id === id ? { ...b, [campo]: valor } : b)));
  }
  function adicionarBloco() {
    setBlocos((bs) => [...bs, blocoVazio()]);
  }
  function removerBloco(id) {
    setBlocos((bs) => (bs.length > 1 ? bs.filter((b) => b.id !== id) : bs));
  }

  const podeSalvar = (clienteNome.trim() || compradorNome.trim()) && Number(quantidade) > 0 && Number(valorUnitario) > 0;

  function montarPayload() {
    return {
      tipo,
      codigo: codigo.trim() || null,
      recebemos_de: recebemosDe.trim() || null,
      cliente_nome: clienteNome.trim() || compradorNome.trim(),
      cliente_cpf: clienteCpf.trim() || null,
      cliente_telefone: clienteTelefone.trim() || null,
      comprador_nome: compradorNome.trim() || null,
      comprador_cnpj: compradorCnpj.trim() || null,
      comprador_ie: compradorIe.trim() || null,
      endereco: enderecoComprador.trim() || null,
      bairro: bairro.trim() || null,
      cidade: cidade.trim() || null,
      estado: estado.trim() || null,
      cep: cep.trim() || null,
      descricao: descricao.trim() || null,
      quantidade: Number(quantidade),
      valor_unitario: Number(valorUnitario),
      subtotal,
      desconto_valor: Number(descontoValor) || 0,
      desconto_percentual: Number(descontoPercentual) || 0,
      valor_total: valorTotal,
      numero_inicial: tipo === "Passagem" ? blocos[0]?.numeroInicial || null : null,
      numero_final: tipo === "Passagem" ? blocos[0]?.numeroFinal || null : null,
      blocos_serie: blocos.filter((b) => b.cartInicial || b.numeroInicial || b.totalItem),
      data_compra: dataCompra,
      data_recebimento: dataRecebimento || null,
      forma_pagamento: formaPagamento || null,
      data_pagamento: dataPagamento || null,
      observacoes: observacoes.trim() || null,
    };
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        {["Passagem", "Vale Transporte"].map((t) => (
          <button key={t} onClick={() => trocarTipo(t)} style={{
            flex: 1, padding: "10px 0", borderRadius: 8, border: "1px solid " + (tipo === t ? "#2F6B4F" : "#DCE4E0"),
            background: tipo === t ? "#2F6B4F" : "#fff", color: tipo === t ? "#fff" : "#5C6B64", fontSize: 13, fontWeight: 700, cursor: "pointer",
          }}>
            {t} ({formatarMoeda(valoresPadrao[t])})
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 14 }}>
        <div><FieldLabel>Recebemos de</FieldLabel><input style={inputStyle} value={recebemosDe} onChange={(e) => setRecebemosDe(e.target.value)} /></div>
        <div><FieldLabel>Código</FieldLabel><input style={inputStyle} value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Ex: 938" /></div>
      </div>

      <div style={{ marginTop: 14, padding: "12px 0", borderTop: "1px solid #F0F3F1" }}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: "#16332A", marginBottom: 10 }}>Comprador</div>
        <div style={{ marginBottom: 12 }}>
          <FieldLabel>Selecionar empresa cadastrada (opcional — preenche os campos abaixo)</FieldLabel>
          <select style={inputStyle} value={unidadeSelecionadaId} onChange={(e) => selecionarEmpresa(e.target.value)}>
            <option value="">— Digitar manualmente —</option>
            {unidades.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
          </select>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 14 }}>
          <div><FieldLabel>Nome / Razão social</FieldLabel><input style={inputStyle} value={compradorNome} onChange={(e) => setCompradorNome(e.target.value)} /></div>
          <div><FieldLabel>CNPJ</FieldLabel><input style={inputStyle} value={compradorCnpj} onChange={(e) => setCompradorCnpj(e.target.value)} /></div>
          <div><FieldLabel>IE</FieldLabel><input style={inputStyle} value={compradorIe} onChange={(e) => setCompradorIe(e.target.value)} /></div>
        </div>
        <div style={{ marginTop: 10 }}><FieldLabel>Endereço</FieldLabel><input style={inputStyle} value={enderecoComprador} onChange={(e) => setEnderecoComprador(e.target.value)} /></div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 14, marginTop: 10 }}>
          <div><FieldLabel>Bairro</FieldLabel><input style={inputStyle} value={bairro} onChange={(e) => setBairro(e.target.value)} /></div>
          <div><FieldLabel>Cidade</FieldLabel><input style={inputStyle} value={cidade} onChange={(e) => setCidade(e.target.value)} /></div>
          <div><FieldLabel>Estado</FieldLabel><input style={inputStyle} value={estado} onChange={(e) => setEstado(e.target.value)} /></div>
          <div><FieldLabel>CEP</FieldLabel><input style={inputStyle} value={cep} onChange={(e) => setCep(e.target.value)} /></div>
        </div>
      </div>

      <div style={{ marginTop: 14, padding: "12px 0", borderTop: "1px solid #F0F3F1" }}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: "#16332A", marginBottom: 10 }}>Cliente (para contato / assinatura)</div>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 14 }}>
          <div><FieldLabel>Nome do cliente</FieldLabel><input style={inputStyle} value={clienteNome} onChange={(e) => setClienteNome(e.target.value)} placeholder="Se diferente do comprador" /></div>
          <div><FieldLabel>CPF</FieldLabel><input style={inputStyle} value={clienteCpf} onChange={(e) => setClienteCpf(e.target.value)} /></div>
          <div><FieldLabel>Telefone</FieldLabel><input style={inputStyle} value={clienteTelefone} onChange={(e) => setClienteTelefone(e.target.value)} /></div>
        </div>
      </div>

      <div style={{ marginTop: 14, padding: "12px 0", borderTop: "1px solid #F0F3F1" }}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: "#16332A", marginBottom: 10 }}>Valores</div>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 14 }}>
          <div><FieldLabel>Descrição</FieldLabel><input style={inputStyle} value={descricao} onChange={(e) => setDescricao(e.target.value)} /></div>
          <div><FieldLabel>Quantidade</FieldLabel><input type="number" min="1" style={inputStyle} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} /></div>
          <div><FieldLabel>Valor unitário</FieldLabel><input type="number" step="0.01" style={inputStyle} value={valorUnitario} onChange={(e) => setValorUnitario(e.target.value)} /></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginTop: 10 }}>
          <div>
            <FieldLabel>Subtotal</FieldLabel>
            <div style={{ ...inputStyle, background: "#F0F3F1", color: "#5C6B64" }}>{formatarMoeda(subtotal)}</div>
          </div>
          <div><FieldLabel>Desconto (R$)</FieldLabel><input type="number" step="0.01" style={inputStyle} value={descontoValor} onChange={(e) => alterarDescontoValor(e.target.value)} /></div>
          <div><FieldLabel>Desconto (%)</FieldLabel><input type="number" step="0.01" style={inputStyle} value={descontoPercentual} onChange={(e) => alterarDescontoPercentual(e.target.value)} /></div>
        </div>
      </div>

      {tipo === "Passagem" && (
        <div style={{ marginTop: 14, padding: "12px 0", borderTop: "1px solid #F0F3F1" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: "#16332A" }}>Número de Série dos Vales</div>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#2F6B4F", background: "#EAF2EC", padding: "3px 10px", borderRadius: 10 }}>
              Soma automática: {somaBlocos}
            </span>
          </div>
          {blocos.map((b) => (
            <div key={b.id} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr auto", gap: 8, marginBottom: 8, alignItems: "end" }}>
              <div><FieldLabel>Cart. Inicial</FieldLabel><input style={inputStyle} value={b.cartInicial} onChange={(e) => atualizarBloco(b.id, "cartInicial", e.target.value)} /></div>
              <div><FieldLabel>Cart. Final</FieldLabel><input style={inputStyle} value={b.cartFinal} onChange={(e) => atualizarBloco(b.id, "cartFinal", e.target.value)} /></div>
              <div><FieldLabel>Número Inicial</FieldLabel><input style={inputStyle} value={b.numeroInicial} onChange={(e) => atualizarBloco(b.id, "numeroInicial", e.target.value)} placeholder="Ex: 20456" /></div>
              <div><FieldLabel>Número Final</FieldLabel><input style={inputStyle} value={b.numeroFinal} onChange={(e) => atualizarBloco(b.id, "numeroFinal", e.target.value)} placeholder="Ex: 20474" /></div>
              <div><FieldLabel>Total do item</FieldLabel><input type="number" style={inputStyle} value={b.totalItem} onChange={(e) => atualizarBloco(b.id, "totalItem", e.target.value)} /></div>
              <button onClick={() => removerBloco(b.id)} disabled={blocos.length === 1} style={{ padding: "9px 10px", borderRadius: 7, border: "1px solid #F0C7C7", background: "#fff", color: blocos.length === 1 ? "#C7D1CC" : "#D43D3D", cursor: blocos.length === 1 ? "default" : "pointer", fontSize: 13 }}>
                ✕
              </button>
            </div>
          ))}
          <button onClick={adicionarBloco} style={{ marginTop: 4, padding: "8px 14px", borderRadius: 7, border: "1px dashed #2F6B4F", background: "#fff", color: "#2F6B4F", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>
            + Adicionar bloco de série
          </button>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 14 }}>
        <div><FieldLabel>Data da compra</FieldLabel><input type="date" style={inputStyle} value={dataCompra} onChange={(e) => setDataCompra(e.target.value)} /></div>
        <div><FieldLabel>Data do recebimento</FieldLabel><input type="date" style={inputStyle} value={dataRecebimento} onChange={(e) => setDataRecebimento(e.target.value)} /></div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 14 }}>
        <div>
          <FieldLabel>Forma de pagamento</FieldLabel>
          <select style={inputStyle} value={formaPagamento} onChange={(e) => setFormaPagamento(e.target.value)}>
            <option value="">Selecione...</option>
            <option value="À Vista">À Vista</option>
            <option value="Depósito Bancário">Depósito Bancário</option>
            <option value="Boleto Bancário">Boleto Bancário</option>
          </select>
        </div>
        <div><FieldLabel>Data do pagamento</FieldLabel><input type="date" style={inputStyle} value={dataPagamento} onChange={(e) => setDataPagamento(e.target.value)} /></div>
      </div>

      <div style={{ marginTop: 14 }}>
        <FieldLabel>Observações</FieldLabel>
        <textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical" }} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
      </div>

      <div style={{ marginTop: 18, padding: "14px 16px", background: "#EAF2EC", borderRadius: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "#5C6B64", marginBottom: 4 }}>
          <span>Subtotal</span><span>{formatarMoeda(subtotal)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "#5C6B64", marginBottom: 8 }}>
          <span>Desconto</span><span>− {formatarMoeda(descontoValor)} ({(Number(descontoPercentual) || 0).toFixed(1)}%)</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #D7E3DC", paddingTop: 8 }}>
          <span style={{ fontSize: 13, color: "#2F6B4F", fontWeight: 600 }}>Valor total</span>
          <span style={{ fontSize: 20, fontWeight: 700, color: "#16332A", fontFamily: "'Source Serif Pro', Georgia, serif" }}>{formatarMoeda(valorTotal)}</span>
        </div>
        <div style={{ fontSize: 11, color: "#7E8C86", marginTop: 6, fontStyle: "italic" }}>{valorPorExtenso(valorTotal)}</div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 22 }}>
        <button onClick={onCancel} style={{ padding: "9px 18px", borderRadius: 7, border: "1px solid #DCE4E0", background: "#fff", color: "#5C6B64", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>Cancelar</button>
        <button onClick={() => onPreview(montarPayload())} disabled={!podeSalvar} style={{ padding: "9px 16px", borderRadius: 7, border: "1px solid #2F6B4F", background: "#fff", color: "#2F6B4F", fontSize: 13, cursor: !podeSalvar ? "default" : "pointer", fontWeight: 600 }}>
          👁 Pré-visualizar
        </button>
        <button onClick={() => onSalvarDireto(montarPayload())} disabled={!podeSalvar || salvando} style={{ padding: "9px 20px", borderRadius: 7, border: "none", background: !podeSalvar || salvando ? "#A9BDB2" : "#2F6B4F", color: "#fff", fontSize: 13, cursor: !podeSalvar || salvando ? "default" : "pointer", fontWeight: 600 }}>
          {salvando ? "Salvando..." : "Salvar recibo"}
        </button>
      </div>
    </div>
  );
}

function PreviewRecibo({ r, onClose, onConfirmarSalvar, salvando }) {
  const blocos = Array.isArray(r.blocos_serie) ? r.blocos_serie : [];
  const somaBlocos = blocos.reduce((acc, b) => acc + (Number(b.totalItem) || 0), 0);

  return (
    <Modal title="Pré-visualização do Recibo" onClose={onClose} width={680}>
      <div style={{ border: "1px solid #DCE4E0", borderRadius: 8, padding: 18, background: "#fff" }}>
        <img src={CABECALHO_ALFETUR_BASE64} alt="ALFETUR" style={{ width: "100%", marginBottom: 10 }} />
        <div style={{ borderTop: "2px solid #2F6B4F", paddingTop: 10, display: "flex", justifyContent: "space-between" }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#16332A" }}>RECIBO — {r.tipo}</div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11, color: "#7E8C86" }}>{fd(r.data_compra)}</div>
            <div style={{ fontSize: 17, fontWeight: 700, color: "#16332A" }}>{formatarMoeda(r.valor_total)}</div>
          </div>
        </div>
        <div style={{ fontSize: 12, color: "#3C4944", marginTop: 10, lineHeight: 1.6 }}>
          <div><strong>Recebemos de:</strong> {r.recebemos_de || "—"} {r.codigo && <span style={{ float: "right" }}><strong>Cód.:</strong> {r.codigo}</span>}</div>
          <div><strong>Endereço:</strong> {r.endereco || "—"} &nbsp; <strong>Bairro:</strong> {r.bairro || "—"}</div>
          <div><strong>Cidade:</strong> {r.cidade || "—"} &nbsp; <strong>Estado:</strong> {r.estado || "—"} &nbsp; <strong>CEP:</strong> {r.cep || "—"}</div>
          <div><strong>Comprador:</strong> {r.comprador_nome || r.cliente_nome || "—"} &nbsp; <strong>CNPJ:</strong> {r.comprador_cnpj || "—"} &nbsp; <strong>IE:</strong> {r.comprador_ie || "—"}</div>
        </div>

        <table style={{ width: "100%", marginTop: 14, fontSize: 11.5, borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #DCE4E0", color: "#7E8C86" }}>
              <td style={{ padding: "4px 0" }}>Tipo</td><td>Descrição</td><td>Vl. Unit.</td><td>Qtd.</td><td>Subtotal</td><td>Desconto</td>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ padding: "6px 0" }}>{r.tipo === "Vale Transporte" ? "V.T." : "REQ"}</td>
              <td>{r.descricao}</td>
              <td>{formatarMoeda(r.valor_unitario)}</td>
              <td>{r.quantidade}</td>
              <td>{formatarMoeda(r.subtotal)}</td>
              <td>{formatarMoeda(r.desconto_valor)} ({(r.desconto_percentual || 0).toFixed(1)}%)</td>
            </tr>
          </tbody>
        </table>

        <div style={{ marginTop: 10, fontSize: 13, fontWeight: 700, color: "#16332A" }}>Total: {formatarMoeda(r.valor_total)}</div>
        <div style={{ fontSize: 11.5, color: "#7E8C86", fontStyle: "italic" }}>Extenso: {valorPorExtenso(r.valor_total)}</div>

        {blocos.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#16332A", marginBottom: 6 }}>Número de Série dos Vales</div>
            <table style={{ width: "100%", fontSize: 11.5, borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #DCE4E0", color: "#7E8C86" }}>
                  <td>Cart. Inicial</td><td>Cart. Final</td><td>Núm. Inicial</td><td>Núm. Final</td><td>Total</td>
                </tr>
              </thead>
              <tbody>
                {blocos.map((b, i) => (
                  <tr key={i}><td>{b.cartInicial || "—"}</td><td>{b.cartFinal || "—"}</td><td>{b.numeroInicial || "—"}</td><td>{b.numeroFinal || "—"}</td><td>{b.totalItem || 0}</td></tr>
                ))}
                <tr style={{ fontWeight: 700 }}><td colSpan={4} style={{ textAlign: "right" }}>Total geral:</td><td>{somaBlocos}</td></tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
        <button onClick={onClose} style={{ padding: "9px 18px", borderRadius: 7, border: "1px solid #DCE4E0", background: "#fff", color: "#5C6B64", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>Voltar a editar</button>
        <button onClick={onConfirmarSalvar} disabled={salvando} style={{ padding: "9px 20px", borderRadius: 7, border: "none", background: salvando ? "#A9BDB2" : "#2F6B4F", color: "#fff", fontSize: 13, cursor: salvando ? "default" : "pointer", fontWeight: 600 }}>
          {salvando ? "Salvando..." : "Confirmar e salvar"}
        </button>
      </div>
    </Modal>
  );
}

export default function Recibos() {
  const { usuario, isAdmin, podeEditar } = useAuth();
  const [recibos, setRecibos] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [valoresPadrao, setValoresPadrao] = useState(VALOR_PADRAO_FALLBACK);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("Todos");
  const [periodoDe, setPeriodoDe] = useState("");
  const [periodoAte, setPeriodoAte] = useState("");
  const [valorMin, setValorMin] = useState("");
  const [valorMax, setValorMax] = useState("");
  const [modal, setModal] = useState(null);
  const [previewPayload, setPreviewPayload] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    setCarregando(true);
    setErro("");
    const { data, error } = await supabase.from("recibos").select("*").order("criado_em", { ascending: false });
    if (error) setErro("Não foi possível carregar os recibos: " + error.message);
    else setRecibos(data || []);

    const { data: unidadesData } = await supabase.from("unidades").select("*").order("nome");
    setUnidades(unidadesData || []);

    const { data: configData } = await supabase.from("configuracoes").select("*");
    if (configData) {
      const mapa = {};
      configData.forEach((c) => { mapa[c.chave] = Number(c.valor); });
      setValoresPadrao({
        Passagem: mapa.valor_passagem ?? VALOR_PADRAO_FALLBACK.Passagem,
        "Vale Transporte": mapa.valor_vale_transporte ?? VALOR_PADRAO_FALLBACK["Vale Transporte"],
      });
    }

    setCarregando(false);
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  async function handleSalvar(payload) {
    setSalvando(true);
    const { error } = await supabase.from("recibos").insert({ ...payload, criado_por: usuario.id });
    setSalvando(false);
    if (error) {
      showToast("Erro ao salvar: " + error.message);
      return;
    }
    setModal(null);
    setPreviewPayload(null);
    showToast("Recibo emitido com sucesso.");
    carregar();
  }

  async function handleExcluir(r) {
    const { error } = await supabase.from("recibos").delete().eq("id", r.id);
    if (error) {
      showToast("Erro ao excluir: " + error.message);
      return;
    }
    showToast("Recibo excluído.");
    carregar();
  }

  const filtrados = useMemo(() => {
    return recibos.filter((r) => {
      if (filtroTipo !== "Todos" && r.tipo !== filtroTipo) return false;
      if (busca.trim()) {
        const q = busca.trim().toLowerCase();
        if (!r.cliente_nome?.toLowerCase().includes(q) && !String(r.numero).includes(q)) return false;
      }
      if (periodoDe && r.data_compra < periodoDe) return false;
      if (periodoAte && r.data_compra > periodoAte) return false;
      if (valorMin && r.valor_total < Number(valorMin)) return false;
      if (valorMax && r.valor_total > Number(valorMax)) return false;
      return true;
    });
  }, [recibos, busca, filtroTipo, periodoDe, periodoAte, valorMin, valorMax]);

  if (carregando) {
    return <div style={{ padding: 40, textAlign: "center", color: "#8C9A93" }}>Carregando recibos...</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ fontFamily: "'Source Serif Pro', Georgia, serif", fontSize: 22, fontWeight: 700, color: "#16332A" }}>Recibos</div>
          <div style={{ fontSize: 13, color: "#7E8C86", marginTop: 2 }}>{recibos.length} recibo(s) emitido(s)</div>
        </div>
        {podeEditar && (
          <button onClick={() => setModal("novo")} style={{ padding: "10px 18px", borderRadius: 8, border: "none", background: "#2F6B4F", color: "#fff", fontSize: 13, cursor: "pointer", fontWeight: 700 }}>
            + Novo Recibo
          </button>
        )}
      </div>

      {erro && <div style={{ background: "#FCEAEA", color: "#D43D3D", fontSize: 13, padding: "10px 14px", borderRadius: 8 }}>{erro}</div>}

      <div style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, padding: "16px 18px", display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-end" }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <FieldLabel>Buscar por número, cliente...</FieldLabel>
          <input style={inputStyle} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome ou número do recibo" />
        </div>
        <div>
          <FieldLabel>Tipo</FieldLabel>
          <select style={{ ...inputStyle, width: 160 }} value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
            <option value="Todos">Todos</option>
            <option value="Passagem">Passagem</option>
            <option value="Vale Transporte">Vale Transporte</option>
          </select>
        </div>
        <div><FieldLabel>Período de</FieldLabel><input type="date" style={inputStyle} value={periodoDe} onChange={(e) => setPeriodoDe(e.target.value)} /></div>
        <div><FieldLabel>até</FieldLabel><input type="date" style={inputStyle} value={periodoAte} onChange={(e) => setPeriodoAte(e.target.value)} /></div>
        <div><FieldLabel>Valor mín.</FieldLabel><input type="number" style={{ ...inputStyle, width: 100 }} value={valorMin} onChange={(e) => setValorMin(e.target.value)} placeholder="R$" /></div>
        <div><FieldLabel>Valor máx.</FieldLabel><input type="number" style={{ ...inputStyle, width: 100 }} value={valorMax} onChange={(e) => setValorMax(e.target.value)} placeholder="R$" /></div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #E4E9E6", borderRadius: 10, overflow: "hidden" }}>
        {filtrados.length === 0 ? (
          <div style={{ padding: "50px 16px", textAlign: "center", color: "#9AA8A1" }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>⌕</div>
            Nenhum recibo encontrado.
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#F6F8F7" }}>
                {["Nº", "Tipo", "Cliente/Comprador", "Data da compra", "Valor total", "Ações"].map((h) => (
                  <th key={h} style={{ textAlign: "left", padding: "11px 16px", color: "#5C6B64", fontWeight: 700, borderBottom: "1px solid #E4E9E6", fontSize: 12 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtrados.map((r) => (
                <tr key={r.id}>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#5C6B64" }}>{String(r.numero).padStart(5, "0")}</td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#16332A" }}>{r.tipo}</td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#16332A", fontWeight: 500 }}>{r.comprador_nome || r.cliente_nome}</td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#5C6B64" }}>{fd(r.data_compra)}</td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1", color: "#16332A", fontWeight: 600 }}>{formatarMoeda(r.valor_total)}</td>
                  <td style={{ padding: "10px 16px", borderBottom: "1px solid #F0F3F1" }}>
                    <div style={{ display: "flex", gap: 14 }}>
                      <button onClick={() => gerarReciboPDF(r)} style={{ background: "none", border: "none", color: "#2F6B4F", cursor: "pointer", fontSize: 12.5, fontWeight: 700, padding: 0 }}>PDF</button>
                      {isAdmin && (
                        <button onClick={() => handleExcluir(r)} style={{ background: "none", border: "none", color: "#D43D3D", cursor: "pointer", fontSize: 12.5, fontWeight: 700, padding: 0 }}>Excluir</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal === "novo" && !previewPayload && (
        <Modal title="Novo Recibo" onClose={() => setModal(null)} width={720}>
          <ReciboForm
            onCancel={() => setModal(null)}
            onPreview={(payload) => setPreviewPayload(payload)}
            onSalvarDireto={handleSalvar}
            salvando={salvando}
            unidades={unidades}
            valoresPadrao={valoresPadrao}
          />
        </Modal>
      )}

      {previewPayload && (
        <PreviewRecibo
          r={previewPayload}
          onClose={() => setPreviewPayload(null)}
          onConfirmarSalvar={() => handleSalvar(previewPayload)}
          salvando={salvando}
        />
      )}

      {toast && (
        <div style={{ position: "fixed", bottom: 24, right: 24, background: "#16332A", color: "#fff", padding: "12px 18px", borderRadius: 8, fontSize: 13, boxShadow: "0 6px 20px rgba(0,0,0,0.18)", zIndex: 60 }}>
          {toast}
        </div>
      )}
    </div>
  );
}
