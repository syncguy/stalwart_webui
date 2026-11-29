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
  return nodes.map((node, i) => i === index ? { ...original, children: groups } : node);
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

/** Re-review both exact-tree guards independently on new upstream menu/schema versions. */
export function webuiRuNavPresentation(layout: Layout, nodes: NavNode[], hash: string | null): NavNode[] {
  if (layout.name !== 'Settings' || !canTranslateSchema(hash, 'ru')) return nodes;
  return encryptionPresentation(layout, sievePresentation(layout, nodes, hash));
}
