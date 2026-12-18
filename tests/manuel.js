// Lit les exemples JSON du manuel, pour vérifier que le manuel et le code disent la même chose.
import { readFileSync } from 'node:fs';

const md = readFileSync(new URL('../MANUEL-IA.md', import.meta.url), 'utf8');
export const exemplesJson = [...md.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1]);
