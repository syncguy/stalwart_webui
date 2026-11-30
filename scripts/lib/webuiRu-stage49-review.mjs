// Explicit reviewed source delta; preserves the immutable Stage44/48 evidence.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
// Stage50: exact reviewed delta over the unchanged Stage49 evidence packet.
// Both source blobs and file digests must validate before historical replay.
const stage50Delta = [
  {
    "path": "src/i18n/webuiRuSchemaText.ts",
    "beforeBlob": "5151522c9457bb51d6c98eada799f7fc30fc8ebb",
    "afterBlob": "ea7e624b5c08f17dc2c2b30e00b17397d86db058",
    "before": "460f2b7a14c83491719aa5544efc2752b6a773bb637b984db5dd486f3dc14431",
    "after": "9086234b659ac40b925c01632406eec52f3a9461f2a72a7869cecfb55a85da35",
    "reason": "Exact Stage50 49-slot display-only overlay; historical dispatcher preserved."
  },
  {
    "path": "src/components/lists/useDynamicList.ts",
    "beforeBlob": "4ba63d54f2182606a2f0c4ac2fbe6333b1b6f1e2",
    "afterBlob": "4ef012484c9a9f2b9b49846d2f1b7bc1dce9aabe",
    "before": "fdd121bf47b1bc5f7321674718984bd27bd67cb4f15ccb353836d8bc9af194ed",
    "after": "10fbb2694f852864c75125b43d2f4384af0aae0e024c9851d1bb581b9c91c521",
    "reason": "Use the structured x:Log diagnostic; other error paths unchanged."
  },
  {
    "path": "src/components/lists/DynamicList.tsx",
    "beforeBlob": "aaf0724b11286fd4c4f60aa20feaa58ea61a3d75",
    "afterBlob": "56c7a9df7a398614ed31c59feea3d0f46e0f21dc",
    "before": "de2c204ead567cf6c83a251c8abae66e061ec8334eebf706a00f94678c0a60b0",
    "after": "2449be95ede03765439d0b511ac7949843b44f3ca1889ae3cd7f4b3eb8cc1e02",
    "reason": "Use the structured x:Log diagnostic; other error paths unchanged."
  },
  {
    "path": "scripts/check-schema-locale.mjs",
    "beforeBlob": "cac806cc01d1ba3f7f0fa31fa6523f871ad63193",
    "afterBlob": "0d69ea8a563a5c2d61c39cab5b3fce8cf19fcdb2",
    "before": "5be84fb6bd11c1bc1f1490c8045c2948c4f3ba36a2a80f394632896034f890bc",
    "after": "7749edcc5c0a2ca5b7c052b87c880af7aee7a78a97b9747ca3bfb64c4bb32787",
    "reason": "Retain Stage49 replay and enforce Stage50 regression contracts."
  },
  {
    "path": "scripts/check-webuiRu-stage49.mjs",
    "beforeBlob": "2331349df6c164d5084f881f85c404834bdc8f72",
    "afterBlob": "606f36d50c8c9a4bceee512be91517aaac169d50",
    "before": "5f19d6b5040d199953d30a5fbdb2da505b37db825458c51acbb90631f5ceae5e",
    "after": "b0814ac43dd93661fcef08e2fdb1b5324abd246ea07492d151f3ba80c3751cd0",
    "reason": "Retain Stage49 replay and enforce Stage50 regression contracts."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "ee88abfbd21fe399348374b698a6d95355ddea68",
    "afterBlob": "63636c7997a5b7a55c1c770d55e816233aa717dc",
    "before": "05cc91ffe3964cf2fa0b5ca988a7b7c163b849d94509f8ef6d4d0624f594f0a7",
    "after": "0ca79e7ddf35c06d2cc2f2ee2944eb3b89d592ae27a36d44c89887e82d9f9304",
    "reason": "Retain Stage49 replay and enforce Stage50 regression contracts."
  }
];
// Stage50 second pass: retain the first pass delta for historical evidence.
const stage50SecondDelta = [
  {
    "path": "src/components/layout/Sidebar.tsx",
    "beforeBlob": "4174a4205278b54fbfb0b17fad4f2559ea76d9c2",
    "afterBlob": "d1527f7bf48f416a070d2c71c205d066b1e7cb53",
    "before": "12fdca130b84b4b96326d96ca29321e1ecff9aaff19d610c28f09225941f4129",
    "after": "223427418722acdd2f957834b20a28c11a16f0ea21c5b8225e86de72e7e394eb",
    "reason": "Conditional full-label tooltip and bounded desktop separator; same navigation/ACL semantics."
  },
  {
    "path": "src/components/layout/TopBar.tsx",
    "beforeBlob": "5cb67461ff27b8a7d64be8c76150d68511eb9899",
    "afterBlob": "e72662d0ddcb3260834fa297f6debaf5996172f0",
    "before": "ec3d7d0859ff4fdd107c1d9024d10643aa27c456694a3178ca89acb9d335beae",
    "after": "20ebe193609591f0f2888a8eebc44c84e29a42f74a50106982974b7ae1871d4c",
    "reason": "Synchronize header logo width with sidebar; default preserved."
  },
  {
    "path": "src/i18n/webuiRuSchemaText.ts",
    "beforeBlob": "ea7e624b5c08f17dc2c2b30e00b17397d86db058",
    "afterBlob": "4ce52e7827f02785199334b14a9872c88e568e6e",
    "before": "9086234b659ac40b925c01632406eec52f3a9461f2a72a7869cecfb55a85da35",
    "after": "3897346ef26f3ded3f7837ff9087faf4fcfa834177354ec66db69ea4d19a1d70",
    "reason": "Exact second editorial overlay and scoped action grammar; historical catalogues unchanged."
  },
  {
    "path": "src/pages/AdminPanel.tsx",
    "beforeBlob": "10d6898298bd18292013633e6977a25c5d9c64af",
    "afterBlob": "74486d2ce98cd3666e6b52f0cfde2502ab99f79e",
    "before": "94ab1c5a41c0544078ab0de471aafb5e79c8893ff67275ccddbf6c0fcebea33d",
    "after": "ea2e848ed4e38b43236c5d36210d0056cca539a8e1ea2ce96e56691acf5804ec",
    "reason": "Ephemeral sidebar width; synchronize main content without remounting routes/forms."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "63636c7997a5b7a55c1c770d55e816233aa717dc",
    "afterBlob": "bb2ffe31185d3c351195422e6a404592735c560d",
    "before": "0ca79e7ddf35c06d2cc2f2ee2944eb3b89d592ae27a36d44c89887e82d9f9304",
    "after": "77b91055bd7055c8494c673c63d3d5a8ebe1de681b7dc89d70bb06b3021619dc",
    "reason": "Preserve first operator pass and verify all pinned bindings for second pass."
  },
  {
    "path": "scripts/lib/locale-stage44.mjs",
    "beforeBlob": "b1ac50df4cb9e2d62bd4f8c6174e923b46ffe668",
    "afterBlob": "2673c2b2a817cf8400b27f10c7654b7576a76221",
    "before": "033972dc8984f34c06bc45a1254ac6f237323eb90669b0e36c2f1bedacf0e78a",
    "after": "589b146eb7c4ef89e5a8a24350fa8ee69349c6e0573303679b10a1e1c62b400e",
    "reason": "Revalidate two exact existing dynamic display call sites after sidebar refactor."
  }
];
// Stage50 third pass: reviewed exact source delta, older ledgers stay immutable.
const stage50ThirdDelta = [
  {
    "path": "src/components/layout/Sidebar.tsx",
    "beforeBlob": "d1527f7bf48f416a070d2c71c205d066b1e7cb53",
    "afterBlob": "a4d73ea26f48dceaa0784420d40ff6f2139b2174",
    "before": "223427418722acdd2f957834b20a28c11a16f0ea21c5b8225e86de72e7e394eb",
    "after": "36a643df9b48d91af7d7f846a4b1c620bc3eec7ff4b6fc6d7f49adf19b448d1e",
    "reason": "Apply reviewed Sieve presentation layer after raw nav tree; existing link/group ACL and actions unchanged."
  },
  {
    "path": "src/components/layout/useLayoutNavigation.ts",
    "beforeBlob": "fae9f30801225813f8ad4bd83e593ee1ff594cdb",
    "afterBlob": "ed9a51b2740160943f4ee13d9c395138d28c3254",
    "before": "d730e2c3d200b3d27f73f71ccd47fdfae4fc5a6a595f472839d93d935e6d65f2",
    "after": "5b431bc2395602da145b0e88f43f8ae1c2eaa5c21df1c17913cceeec62ba0405",
    "reason": "Expose current schema hash for exact presentation guard, no permission changes."
  },
  {
    "path": "src/components/layout/webuiRuNavPresentation.ts",
    "beforeBlob": null,
    "afterBlob": "22f7fd245ac7598ba64660b7d90772d48f7a7ecc",
    "before": null,
    "after": "97989ec82ff3faa2404072c82abaa21c2b1860a5e50f93eef5d7f50b4902fcbd",
    "reason": "New isolated known-schema and exact Sieve tree guard; preserve all view IDs, no mutation."
  },
  {
    "path": "src/i18n/webuiRuSchemaText.ts",
    "beforeBlob": "4ce52e7827f02785199334b14a9872c88e568e6e",
    "afterBlob": "44f331e398a399e610e2ef73d179a68dfadced94",
    "before": "3897346ef26f3ded3f7837ff9087faf4fcfa834177354ec66db69ea4d19a1d70",
    "after": "e3aba5cb241e0df1f5e867a56708cc37e002f287a18e7eaac16bf3b8ece80f96",
    "reason": "Third exact 27-slot overlay, profile action and six local presentation labels; prior overlays preserved."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "bb2ffe31185d3c351195422e6a404592735c560d",
    "afterBlob": "849818edb213e69026123258382128ce191f4e31",
    "before": "77b91055bd7055c8494c673c63d3d5a8ebe1de681b7dc89d70bb06b3021619dc",
    "after": "90321273cad1420a6df652d575c58c27878aa821e242d9b70d36c74b92584886",
    "reason": "Add third batch regression and Sieve topology/permissions/fallback/source replay tests."
  },
  {
    "path": "scripts/lib/locale-stage44.mjs",
    "beforeBlob": "2673c2b2a817cf8400b27f10c7654b7576a76221",
    "afterBlob": "6c7f20b851cb65010038fad25b0cd9aa24f37866",
    "before": "589b146eb7c4ef89e5a8a24350fa8ee69349c6e0573303679b10a1e1c62b400e",
    "after": "ffb72571ef55348f12dd8d4a732193cc7e86e6add2101e1cedfd1b17c871a290",
    "reason": "Exact position review for two existing display calls after import addition."
  }
];
// Stage50 fourth pass: exact reviewed source delta, earlier ledgers are unchanged.
const stage50FourthDelta = [
  {
    "path": "src/components/layout/webuiRuNavPresentation.ts",
    "beforeBlob": "22f7fd245ac7598ba64660b7d90772d48f7a7ecc",
    "afterBlob": "d55675b4bb12f45b90aecb504c6d4632376dac13",
    "before": "97989ec82ff3faa2404072c82abaa21c2b1860a5e50f93eef5d7f50b4902fcbd",
    "after": "61accc650e1722c27b74bfd63a5c1bf6f22e02fd9e1ec5180c12adf0ced81047",
    "reason": "Independent exact Encryption presentation guard; existing Sieve transform and raw navigation IDs retained."
  },
  {
    "path": "src/i18n/webuiRuSchemaText.ts",
    "beforeBlob": "44f331e398a399e610e2ef73d179a68dfadced94",
    "afterBlob": "93d4cc09cce5cbce95874d0518e25e1a89981ce0",
    "before": "e3aba5cb241e0df1f5e867a56708cc37e002f287a18e7eaac16bf3b8ece80f96",
    "after": "bbde85982ca958ab1324e24449412ce215b87d2ad6212fef8e93d8e9e8780b6a",
    "reason": "Nine guarded navigation-only translations and four local presentation labels; all earlier overlays remain replayable."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "849818edb213e69026123258382128ce191f4e31",
    "afterBlob": "dce41c3cae7133272ee50df8fb930f0c8f946c09",
    "before": "90321273cad1420a6df652d575c58c27878aa821e242d9b70d36c74b92584886",
    "after": "eaf02e8194a4c47863c5f28416f8bf3cbc6cdb247ecf64d2bfe5e4c093b6e49b",
    "reason": "Replay previous overlays unchanged; independent exact Encryption topology, fallback, ACL/SSR and search identity checks."
  }
];

// Stage50 fifth pass: exact paths and digests; replay the fourth and older layers unchanged.
const stage50FifthDelta = [
  {
    "path": "src/components/forms/DynamicForm.tsx",
    "beforeBlob": "a45bc8136e063f1e1c243b010d3bd5e399fffb54",
    "afterBlob": "9be901b0b225881f6823df74f335953bda18d04f",
    "before": "b68c2ace9848033a54ade78071dc80327ace805a8eadc69f5f2833492135e40c",
    "after": "4beb4ac7cba4dcce51de96481aaacbc4c77ff4795f5b469afec2a22068480084",
    "reason": "Exact pending-key review card heading and presentation-only context for pre-existing pending status."
  },
  {
    "path": "src/components/forms/FormProvider.tsx",
    "beforeBlob": "a8a7ef5d9e1166e90089b75c91be8d966d1d1a6e",
    "afterBlob": "cf7a43eed81b5ed3c9758f8f846ff5cb826e7190",
    "before": "ebeef63fbf3750aa3f8f61e59520dd41d981886e9047966e55956f41c61df82b",
    "after": "ae9d606e4b95f3731db3ae17c4aa4832e9bf2502cf17e466a45f6f4198a987ea",
    "reason": "Propagate optional review presentation context without changing form operations."
  },
  {
    "path": "src/components/forms/formContext.ts",
    "beforeBlob": "d67080ae8ee8ed6ad9df1b0e5cdfa5cf348b0d25",
    "afterBlob": "0171f006eb073b7a3c5f1cd2654b78759f6a4125",
    "before": "1069cf1e3610c8096e9095816ee6c50f3be9e944ebfa189dd9d84d731bfe221e",
    "after": "ad1754b1d56a292d488c3ebb2eb3dc3bcffde140cd47c81eb82fc9d9cbaa7719",
    "reason": "Optional pending-key review label context."
  },
  {
    "path": "src/components/forms/widgets/EnumWidgets.tsx",
    "beforeBlob": "023748998f159ec2819458e6f359098530d7c7cc",
    "afterBlob": "1edd8d722bdddc3a62e017ac8f91efc387a42713",
    "before": "d30943158f77f1471098f73118aed00a7932a6f757962f83228566904c5acf48",
    "after": "f0159779269e6f4dce83302a581d1b6da398ecc8b369bfb6585843b62571e17f",
    "reason": "Exact contextual status labels, wire names and callbacks unchanged."
  },
  {
    "path": "src/components/layout/webuiRuNavPresentation.ts",
    "beforeBlob": "d55675b4bb12f45b90aecb504c6d4632376dac13",
    "afterBlob": "b6ee670314b02cf863e203e445b61955b57cefe4",
    "before": "61accc650e1722c27b74bfd63a5c1bf6f22e02fd9e1ec5180c12adf0ced81047",
    "after": "402d38d75d1674ca63b82433f0888f1a595e5ef1e7273c9d4825196d9d728e31",
    "reason": "Guarded anti-spam domain menu projection; all original leaf routes/ACL unchanged."
  },
  {
    "path": "src/i18n/ru.json",
    "beforeBlob": "253fb1c9ec479c6b014fde9fc487f70df1c2ec8d",
    "afterBlob": "90bab67aa53a478360e17f033a59d571b3f9cadc",
    "before": "6696f8c3a9b5fd3e57dcf88b14dacfcc06c0cd1a6c2bbb4a97c40b967ac38995",
    "after": "04f5a3e62eca6c965f39e6dc7bfeb095f25589098bda8576a0e5bb3c60dd5b60",
    "reason": "Nine existing Passkey widget message captions."
  },
  {
    "path": "src/i18n/webuiRuSchemaText.ts",
    "beforeBlob": "93d4cc09cce5cbce95874d0518e25e1a89981ce0",
    "afterBlob": "1aaa731b33ac2af332ad2b32cd31165c5394f397",
    "before": "bbde85982ca958ab1324e24449412ce215b87d2ad6212fef8e93d8e9e8780b6a",
    "after": "96ff393511d32dd1a4981b89af6b9b8ade29ed88c9ed1fc5d51b8f292c149173",
    "reason": "Fifth exact editorial overlay and scoped actions/presentation labels, previous layer retained."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "dce41c3cae7133272ee50df8fb930f0c8f946c09",
    "afterBlob": "14cec5549aa76bfcef356d01d3d2b4386aa8e1c0",
    "before": "eaf02e8194a4c47863c5f28416f8bf3cbc6cdb247ecf64d2bfe5e4c093b6e49b",
    "after": "82270965ae4ae804d02f6964c66799f337ab05fdde4e76e9a88a5b0c3b08b382",
    "reason": "Fifth overlay replay and actual list/form/enum and sidebar SSR; earlier checks retained."
  }
];

// Stage51A Phase A: exact reviewed consolidation delta. The five historical
// Stage50 deltas are untouched; project this change back before replaying them.
const stage51ADelta = [
  {
    "path": ".github/workflows/webui-ru-coverage.yml",
    "beforeBlob": "5d1c5941ec547c501e3ad8f725b20e44b4f8217e",
    "afterBlob": "034255106c2a88b9d855744ac9c4a79876c73c14",
    "before": "69ade25a0fa318f0bdbf0c472c596a84282e87efe8e09dd1a4e2bf840d661b02",
    "after": "662adf6cda0c4f944848e52a0cd1580e41b94c71c8f073c2dcbfb359b8055762",
    "reason": "Existing coverage gate also verifies deterministic effective catalogue, equivalence report and oracle-path changes; no lab or release trigger."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "14cec5549aa76bfcef356d01d3d2b4386aa8e1c0",
    "afterBlob": "9b79e8c6e0d1620ff6e4e575f75a132b98d4ed82",
    "before": "82270965ae4ae804d02f6964c66799f337ab05fdde4e76e9a88a5b0c3b08b382",
    "after": "3cc25a5840f57f4680f8841455362dba28178966c145b696685aff3fe480b9d1",
    "reason": "Historical intermediate layers replay through byte-pinned oracle; actual component checks continue through production dispatcher."
  },
  {
    "path": "scripts/check-webuiRu-stage49.mjs",
    "beforeBlob": "606f36d50c8c9a4bceee512be91517aaac169d50",
    "afterBlob": "9ff7325b8c4c4dad9b7a64abb2c8b339b086ac50",
    "before": "b0814ac43dd93661fcef08e2fdb1b5324abd246ea07492d151f3ba80c3751cd0",
    "after": "6975a408766564f61ed7b93c55d325e9b53982d7d87daa621a1a52092990d04e",
    "reason": "Load actual compact resolver and separate immutable accepted Stage50 oracle; Stage49 report semantics unchanged."
  },
  {
    "path": "scripts/check-webuiRu-stage50-effective.mjs",
    "beforeBlob": null,
    "afterBlob": "abaa3a7d29208827544508de8431315e4de3c6f3",
    "before": null,
    "after": "5a2058edb145b45d2e41661f84be8ea76c12bbcb14c03be0773e0f524295b78d",
    "reason": "Read-only generation, full oracle equivalence, scope/original/prior negative guards and deterministic report."
  },
  {
    "path": "scripts/data/webuiRu-stage50-oracle.ts.txt",
    "beforeBlob": null,
    "afterBlob": "1aaa731b33ac2af332ad2b32cd31165c5394f397",
    "before": null,
    "after": "96ff393511d32dd1a4981b89af6b9b8ade29ed88c9ed1fc5d51b8f292c149173",
    "reason": "Byte-exact copy of audited fifth-pass 2.1.1 resolver; offline history only."
  },
  {
    "path": "scripts/lib/webuiRu-stage50-effective.mjs",
    "beforeBlob": null,
    "afterBlob": "cf7c1e69061f6bbb2abafd4c81007daf27134b58",
    "before": null,
    "after": "71fdfd34ac63a363e17109ef0304b407ca3159bade80a677f30d84486bcf81b3",
    "reason": "Deterministically generate exact effective Stage50 catalogue from immutable accepted histories and pinned input domains."
  },
  {
    "path": "src/i18n/schema/webuiRu-stage50-effective.json",
    "beforeBlob": null,
    "afterBlob": "6199c1522692cc1c7cb03cbc4497c4e2c30ba37f",
    "before": null,
    "after": "ab04d3781ff48a97f6aba91b26de71f072c8cc25852f207fdbefbf9d9d91c91e",
    "reason": "Generated effective 246-slot catalogue, exact hash scopes, original and base-result guards."
  },
  {
    "path": "src/i18n/webuiRuPresentationText.ts",
    "beforeBlob": null,
    "afterBlob": "e1cb5a37a08e2a225d9e2f83dc38e302d2bdecb8",
    "before": null,
    "after": "80ece01e4264f7aa178f54fba10f2b0302261bdd14eccddef68cb3b2875df735",
    "reason": "Small independent named presentation and action-grammar adapters; preserve display-only data and neutral action fallback."
  },
  {
    "path": "src/i18n/webuiRuSchemaText.ts",
    "beforeBlob": "1aaa731b33ac2af332ad2b32cd31165c5394f397",
    "afterBlob": "ce20cd61988fbe2e718b2e517613073d60ceb802",
    "before": "96ff393511d32dd1a4981b89af6b9b8ade29ed88c9ed1fc5d51b8f292c149173",
    "after": "7a072bf5df678faf6d61eac37b1f7a78ea23c322b9df85f35cf66f3bbba0f3ed",
    "reason": "Single effective lookup over unchanged Stage49 baseline, with separate scoped presentation/action adapters; historical chain remains only in offline oracle."
  }
];

function undoStage51ADigest(file, current) {
  const entry = stage51ADelta.find(e => e.path === file);
  if (!entry) return current;
  assert.equal(current, entry.after, 'Unreviewed Stage51A file drift: '+file);
  return entry.before;
}
function stage50BaselineDigest(root, file) {
  return undoStage51ADigest(file,digest(fs.readFileSync(path.join(root,file))));
}

function undoStage50FifthDigest(file, current) {
  const entry = stage50FifthDelta.find(e => e.path === file);
  if (!entry) return current;
  assert.equal(current, entry.after, 'Unreviewed Stage50 fifth pass file drift: ' + file);
  return entry.before;
}
function undoStage50FourthDigest(file, current) {
  const entry = stage50FourthDelta.find(e => e.path === file);
  if (!entry) return current;
  assert.equal(current, entry.after, 'Unreviewed Stage50 fourth pass file drift: ' + file);
  return entry.before;
}
function undoStage50ThirdDigest(file, current) {
  const entry = stage50ThirdDelta.find(e => e.path === file);
  if (!entry) return current;
  assert.equal(current, entry.after, "Unreviewed Stage50 third pass file drift: " + file);
  return entry.before;
}
function undoStage50SecondDigest(file, current) {
  const entry = stage50SecondDelta.find(e => e.path === file);
  if (!entry) return current;
  assert.equal(current, entry.after, 'Unreviewed Stage50 second pass file drift: ' + file);
  return entry.before;
}
function undoStage50Digest(file, current) {
  const entry = stage50Delta.find(e => e.path === file);
  if (!entry) return current;
  assert.equal(current, entry.after, 'Unreviewed Stage50 file drift: ' + file);
  return entry.before;
}
const packetDigest = '2a8f1ceea2f45d1bdab89f8a6a90e6d8c03a236b2ce518dfe39760fffc9b95c5';
export function loadWebuiRuStage49Review(root) {
  const bytes = fs.readFileSync(path.join(root, 'scripts/data/webuiRu-stage49-review.json'));
  assert.equal(digest(bytes), packetDigest, 'Изменилась ведомость этапа 49: требуется повторное ревью');
  return JSON.parse(bytes);
}
export function historicalSourceFor49(root, actual) {
  const packet = loadWebuiRuStage49Review(root);
  const historical = { ...actual };
  for (const entry of stage51ADelta.filter(e => e.path.startsWith('src/') && /\.tsx?$/.test(e.path))) {
    assert.equal(historical[entry.path], entry.afterBlob, 'Unreviewed Stage51A source drift: '+entry.path);
    if (entry.beforeBlob === null) delete historical[entry.path];
    else historical[entry.path] = entry.beforeBlob;
  }
  for (const entry of stage50FifthDelta.filter(e => e.path.startsWith('src/') && /\.tsx?$/.test(e.path))) {
    assert.equal(historical[entry.path], entry.afterBlob, 'Unreviewed Stage50 fifth pass source drift: ' + entry.path);
    historical[entry.path] = entry.beforeBlob;
  }
  for (const entry of stage50FourthDelta.filter(e => e.path.startsWith('src/'))) {
    assert.equal(historical[entry.path], entry.afterBlob, 'Unreviewed Stage50 fourth pass source drift: ' + entry.path);
    historical[entry.path] = entry.beforeBlob;
  }
  for (const entry of stage50ThirdDelta.filter(e => e.path.startsWith('src/'))) {
    assert.equal(historical[entry.path], entry.afterBlob, 'Unreviewed Stage50 third pass source drift: ' + entry.path);
    if (entry.beforeBlob === null) delete historical[entry.path];
    else historical[entry.path] = entry.beforeBlob;
  }
  for (const entry of stage50SecondDelta.filter(e => e.path.startsWith('src/'))) {
    assert.equal(historical[entry.path], entry.afterBlob, 'Unreviewed Stage50 second pass source drift: ' + entry.path);
    historical[entry.path] = entry.beforeBlob;
  }
  for (const entry of stage50Delta.filter(e => e.path.startsWith('src/'))) {
    assert.equal(historical[entry.path], entry.afterBlob, 'Unreviewed Stage50 source drift: ' + entry.path);
    historical[entry.path] = entry.beforeBlob;
  }
  for (const entry of packet.sourceDelta) {
    assert.equal(historical[entry.path], entry.after, 'Непроверенное изменение исходника: ' + entry.path);
    assert.ok(entry.reason);
    if (entry.before === null) delete historical[entry.path];
    else historical[entry.path] = entry.before;
  }
  return historical;
}
export function historicalDigestFor49(root, file, current) {
  current = undoStage51ADigest(file,current);
  current = undoStage50Digest(file, undoStage50SecondDigest(file, undoStage50ThirdDigest(file, undoStage50FourthDigest(file, undoStage50FifthDigest(file, current)))));
  const entry = loadWebuiRuStage49Review(root).fileDelta.find(e => e.path === file);
  if (!entry) return current;
  assert.equal(current, entry.after, 'Непроверенное изменение файла: ' + file);
  return entry.before;
}
export function verifyWebuiRuStage49Files(root) {
  const packet = loadWebuiRuStage49Review(root);
  for (const entry of stage51ADelta) {
    assert.ok(entry.reason);
    assert.equal(digest(fs.readFileSync(path.join(root,entry.path))), entry.after, 'Unreviewed Stage51A file drift: '+entry.path);
  }
  for (const entry of stage50FifthDelta) {
    assert.ok(entry.reason);
    assert.equal(stage50BaselineDigest(root,entry.path),entry.after,'Unreviewed Stage50 fifth pass file drift: '+entry.path);
  }
  for (const entry of stage50FourthDelta) {
    assert.ok(entry.reason);
    assert.equal(undoStage50FifthDigest(entry.path,stage50BaselineDigest(root,entry.path)),entry.after,'Unreviewed Stage50 fourth pass file drift: '+entry.path);
  }
  for (const entry of stage50ThirdDelta) {
    assert.ok(entry.reason);
    assert.equal(undoStage50FourthDigest(entry.path,undoStage50FifthDigest(entry.path,stage50BaselineDigest(root,entry.path))),entry.after,"Unreviewed Stage50 third pass file drift: "+entry.path);
  }
  for (const entry of stage50SecondDelta) {
    assert.ok(entry.reason);
    assert.equal(undoStage50ThirdDigest(entry.path,undoStage50FourthDigest(entry.path,undoStage50FifthDigest(entry.path,stage50BaselineDigest(root,entry.path)))),entry.after,'Unreviewed Stage50 second pass file drift: '+entry.path);
  }
  for (const entry of stage50Delta) {
    assert.ok(entry.reason);
    assert.equal(undoStage50SecondDigest(entry.path,undoStage50ThirdDigest(entry.path,undoStage50FourthDigest(entry.path,undoStage50FifthDigest(entry.path,stage50BaselineDigest(root,entry.path))))),entry.after,'Unreviewed Stage50 file drift: '+entry.path);
  }
  const seen = new Set();
  for (const entry of packet.fileDelta) {
    assert.ok(!seen.has(entry.path) && entry.reason, entry.path);
    seen.add(entry.path);
    assert.equal(undoStage50Digest(entry.path,undoStage50SecondDigest(entry.path,undoStage50ThirdDigest(entry.path,undoStage50FourthDigest(entry.path,undoStage50FifthDigest(entry.path,stage50BaselineDigest(root,entry.path)))))),entry.after,
      'Непроверенное изменение файла этапа 49: '+entry.path);
  }
  return packet;
}
