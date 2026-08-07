export function normalizeRut(rut: string): string {
  return rut.replace(/\./g, "").trim();
}

export function validateRut(rut: string): { valid: boolean; error?: string } {
  const cleaned = normalizeRut(rut).toLowerCase();

  if (!cleaned) {
    return { valid: false, error: "El RUT es obligatorio." };
  }

  if (!/^\d{7,8}-[0-9k]$/.test(cleaned)) {
    return {
      valid: false,
      error:
        "Formato inválido. Usa XXXXXXXX-D con 7 u 8 dígitos y dígito verificador (0-9 o K).",
    };
  }

  const [digits, verifier] = cleaned.split("-") as [string, string];

  let sum = 0;
  let multiplier = 2;
  for (let i = digits.length - 1; i >= 0; i--) {
    sum += parseInt(digits[i]!) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const remainder = 11 - (sum % 11);
  let expected: string;
  if (remainder === 11) expected = "0";
  else if (remainder === 10) expected = "k";
  else expected = String(remainder);

  if (verifier !== expected) {
    return {
      valid: false,
      error: `Dígito verificador incorrecto. El correcto es "${expected.toUpperCase()}".`,
    };
  }

  return { valid: true };
}
