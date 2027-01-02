import { defaults, type Item } from '../../data/schema';

/**
 * O Android grava em baby_profile/current; a Web anterior gravava em baby_profile/main.
 * Lê "current" e, se não existir, "main". Escreve sempre em "current" e nunca apaga "main".
 */
export function pickBabyProfile(items: Item<'baby_profile'>[]) {
  const current = items.find((i) => i.id === 'current');
  return { data: current ?? items.find((i) => i.id === 'main') ?? defaults.baby_profile, hasCurrent: Boolean(current) };
}
