export interface DesgloseCampanaTerritorial {
  aporteTotal: number;
  porcentajeFeeLogistica: number; // Ej: 12% para coordinación, nodos y última milla
  montoFeeLogistica: number;
  montoNetoInsumos: number;
  costoUnitarioKit: number;
  kitsFinanciables: number;
}

export function calcularDesgloseTerritorial(params: {
  aporteTotal: number;
  porcentajeFeeLogistica?: number;
  costoUnitarioKit?: number;
}): DesgloseCampanaTerritorial {
  const aporteTotal = Math.max(0, Number(params.aporteTotal) || 0);
  const porcentajeFeeLogistica = Math.min(
    30,
    Math.max(0, Number(params.porcentajeFeeLogistica ?? 12))
  );
  const costoUnitarioKit = Math.max(1, Number(params.costoUnitarioKit ?? 80));

  const montoFeeLogistica = Number(
    ((aporteTotal * porcentajeFeeLogistica) / 100).toFixed(2)
  );
  const montoNetoInsumos = Number(
    Math.max(0, aporteTotal - montoFeeLogistica).toFixed(2)
  );
  const kitsFinanciables = Math.floor(montoNetoInsumos / costoUnitarioKit);

  return {
    aporteTotal: Number(aporteTotal.toFixed(2)),
    porcentajeFeeLogistica,
    montoFeeLogistica,
    montoNetoInsumos,
    costoUnitarioKit,
    kitsFinanciables,
  };
}