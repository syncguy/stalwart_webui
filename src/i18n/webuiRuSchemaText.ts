// Version/edition-bound extension. The historical 1.1.1 catalogue stays immutable.
import * as historical from './schemaText';
import catalog from './schema/webuiRu-1.2.json';
import permissions from './schema/webuiRu-permission-1.2.json';
import effective from './schema/webuiRu-stage50-effective.json';
import catalog122 from './schema/webuiRu-1.2.2.json';
import catalog123 from './schema/webuiRu-1.2.3.json';
import catalog123Gateway from './schema/webuiRu-1.2.3-gateway.json';
import { webuiRuPresentationLabel, webuiRuEditorialActionName } from './webuiRuPresentationText';

type Entry = { original: string; ru: string; hashes: string[] };
const additions: Record<string, Entry> = { ...catalog.entries, ...permissions.entries };
const baseHashes: Record<string, string> = catalog.meta.baseHashes;
const removed = new Set<string>(catalog.meta.removedSlots);

// Exact edition-bound deltas. Each version maps only to its reviewed preceding
// schema; new or removed pairs intercept fallback. Historical catalogues stay
// immutable, and a single dispatcher handles version and fork deltas.
type VersionDelta = {
  meta: { baseHashes: Readonly<Record<string, string>> };
  entries: Readonly<Record<string, Entry>>;
  removed: Readonly<Record<string, Omit<Entry, 'ru'>>>;
};
const versionDeltas: readonly VersionDelta[] = [catalog122, catalog123, catalog123Gateway];
function webuiRuVersionDelta(hash: string | null): VersionDelta | undefined {
  return hash ? versionDeltas.find(delta => Object.hasOwn(delta.meta.baseHashes, hash)) : undefined;
}
function webuiRuNextMatch(entry: Omit<Entry, 'ru'> | undefined, hash: string, original: string): boolean {
  return entry?.original === original && entry.hashes.includes(hash);
}

export function canTranslateSchema(hash: string | null, language: string): boolean {
  return (
    historical.canTranslateSchema(hash, language) ||
    (language.split(/[-_]/)[0].toLowerCase() === 'ru' && !!hash && (Object.hasOwn(baseHashes, hash) || !!webuiRuVersionDelta(hash)))
  );
}

export function stage49SchemaText(hash: string | null, language: string, slot: string, original: string): string {
  if (!hash || !Object.hasOwn(baseHashes, hash)) return historical.schemaText(hash, language, slot, original);
  if (!canTranslateSchema(hash, language) || removed.has(slot)) return original;
  const entry = additions[slot];
  if (entry) return entry.original === original && entry.hashes.includes(hash) ? entry.ru : original;
  // Reuse only source-reviewed unchanged pairs. Scoped historical entries use
  // the corresponding edition; changed originals are intercepted above.
  return historical.schemaText(baseHashes[hash], language, slot, original);
}

const actionForms: Readonly<Record<string, string>> = {
  'list/x:Account/Resource/singular': 'ресурс',
  'list/x:BlockedSender/singular': 'заблокированного отправителя',
  'list/x:SafeSender/singular': 'доверенного отправителя',
  'list/x:MailRule/singular': 'почтовое правило',
};

export function stage49SchemaActionName(hash: string | null, language: string, slot: string, original: string): string | null {
  if (!hash || !Object.hasOwn(baseHashes, hash)) return historical.schemaActionName(hash, language, slot, original);
  if (language.split(/[-_]/)[0].toLowerCase() !== 'ru') return original;
  if (Object.hasOwn(actionForms, slot))
    return stage49SchemaText(hash, language, slot, original) !== original ? actionForms[slot] : null;
  return historical.schemaActionName(baseHashes[hash], language, slot, original);
}

// One generated Stage50 lookup. The complete chronological ledger is retained
// as an offline oracle; it is not imported into the production bundle.
type EffectiveEntry = { original: string; before: string; ru: string; scope: number };
const editorial: Readonly<Record<string, EffectiveEntry>> = effective.entries;
const scopes: readonly (readonly string[])[] = effective.scopes;

export function schemaText(hash: string | null, language: string, slot: string, original: string): string {
  const delta = webuiRuVersionDelta(hash);
  const nextBase = hash && delta?.meta.baseHashes[hash];
  if (hash && delta && nextBase) {
    if (!canTranslateSchema(hash, language)) return original;
    const entry = Object.hasOwn(delta.entries, slot) ? delta.entries[slot] : undefined;
    if (entry?.original === original) return entry.hashes.includes(hash) ? entry.ru : original;
    if (Object.hasOwn(delta.removed, slot) && webuiRuNextMatch(delta.removed[slot], hash, original)) return original;
    return schemaText(nextBase, language, slot, original);
  }
  const prior = stage49SchemaText(hash, language, slot, original);
  if (!hash || !canTranslateSchema(hash, language)) return prior;
  const presentation = webuiRuPresentationLabel(slot, original);
  if (presentation !== undefined) return presentation;
  if (!Object.hasOwn(editorial, slot)) return prior;
  const entry = editorial[slot];
  return entry.original === original && entry.before === prior && scopes[entry.scope]?.includes(hash)
    ? entry.ru : prior;
}

export function schemaActionName(hash: string | null, language: string, slot: string, original: string): string | null {
  const delta = webuiRuVersionDelta(hash);
  const nextBase = hash && delta?.meta.baseHashes[hash];
  if (hash && delta && nextBase) {
    if (!canTranslateSchema(hash, language)) return original;
    // New or withdrawn strings have no reviewed action grammar. Use the
    // existing neutral fallback rather than inventing an inflected caption.
    if ((Object.hasOwn(delta.entries, slot) && delta.entries[slot].original === original) ||
        (Object.hasOwn(delta.removed, slot) && webuiRuNextMatch(delta.removed[slot], hash, original))) return null;
    return schemaActionName(nextBase, language, slot, original);
  }
  const scoped = webuiRuEditorialActionName(language, slot, original,
    () => schemaText(hash, language, slot, original));
  return scoped === undefined ? stage49SchemaActionName(hash, language, slot, original) : scoped;
}
