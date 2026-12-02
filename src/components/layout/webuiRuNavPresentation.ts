// UI-50-03: presentation-only regrouping in our edition. Do not change raw
// layout metadata, permission checks, routes, search or server schema.
import type { Layout } from '@/types/schema';
import { canTranslateSchema } from '@/i18n/webuiRuSchemaText';
import type { NavNode } from './navTree';

const expected = [
  ['System Interpreter', 'x:SieveSystemInterpreter', 'System', 'systemInterpreter'],
  ['User Interpreter', 'x:SieveUserInterpreter', 'User', 'userInterpreter'],
  ['System Scripts', 'x:SieveSystemScript', 'System', 'systemScripts'],
  ['User Scripts', 'x:SieveUserScript', 'User', 'userScripts'],
] as const;

/** Re-review this guard against new upstream schemas and menu permissions. */
function sievePresentation(layout: Layout, nodes: NavNode[], hash: string | null): NavNode[] {
  if (layout.name !== 'Settings' || !canTranslateSchema(hash, 'ru')) return nodes;
  const matches = layout.items.filter(item => 'container' in item && item.container.name === 'Sieve');
  if (matches.length !== 1) return nodes;
  const raw = matches[0];
  if (!('container' in raw)) return nodes;
  const { container } = raw;
  if (Object.keys(raw).length !== 1 || Object.keys(container).length !== 3 ||
      container.icon !== 'file-code' || container.items.length !== expected.length ||
      !container.items.every((item, i) => item.type === 'link' && Object.keys(item).length === 3 &&
        item.name === expected[i][0] && item.viewName === expected[i][1])) return nodes;

  const index = nodes.findIndex(n => n.kind === 'container' && n.displaySlot === 'nav/container/Settings/Sieve');
  if (index < 0 || nodes.filter(n => n.displaySlot === 'nav/container/Settings/Sieve').length !== 1) return nodes;
  const original = nodes[index];
  if (original.kind !== 'container' || original.children.length !== expected.length ||
      !original.children.every((n, i) => n.kind === 'link' && n.name === expected[i][0] &&
        n.viewName === expected[i][1] && n.displaySlot === 'nav/link/Settings/' + expected[i][1])) return nodes;

  const children: NavNode[] = original.children.map((node, i) => ({
    ...node, name: expected[i][2], displaySlot: 'webuiRu.sieveNav.' + expected[i][3],
  }));
  const groups: NavNode[] = [
    { kind: 'container', name: 'Interpreters', displaySlot: 'webuiRu.sieveNav.interpreters', children: children.slice(0, 2) },
    { kind: 'container', name: 'Scripts', displaySlot: 'webuiRu.sieveNav.scripts', children: children.slice(2) },
  ];
  return nodes.map((node, i) => i === index ? { ...original, displaySlot: 'webuiRu.sieveNav.root', children: groups } : node);
}


// UI-50-04: independently guard Encryption. Keep the same raw leaf IDs and
// route/ACL/lock handling; do not modify search or the original layout.
const expectedEncryption = [
  ['Encryption at Rest', 'x:Encryption/EncryptionStorage'],
  ['Gateway', 'x:Encryption/EncryptionGateway'],
  ['Key Discovery', 'x:Encryption/EncryptionDiscovery'],
  ['S/MIME Trust', 'x:Encryption/EncryptionTrust'],
  ['External Public Keys', 'x:ExternalPublicKey'],
  ['Pending Key Changes', 'x:ExternalPublicKey/PendingExternalPublicKey'],
  ['Trust Anchors', 'x:SmimeTrustAnchor'],
  ['Symmetric Keys', 'x:SymmetricKey'],
] as const;

function encryptionPresentation(layout: Layout, nodes: NavNode[]): NavNode[] {
  const matches = layout.items.filter(item => 'container' in item && item.container.name === 'Encryption');
  if (matches.length !== 1) return nodes;
  const raw = matches[0];
  if (!('container' in raw)) return nodes;
  const { container } = raw;
  if (Object.keys(raw).length !== 1 || Object.keys(container).length !== 3 ||
      container.icon !== 'lock-keyhole' || container.items.length !== expectedEncryption.length ||
      !container.items.every((item, i) => item.type === 'link' && Object.keys(item).length === 3 &&
        item.name === expectedEncryption[i][0] && item.viewName === expectedEncryption[i][1])) return nodes;

  const slot = 'nav/container/Settings/Encryption';
  const index = nodes.findIndex(n => n.kind === 'container' && n.displaySlot === slot);
  if (index < 0 || nodes.filter(n => n.displaySlot === slot).length !== 1) return nodes;
  const original = nodes[index];
  if (original.kind !== 'container' || original.children.length !== expectedEncryption.length ||
      !original.children.every((n, i) => n.kind === 'link' && n.name === expectedEncryption[i][0] &&
        n.viewName === expectedEncryption[i][1] && n.displaySlot === 'nav/link/Settings/' + expectedEncryption[i][1])) return nodes;

  const [storage, gateway, discovery, trust, external, pending, anchors, keys] = original.children;
  const gatewayGroup: NavNode = {
    kind: 'container', name: 'Encryption Gateway', displaySlot: 'webuiRu.encryptionNav.gateway',
    children: [
      { ...gateway, name: 'Settings', displaySlot: 'webuiRu.encryptionNav.settings' },
      discovery,
      { ...external, name: 'External Keys', displaySlot: 'webuiRu.encryptionNav.externalKeys' },
      { ...pending, displaySlot: 'webuiRu.encryptionNav.pendingChanges' },
      trust,
      anchors,
    ],
  };
  return nodes.map((node, i) => i === index ? { ...original, children: [storage, gatewayGroup, keys] } : node);
}

// UI-50-06 / UI-52-03: move the three domain links into a sibling group before Lists.
const expectedSpamLists = [
  ['Spam Traps', 'x:MemoryLookupKey/SpamTrap'],
  ['Trusted Domains', 'x:MemoryLookupKey/SpamTrustedDomain'],
  ['URL Redirectors', 'x:MemoryLookupKey/SpamUrlRedirector'],
  ['Blocked Domains', 'x:MemoryLookupKey/SpamBlockedDomain'],
  ['File Extensions', 'x:SpamFileExtension'],
] as const;

function spamDomainPresentation(layout: Layout, nodes: NavNode[]): NavNode[] {
  const matches = layout.items.filter(item => 'container' in item && item.container.name === 'Spam Filter');
  if (matches.length !== 1 || !('container' in matches[0])) return nodes;
  const raw = matches[0];
  const { container } = raw;
  if (Object.keys(raw).length !== 1 || Object.keys(container).length !== 3 || container.icon !== 'shield-alert') return nodes;
  const listMatches = container.items.filter(item => item.type === 'container' && item.name === 'Lists');
  if (listMatches.length !== 1) return nodes;
  const lists = listMatches[0];
  if (lists.type !== 'container' || Object.keys(lists).length !== 3 ||
      lists.items.length !== expectedSpamLists.length ||
      !lists.items.every((item, i) => item.type === 'link' && Object.keys(item).length === 3 &&
        item.name === expectedSpamLists[i][0] && item.viewName === expectedSpamLists[i][1])) return nodes;

  const slot = 'nav/container/Settings/Spam Filter';
  const listSlot = slot + '/Lists';
  const index = nodes.findIndex(n => n.kind === 'container' && n.displaySlot === slot);
  if (index < 0 || nodes.filter(n => n.displaySlot === slot).length !== 1) return nodes;
  const spam = nodes[index];
  if (spam.kind !== 'container') return nodes;
  const listIndex = spam.children.findIndex(n => n.kind === 'container' && n.displaySlot === listSlot);
  if (listIndex < 0 || spam.children.filter(n => n.displaySlot === listSlot).length !== 1) return nodes;
  const original = spam.children[listIndex];
  if (original.kind !== 'container' || original.children.length !== expectedSpamLists.length ||
      !original.children.every((n, i) => n.kind === 'link' && n.name === expectedSpamLists[i][0] &&
        n.viewName === expectedSpamLists[i][1] && n.displaySlot === 'nav/link/Settings/' + expectedSpamLists[i][1])) return nodes;

  const [traps, trusted, redirects, blocked, extensions] = original.children;
  const group: NavNode = {
    kind: 'container', name: 'Domains', displaySlot: 'webuiRu.spamDomainNav.domains',
    children: [
      { ...trusted, name: 'Trusted', displaySlot: 'webuiRu.spamDomainNav.trusted' },
      { ...blocked, name: 'Blocked', displaySlot: 'webuiRu.spamDomainNav.blocked' },
      { ...redirects, name: 'Redirectors', displaySlot: 'webuiRu.spamDomainNav.redirectors' },
    ],
  };
  const nextSpam = { ...spam, children: spam.children.flatMap((n, i) =>
    i === listIndex ? [group, { ...original, children: [traps, extensions] }] : [n]) };
  return nodes.map((node, i) => i === index ? nextSpam : node);
}

// UI-52-03: group the existing IP links. "Allowed" is still the raw server
// concept; presentation labels do not change the ACL or matching semantics.
const expectedSecurity = [
  ['Settings', 'x:Security'],
  ['Blocked IPs', 'x:BlockedIp'],
  ['Allowed IPs', 'x:AllowedIp'],
] as const;

function securityIpPresentation(layout: Layout, nodes: NavNode[]): NavNode[] {
  const matches = layout.items.filter(item => 'container' in item && item.container.name === 'Security');
  if (matches.length !== 1 || !('container' in matches[0])) return nodes;
  const raw = matches[0];
  const { container } = raw;
  if (Object.keys(raw).length !== 1 || Object.keys(container).length !== 3 ||
      container.icon !== 'lock' || container.items.length !== expectedSecurity.length ||
      !container.items.every((item, i) => item.type === 'link' && Object.keys(item).length === 3 &&
        item.name === expectedSecurity[i][0] && item.viewName === expectedSecurity[i][1])) return nodes;

  const slot = 'nav/container/Settings/Security';
  const index = nodes.findIndex(n => n.kind === 'container' && n.displaySlot === slot);
  if (index < 0 || nodes.filter(n => n.displaySlot === slot).length !== 1) return nodes;
  const original = nodes[index];
  if (original.kind !== 'container' || original.children.length !== expectedSecurity.length ||
      !original.children.every((n, i) => n.kind === 'link' && n.name === expectedSecurity[i][0] &&
        n.viewName === expectedSecurity[i][1] && n.displaySlot === 'nav/link/Settings/' + expectedSecurity[i][1])) return nodes;

  const [settings, blocked, allowed] = original.children;
  const group: NavNode = {
    kind: 'container', name: 'IP Addresses', displaySlot: 'webuiRu.ipNav.addresses',
    children: [
      { ...allowed, name: 'Allowed', displaySlot: 'webuiRu.ipNav.allowed' },
      { ...blocked, name: 'Blocked', displaySlot: 'webuiRu.ipNav.blocked' },
    ],
  };
  return nodes.map((node, i) => i === index ? { ...original, children: [settings, group] } : node);
}

// UI-52-05: only group the two existing account sender lists, not their permissions,
// routes, search index, or list/card captions. The surrounding layout is guarded.
const expectedAccountFilters = [
  ['Mail Rules', 'x:MailRule'],
  ['Blocked Senders', 'x:BlockedSender'],
  ['Safe Senders', 'x:SafeSender'],
  ['Vacation Response', 'VacationResponse'],
  ['Sieve Scripts', 'SieveScript'],
] as const;

function accountSenderPresentation(layout: Layout, nodes: NavNode[]): NavNode[] {
  const matches = layout.items.filter(item => 'container' in item && item.container.name === 'Filters & Auto-Replies');
  if (matches.length !== 1 || !('container' in matches[0])) return nodes;
  const raw = matches[0];
  const { container } = raw;
  if (Object.keys(raw).length !== 1 || Object.keys(container).length !== 3 ||
      container.icon !== 'list-checks' || container.items.length !== expectedAccountFilters.length ||
      !container.items.every((item, i) => item.type === 'link' && Object.keys(item).length === 3 &&
        item.name === expectedAccountFilters[i][0] && item.viewName === expectedAccountFilters[i][1])) return nodes;
  const slot = 'nav/container/Account/Filters & Auto-Replies';
  const index = nodes.findIndex(n => n.kind === 'container' && n.displaySlot === slot);
  if (index < 0 || nodes.filter(n => n.displaySlot === slot).length !== 1) return nodes;
  const original = nodes[index];
  if (original.kind !== 'container' || original.children.length !== expectedAccountFilters.length ||
      !original.children.every((n, i) => n.kind === 'link' && n.name === expectedAccountFilters[i][0] &&
        n.viewName === expectedAccountFilters[i][1] && n.displaySlot === 'nav/link/Account/' + expectedAccountFilters[i][1])) return nodes;
  const [rules, blocked, trusted, vacation, scripts] = original.children;
  const senders: NavNode = {
    kind: 'container', name: 'Senders', displaySlot: 'webuiRu.senderNav.senders',
    children: [
      { ...trusted, name: 'Safe', displaySlot: 'webuiRu.senderNav.safe' },
      { ...blocked, name: 'Blocked', displaySlot: 'webuiRu.senderNav.blocked' },
    ],
  };
  return nodes.map((n, i) => i === index ? { ...original, children: [rules, senders, vacation, scripts] } : n);
}

// Stage55: the server backs up only DataStore. Move the existing backup link
// into a presentation-only group; older schemas and unexpected trees stay raw.
const backupSchemas: Readonly<Record<string, boolean>> = {
  'oLqEFcJg7RaPAj9d1ZE1xTSXbBw2j9hxPXMmvoLUPyw': true,
  'EcVM8mQ6kU75IP847jlrU1pKJ9pjMOocOTjbemNR9J4': false,
};

function dataStoreBackupPresentation(layout: Layout, nodes: NavNode[], hash: string | null): NavNode[] {
  if (!hash || !Object.hasOwn(backupSchemas, hash)) return nodes;
  const ee = backupSchemas[hash];
  const storeLinks = [
    ['Data Store', 'x:DataStore'], ['Blob Store', 'x:BlobStore'],
    ['Search Store', 'x:SearchStore'], ['In-Memory Store', 'x:InMemoryStore'],
    ...(ee ? [['Tracing Store', 'x:TracingStore'], ['Metrics Store', 'x:MetricsStore']] : []),
  ];
  const retentionLinks = [
    ['Auto-Expunge', 'x:DataRetention/DataExpunge'],
    ['Data Cleanup', 'x:DataRetention/DataCleanup'],
    ['Backup', 'x:DataRetention/DataBackup'],
    ...(ee ? [['Archiving', 'x:DataRetention/ArchivingRetention'],
      ['Telemetry', 'x:DataRetention/TelemetryRetention']] : []),
  ];
  const slot = 'nav/container/Settings/Storage';
  const retentionSlot = slot + '/Data Retention';
  const matches = layout.items.filter(i => 'container' in i && i.container.name === 'Storage');
  if (matches.length !== 1 || !('container' in matches[0])) return nodes;
  const raw = matches[0];
  const items = raw.container.items;
  const count = storeLinks.length;
  const retention = items[count];
  const cache = items[count + 1];
  const rawLink = (item: typeof items[number] | undefined, [name, viewName]: string[]) =>
    item?.type === 'link' && Object.keys(item).length === 3 && item.name === name && item.viewName === viewName;
  if (Object.keys(raw).length !== 1 || Object.keys(raw.container).length !== 3 ||
      raw.container.icon !== 'database' || items.length !== count + 2 ||
      !storeLinks.every((pair, i) => rawLink(items[i], pair)) ||
      !rawLink(cache, ['Cache', 'x:Cache']) ||
      retention?.type !== 'container' || Object.keys(retention).length !== 3 ||
      retention.name !== 'Data Retention' || retention.items.length !== retentionLinks.length ||
      !retentionLinks.every((pair, i) => rawLink(retention.items[i], pair))) return nodes;
  const groups = nodes.filter(n => n.displaySlot === slot);
  const storage = groups[0];
  const link = (node: NavNode | undefined, [name, viewName]: string[]) =>
    node?.kind === 'link' && node.name === name && node.viewName === viewName &&
    node.displaySlot === 'nav/link/Settings/' + viewName;
  if (groups.length !== 1 || storage?.kind !== 'container' || storage.name !== 'Storage' ||
      storage.icon !== 'database' || storage.children.length !== count + 2 ||
      !storeLinks.every((pair, i) => link(storage.children[i], pair)) ||
      !link(storage.children[count + 1], ['Cache', 'x:Cache'])) return nodes;
  const oldRetention = storage.children[count];
  if (oldRetention.kind !== 'container' || oldRetention.name !== 'Data Retention' ||
      oldRetention.displaySlot !== retentionSlot || oldRetention.children.length !== retentionLinks.length ||
      !retentionLinks.every((pair, i) => link(oldRetention.children[i], pair))) return nodes;
  const data = storage.children[0], backup = oldRetention.children[2];
  if (data.kind !== 'link' || backup.kind !== 'link') return nodes;
  const group: NavNode = {
    kind: 'container', name: 'Data Store', displaySlot: 'webuiRu.dataStoreNav.root',
    children: [
      { ...data, name: 'General Settings', displaySlot: 'webuiRu.dataStoreNav.settings' },
      { ...backup, displaySlot: 'webuiRu.dataStoreNav.backup' },
    ],
  };
  return nodes.map(n => n === storage ? { ...storage, children: [
    group, ...storage.children.slice(1, count),
    { ...oldRetention, children: oldRetention.children.filter((_, i) => i !== 2) },
    storage.children[count + 1],
  ] } : n);
}

/** Re-review independent exact-tree guards on new upstream menu/schema versions. */
export function webuiRuNavPresentation(layout: Layout, nodes: NavNode[], hash: string | null): NavNode[] {
  if (!canTranslateSchema(hash, 'ru')) return nodes;
  if (layout.name === 'Account') return accountSenderPresentation(layout, nodes);
  if (layout.name !== 'Settings') return nodes;
  return dataStoreBackupPresentation(layout, securityIpPresentation(layout, spamDomainPresentation(layout, encryptionPresentation(layout, sievePresentation(layout, nodes, hash)))), hash);
}
