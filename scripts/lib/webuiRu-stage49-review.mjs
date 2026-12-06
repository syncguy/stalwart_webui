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

// Stage51B: explicit reviewed 2.1.2 upstream delta (before/after source and file hashes).
const stage51BDelta = [
  {
    "path": ".github/workflows/webui-ru-coverage.yml",
    "beforeBlob": "034255106c2a88b9d855744ac9c4a79876c73c14",
    "afterBlob": "ecd46afaebfeb73c7e6c8a6f240806726a4ddd90",
    "before": "662adf6cda0c4f944848e52a0cd1580e41b94c71c8f073c2dcbfb359b8055762",
    "after": "876314ba241b46204509a7719ef4fabfd2410dc15a4af9df6ad5e20de0cede20",
    "reason": "Run new offline gate in existing coverage workflow only."
  },
  {
    "path": "CHANGELOG.md",
    "beforeBlob": "874e644c92945e959a1c4cc361e3e27fb4174c6e",
    "afterBlob": "b8abfe417a4616e8b9c4bb457cfc4215548edecc",
    "before": "bc25201a5341e8b873056554d14c136f51c9a12817013ffa23ec3ad85cb63c6f",
    "after": "2f75dec87e075f8d1b0656cc6ebb9792ef4ac60938a404147fe0d6e6063929fd",
    "reason": "Exact upstream 2.1.2 release notes."
  },
  {
    "path": "package-lock.json",
    "beforeBlob": "7dbd873e9c38f86fc5915f601492a975c8df672a",
    "afterBlob": "87a503000b1a19ae04d6a34c09fcd82c78e9ea93",
    "before": "bed9b68d91b92cf7095843105beca1d3a849e17e0005635c45957824cd780b6a",
    "after": "3874f26c66c918c8dc26fbe1eef6ce227bbc0147958f760c52f36dfc30b0797d",
    "reason": "Exact upstream version metadata only; dependency resolutions unchanged."
  },
  {
    "path": "package.json",
    "beforeBlob": "acfd0a470d8ad12dc6b8027490f758f4d8ce52b4",
    "afterBlob": "5ba86f802520c04f9d03c5398df2db5ae15b499d",
    "before": "67914bcf8ba720bf9f7e271fb8496189a61c4261e172418918f9ef9cffb6699e",
    "after": "199d12ab74cc7ab10f42801463830725a60eea699f0a2e4ded3b092a6911ae77",
    "reason": "Exact upstream version 2.1.2 only."
  },
  {
    "path": "scripts/check-locale-candidates.mjs",
    "beforeBlob": "73a1ab48d28793de96eca9e41ef4d5a83a2c6040",
    "afterBlob": "da324ad4d3a39c9086c7467c6a896579c1986453",
    "before": "cbef38ef3bb964fca0404c14a03db96f85a64195f8440995c9eea96d6b978da1",
    "after": "6deb403aca31c821e0cb3b4b7ee735d9fcaed30df1eca7ce5d3c1b29da37d4f4",
    "reason": "Require three exact new translated client keys and unchanged historical count; retain schema census."
  },
  {
    "path": "scripts/check-locale-components.mjs",
    "beforeBlob": "44b9314b26262e06c3bb7e156c132f1e991615ae",
    "afterBlob": "7c781996f905c587fb3aac22d7e15bea7c4f4000",
    "before": "e17329425cb033f12c06241d09ddd7b096fc3a787b57b7959af28f5ede7e9fb2",
    "after": "388b621ceaafb5a15ab705bb95cee9c71db53ebe31228bb1f1eeac8501758bf7",
    "reason": "Use new helper in existing dashboard SSR mock, preserving all data assertions."
  },
  {
    "path": "scripts/check-locales.mjs",
    "beforeBlob": "99404f3bb260fa820920c800e2287a45e151c154",
    "afterBlob": "4a3de9d6d6551d1c708eedfeaffe068150524d14",
    "before": "d2e7f853455a97553c1c708c15cc991c5692f521e000245e78b12fbf147d570f",
    "after": "94c0c19eb75824c2c7674afbf157c9ad9e5ad20addb850787bd10c7ff19797e5",
    "reason": "After exact upstream catalogue comparison, pin 2.1.2 EN blob; keep marker, namespace and plural checks."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "9b79e8c6e0d1620ff6e4e575f75a132b98d4ed82",
    "afterBlob": "f28cd6ace2b05e6bc978fa7a3187485fbfe45a92",
    "before": "3cc25a5840f57f4680f8841455362dba28178966c145b696685aff3fe480b9d1",
    "after": "30302da64f52aad988158d52a34c37948865e69eaa86f2aad7d31a86b6fddadf",
    "reason": "Retain all historic SSR checks; add actual form/list confirmation and mail-rule group-order cases."
  },
  {
    "path": "scripts/check-webuiRu-stage51b.mjs",
    "beforeBlob": null,
    "afterBlob": "1c9984e95c85b91bdd879ad3d5ba7ad75ef6eb04",
    "before": null,
    "after": "f80d5200785388300e9d50609ad39b9bd190648918e2bef703f9f433a5c6a1e9",
    "reason": "Offline actual-source JMAP parameter, notice/language, metrics, and OAuth AST checks."
  },
  {
    "path": "scripts/lib/locale-stage44-components.mjs",
    "beforeBlob": "d391553e592cc1c52cb4fceadfc3cae93380df3a",
    "afterBlob": "84638da23827d4d30c10896f9b2a84e004631675",
    "before": "7100276c658f3ba83f8756399c66426e3a3cf1b33031bb19ae130eb1ab01f952",
    "after": "7a3fb62f134c548a31aad36ae32d337a8cfd73104be63274d8b8acff191cfa79",
    "reason": "Wire exact upstream notice helper into historical Stage44 synthetic form/list module loaders; existing assertions unchanged."
  },
  {
    "path": "src/components/forms/DynamicForm.tsx",
    "beforeBlob": "9be901b0b225881f6823df74f335953bda18d04f",
    "afterBlob": "90447636301f8d7afc9f2087d037b57490854d56",
    "before": "4beb4ac7cba4dcce51de96481aaacbc4c77ff4795f5b469afec2a22068480084",
    "after": "5966ac78da598e2022f3d2d00fc012a81993391de50f247b9bbdc26aaa835aea",
    "reason": "Wrap existing localized confirmation with upstream contents notice; raw object identity and all permission/save/delete gates preserved."
  },
  {
    "path": "src/components/lists/DynamicList.tsx",
    "beforeBlob": "56c7a9df7a398614ed31c59feea3d0f46e0f21dc",
    "afterBlob": "f8e4b88b4eeb6e179ee0f75f40166d125acd3f04",
    "before": "2449be95ede03765439d0b511ac7949843b44f3ca1889ae3cd7f4b3eb8cc1e02",
    "after": "62ea267fcf12c39022572db4adeeb4bcd8057ccfa933c2ea59e90c2e48e74626",
    "reason": "Resolve two conflicting deletion-confirmation hunks: preserve localized singular/plural names and add upstream contents warning on single, selected and all-matching actions."
  },
  {
    "path": "src/features/dashboard/components/DashboardChart.tsx",
    "beforeBlob": "74e670b03d26f492597a2745e07943cf0289e5fd",
    "afterBlob": "a084064874c8e18720131a4b573238154c5eed0b",
    "before": "bf11868500b3b91b60e6962c11115b9a49eeb03c6242597875e388b2820e4c01",
    "after": "3254d8cfa7822aa520a42f7656cbdadda09d986982dc55f08c5ee844578de7c2",
    "reason": "Apply upstream chartBucketValues; raw dataKey and translated display captions retained."
  },
  {
    "path": "src/features/dashboard/helpers.ts",
    "beforeBlob": "d9a7b7590c7f4db3fc4cddb07b4f2a27bc8d60fb",
    "afterBlob": "8546d97c80d81b2a3527736ab6b37c71dfd0c844",
    "before": "039f7fda1c96cbe8e198e897b7f576ed4b696baa99ee96b48369a57610220f1a",
    "after": "6c21de7751ca661e4fb1d07422620dd0dcab4201c00c42aadd42b84ad60bfab7",
    "reason": "Exact upstream counter zero-fill and gauge/histogram behavior."
  },
  {
    "path": "src/features/mailRules/components/RuleBuilder.tsx",
    "beforeBlob": "ec8fa5502cb6f4784a8f50cf00872fd8d11d02cf",
    "afterBlob": "e0ab2472e6e2dc2c429314e354db9b05346ecfbf",
    "before": "b7d3fbd39df86454880c72ccf1873f677c480674cc2f919d83395d1f0a6934dd",
    "after": "1ff3dedfc835900ad78a8d1f6005b366992f3cddacf3dc81df77aa584c1c7361",
    "reason": "Apply upstream fixed optional-group order; unchanged translation, raw body and callbacks."
  },
  {
    "path": "src/i18n/en.json",
    "beforeBlob": "1a2f8875292b5da57b2fb8f6bc5536f4824c5685",
    "afterBlob": "576f936d22ad9b37eff16d5c6835dea86197ab13",
    "before": "7b1e2bbf4025ba36cdaeab32a94a23dd132cc7ee623d3059ed40fc7597975feb",
    "after": "9f0334aa7b1694d77f0c64bf19e4b4a5610b52efd239d55fc0cf3b45064ad461",
    "reason": "Three exact upstream deletion notices; fork-owned namespace unchanged."
  },
  {
    "path": "src/i18n/ru.json",
    "beforeBlob": "90bab67aa53a478360e17f033a59d571b3f9cadc",
    "afterBlob": "9ef06217cf2e434d08d1c007f623f7c54f7608b4",
    "before": "04f5a3e62eca6c965f39e6dc7bfeb095f25589098bda8576a0e5bb3c60dd5b60",
    "after": "3d0c66c8446bf9f9245b85c91e2cd4a0ee8a60f06a89113f89e70433a1b01af6",
    "reason": "Three translated content-destruction notices; no previous entries altered."
  },
  {
    "path": "src/index.css",
    "beforeBlob": "9f3f8c3428b1607cff75a0565beb454042d50d2c",
    "afterBlob": "325420b75436bf09443ae0f7f8955000e00ab113",
    "before": "0cf46e961a3631a3cae92f8eb997d54e1782b152376432dd302cf57c4b04bc75",
    "after": "9cb6216535eeabe5f3b9938886e7b0a75809813e80db9595dfdc807db0a9e0a7",
    "reason": "Exact upstream chart colour priority, light and dark."
  },
  {
    "path": "src/lib/destroyContents.ts",
    "beforeBlob": null,
    "afterBlob": "505d1da544d60bc9f0878c5a40235a174e25d9cc",
    "before": null,
    "after": "4bb3b2d890335e8fb299ef3dbaf2444d763e5908d4821172963ac18b9d06f81d",
    "reason": "Exact upstream notice helper; only three standard object types."
  },
  {
    "path": "src/services/auth/oauth.ts",
    "beforeBlob": "b59c15ceadaa69ad00bf2b7a8f16207ea00d52fe",
    "afterBlob": "b4e9be07ac13c0032bd9bb3eb640b00abf28dca1",
    "before": "ec56067f89a5d2fbd0f2e3b4dd4f51320952f25750fa3d076d4c5a5a9a5e0bc6",
    "after": "30219dc333d257dae361de3a4f754baf6aee1a8e7c684228e676e19550aef3d7",
    "reason": "Exact upstream removal of prompt=login; other authorization parameters unchanged."
  },
  {
    "path": "src/services/jmap/client.ts",
    "beforeBlob": "7bc262ad8d81ec5b517517ff4e050c71fda25b6e",
    "afterBlob": "11cb6ff602a4723b9e4d619a6a9846a02cdd9a4f",
    "before": "dff6f7df90148c62cd66d75367e37209ab45ae940bafc8e52161ae2b445304e8",
    "after": "3793264bdd39dd685e25a04830b2ac16f57fd5dfe4d314d352ac5d37a72fa878",
    "reason": "Apply exact upstream non-empty destroy arguments for three standard object types; existing fork account/error handling kept."
  }
];

// Stage52: reviewed recipient editorial delta; original history retained.
const stage52Delta = [
  {
    "path": ".github/workflows/webui-ru-coverage.yml",
    "beforeBlob": "ecd46afaebfeb73c7e6c8a6f240806726a4ddd90",
    "afterBlob": "0d815620b12648eeb9d7617da91590fbf8c174f0",
    "before": "876314ba241b46204509a7719ef4fabfd2410dc15a4af9df6ad5e20de0cede20",
    "after": "53bdf5833d571395975f50e6f31b65057f7232c1d907e0ee9a519152a787378e",
    "reason": "Trigger existing offline coverage on reviewed recipient ledger changes."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "f28cd6ace2b05e6bc978fa7a3187485fbfe45a92",
    "afterBlob": "4d7b11b1b8a5568f77ab378f7d58f87064cf49eb",
    "before": "30302da64f52aad988158d52a34c37948865e69eaa86f2aad7d31a86b6fddadf",
    "after": "8aefb9f5398839e450e48690aa06021a75e37c3e7c33264520703f6983706792",
    "reason": "Replay historical expectations with exact approved supersession; new recipient list/form/variant SSR and permission gates."
  },
  {
    "path": "scripts/check-webuiRu-stage50-effective.mjs",
    "beforeBlob": "abaa3a7d29208827544508de8431315e4de3c6f3",
    "afterBlob": "5ae7ec96a22c5895e1577da5b12ed2998cf36078",
    "before": "5a2058edb145b45d2e41661f84be8ea76c12bbcb14c03be0773e0f524295b78d",
    "after": "4e8b316faabda1362e898ddaa5aaffbaa92d685c9ddfd6aa4ddbd4492e66225a",
    "reason": "Verify deterministic single catalogue and exact delta on all pinned pairs, action and fallback cases."
  },
  {
    "path": "scripts/lib/webuiRu-stage50-effective.mjs",
    "beforeBlob": "cf7c1e69061f6bbb2abafd4c81007daf27134b58",
    "afterBlob": "d98fe61171542e95050bc1447a7d50a0824f7985",
    "before": "71fdfd34ac63a363e17109ef0304b407ca3159bade80a677f30d84486bcf81b3",
    "after": "f3c4c2398438e58cfefa9cefcd6695c79f23f9c4c9c27e76453077f317823253",
    "reason": "Fold exact Stage52 ledger into single generated catalogue; preserve original Stage50 generator and pin."
  },
  {
    "path": "scripts/data/webuiRu-stage52-recipients.json",
    "beforeBlob": null,
    "afterBlob": "a72f5e963d265823bccb1e76584dbcfac7be9425",
    "before": null,
    "after": "9767740c80e5785543a37110a25ff95a03fd9fa79495231aa25c91f19a8de618",
    "reason": "Operator-approved display-only editorial ledger and prior output guards."
  },
  {
    "path": "src/i18n/schema/webuiRu-stage50-effective.json",
    "beforeBlob": "6199c1522692cc1c7cb03cbc4497c4e2c30ba37f",
    "afterBlob": "599bec3482ff08fd826023f7e46b33eea2e31b8d",
    "before": "ab04d3781ff48a97f6aba91b26de71f072c8cc25852f207fdbefbf9d9d91c91e",
    "after": "e082dc236a37aa8c034e7064ec8aae29bdf034c1be17fce955cf1966c03b3333",
    "reason": "Generated effective catalogue including reviewed Stage52 entries, no added runtime layer."
  },
  {
    "path": "src/i18n/webuiRuPresentationText.ts",
    "beforeBlob": "e1cb5a37a08e2a225d9e2f83dc38e302d2bdecb8",
    "afterBlob": "591c364e41b815d09a8e5ba524790ceb139b37f2",
    "before": "80ece01e4264f7aa178f54fba10f2b0302261bdd14eccddef68cb3b2875df735",
    "after": "33307cf0bdbc7cba95e8ace122271e132b3b41adfc6871422d78c7ee179db721",
    "reason": "Scoped action grammar for user/shared mailbox nouns; existing forms retained."
  }
];
const stage52NavDelta = [
  {
    "path": "src/components/layout/webuiRuNavPresentation.ts",
    "beforeBlob": "b6ee670314b02cf863e203e445b61955b57cefe4",
    "afterBlob": "215089317a483abe39c8a8cf7974b7e0d8c42faa",
    "before": "402d38d75d1674ca63b82433f0888f1a595e5ef1e7273c9d4825196d9d728e31",
    "after": "77e123247e168ab2d3634fe817826c1211b383cae0119c4441644d21a602f478",
    "reason": "UI-52-03: guarded domain sibling order and IP grouping, unchanged raw leaf IDs."
  },
  {
    "path": "src/i18n/webuiRuPresentationText.ts",
    "beforeBlob": "591c364e41b815d09a8e5ba524790ceb139b37f2",
    "afterBlob": "494f35c428251ef6839cd05d24f0b53c1e7a9359",
    "before": "33307cf0bdbc7cba95e8ace122271e132b3b41adfc6871422d78c7ee179db721",
    "after": "13f41975bdf7b7930713a0a260a250bb6d6549300931f4ea4ed3e66eba41967e",
    "reason": "Three exact IP presentation captions; existing translation layers unchanged."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "4d7b11b1b8a5568f77ab378f7d58f87064cf49eb",
    "afterBlob": "9a2541f45e4c838856f9d6c14d43ee457721b962",
    "before": "8aefb9f5398839e450e48690aa06021a75e37c3e7c33264520703f6983706792",
    "after": "f4604f62a9f8ee4218a1a338de940859cd0ca16196aba47ee5d00b41f90c3a9b",
    "reason": "Assert updated domain order and independent IP guards, visibility, lock, active route and language fallback."
  }
];
const stage52CommonSettingsDelta = [
  {
    "path": "scripts/data/webuiRu-stage52-recipients.json",
    "beforeBlob": "a72f5e963d265823bccb1e76584dbcfac7be9425",
    "afterBlob": "49981748c18e6febc0083195509d15adc0d349d7",
    "before": "9767740c80e5785543a37110a25ff95a03fd9fa79495231aa25c91f19a8de618",
    "after": "866e858b7bca97b57e04363202471cece229f47cdc1b6ad00566644cfd5f77fa",
    "reason": "RU-52-04: four explicitly scoped menu captions, previous 43 entries unchanged."
  },
  {
    "path": "src/i18n/schema/webuiRu-stage50-effective.json",
    "beforeBlob": "599bec3482ff08fd826023f7e46b33eea2e31b8d",
    "afterBlob": "cbee3830d5f9258b3ebef61b04fc31ee8240ca1e",
    "before": "e082dc236a37aa8c034e7064ec8aae29bdf034c1be17fce955cf1966c03b3333",
    "after": "22899ec94bdbd03e818199e22e3f9e60b19f3e6c6acc5243781075f412b332cb",
    "reason": "Regenerated existing effective catalogue; four new entries in existing scope, no new runtime layer."
  },
  {
    "path": "scripts/check-webuiRu-stage50-effective.mjs",
    "beforeBlob": "5ae7ec96a22c5895e1577da5b12ed2998cf36078",
    "afterBlob": "cea1b5405890020b7d4bc82a82940f576ae7e1d2",
    "before": "4e8b316faabda1362e898ddaa5aaffbaa92d685c9ddfd6aa4ddbd4492e66225a",
    "after": "c48971efc13a71f6e334fc3c6471b15857735f3a14e0e18021e3f692e45f999a",
    "reason": "Exact editorial ledger now 47 slots / 176 bindings."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "9a2541f45e4c838856f9d6c14d43ee457721b962",
    "afterBlob": "3b043d19e39867cd17cb15354e611b67f01809d0",
    "before": "f4604f62a9f8ee4218a1a338de940859cd0ca16196aba47ee5d00b41f90c3a9b",
    "after": "a757639d9add549d613d577929737e712d253045703820b3b59bd5be1abceb7c",
    "reason": "64 real Sidebar SSR language/schema cases for four settings captions, raw routes and fallback."
  }
];
// Astra 018-01/03: exact reviewed functional and three-string editorial delta; retain prior proofs.
const bulkAccountDelta = [
  {
    "path": "scripts/check-renderer-display-paths.mjs",
    "beforeBlob": "c6e42e03c1cdeb85286da802c3b050b353544bd4",
    "afterBlob": "8afb86d04f543a67463d49fd3d80854471356f32",
    "before": "0bd387d943e905ba5ec513b5519bd876baa1dc195ed8f79681c34dab80c8023f",
    "after": "b3938e8fbad97cbc58d1e27fc1cfacd45b8da85cc9278974f60de3ad97d95378",
    "reason": "Retain raw-action identity guard after the selection snapshot was extracted; assert raw IDs/filter/sort."
  },
  {
    "path": ".github/workflows/webui-ru-coverage.yml",
    "beforeBlob": "0d815620b12648eeb9d7617da91590fbf8c174f0",
    "afterBlob": "46eb18d439b6379f64a286679a6f8601bbfd0d66",
    "before": "53bdf5833d571395975f50e6f31b65057f7232c1d907e0ee9a519152a787378e",
    "after": "0588fe637825e30b97436b0999e6b9d06f4cfc957c47d1e2e73866ccfe03f073",
    "reason": "Add targeted offline verification to existing coverage workflow, not laboratory packaging."
  },
  {
    "path": "scripts/check-webuiRu-bulk-account.mjs",
    "beforeBlob": null,
    "afterBlob": "9e400f3a8fd9c7de8516831a10dcd2269b94c6b1",
    "before": null,
    "after": "626bd99a5afc9c0121bdecdeb917fac44145f43ae50088434feced049ff8a150",
    "reason": "Regression matrix on production handlers, synthetic JMAP transport and confirmation callbacks; no live network."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "3b043d19e39867cd17cb15354e611b67f01809d0",
    "afterBlob": "89ce2cc2facc711ff64046e69b094758b7788292",
    "before": "a757639d9add549d613d577929737e712d253045703820b3b59bd5be1abceb7c",
    "after": "86edef3d2a2c282c9a5e383934ff283c8d760c765e06608686e11f7334217c30",
    "reason": "Adapt existing real-component locale regressions to explicit synthetic list account; preserve previous assertions."
  },
  {
    "path": "scripts/check-webuiRu-stage51b.mjs",
    "beforeBlob": "1c9984e95c85b91bdd879ad3d5ba7ad75ef6eb04",
    "afterBlob": "3a6272dd44d8c869f5678d14fb6e3e6319a8e293",
    "before": "f80d5200785388300e9d50609ad39b9bd190648918e2bef703f9f433a5c6a1e9",
    "after": "a25eb37358f165c6e8cd6e79fd2c9e06d9c0089e34c6ccce838f25290b3ae035",
    "reason": "Review only the three expected Russian notice phrases; unchanged exact English and wire assertions."
  },
  {
    "path": "scripts/lib/locale-stage44-components.mjs",
    "beforeBlob": "84638da23827d4d30c10896f9b2a84e004631675",
    "afterBlob": "04b2bfdb5081364eb60ebc35ec0d9f1de9e85149",
    "before": "7a3fb62f134c548a31aad36ae32d337a8cfd73104be63274d8b8acff191cfa79",
    "after": "a5108b67ffd9ed9904fe9f6d78f3f0d4e9ddb3cc21589027557947200ee39042",
    "reason": "Adapt existing DynamicList SSR locale regression mock to explicit synthetic account; preserve previous assertions."
  },
  {
    "path": "src/components/lists/DynamicList.tsx",
    "beforeBlob": "f8e4b88b4eeb6e179ee0f75f40166d125acd3f04",
    "afterBlob": "916604af4b49d7e08436bed506a3b6330dc9cb4d",
    "before": "62ea267fcf12c39022572db4adeeb4bcd8057ccfa933c2ea59e90c2e48e74626",
    "after": "b57e265654e66b4ac1e2ef3764ce4040b83925fdd245d54251dc4ff486edad47",
    "reason": "Remount selection and confirmation on view/type/account change; snapshot selected IDs/filter/sort and suppress placeholder mutations."
  },
  {
    "path": "src/components/lists/useDynamicList.ts",
    "beforeBlob": "4ef012484c9a9f2b9b49846d2f1b7bc1dce9aabe",
    "afterBlob": "79e060b72592e9ee6b2407a051cdf6d825ec0941",
    "before": "10fbb2694f852864c75125b43d2f4384af0aae0e024c9851d1bb581b9c91c521",
    "after": "ae0b044d31db08dd3269170961124d3ce8eb8894f83b449fe07038b6836fca25",
    "reason": "Carry the account into list loading and report placeholder status; preserve structured log diagnostics."
  },
  {
    "path": "src/components/lists/useListActions.ts",
    "beforeBlob": "d6f507e46f71cdf565a04b388706dfe3d1d74a28",
    "afterBlob": "38b180c1683a4f6904e7336140e9e9eb3273d857",
    "before": "bf201f303d5e1d4925c20cd0580502981e8c01d2efd590d92025e1f729ec17d0",
    "after": "ba6b065600292d169916abf02e7b70a9c801a66f00ce94ad5ec4e780e0124a95",
    "reason": "Bind item and bulk mutations to the rendered account/type; reject stale active or resolved account before dispatch."
  },
  {
    "path": "src/data/keys.ts",
    "beforeBlob": "616b855094fc7db1ac21e3025c5c36cf81649351",
    "afterBlob": "0113f067db2ce64f7c336825b0cba883dbc281ea",
    "before": "753ea258e183176a4d22c27f2a289a7c041ec292bd7bd0a9f9215dc2abf00236",
    "after": "31b5dc9826851847994d014f8ed215d86d10e7674e9c2ed79305329cd4e5f047",
    "reason": "Scope list query key by exact account without changing the existing list-prefix invalidation."
  },
  {
    "path": "src/data/mutations.ts",
    "beforeBlob": "78735ea5206050e612cc7eec12563b05181338ac",
    "afterBlob": "36666fefb7525575a8c0da868ba1109188fc0e64",
    "before": "43aa41abcc205b4a9011e7cd47d63f28407686456aa94b327461553693db3f84",
    "after": "ef0c50c7335b5f789e55a3fbf963583af488e9df88acf18e5648aa0db8ed336f",
    "reason": "Pin account before the first await for non-empty bulk targets, retain no-op, error and batch semantics."
  },
  {
    "path": "src/data/objects.ts",
    "beforeBlob": "6bf3948efef4b0cb910cd67d5b69d71c82ed57ba",
    "afterBlob": "4d3da490aa6da3e6c5271db47a8ee560c763f5ce",
    "before": "86d8cfb0a56af08207401de756cb6f39fe18a9ecef57476db0dd367e3c1b3ae3",
    "after": "6ca4837294a9d5caa40cf639750084ac470be532042fedd76d0c9e9df6cf0a5c",
    "reason": "Scope query and get to the same explicit account; no cross-account/object placeholder data."
  },
  {
    "path": "src/features/mailRules/components/CustomRuleList.tsx",
    "beforeBlob": "ab9417ba704ce065d44f1790f7fbd39cb9164714",
    "afterBlob": "6faf48c4f6449895eed5b713aef2d8de13fac8ff",
    "before": "81903ca26be8421de61909af782bf46896436b14c455d4b69d4fcd6f51077707",
    "after": "29aa231eb86b72dea0b43c406a11c3fbde602e562441ee1a2ce1397a6ab87b28",
    "reason": "Reject stale account callbacks before reorder/toggle/delete; preserve explicit updateEach account and rule patches."
  },
  {
    "path": "src/features/mailRules/components/MailRulesPage.tsx",
    "beforeBlob": "5c52bf57f7281dc88d8b2e77d781a04d4bc8d05a",
    "afterBlob": "3b502df389403dbbfcae3cecc7832c041bdd9992",
    "before": "05d8efcde23729ab7599c7fc96e1d70fe6c55f28a20164efe2d230b904f16645",
    "after": "fa0411b597252f1278f9184ad61f251646944d34658181e57934229a80efd7bf",
    "reason": "Remount account-scoped rule state on account change; existing account-bound query and data preserved."
  },
  {
    "path": "src/i18n/ru.json",
    "beforeBlob": "9ef06217cf2e434d08d1c007f623f7c54f7608b4",
    "afterBlob": "811ff6f19932fb920aa0505a819879f103c2e2aa",
    "before": "3d0c66c8446bf9f9245b85c91e2cd4a0ee8a60f06a89113f89e70433a1b01af6",
    "after": "3aa6904cf40fab8f609a5b259fdbdbdac7816aba5def88b6b8ba0e926c45eecb",
    "reason": "Only three 2.1.2 deletion notices: neutral single/mass wording, explicitly all contents. English unchanged."
  },
  {
    "path": "src/services/jmap/client.ts",
    "beforeBlob": "11cb6ff602a4723b9e4d619a6a9846a02cdd9a4f",
    "afterBlob": "0f693f38535568d70a4ed01f66d8747a3f3c2ada",
    "before": "3793264bdd39dd685e25a04830b2ac16f57fd5dfe4d314d352ac5d37a72fa878",
    "after": "3e57f41ba3dee3c57e8c3837b71082e057b629bda72fbfc16fc49f90b3c7b652",
    "reason": "Ensure explicit account takes precedence over query options; exact raw request parameters and destroy flags retained."
  }
];
// UI-52-02: separate reviewed functional patch; earlier locale evidence unchanged.
const dashboardPeriodDelta = [
  {
    "path": "src/features/dashboard/components/PeriodSelector.tsx",
    "beforeBlob": "883f320e85c68c8f93ce86084194e2c6d99de962",
    "afterBlob": "6ae7819ec04f3f48825aef0004ef4819fde713f2",
    "before": "a867867b88d93abef64b2de87000a67e02ddbc577dc04dc69b0afaa50b4fd1f9",
    "after": "3ca2b623a695a417bba423a5cca1309439da866463ced9fb6565c4a6ee23f4eb",
    "reason": "UI-52-02: transfer focus only after Select closes; custom remains reselectable, original period/store and translation contracts unchanged."
  },
  {
    "path": "scripts/check-webuiRu-dashboard-period-browser.mjs",
    "beforeBlob": null,
    "afterBlob": "49d8230730bbcb13e69d3b478b36aa581e9c973b",
    "before": null,
    "after": "6f34bd785c0275480ad1d73760e70574c81cf1d61112a391a3930df166ed2bd3",
    "reason": "Isolated DOM regression using actual Radix components, RU/EN, locked Vite and externally supplied browser tooling; no server or package."
  }
];
// Stage53, including the last Stage52 menu change: exact source delta.
const stage53Delta = [
  {
    "path": "src/components/layout/webuiRuNavPresentation.ts",
    "beforeBlob": "215089317a483abe39c8a8cf7974b7e0d8c42faa",
    "afterBlob": "de11a0937d9c056fb062ff7bc34bc7439aeb9a28",
    "before": "77e123247e168ab2d3634fe817826c1211b383cae0119c4441644d21a602f478",
    "after": "50b70ae5963bf57b01a5229a24e45eae31682b38de8c79da91015591a9cbea13",
    "reason": "Exact Account sender grouping and Sieve root presentation; preserve raw layout/ACL/routes/search."
  },
  {
    "path": "src/i18n/webuiRuPresentationText.ts",
    "beforeBlob": "494f35c428251ef6839cd05d24f0b53c1e7a9359",
    "afterBlob": "afa1e952eb7202199d93459f75c9fe3f1471d1d3",
    "before": "13f41975bdf7b7930713a0a260a250bb6d6549300931f4ea4ed3e66eba41967e",
    "after": "2bb8056e3c2af06621e8fbf0212d15eabdd50053958859eb6cbe1c75050babab",
    "reason": "Four display-only menu labels, known schema and exact original guards."
  },
  {
    "path": "src/i18n/webuiRuSchemaText.ts",
    "beforeBlob": "ce20cd61988fbe2e718b2e517613073d60ceb802",
    "afterBlob": "e89c3ec804f5c922068567ef180d88c3a88f2a45",
    "before": "7a072bf5df678faf6d61eac37b1f7a78ea23c322b9df85f35cf66f3bbba0f3ed",
    "after": "05f2e603cb957060ed0a69f0efa13f4c1d61a484ad40180973b89ec245071e7d",
    "reason": "Exact 1.2.2 edition delta and removed-pair guards; retain all historical runtime semantics."
  },
  {
    "path": "src/i18n/schema/webuiRu-1.2.2.json",
    "beforeBlob": null,
    "afterBlob": "d3a45d0e4e58f64c1d20826dc04b0f3ab891e256",
    "before": null,
    "after": "e138116bf018407a6dc88fed64912b33dd3eb1f78ca5b6be71447cc1fdcf3c34",
    "reason": "Reviewed exact 175 source pair translations including three technical placeholders; two new schema hashes."
  },
  {
    "path": "scripts/lib/webuiRu-stage50-effective.mjs",
    "beforeBlob": "d98fe61171542e95050bc1447a7d50a0824f7985",
    "afterBlob": "e44ac07bfa05ba39080fc8186eea1369db17c01d",
    "before": "f3c4c2398438e58cfefa9cefcd6695c79f23f9c4c9c27e76453077f317823253",
    "after": "52294f2e92d186b0cf7dcd499d19ac8e308fdfa88ef3503c5b152de358a5f951",
    "reason": "Offline resolver loader supplies new version catalogue while historical oracle stays immutable."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "89ce2cc2facc711ff64046e69b094758b7788292",
    "afterBlob": "3ac76b3fc1cd5160d617785d560e7672eb2134ea",
    "before": "86edef3d2a2c282c9a5e383934ff283c8d760c765e06608686e11f7334217c30",
    "after": "f38acfb3246b5fcae798bbb4a93d2511c4b0eb6290da7a596de1a045e7cda99e",
    "reason": "Preserve prior assertions; actual Sidebar sender/Sieve root regressions on six pinned schemas."
  },
  {
    "path": "scripts/lib/webuiRu-stage53-pins.mjs",
    "beforeBlob": null,
    "afterBlob": "d9029a5cbda46f26d3ffa8a0758cbdf0a95587e8",
    "before": null,
    "after": "e1c0e6bebba061e666cfbac73713d7929e14af4ead174f6d6fcce06d0440f95c",
    "reason": "Exact gzip/blob/hash/duplicate-key validation for new source schemas."
  },
  {
    "path": "scripts/data/webuiRu-stage53-schema-manifest.json",
    "beforeBlob": null,
    "afterBlob": "56e650d570566e2bb877a93c67673ec0ddd823e4",
    "before": null,
    "after": "186c05a31d13925ee7c4b62e8bdf8146ca4961fab2e13dfad7a5102d25866bb3",
    "reason": "Source provenance for both 1.2.2 schema fixtures."
  },
  {
    "path": "scripts/data/webuiRu-stage53-schema-ee.b64",
    "beforeBlob": null,
    "afterBlob": "3d379bf39ec518cf9ce73efb09d0fa09aee69e16",
    "before": null,
    "after": "6afc8afc822686d02469150b0c13ed60662f8c105a6227cd1cff7f5d4e387c85",
    "reason": "Offline byte-exact EE schema pin."
  },
  {
    "path": "scripts/data/webuiRu-stage53-schema-oss.b64",
    "beforeBlob": null,
    "afterBlob": "2bcb2cf250f48392dc69c61eee5b20b4ab903fca",
    "before": null,
    "after": "2e779582fdf68304d1b4a74e7a88a59b071a41f7cd5724535e3e315efe707562",
    "reason": "Offline byte-exact OSS schema pin."
  },
  {
    "path": "scripts/check-webuiRu-stage53.mjs",
    "beforeBlob": null,
    "afterBlob": "124fb7ded6f254fe431fcc7d61727007d4977698",
    "before": null,
    "after": "68b4424d541109f530f8ae75459d94c9f95dbe701a157488247f4e8428638c93",
    "reason": "New schema delta, exact old-pair replay, grammar, safety and renderer graph checks."
  },
  {
    "path": ".github/workflows/webui-ru-coverage.yml",
    "beforeBlob": "46eb18d439b6379f64a286679a6f8601bbfd0d66",
    "afterBlob": "4f0b3e6a6d691067d03e69c8e7db184dd46b0b41",
    "before": "0588fe637825e30b97436b0999e6b9d06f4cfc957c47d1e2e73866ccfe03f073",
    "after": "35cfb66aa6716c62b53691e5dfe3ef3e1b03ec94dde4d8ef44bb1917b7fba9a1",
    "reason": "Offline 1.2.2 test and deterministic report only; no package workflow change."
  }
];
// Astra 023-01: date editor only; keep all prior ledger entries intact.
const dashboardDateEditorDelta = [
  {
    "path": "src/features/dashboard/components/PeriodSelector.tsx",
    "beforeBlob": "6ae7819ec04f3f48825aef0004ef4819fde713f2",
    "afterBlob": "2cc27d74409b615faf8b2b18f158d34bc2a31ff4",
    "before": "3ca2b623a695a417bba423a5cca1309439da866463ced9fb6565c4a6ee23f4eb",
    "after": "5200a58b1c3c21167022b48785e18ab118872d3f7c8c2beeb3c488b67c25a5b3",
    "reason": "Astra 023-01: local date and optional time form, initialization, validation, accessibility, unchanged focus paths."
  },
  {
    "path": "src/features/dashboard/webuiRuPeriodDraft.ts",
    "beforeBlob": null,
    "afterBlob": "195e96c08339d6898c0faa8d19940396da752884",
    "before": null,
    "after": "314f69d175f94c7ab09bd6e6dc5adbc5c09670e821be8c42ac7496efe961d451",
    "reason": "Pure local calendar parsing, inclusive date-only end, preserve exact unchanged instant and DST fold, reject invalid/future bounds."
  },
  {
    "path": "src/i18n/en.json",
    "beforeBlob": "576f936d22ad9b37eff16d5c6835dea86197ab13",
    "afterBlob": "60482e346d9fad91386d4f9b84dbbac3c1644e89",
    "before": "9f0334aa7b1694d77f0c64bf19e4b4a5610b52efd239d55fc0cf3b45064ad461",
    "after": "17014983f37b8677bdc456dda01209706c6cf4c1abdfbc11494934723e16a371",
    "reason": "Exactly nine new fork-owned period editor labels and messages; existing entries unchanged."
  },
  {
    "path": "src/i18n/ru.json",
    "beforeBlob": "811ff6f19932fb920aa0505a819879f103c2e2aa",
    "afterBlob": "f0e336980e6b1bd14d47cdba88204fee8b2f4047",
    "before": "3aa6904cf40fab8f609a5b259fdbdbdac7816aba5def88b6b8ba0e926c45eecb",
    "after": "f618974eb76e7fba4c338c4e4c69b55c3743d19941c0a068541f547e259983bb",
    "reason": "Matching nine Russian period editor labels and messages; existing entries unchanged."
  },
  {
    "path": "scripts/check-webuiRu-dashboard-period-browser.mjs",
    "beforeBlob": "49d8230730bbcb13e69d3b478b36aa581e9c973b",
    "afterBlob": "2de75c84d1232b14706b699688b48baaf69ed9bd",
    "before": "6f34bd785c0275480ad1d73760e70574c81cf1d61112a391a3930df166ed2bd3",
    "after": "e633de0a708234b4262dc8b8f9b383656bd3381684bdfc6797d89ca2bfb942d5",
    "reason": "Extend real DOM regression for date-only, validation, UTC filter, three time zones, precise persistence and narrow viewport."
  },
  {
    "path": "scripts/check-webuiRu-dashboard-period.mjs",
    "beforeBlob": null,
    "afterBlob": "a1324872caa11a7a8085b75d3f6350004e9dccc1",
    "before": null,
    "after": "58222e961a1fd15287f433ca165e9e463c0aae42cd7edf8b2529bc9c5e5514ed",
    "reason": "Independent UTC/Tomsk/New York pure editor regression."
  },
  {
    "path": "scripts/check-webuiRu-stage51b.mjs",
    "beforeBlob": "3a6272dd44d8c869f5678d14fb6e3e6319a8e293",
    "afterBlob": "47fab5bdb8bb2fb9290db1a66bf505ac7bd3fa56",
    "before": "a25eb37358f165c6e8cd6e79fd2c9e06d9c0089e34c6ccce838f25290b3ae035",
    "after": "6c9e2fc320b5c706feb7178401aab8bf999cd102d77a3f89db86d4199521662d",
    "reason": "Run the new pure date editor regression in the existing offline test step."
  },
  {
    "path": "scripts/check-locale-candidates.mjs",
    "beforeBlob": "da324ad4d3a39c9086c7467c6a896579c1986453",
    "afterBlob": "4c4399fe50934d7c26b25c3084e0caef9d3c8e65",
    "before": "6deb403aca31c821e0cb3b4b7ee735d9fcaed30df1eca7ce5d3c1b29da37d4f4",
    "after": "59a9bcb51f36644c73bd154f999e588e6559d08888b6efe57b8cf613aecc19bb",
    "reason": "Exact nine new translated client keys; historical client counts remain unchanged after excluding their namespace."
  }
];
// Astra 023-02: preserve the accepted Stage53 catalogue and all earlier evidence.
const astraIdentityDelta = [
  {
    "path": "src/i18n/schema/webuiRu-1.2.2.json",
    "beforeBlob": "d3a45d0e4e58f64c1d20826dc04b0f3ab891e256",
    "afterBlob": "3206ba0cc9fe798f612c0c0e47494b55e11fcbff",
    "before": "e138116bf018407a6dc88fed64912b33dd3eb1f78ca5b6be71447cc1fdcf3c34",
    "after": "ea881735f0412b07aec963f1653b7cbebba2cdbcf1841484e2323cdcfe77746f",
    "reason": "Astra 023-02: exactly two RU JMAP Identity corrections; originals, keys, hashes and all other values unchanged."
  },
  {
    "path": "scripts/check-webuiRu-stage53.mjs",
    "beforeBlob": "124fb7ded6f254fe431fcc7d61727007d4977698",
    "afterBlob": "d4151d14cd92df6716c2f43a835b896e5450ac25",
    "before": "68b4424d541109f530f8ae75459d94c9f95dbe701a157488247f4e8428638c93",
    "after": "633512fa28bd3c2305fc28a48d4ed367474d66fd0740d6f89e2fa21cddc6a662",
    "reason": "Assert exact new terms in both editions and EN/unknown/changed-original fallbacks; reconstruct prior catalogue digest."
  }
];
// Operator feedback on laboratory ZIP #33.1; date bounds remain unchanged.
const dashboardTimeInputDelta = [
  {
    "path": "src/features/dashboard/components/PeriodSelector.tsx",
    "beforeBlob": "2cc27d74409b615faf8b2b18f158d34bc2a31ff4",
    "afterBlob": "9f0551fb941fc0da06b9ab7ba09b41c86b27caf1",
    "before": "5200a58b1c3c21167022b48785e18ab118872d3f7c8c2beeb3c488b67c25a5b3",
    "after": "121bee5f7167d27ceb6b21fcaf9046a8abd4695e9dbeba51a180e5e20e79a0b0",
    "reason": "Operator feedback on #33.1: independently clear optional time, retain focus and reject non-format input."
  },
  {
    "path": "src/features/dashboard/webuiRuPeriodDraft.ts",
    "beforeBlob": "195e96c08339d6898c0faa8d19940396da752884",
    "afterBlob": "940ddc3a73fa54f5fbab210fe5151c6482eaee29",
    "before": "314f69d175f94c7ab09bd6e6dc5adbc5c09670e821be8c42ac7496efe961d451",
    "after": "4c7dc5f836d53acc315a7adeb265cb75efb16a0d35a4116675a6329e54a42915",
    "reason": "Bounded HH:MM editing prefixes, automatic colon, retain strict final validation."
  },
  {
    "path": "src/i18n/en.json",
    "beforeBlob": "60482e346d9fad91386d4f9b84dbbac3c1644e89",
    "afterBlob": "4ea7016dd470c2373f19105c4418d6e7c315c9fd",
    "before": "17014983f37b8677bdc456dda01209706c6cf4c1abdfbc11494934723e16a371",
    "after": "1c1c980b370b619661ed1ded5fa2daba0f527877a2bcdf3fd699d9f69c9086d8",
    "reason": "Two new explicit accessible clear-time labels."
  },
  {
    "path": "src/i18n/ru.json",
    "beforeBlob": "f0e336980e6b1bd14d47cdba88204fee8b2f4047",
    "afterBlob": "6bf3e0858b488d8a572963e09a847a5952ec1afe",
    "before": "f618974eb76e7fba4c338c4e4c69b55c3743d19941c0a068541f547e259983bb",
    "after": "4793e769cc683ac00ec0defffdb8bf5a78356279d5e645f6199b770e0ff60396",
    "reason": "Matching two Russian clear-time labels."
  },
  {
    "path": "scripts/check-locale-candidates.mjs",
    "beforeBlob": "4c4399fe50934d7c26b25c3084e0caef9d3c8e65",
    "afterBlob": "de3da0ab266ae606219c2c14b31274e5fd6555a1",
    "before": "59a9bcb51f36644c73bd154f999e588e6559d08888b6efe57b8cf613aecc19bb",
    "after": "1cfdd636401257116b68b7a42184422459a8b0af6261e230a2531ef6dd70e88e",
    "reason": "Account for two additional time control labels without changing prior baselines."
  },
  {
    "path": "scripts/check-webuiRu-dashboard-period.mjs",
    "beforeBlob": "a1324872caa11a7a8085b75d3f6350004e9dccc1",
    "afterBlob": "1a83784e09827b46efba0c03c0c4b29566e46318",
    "before": "58222e961a1fd15287f433ca165e9e463c0aae42cd7edf8b2529bc9c5e5514ed",
    "after": "0b30c47e826fdaf7ff284e011d15a2180abc72f4852d62b9f19763f33002e7c2",
    "reason": "Strict time-edit prefix and range regression, alongside existing final validation."
  },
  {
    "path": "scripts/check-webuiRu-dashboard-period-browser.mjs",
    "beforeBlob": "2de75c84d1232b14706b699688b48baaf69ed9bd",
    "afterBlob": "fe3f7972bf0d9193f073bd6f3de6f4706dc37a17",
    "before": "e633de0a708234b4262dc8b8f9b383656bd3381684bdfc6797d89ca2bfb942d5",
    "after": "24a2a71a2740fc736d55fc56e7a63c9dd5dcc02cb05feaf9d4ba70fa6e613ac7",
    "reason": "Keyboard entry, invalid input, independent clear, focus, optional defaults and unchanged range before Apply."
  }
];
// Operator-approved practical Dashboard calendar bounds, 2026-12-01.
const dashboardCalendarBoundsDelta = [
  {
    "path": "src/features/dashboard/components/PeriodSelector.tsx",
    "beforeBlob": "9f0551fb941fc0da06b9ab7ba09b41c86b27caf1",
    "afterBlob": "0e1840b23699c93110b09651e576009f8b07c80e",
    "before": "121bee5f7167d27ceb6b21fcaf9046a8abd4695e9dbeba51a180e5e20e79a0b0",
    "after": "97baee71622584592d7182b0bde4fa2f1ddd5a2b13ce95e858307ac63197ff3a",
    "reason": "Operator-approved minimum date in native field and localized date instead of parser-year diagnostic."
  },
  {
    "path": "src/features/dashboard/webuiRuPeriodDraft.ts",
    "beforeBlob": "940ddc3a73fa54f5fbab210fe5151c6482eaee29",
    "afterBlob": "31187941d993e4acf5209b1935ebbbacc8fd48e3",
    "before": "4c7dc5f836d53acc315a7adeb265cb75efb16a0d35a4116675a6329e54a42915",
    "after": "568370feb7bee7ac4239a2dfb0ac3032f051fb2eb8d9bd821a44d21377e04867",
    "reason": "Metric Snowflake epoch calendar floor in browser timezone; dynamic today ceiling; parser guard retained internally."
  },
  {
    "path": "src/i18n/en.json",
    "beforeBlob": "4ea7016dd470c2373f19105c4418d6e7c315c9fd",
    "afterBlob": "7e81ad7bfaf8484990b0a024c2fd00989ef4becb",
    "before": "1c1c980b370b619661ed1ded5fa2daba0f527877a2bcdf3fd699d9f69c9086d8",
    "after": "bc1df0fa49ea7278ac6ed71156ae2c41184f678c57045394ee6b4bd58c5721a3",
    "reason": "Human-readable earliest date message, with matching date interpolation."
  },
  {
    "path": "src/i18n/ru.json",
    "beforeBlob": "6bf3e0858b488d8a572963e09a847a5952ec1afe",
    "afterBlob": "dc300441b6908f089eab92d748c62c30c271f26a",
    "before": "4793e769cc683ac00ec0defffdb8bf5a78356279d5e645f6199b770e0ff60396",
    "after": "a83812a0a02726930e66b3a2d931b9ac4ac4549de4182609e54864db1333aef7",
    "reason": "Human-readable earliest date message, with matching date interpolation."
  },
  {
    "path": "scripts/check-webuiRu-dashboard-period.mjs",
    "beforeBlob": "1a83784e09827b46efba0c03c0c4b29566e46318",
    "afterBlob": "f9e6efea05db37f7726b48fee0e48ef1e0ebdd4e",
    "before": "0b30c47e826fdaf7ff284e011d15a2180abc72f4852d62b9f19763f33002e7c2",
    "after": "06a371042994079e146b1170e1e1cfd0d625303093ae923fb8bd487baff3c89e",
    "reason": "Exact epoch, local-day floor, pre-epoch date rejection and moving current-year ceiling regression."
  },
  {
    "path": "scripts/check-webuiRu-dashboard-period-browser.mjs",
    "beforeBlob": "fe3f7972bf0d9193f073bd6f3de6f4706dc37a17",
    "afterBlob": "5205f6f355990656364692c8a222c9aa61455727",
    "before": "24a2a71a2740fc736d55fc56e7a63c9dd5dcc02cb05feaf9d4ba70fa6e613ac7",
    "after": "9dc51cd4f7a67d485900281cf2ab41e57db8db72674e8b28e6340121e186d0ef",
    "reason": "Native minimum and maximum, localized earliest-date warning and first selectable local day."
  }
];
// Operator-approved server-origin Dashboard time, 2026-12-01.
const dashboardServerClockDelta = [
  {
    "path": "src/features/dashboard/components/PeriodSelector.tsx",
    "beforeBlob": "0e1840b23699c93110b09651e576009f8b07c80e",
    "afterBlob": "fcab34421cf0a7e2b4ec2c4932118e6f36b83b87",
    "before": "97baee71622584592d7182b0bde4fa2f1ddd5a2b13ce95e858307ac63197ff3a",
    "after": "28647df97e1de66d31d7b758bcde6662707b4d10726ac3858a0d563d1b34e48a",
    "reason": "Fresh server-clock sample on open/apply, cancel in-flight request and preserve period editor/focus, no client wall-clock fallback."
  },
  {
    "path": "src/features/dashboard/components/DashboardView.tsx",
    "beforeBlob": "145504d723f5c039b11b130e5b06e369cb9295bc",
    "afterBlob": "e6540841726ac65085bc5c99a4f2b8b7e5eb08f5",
    "before": "6ad3f2942244f5eb8fc4b7506b31fb28d2a2152216ebacb0f02c079c2714d359",
    "after": "d449148963bb202f1c154c527c55c06cf1e46bd7949ba3cd7d74d9f9d69cb9b1",
    "reason": "Show only server-referenced historical windows, localize clock failure or invalid persisted period and allow retry."
  },
  {
    "path": "src/features/dashboard/helpers.ts",
    "beforeBlob": "8546d97c80d81b2a3527736ab6b37c71dfd0c844",
    "afterBlob": "a690577bcbc1514881ee94c29cc519483e904cae",
    "before": "6c21de7751ca661e4fb1d07422620dd0dcab4201c00c42aadd42b84ad60bfab7",
    "after": "b9a3ad8e2671c3dc5a3d15992ef670247142b9348a449bf4be6ae2a9a4db735a",
    "reason": "Require explicit server-referenced instant for presets."
  },
  {
    "path": "src/features/dashboard/queries.ts",
    "beforeBlob": "c6471f6eba2e88fef0ce1b3c9d4a24b58d2eaa64",
    "afterBlob": "31f95d6f9be6ebc1f61353beb5ac031d0197a2ad",
    "before": "f79fd788994a3e4ed9986d3f47c91c98c0d103c0b41fa0046c04a60e486815f8",
    "after": "5bfdc3055abf21761e63f0d19f7aeb89da7e3b1824beb2611022264c8b4d55da",
    "reason": "Fresh authenticated Core/echo response, validate Date/Age/nonce, no cache/redirect, revalidate persisted period; actual history window derives from server."
  },
  {
    "path": "src/features/dashboard/webuiRuServerClock.ts",
    "beforeBlob": null,
    "afterBlob": "87178a4b10450cd86c5b571fa91c784d80389b90",
    "before": null,
    "after": "7ddf69ce1296dcb95b013fd9c137a4cfcf3572b763078bcc2d3b6fa9e73c8766",
    "reason": "Strict header parser and monotonic elapsed-time projection, separate clock and range error types."
  },
  {
    "path": "src/services/api.ts",
    "beforeBlob": "73cb9cc0faccc9a5203430d719e51938def99721",
    "afterBlob": "73029f9c14001a86fd5ecba26ede29cc3f30675e",
    "before": "1b0021a29fdf52587a878345c48a185371d9d426b0ad6583a5dfd1607b893975",
    "after": "747c791cb2d05c45be911b5523aa3460ed8c2e100e9f5b62d5f53f09d3d5622e",
    "reason": "Honor caller-specific redirect policy; default remains follow for existing callers."
  },
  {
    "path": "src/i18n/en.json",
    "beforeBlob": "7e81ad7bfaf8484990b0a024c2fd00989ef4becb",
    "afterBlob": "f002f68bd2cdac66a07c5ab2bb24cc960680b991",
    "before": "bc1df0fa49ea7278ac6ed71156ae2c41184f678c57045394ee6b4bd58c5721a3",
    "after": "5a12388ae89e5ce4815b7b0db9cb4b5efbc19e114d663bceeb1fd477ddc5d2f2",
    "reason": "Three explicit new server clock/range messages."
  },
  {
    "path": "src/i18n/ru.json",
    "beforeBlob": "dc300441b6908f089eab92d748c62c30c271f26a",
    "afterBlob": "a4febeaecd3727ab2de8f199c20d31f7132e8fc4",
    "before": "a83812a0a02726930e66b3a2d931b9ac4ac4549de4182609e54864db1333aef7",
    "after": "c4f3bc3421f1af836875eb75a92773e82d2c55e0f01d6af39dfe184dc524bd7d",
    "reason": "Matching Russian clock/range messages."
  },
  {
    "path": "scripts/check-locale-candidates.mjs",
    "beforeBlob": "de3da0ab266ae606219c2c14b31274e5fd6555a1",
    "afterBlob": "31be6f6ce18a3bb54b5bc648cc8fe0d2357ffc99",
    "before": "1cfdd636401257116b68b7a42184422459a8b0af6261e230a2531ef6dd70e88e",
    "after": "0610e17f248e28046b206b653d03d41bbe2c8884ecb324c8c1d1dc5dc0dcfd30",
    "reason": "Account for three new fork-owned messages without changing historical counts."
  },
  {
    "path": "scripts/check-webuiRu-dashboard-period.mjs",
    "beforeBlob": "f9e6efea05db37f7726b48fee0e48ef1e0ebdd4e",
    "afterBlob": "44861330b761884a09ff4dd57490c63bfb3586c9",
    "before": "06a371042994079e146b1170e1e1cfd0d625303093ae923fb8bd487baff3c89e",
    "after": "5238d062d127cc50f3340926c8b82413201851416db01dbf78979d286337889f",
    "reason": "Clock header parser and monotonic projection regression."
  },
  {
    "path": "scripts/check-webuiRu-dashboard-period-browser.mjs",
    "beforeBlob": "5205f6f355990656364692c8a222c9aa61455727",
    "afterBlob": "0ade5dae35ae88e8e3a67e34c313bca425f0b004",
    "before": "9dc51cd4f7a67d485900281cf2ab41e57db8db72674e8b28e6340121e186d0ef",
    "after": "b67112de7ea55cc9ca9e6d6ee31b12dab2ab36872b1fc2b2b6ad723edbaa2b76",
    "reason": "Real editor and actual wire history request with client wall clock skew; synthetic JMAP Date/echo failures, retries, cancel and fresh revalidation."
  }
];
// Operator-approved Directory terminology and create-caption semantics, 2026-12-01.
const directoryCaptionDelta = [
  {
    "path": "src/components/forms/DynamicForm.tsx",
    "beforeBlob": "90447636301f8d7afc9f2087d037b57490854d56",
    "afterBlob": "9440fbf49e1dc222e5a68e557145c700b4f1a2b8",
    "before": "5966ac78da598e2022f3d2d00fc012a81993391de50f247b9bbdc26aaa835aea",
    "after": "6f2265edc680f833decdbcb829c06149f899a8c2488b61423dc31bfdf0e906fe",
    "reason": "Display-only create-title override, default title untouched."
  },
  {
    "path": "src/components/lists/DynamicList.tsx",
    "beforeBlob": "916604af4b49d7e08436bed506a3b6330dc9cb4d",
    "afterBlob": "81ff95f1818f35b67ce8a305a89ec63d5d965772",
    "before": "b57e265654e66b4ac1e2ef3764ce4040b83925fdd245d54251dc4ff486edad47",
    "after": "a846c2886d0f91793dd2ac064c7f0f8b19e58c32408559b7c24bf7047a5fa115",
    "reason": "Display-only create-caption override, route and ACL unchanged."
  },
  {
    "path": "src/i18n/webuiRuPresentationText.ts",
    "beforeBlob": "afa1e952eb7202199d93459f75c9fe3f1471d1d3",
    "afterBlob": "26fbd6c6bfaf1de3d88008b70880d430ee85d072",
    "before": "2bb8056e3c2af06621e8fbf0212d15eabdd50053958859eb6cbe1c75050babab",
    "after": "0d3f152a4577390e848ebf3d68e495488a89dc15fefa080b82293ffb34298b31",
    "reason": "Exact Directory noun/action labels and two guarded create caption slots."
  },
  {
    "path": "src/i18n/schema/webuiRu-stage50-effective.json",
    "beforeBlob": "cbee3830d5f9258b3ebef61b04fc31ee8240ca1e",
    "afterBlob": "c3fb2c8a44ab253e47815b602b2e0732dedb4296",
    "before": "22899ec94bdbd03e818199e22e3f9e60b19f3e6c6acc5243781075f412b332cb",
    "after": "8cc9bc45045f99967a8ac5e69c861b0bba287d3dd075df17de5157192e698dd5",
    "reason": "Five exact Directory display slots in existing generated effective catalogue; immutable old Stage52 output proven."
  },
  {
    "path": "scripts/data/stage54-directory-review.json",
    "beforeBlob": null,
    "afterBlob": "a3d11f72f5117a11678e2a26617bf053695af63c",
    "before": null,
    "after": "32d46875482703c63761d8b373a0835d96196fcf32aaee802b72366259df06e6",
    "reason": "Separate exact editorial ledger, source/guard bindings."
  },
  {
    "path": "scripts/lib/webuiRu-stage50-effective.mjs",
    "beforeBlob": "e44ac07bfa05ba39080fc8186eea1369db17c01d",
    "afterBlob": "e6ccf6531f24bc081e9787549048ec20d33d04fa",
    "before": "52294f2e92d186b0cf7dcd499d19ac8e308fdfa88ef3503c5b152de358a5f951",
    "after": "a30985388bb0c338f2f9bc2a1de24c7677732d1f1b421158f16bc1936eaec66f",
    "reason": "Fold separate reviewed Directory delta after exact historical Stage52 reproduction."
  },
  {
    "path": "scripts/check-webuiRu-stage50-effective.mjs",
    "beforeBlob": "cea1b5405890020b7d4bc82a82940f576ae7e1d2",
    "afterBlob": "00d913f5d64621df6c62c5ef737e3296b40471a6",
    "before": "c48971efc13a71f6e334fc3c6471b15857735f3a14e0e18021e3f692e45f999a",
    "after": "70c12d7713d6ca48f87db18bb6b57414004263408f5d9f0da6cafcaf55dd9508",
    "reason": "Verify exact old and new ledger counts and exhaustive guard equivalence."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "3ac76b3fc1cd5160d617785d560e7672eb2134ea",
    "afterBlob": "aef6177a8ff7aa76117fd16fdf47464c100c18cd",
    "before": "f38acfb3246b5fcae798bbb4a93d2511c4b0eb6290da7a596de1a045e7cda99e",
    "after": "59be1336688ecf620011e95e308e7ef4e5c841d4ff60cac50176e92ed39526d0",
    "reason": "Actual list/form SSR caption, ACL, original drift, EN and unknown schema regression."
  }
];
// Operator-approved HTTP and ARF menu-only captions, 2026-12-01.
const menuCaptionDelta = [
  {
    "path": "scripts/data/stage54-menu-review.json",
    "beforeBlob": null,
    "afterBlob": "99eb05cbb4ae19bea3368d5c572587aab0440244",
    "before": null,
    "after": "a52c47de8ec550ef731dec30ef1291a05f23390e31832741d46e6f1658f5f3d1",
    "reason": "Two exact approved menu slots, explicit ARF keep-original decision."
  },
  {
    "path": "src/i18n/schema/webuiRu-stage50-effective.json",
    "beforeBlob": "c3fb2c8a44ab253e47815b602b2e0732dedb4296",
    "afterBlob": "0a454376037742ca7f6198d9d6dbc59561e366e9",
    "before": "8cc9bc45045f99967a8ac5e69c861b0bba287d3dd075df17de5157192e698dd5",
    "after": "6430942b081d4219c07c86637466513fae01c48ac61982cd8d119b66738979bb",
    "reason": "Generated two-slot menu delta, preserve exact preceding catalogue."
  },
  {
    "path": "scripts/lib/webuiRu-stage50-effective.mjs",
    "beforeBlob": "e6ccf6531f24bc081e9787549048ec20d33d04fa",
    "afterBlob": "680804828a7bc3a1baa2d8fbc9f5e50c868a9121",
    "before": "a30985388bb0c338f2f9bc2a1de24c7677732d1f1b421158f16bc1936eaec66f",
    "after": "fac6522826ab2257979439d621398417efc4aa6a952eef3bc6963a71e9709a01",
    "reason": "Fold menu ledger after byte-identical Directory output; exact identity requires explicit keepOriginal."
  },
  {
    "path": "scripts/check-webuiRu-stage50-effective.mjs",
    "beforeBlob": "00d913f5d64621df6c62c5ef737e3296b40471a6",
    "afterBlob": "d787919916dc092dcf7db015695189601123d83f",
    "before": "70c12d7713d6ca48f87db18bb6b57414004263408f5d9f0da6cafcaf55dd9508",
    "after": "be66c295aa3fe89c14539c594bbf342d947077ea529b6206e76752dabdac1242",
    "reason": "Verify exact two new slots and all prior entries and guards."
  },
  {
    "path": "scripts/check-webuiRu-stage53.mjs",
    "beforeBlob": "d4151d14cd92df6716c2f43a835b896e5450ac25",
    "afterBlob": "44156dff736e9f9e9e47d5991bd3e19b7b338056",
    "before": "633512fa28bd3c2305fc28a48d4ed367474d66fd0740d6f89e2fa21cddc6a662",
    "after": "4e55b9b96a7265abbe522dada2f61d7b18e650da81654bdabd6973cf9336fcd6",
    "reason": "Explicit keep-original classification for ARF menu only."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "aef6177a8ff7aa76117fd16fdf47464c100c18cd",
    "afterBlob": "8dce0b7cad2c127378437997d371214647fa8fa9",
    "before": "59be1336688ecf620011e95e308e7ef4e5c841d4ff60cac50176e92ed39526d0",
    "after": "747902d3bf8a7071d948d86ef22998d7fd2c1f91bfb78e80c3905d6ad18d7736",
    "reason": "48 real Sidebar SSR scenarios and exact historical replay of the approved menu changes."
  }
];
// Operator-approved Metrics, Reporting and Encryption Gateway menu-only captions, 2026-12-01.
const metricsGatewayCaptionDelta = [
  {
    "path": "scripts/data/stage54-metrics-gateway-review.json",
    "beforeBlob": null,
    "afterBlob": "4aba9d59396010e15b702d425f9ce1567a00efd7",
    "before": null,
    "after": "9706009f98f85d70efe6fdf56bb24389155152182dc5f2d91cf68bfe09695bb0",
    "reason": "Two schema slots and one localized presentation slot, exact original/prior guards."
  },
  {
    "path": "src/i18n/schema/webuiRu-stage50-effective.json",
    "beforeBlob": "0a454376037742ca7f6198d9d6dbc59561e366e9",
    "afterBlob": "bea1ed9903c2a0ee5b8f38291a1dabfa00c757ab",
    "before": "6430942b081d4219c07c86637466513fae01c48ac61982cd8d119b66738979bb",
    "after": "34a6725bdba4b8684e8bd6dedd76d1477d0be716861a3698abb33cb0c8a722e9",
    "reason": "Generated two-slot schema delta, preserve previous historical catalogue."
  },
  {
    "path": "scripts/lib/webuiRu-stage50-effective.mjs",
    "beforeBlob": "680804828a7bc3a1baa2d8fbc9f5e50c868a9121",
    "afterBlob": "7bc7d9c7fef6466f0ef00eca3ee56ecc544f9a3c",
    "before": "fac6522826ab2257979439d621398417efc4aa6a952eef3bc6963a71e9709a01",
    "after": "9b9a3a3267b8f88c04595929d7d66d0f22d381af91475f54f722840191795c38",
    "reason": "Fold exact Metrics/Reporting menu ledger after historical output."
  },
  {
    "path": "scripts/check-webuiRu-stage50-effective.mjs",
    "beforeBlob": "d787919916dc092dcf7db015695189601123d83f",
    "afterBlob": "b4978bc157688e596f358a9def222b2bb46ba1c0",
    "before": "be66c295aa3fe89c14539c594bbf342d947077ea529b6206e76752dabdac1242",
    "after": "efe7acf3dd6203281a8b500bfe58fd56d53e3cd2cbed7116c57c756f4497f1ac",
    "reason": "Exact schema and local presentation equivalence, two menu slots."
  },
  {
    "path": "src/i18n/webuiRuPresentationText.ts",
    "beforeBlob": "26fbd6c6bfaf1de3d88008b70880d430ee85d072",
    "afterBlob": "b8666b7e1cb18ce84c2d1844d32acf1c4a6e48e1",
    "before": "0d3f152a4577390e848ebf3d68e495488a89dc15fefa080b82293ffb34298b31",
    "after": "d80195940be3e6edede636657dd9eecefdc47a69bf1b5f873e91d25ba28a415c",
    "reason": "One localized Gateway Settings caption."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "8dce0b7cad2c127378437997d371214647fa8fa9",
    "afterBlob": "8a46579acfb62cf598f06bd1e6e991790c9c027e",
    "before": "747902d3bf8a7071d948d86ef22998d7fd2c1f91bfb78e80c3905d6ad18d7736",
    "after": "a75d93df3f923d9e1c488d518d6248621abf8237a28d28cc2038b5e81f79b461",
    "reason": "72 real Sidebar SSR cases, preserve raw routes, fallback and permissions."
  }
];
// Stage55 source delta; do not alter historical review records.
const stage55Delta = [
  {
    "path": "scripts/check-locale-components.mjs",
    "beforeBlob": "7c781996f905c587fb3aac22d7e15bea7c4f4000",
    "afterBlob": "ab34e2f97323b5c477158158efec610ab99ae87b",
    "before": "388b621ceaafb5a15ab705bb95cee9c71db53ebe31228bb1f1eeac8501758bf7",
    "after": "8ccec7ae89778160ae6c8d31a441f4481bd359cce7bb60ede8d9089462355531",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  },
  {
    "path": "scripts/check-webuiRu-stage49-components.mjs",
    "beforeBlob": "8a46579acfb62cf598f06bd1e6e991790c9c027e",
    "afterBlob": "f824e21aa33274ab052e4450ae7ec7a5fc6aeae7",
    "before": "a75d93df3f923d9e1c488d518d6248621abf8237a28d28cc2038b5e81f79b461",
    "after": "cf5e1af48758da8d49a139e0cdc6bd673401a7506aa47c8d08bd6c06f0036165",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  },
  {
    "path": "scripts/check-webuiRu-stage50-effective.mjs",
    "beforeBlob": "b4978bc157688e596f358a9def222b2bb46ba1c0",
    "afterBlob": "fdfb205fdaf37faa7bf84d0b760a8784697b0584",
    "before": "efe7acf3dd6203281a8b500bfe58fd56d53e3cd2cbed7116c57c756f4497f1ac",
    "after": "d559f9729bb853fe7614803bcad371831da8e659da31f9489d974393929dc6c4",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  },
  {
    "path": "scripts/check-webuiRu-stage53.mjs",
    "beforeBlob": "44156dff736e9f9e9e47d5991bd3e19b7b338056",
    "afterBlob": "dc1cfe851e6c73d282690e9b0b834686270c2f9a",
    "before": "4e55b9b96a7265abbe522dada2f61d7b18e650da81654bdabd6973cf9336fcd6",
    "after": "a725f75d2ed42cffd970fd3315374b4a9bee912f80d9843602caf133c855294d",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  },
  {
    "path": "scripts/check-webuiRu-stage55-dns-browser.mjs",
    "beforeBlob": null,
    "afterBlob": "ce5dbf08707d0d9b78041929669751c3ac331487",
    "before": null,
    "after": "bc97c4ef61499e31cb59e367036d244859f86a3801e5f4331fa1adf23fe76a96",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  },
  {
    "path": "scripts/data/stage55-editorial-review.json",
    "beforeBlob": null,
    "afterBlob": "7209f9ea765e1aba8e90abd403fb03e00e7b11e7",
    "before": null,
    "after": "7577cfc7482eb3f25016aec8dfa33d0773410485884d7e8bfd0c8e70ba405db9",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  },
  {
    "path": "scripts/lib/locale-stage44-components.mjs",
    "beforeBlob": "04b2bfdb5081364eb60ebc35ec0d9f1de9e85149",
    "afterBlob": "a0e6dd5394e99dd83271cdc056815e327d28df1c",
    "before": "a5108b67ffd9ed9904fe9f6d78f3f0d4e9ddb3cc21589027557947200ee39042",
    "after": "910566b3a6d7a9902906ddf4109e4305866cf8ba3686196a5a949816672ffde1",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  },
  {
    "path": "scripts/lib/webuiRu-stage50-effective.mjs",
    "beforeBlob": "7bc7d9c7fef6466f0ef00eca3ee56ecc544f9a3c",
    "afterBlob": "b61aa186f93d096fec57fc0164ba02965d5b7b63",
    "before": "9b9a3a3267b8f88c04595929d7d66d0f22d381af91475f54f722840191795c38",
    "after": "a7f4956dc05198c89f7815d23775aa9c49b4c1163776965dcfedab9b2bad44b3",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  },
  {
    "path": "src/components/forms/VariantSelect.tsx",
    "beforeBlob": "7f4eca3faf92b0d33ec7ee87fcf9e6da49c74b3c",
    "afterBlob": "9259c6bb18def3422a3eaac6134f9ca51cbb2f08",
    "before": "e1eed1acac6623f77cef1be048646f30487e0270fcb4c26340c695055e6d3474",
    "after": "741dc5333ddb14810c80c61595826d32d4310d467ca5c1e09cbd56cb22ab17bd",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  },
  {
    "path": "src/components/layout/webuiRuNavPresentation.ts",
    "beforeBlob": "de11a0937d9c056fb062ff7bc34bc7439aeb9a28",
    "afterBlob": "8db48d47b1caca12d90d59c2d8a97e5ffa5b7f16",
    "before": "50b70ae5963bf57b01a5229a24e45eae31682b38de8c79da91015591a9cbea13",
    "after": "dbc3e969c8e2e68e55f45457f6405c3a2edf2f00ce3f7a89f3131ad3f8aff3d8",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  },
  {
    "path": "src/i18n/ru.json",
    "beforeBlob": "a4febeaecd3727ab2de8f199c20d31f7132e8fc4",
    "afterBlob": "d1c5908182437fbba8a3835350308b08a497ede5",
    "before": "c4f3bc3421f1af836875eb75a92773e82d2c55e0f01d6af39dfe184dc524bd7d",
    "after": "d4b8a2a92386d403b1153c1fe446875de6de1a767782cb80b353036249d6cc0d",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  },
  {
    "path": "src/i18n/schema/webuiRu-stage50-effective.json",
    "beforeBlob": "bea1ed9903c2a0ee5b8f38291a1dabfa00c757ab",
    "afterBlob": "1910ab37f24e98105c1f828da59dd170fb15cf19",
    "before": "34a6725bdba4b8684e8bd6dedd76d1477d0be716861a3698abb33cb0c8a722e9",
    "after": "93e69b73f62eebacf37553a704f0844eae4167b633bf8c5e1b16fdab6bfe6e9a",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  },
  {
    "path": "src/i18n/webuiRuPresentationText.ts",
    "beforeBlob": "b8666b7e1cb18ce84c2d1844d32acf1c4a6e48e1",
    "afterBlob": "3282fed297f1fe9b1fc75197b7b7313cd454fa48",
    "before": "d80195940be3e6edede636657dd9eecefdc47a69bf1b5f873e91d25ba28a415c",
    "after": "c5d9c4201735d6e2db7d446cf72bc2caf61f09844c7c4fe0f81089d508dee2eb",
    "reason": "Stage55 operator-approved exact localization, navigation, searchable DNS provider or corresponding verification."
  }
];
// Stage56: retain exact Stage55 historical replay after the reviewed 2.1.3 merge.
const stage56Delta = [
  {
    "path": "CHANGELOG.md",
    "beforeBlob": "b8abfe417a4616e8b9c4bb457cfc4215548edecc",
    "afterBlob": "f785dde5af101c995027ebdd19ba645e84fcd1ec",
    "before": "2f75dec87e075f8d1b0656cc6ebb9792ef4ac60938a404147fe0d6e6063929fd",
    "after": "5c8cc59f97851205e3eafab2859056246b4e569c06ad4e2d812978ffab4a2c7d",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "index.html",
    "beforeBlob": "5d7acc9f2b4ed7d90ed634511a88707e04e116dd",
    "afterBlob": "6607d6dc2acf25ec4b392bbb9a474c75508fb8f1",
    "before": "5e79b2fe632dfe1c0e0ad867569354d71ac439b3c5605198952bd9692afc9069",
    "after": "f9e6ba75d6e94e64313be7d7422284d04801e09cda07938527fda98d42bf496c",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "package.json",
    "beforeBlob": "5ba86f802520c04f9d03c5398df2db5ae15b499d",
    "afterBlob": "6816c30b640c264e3b3e146e29a6664fd3a5c3cf",
    "before": "199d12ab74cc7ab10f42801463830725a60eea699f0a2e4ded3b092a6911ae77",
    "after": "b0e1375df9807759b83e64b7971b42ffcc1211e4751b349841103ea43d36581c",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "package-lock.json",
    "beforeBlob": "87a503000b1a19ae04d6a34c09fcd82c78e9ea93",
    "afterBlob": "47c5a1fe8b7f78281c6c1b12dd7098d058af290d",
    "before": "3874f26c66c918c8dc26fbe1eef6ce227bbc0147958f760c52f36dfc30b0797d",
    "after": "1a6d711923e9a7975344f96419ba9df1a2685965c5f978ba01d78227dcc05d4c",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "src/components/forms/DynamicForm.tsx",
    "beforeBlob": "9440fbf49e1dc222e5a68e557145c700b4f1a2b8",
    "afterBlob": "3717633e9da74105eba4349302cc36a2b9bcd7c3",
    "before": "6f2265edc680f833decdbcb829c06149f899a8c2488b61423dc31bfdf0e906fe",
    "after": "f3e098f1025ae274e67a30326f0d0d1f970315d34623737f0704abe8d8b34762",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "src/i18n/webuiRuSchemaText.ts",
    "beforeBlob": "e89c3ec804f5c922068567ef180d88c3a88f2a45",
    "afterBlob": "556679bbcbc98aef757cb67c928e0f6ad15c1331",
    "before": "05f2e603cb957060ed0a69f0efa13f4c1d61a484ad40180973b89ec245071e7d",
    "after": "8e643551566efbbb650b7f5a581a6a3bd611613f3ca02d9e7c4c8232cb91ab01",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "scripts/check-locales.mjs",
    "beforeBlob": "4a3de9d6d6551d1c708eedfeaffe068150524d14",
    "afterBlob": "afb3bc3ca951b39a242cee909f96d84561a87707",
    "before": "94c0c19eb75824c2c7674afbf157c9ad9e5ad20addb850787bd10c7ff19797e5",
    "after": "a22813595d44f9c07b8cfc8d76fb1a926bd6c8c75f080a1c6c8be34ed5fc0705",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "scripts/check-webuiRu-stage53.mjs",
    "beforeBlob": "dc1cfe851e6c73d282690e9b0b834686270c2f9a",
    "afterBlob": "6313a8df15036e6e23b548e4e424399fbfdaba1d",
    "before": "a725f75d2ed42cffd970fd3315374b4a9bee912f80d9843602caf133c855294d",
    "after": "3800e96aada1bb6ea47c215db7c3af72fafd2bcb432b96d62aae6bcc65bbedee",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "scripts/lib/webuiRu-stage50-effective.mjs",
    "beforeBlob": "b61aa186f93d096fec57fc0164ba02965d5b7b63",
    "afterBlob": "454a753d84bb399a80d9a77bcebca1202a7b51b9",
    "before": "a7f4956dc05198c89f7815d23775aa9c49b4c1163776965dcfedab9b2bad44b3",
    "after": "e60e7898c98091f1eeabbd6ae57363c04125b23a9938d6809afa091a6a1bb6cc",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "src/i18n/schema/webuiRu-1.2.3.json",
    "beforeBlob": null,
    "afterBlob": "95c75180b381c201c1aa454a31743a0874a04e62",
    "before": null,
    "after": "f89a4d9b0db24f98f7b7b8ced9d40614247e29468145b0697b842f5024a6855d",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "scripts/lib/webuiRu-stage56-pins.mjs",
    "beforeBlob": null,
    "afterBlob": "617749f99daa51925f094bd484f29357e8da5746",
    "before": null,
    "after": "39a983c74257d1ba4576477629d60ce4fbefa76891c16c0b09ccf111f0d79445",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "scripts/check-webuiRu-stage56.mjs",
    "beforeBlob": null,
    "afterBlob": "137eebe594cb5d4c19c01d0938c05c1190283356",
    "before": null,
    "after": "4327a1867f210253b6de4f5441469ed3467546802f869869484769cd78c98867",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "scripts/data/webuiRu-stage56-schema-manifest.json",
    "beforeBlob": null,
    "afterBlob": "1de4667ca129aa18931e8c9e9654b12b72cf2391",
    "before": null,
    "after": "433b5bb06b70f432ba1a578d3f50f3b4130a2a96fad155c094e296203e5b2e05",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "scripts/data/webuiRu-stage56-schema-ee.b64",
    "beforeBlob": null,
    "afterBlob": "2636124183308a899e3b90eadbc731e5dab1c6a4",
    "before": null,
    "after": "af6e7a6d9059d9908d88daff1bea7a0855957f07584094bbf58be6fc256380ce",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "scripts/data/webuiRu-stage56-schema-oss.b64",
    "beforeBlob": null,
    "afterBlob": "fc5c451848e8cc61b284b6835d7d8a7841f96a7c",
    "before": null,
    "after": "22bdf71367981f154301febd8f0c41a08b463e91ea247d9786305c4c2dc463c4",
    "reason": "Reviewed WebUI 2.1.3 upstream delta / exact Stalwart 1.2.3 schema translation and regression evidence."
  },
  {
    "path": "scripts/check-webuiRu-stage56-form-browser.mjs",
    "beforeBlob": null,
    "afterBlob": "a6093685f16a02eed65b70cc1acaa0d3126083ff",
    "before": null,
    "after": "aa86cabcf165ac28452b082d191498e1652a04458c131071625dea9c958a2b97",
    "reason": "Isolated actual DynamicForm and buffered input/browser regression, no product dependency or remote calls."
  },
  {
    "path": ".github/workflows/webui-ru-coverage.yml",
    "beforeBlob": "4f0b3e6a6d691067d03e69c8e7db184dd46b0b41",
    "afterBlob": "8d4aeabd6fdfc2624b48940c45ad9bb439fded4b",
    "before": "35cfb66aa6716c62b53691e5dfe3ef3e1b03ec94dde4d8ef44bb1917b7fba9a1",
    "after": "3ce0db87cd693efd4d0701538b9cb7bb0906b03d0ff7b56fa0101cd27882caf2",
    "reason": "Extend existing report-only coverage workflow for exact 1.2.3 delta, deterministic repeat and four report files; no ZIP or release."
  }
];
const astra027NavigationDelta = [
  {
    "path": "src/components/forms/DynamicForm.tsx",
    "beforeBlob": "3717633e9da74105eba4349302cc36a2b9bcd7c3",
    "afterBlob": "b34133c6da0a306887318de698151aff563757d3",
    "before": "f3e098f1025ae274e67a30326f0d0d1f970315d34623737f0704abe8d8b34762",
    "after": "a0aeea0e037cee8e222f591e02131c91726d7aa63cd1da90634537bec5274e49",
    "reason": "Astra 027-01: forward existing focused-input state to the navigation/beforeunload guard; no translation, API or renderer-graph change."
  },
  {
    "path": "src/components/forms/useDynamicForm.ts",
    "beforeBlob": "35819ef0821bdaa96cb7151ca511209d2196f966",
    "afterBlob": "074adc1cb190d2daf5d69bc02095e486a60374d0",
    "before": "72295680c878d42c428eaf75678f8a214db26faa04fd17dfef0f64579596a571",
    "after": "548934390e26327b14c6a10d7053adf48b909e7f973f5b0246af1d5fabf07a89",
    "reason": "Astra 027-01: forward existing focused-input state to the navigation/beforeunload guard; no translation, API or renderer-graph change."
  },
  {
    "path": "scripts/check-webuiRu-027-navigation-browser.mjs",
    "beforeBlob": null,
    "afterBlob": "16519108dd47abc1003c57205afc896e3cbdba96",
    "before": null,
    "after": "25efb3246aa4251904673a0d392132fa29658b9222b55fb7c45938e3605d496e",
    "reason": "Isolated real Chromium POP, beforeunload, cancel/leave, save success/failure and revert regression; old control reproduces loss."
  }
];
const gatewaySchemaDelta = [
  {
    "path": ".github/workflows/webui-ru-coverage.yml",
    "beforeBlob": "8d4aeabd6fdfc2624b48940c45ad9bb439fded4b",
    "afterBlob": "cd548914d3c9922a596f2c2cad964815f23541f5",
    "before": "3ce0db87cd693efd4d0701538b9cb7bb0906b03d0ff7b56fa0101cd27882caf2",
    "after": "5701f8430c55fca49ab91da848cd02a4f4fd27097cd2484ee686da073f10cd3a",
    "reason": "Operator-authorized rebuild: run the reviewed standalone gateway schema and duration form checker in the existing offline coverage workflow; preserve the historical Stage56 digest and report-only scope."
  },
  {
    "path": "src/i18n/webuiRuSchemaText.ts",
    "beforeBlob": "556679bbcbc98aef757cb67c928e0f6ad15c1331",
    "afterBlob": "303eb8193ff6fb0d571b1a9f5a1e4b1edac25e3b",
    "before": "8e643551566efbbb650b7f5a581a6a3bd611613f3ca02d9e7c4c8232cb91ab01",
    "after": "e9af35a51d5123b3f037367aa8434808b53abbc6290fd6b001649f5e32ab8f09",
    "reason": "Exact operator-approved SMTP gateway EE/OSS schema delta and offline edit/translation regression; prior catalogues immutable."
  },
  {
    "path": "scripts/lib/webuiRu-stage50-effective.mjs",
    "beforeBlob": "454a753d84bb399a80d9a77bcebca1202a7b51b9",
    "afterBlob": "101339e48ff14be52267d0a499f8b581669bdbb2",
    "before": "e60e7898c98091f1eeabbd6ae57363c04125b23a9938d6809afa091a6a1bb6cc",
    "after": "8cb12734429fa22e32d135ef821cc6900a46344df5d0dbfaff9d5cab363ff12c",
    "reason": "Exact operator-approved SMTP gateway EE/OSS schema delta and offline edit/translation regression; prior catalogues immutable."
  },
  {
    "path": "src/i18n/schema/webuiRu-1.2.3-gateway.json",
    "beforeBlob": null,
    "afterBlob": "b043b1a63ca54b36ab128c7b1d22adf81cc191ff",
    "before": null,
    "after": "094d2282f9a741fb98b0508a9a6281159318a785c59a2bb52db5dfbd0e5524e0",
    "reason": "Exact operator-approved SMTP gateway EE/OSS schema delta and offline edit/translation regression; prior catalogues immutable."
  },
  {
    "path": "scripts/data/webuiRu-gateway-schema-manifest.json",
    "beforeBlob": null,
    "afterBlob": "2fad9395979bbc450742672062d97fc4dc700f5f",
    "before": null,
    "after": "365d1f09b3a6e6537f1c1b6f958cebbd71e3026ebec154aa9687f48eb09ad025",
    "reason": "Exact operator-approved SMTP gateway EE/OSS schema delta and offline edit/translation regression; prior catalogues immutable."
  },
  {
    "path": "scripts/data/webuiRu-gateway-schema-ee.b64",
    "beforeBlob": null,
    "afterBlob": "e46a07886deab15452c1c55bc402e8555b4069bb",
    "before": null,
    "after": "35a4e6ca6a567a1a1c4dd0fbb269714b379f297883bca9781fa6fef6b74420ea",
    "reason": "Exact operator-approved SMTP gateway EE/OSS schema delta and offline edit/translation regression; prior catalogues immutable."
  },
  {
    "path": "scripts/data/webuiRu-gateway-schema-oss.b64",
    "beforeBlob": null,
    "afterBlob": "fed2d012f10d2f464e5c766613eef25bcb467fa0",
    "before": null,
    "after": "cd548bb040852199eb876af31be4ad2f740567f75c739a5ca3f2ad45f34ef92f",
    "reason": "Exact operator-approved SMTP gateway EE/OSS schema delta and offline edit/translation regression; prior catalogues immutable."
  },
  {
    "path": "scripts/check-webuiRu-gateway-schema.mjs",
    "beforeBlob": null,
    "afterBlob": "145cf35b1512a56bdb41629f1e63178f9bc642c1",
    "before": null,
    "after": "d6131b34ab1cd09de9d1d2d8577d135efcb72d3d1c89ef9d5d9f4cc50d2d98d5",
    "reason": "Exact operator-approved SMTP gateway EE/OSS schema delta and offline edit/translation regression; prior catalogues immutable."
  }
];
function undoGatewaySchemaDigest(file,current) {
  const entry=gatewaySchemaDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed gateway schema file drift: '+file);
  return entry.before;
}
function undoAstra027NavigationDigest(file,current) {
  current=undoGatewaySchemaDigest(file,current);
  const entry=astra027NavigationDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed Astra 027-01 file drift: '+file);
  return entry.before;
}
function undoStage56Digest(file,current) {
  current=undoAstra027NavigationDigest(file,current);
  const entry=stage56Delta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed Stage56 file drift: '+file);
  return entry.before;
}
function undoStage55Digest(file,current) {
  current=undoStage56Digest(file,current);
  const entry=stage55Delta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed Stage55 file drift: '+file);
  return entry.before;
}
function undoMetricsGatewayCaptionDigest(file,current) {
  current=undoStage55Digest(file,current);
  const entry=metricsGatewayCaptionDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed Metrics/Gateway caption drift: '+file);
  return entry.before;
}
function undoMenuCaptionDigest(file,current) {
  current=undoMetricsGatewayCaptionDigest(file,current);
  const entry=menuCaptionDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed menu caption drift: '+file);
  return entry.before;
}
function undoDirectoryCaptionDigest(file,current) {
  current=undoMenuCaptionDigest(file,current);
  const entry=directoryCaptionDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed Directory caption drift: '+file);
  return entry.before;
}
function undoDashboardServerClockDigest(file,current) {
  current=undoDirectoryCaptionDigest(file,current);
  const entry=dashboardServerClockDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed dashboard server clock drift: '+file);
  return entry.before;
}
function undoDashboardCalendarBoundsDigest(file,current) {
  current=undoDashboardServerClockDigest(file,current);
  const entry=dashboardCalendarBoundsDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed dashboard calendar bounds drift: '+file);
  return entry.before;
}
function undoDashboardTimeInputDigest(file,current) {
  current=undoDashboardCalendarBoundsDigest(file,current);
  const entry=dashboardTimeInputDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed dashboard time input drift: '+file);
  return entry.before;
}
function undoAstraIdentityDigest(file,current) {
  current=undoDashboardTimeInputDigest(file,current);
  const entry=astraIdentityDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed 023-02 file drift: '+file);
  return entry.before;
}
function undoDashboardDateEditorDigest(file,current) {
  current=undoAstraIdentityDigest(file,current);
  const entry=dashboardDateEditorDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed 023-01 file drift: '+file);
  return entry.before;
}
function undoStage53Digest(file,current) {
  current=undoDashboardDateEditorDigest(file,current);
  const entry=stage53Delta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed Stage53 file drift: '+file);
  return entry.before;
}
function undoDashboardPeriodDigest(file,current) {
  current=undoStage53Digest(file,current);
  const entry=dashboardPeriodDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed UI-52-02 file drift: '+file);
  return entry.before;
}
function undoBulkAccountDigest(file,current) {
  current=undoDashboardPeriodDigest(file,current);
  const entry=bulkAccountDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed bulk-account file drift: '+file);
  return entry.before;
}
function undoStage52CommonSettingsDigest(file,current) {
  current=undoBulkAccountDigest(file,current);
  const entry=stage52CommonSettingsDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed RU-52-04 file drift: '+file);
  return entry.before;
}
function undoStage52NavDigest(file,current) {
  current=undoStage52CommonSettingsDigest(file,current);
  const entry = stage52NavDelta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed UI-52-03 file drift: '+file);
  return entry.before;
}
function undoStage52Digest(file, current) {
  current = undoStage52NavDigest(file,current);
  const entry = stage52Delta.find(e=>e.path===file);
  if(!entry) return current;
  assert.equal(current,entry.after,'Unreviewed Stage52 file drift: '+file);
  return entry.before;
}

function undoStage51BDigest(file, current) {
  current = undoStage52Digest(file,current);
  const entry = stage51BDelta.find(e => e.path === file);
  if (!entry) return current;
  assert.equal(current, entry.after, "Unreviewed Stage51B file drift: "+file);
  return entry.before;
}

function undoStage51ADigest(file, current) {
  current = undoStage51BDigest(file,current);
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
  for(const entry of gatewaySchemaDelta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed gateway schema source drift: '+entry.path);
    if(entry.beforeBlob===null)delete historical[entry.path];
    else historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of astra027NavigationDelta.filter(e=>e.path.startsWith('src/'))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed Astra 027-01 source drift: '+entry.path);
    historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of stage56Delta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed Stage56 source drift: '+entry.path);
    if(entry.beforeBlob===null)delete historical[entry.path];
    else historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of stage55Delta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed Stage55 source drift: '+entry.path);
    historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of metricsGatewayCaptionDelta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed Metrics/Gateway source drift: '+entry.path);
    historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of directoryCaptionDelta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed Directory caption source drift: '+entry.path);
    if(entry.beforeBlob===null)delete historical[entry.path];
    else historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of dashboardServerClockDelta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed dashboard server clock source drift: '+entry.path);
    if(entry.beforeBlob===null)delete historical[entry.path];
    else historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of dashboardCalendarBoundsDelta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed dashboard calendar bounds source drift: '+entry.path);
    historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of dashboardTimeInputDelta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed dashboard time input source drift: '+entry.path);
    historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of dashboardDateEditorDelta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed 023-01 source drift: '+entry.path);
    if(entry.beforeBlob===null)delete historical[entry.path];
    else historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of stage53Delta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed Stage53 source drift: '+entry.path);
    if(entry.beforeBlob===null)delete historical[entry.path];
    else historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of dashboardPeriodDelta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed UI-52-02 source drift: '+entry.path);
    historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of bulkAccountDelta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed bulk-account source drift: '+entry.path);
    historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of stage52NavDelta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed UI-52-03 source drift: '+entry.path);
    historical[entry.path]=entry.beforeBlob;
  }
  for(const entry of stage52Delta.filter(e=>e.path.startsWith('src/') && /\.tsx?$/.test(e.path))){
    assert.equal(historical[entry.path],entry.afterBlob,'Unreviewed Stage52 source drift: '+entry.path);
    if(entry.beforeBlob===null)delete historical[entry.path];
    else historical[entry.path]=entry.beforeBlob;
  }
  for (const entry of stage51BDelta.filter(e => e.path.startsWith('src/') && /\.tsx?$/.test(e.path))) {
    assert.equal(historical[entry.path], entry.afterBlob, 'Unreviewed Stage51B source drift: '+entry.path);
    if (entry.beforeBlob === null) delete historical[entry.path];
    else historical[entry.path] = entry.beforeBlob;
  }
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
  for(const entry of gatewaySchemaDelta){
    assert.ok(entry.reason);
    assert.equal(digest(fs.readFileSync(path.join(root,entry.path))),entry.after,'Unreviewed gateway schema file drift: '+entry.path);
  }
  for(const entry of astra027NavigationDelta){
    assert.ok(entry.reason);
    assert.equal(digest(fs.readFileSync(path.join(root,entry.path))),entry.after,'Unreviewed Astra 027-01 file drift: '+entry.path);
  }
  for(const entry of stage56Delta){
    assert.ok(entry.reason);
    assert.equal(undoAstra027NavigationDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed Stage56 file drift: '+entry.path);
  }
  for(const entry of stage55Delta){
    assert.ok(entry.reason);
    assert.equal(undoStage56Digest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed Stage55 file drift: '+entry.path);
  }
  for(const entry of metricsGatewayCaptionDelta){
    assert.ok(entry.reason);
    assert.equal(undoStage55Digest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed Metrics/Gateway caption file drift: '+entry.path);
  }
  for(const entry of menuCaptionDelta){
    assert.ok(entry.reason);
    assert.equal(undoMetricsGatewayCaptionDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed menu caption file drift: '+entry.path);
  }
  for(const entry of directoryCaptionDelta){
    assert.ok(entry.reason);
    assert.equal(undoMenuCaptionDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed Directory caption file drift: '+entry.path);
  }
  for(const entry of dashboardServerClockDelta){
    assert.ok(entry.reason);
    assert.equal(undoDirectoryCaptionDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed dashboard server clock drift: '+entry.path);
  }
  for(const entry of dashboardCalendarBoundsDelta){
    assert.ok(entry.reason);
    assert.equal(undoDashboardServerClockDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed dashboard calendar bounds drift: '+entry.path);
  }
  for(const entry of dashboardTimeInputDelta){
    assert.ok(entry.reason);
    assert.equal(undoDashboardCalendarBoundsDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed dashboard time input drift: '+entry.path);
  }
  for(const entry of astraIdentityDelta){
    assert.ok(entry.reason);
    assert.equal(undoMenuCaptionDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed 023-02 file drift: '+entry.path);
  }
  for(const entry of dashboardDateEditorDelta){
    assert.ok(entry.reason);
    assert.equal(undoAstraIdentityDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed 023-01 file drift: '+entry.path);
  }
  for(const entry of stage53Delta){
    assert.ok(entry.reason);
    assert.equal(undoDashboardDateEditorDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed Stage53 file drift: '+entry.path);
  }
  for(const entry of dashboardPeriodDelta){
    assert.ok(entry.reason);
    assert.equal(undoStage53Digest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed UI-52-02 file drift: '+entry.path);
  }
  for(const entry of bulkAccountDelta){
    assert.ok(entry.reason);
    assert.equal(undoDashboardPeriodDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed bulk-account file drift: '+entry.path);
  }
  for(const entry of stage52CommonSettingsDelta){
    assert.ok(entry.reason);
    assert.equal(undoBulkAccountDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed RU-52-04 file drift: '+entry.path);
  }
  for(const entry of stage52NavDelta){
    assert.ok(entry.reason);
    assert.equal(undoStage52CommonSettingsDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed UI-52-03 file drift: '+entry.path);
  }
  for(const entry of stage52Delta){
    assert.ok(entry.reason);
    assert.equal(undoStage52NavDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))),entry.after,'Unreviewed Stage52 file drift: '+entry.path);
  }
  for (const entry of stage51BDelta) {
    assert.ok(entry.reason);
    assert.equal(undoStage52Digest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))), entry.after, 'Unreviewed Stage51B file drift: '+entry.path);
  }
  for (const entry of stage51ADelta) {
    assert.ok(entry.reason);
    assert.equal(undoStage51BDigest(entry.path,digest(fs.readFileSync(path.join(root,entry.path)))), entry.after, 'Unreviewed Stage51A file drift: '+entry.path);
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
