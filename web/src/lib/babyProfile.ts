// The Android app originally used "current"; the first web release used "main".
// Read either without deleting or silently merging historical data.
export function selectBabyProfile<T extends { id: string }>(profiles: readonly T[]): T | null {
  return profiles.find((p) => p.id === 'current') ?? profiles.find((p) => p.id === 'main') ?? null;
}

export function babyProfileWriteTarget(hasCurrent: boolean, hasLegacy: boolean): 'current' | 'main' {
  if (hasCurrent && hasLegacy) {
    throw new Error('Existem dois perfis do bebé. É necessário reconciliá-los antes de editar; nenhum foi alterado.');
  }
  return hasLegacy ? 'main' : 'current';
}
