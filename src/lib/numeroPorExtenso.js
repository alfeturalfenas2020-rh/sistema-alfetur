const UNIDADES = ["", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"];
const DEZ_A_DEZENOVE = ["dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const DEZENAS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const CENTENAS = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

function tresDigitos(n) {
  if (n === 0) return "";
  if (n === 100) return "cem";
  const c = Math.floor(n / 100);
  const resto = n % 100;
  let partes = [];
  if (c > 0) partes.push(CENTENAS[c]);
  if (resto > 0) {
    if (resto < 10) partes.push(UNIDADES[resto]);
    else if (resto < 20) partes.push(DEZ_A_DEZENOVE[resto - 10]);
    else {
      const d = Math.floor(resto / 10);
      const u = resto % 10;
      partes.push(u > 0 ? `${DEZENAS[d]} e ${UNIDADES[u]}` : DEZENAS[d]);
    }
  }
  return partes.join(" e ");
}

function inteiroPorExtenso(n) {
  if (n === 0) return "zero";
  const milhoes = Math.floor(n / 1000000);
  const milhares = Math.floor((n % 1000000) / 1000);
  const centenas = n % 1000;

  let partes = [];
  if (milhoes > 0) partes.push(milhoes === 1 ? "um milhão" : `${inteiroPorExtenso(milhoes)} milhões`);
  if (milhares > 0) partes.push(milhares === 1 ? "mil" : `${tresDigitos(milhares)} mil`);
  if (centenas > 0) partes.push(tresDigitos(centenas));

  // Regra: só usa "e" antes do último grupo se ele for menor que 100
  // (ex: "mil e quarenta" mas "mil duzentos e quarenta")
  if (partes.length > 1) {
    const ultimoGrupoMenorQueCem = centenas > 0 && centenas < 100;
    if (ultimoGrupoMenorQueCem) {
      const semUltimo = partes.slice(0, -1);
      return `${semUltimo.join(" ")} e ${partes[partes.length - 1]}`;
    }
    return partes.join(" ");
  }
  return partes.join(" e ");
}

/**
 * Converte um valor monetário (número) para texto em português, no padrão
 * usado em recibos: "cento e noventa e cinco reais e quarenta e oito centavos".
 */
export function valorPorExtenso(valor) {
  const valorArredondado = Math.round((valor || 0) * 100) / 100;
  const reais = Math.floor(valorArredondado);
  const centavos = Math.round((valorArredondado - reais) * 100);

  const parteReais = reais === 0 ? "zero reais" : `${inteiroPorExtenso(reais)} ${reais === 1 ? "real" : "reais"}`;

  if (centavos === 0) return capitalizar(parteReais);

  const parteCentavos = `${inteiroPorExtenso(centavos)} ${centavos === 1 ? "centavo" : "centavos"}`;
  return capitalizar(`${parteReais} e ${parteCentavos}`);
}

function capitalizar(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
