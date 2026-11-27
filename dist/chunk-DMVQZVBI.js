"use client";

// src/react/lib/format.ts
function formatNumberBR(value, decimals = 2) {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(value);
}
function parseBankingInputBR(value, decimals = 2) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return 0;
  const divisor = Math.pow(10, Math.max(0, decimals));
  return parseInt(digits, 10) / divisor;
}

export {
  formatNumberBR,
  parseBankingInputBR
};
