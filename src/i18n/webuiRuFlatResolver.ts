// Current-pair display-only resolver. No historical or language-derived fallback.
// This module is intentionally not wired into the UI until the migration gates pass.
export const currentSchemaHashes = {
  ee: 'jWn9m1TW2BTF5c4uOUxIaF99gsiBCCdQoNyt-lZH3RQ',
  oss: 'WBNLJ_NJUBD1IJt3JpsIlSx_oyzS-P9i6Dlt-iybGr8',
} as const;

export type SchemaEdition = keyof typeof currentSchemaHashes;
type Entry = readonly [original: string, display: string, action?: string];
type Section = Readonly<Record<string, Entry>>;
type Catalog = { both: Section; ee: Section; oss: Section };

export function schemaEdition(hash: string | null): SchemaEdition | null {
  return hash === currentSchemaHashes.ee ? 'ee' : hash === currentSchemaHashes.oss ? 'oss' : null;
}

export function canTranslateSchema(hash: string | null, language: string): boolean {
  return language.split(/[-_]/)[0].toLowerCase() === 'ru' && schemaEdition(hash) !== null;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function checkedSection(value: unknown): Section {
  if (!record(value)) throw new Error('Invalid flat catalogue section');
  const out: Record<string, Entry> = Object.create(null);
  for (const [slot, entry] of Object.entries(value)) {
    if (!slot || !Array.isArray(entry) || (entry.length !== 2 && entry.length !== 3) ||
        !entry.every(v => typeof v === 'string') || !entry[1].trim() ||
        (entry.length === 3 && !entry[2].trim())) throw new Error('Invalid flat catalogue entry: ' + slot);
    out[slot] = Object.freeze(entry.length === 2
      ? [entry[0], entry[1]] as const
      : [entry[0], entry[1], entry[2]] as const);
  }
  return Object.freeze(out);
}

export function createFlatResolver(input: unknown) {
  if (!record(input) || input.format !== 1 || !record(input.hashes) ||
      input.hashes.ee !== currentSchemaHashes.ee || input.hashes.oss !== currentSchemaHashes.oss) {
    throw new Error('Invalid current-pair catalogue identity');
  }
  const catalogue: Catalog = {
    both: checkedSection(input.both),
    ee: checkedSection(input.ee),
    oss: checkedSection(input.oss),
  };
  for (const slot of Object.keys(catalogue.both)) {
    if (Object.hasOwn(catalogue.ee, slot) || Object.hasOwn(catalogue.oss, slot)) {
      throw new Error('Overlapping flat catalogue slot: ' + slot);
    }
  }
  function match(hash: string | null, slot: string, original: string): Entry | undefined {
    const edition = schemaEdition(hash);
    if (edition === null) return undefined;
    const row = Object.hasOwn(catalogue.both, slot) ? catalogue.both[slot]
      : Object.hasOwn(catalogue[edition], slot) ? catalogue[edition][slot] : undefined;
    return row?.[0] === original ? row : undefined;
  }
  return {
    schemaEdition,
    canTranslateSchema,
    schemaText(hash: string | null, language: string, slot: string, original: string): string {
      return canTranslateSchema(hash, language) ? match(hash, slot, original)?.[1] ?? original : original;
    },
    schemaActionName(hash: string | null, language: string, slot: string, original: string): string | null {
      if (language.split(/[-_]/)[0].toLowerCase() !== 'ru') return original;
      return match(hash, slot, original)?.[2] ?? null;
    },
  };
}
