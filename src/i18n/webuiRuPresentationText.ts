// Local, display-only presentation labels and scoped action grammar.
// These adapters are independent of the server editorial catalogue and do
// not create schema entries, permissions, routes or wire values.
type Label = { original: string; ru: string };

const sieveNav: Readonly<Record<string, Label>> = {
  "webuiRu.sieveNav.root": { "original": "Sieve", "ru": "Скрипты Sieve" },
  "webuiRu.sieveNav.interpreters": {
    "original": "Interpreters",
    "ru": "Интерпретаторы"
  },
  "webuiRu.sieveNav.scripts": {
    "original": "Scripts",
    "ru": "Сценарии"
  },
  "webuiRu.sieveNav.systemInterpreter": {
    "original": "System",
    "ru": "Системный"
  },
  "webuiRu.sieveNav.userInterpreter": {
    "original": "User",
    "ru": "Пользовательский"
  },
  "webuiRu.sieveNav.systemScripts": {
    "original": "System",
    "ru": "Системные"
  },
  "webuiRu.sieveNav.userScripts": {
    "original": "User",
    "ru": "Пользовательские"
  }
};

const encryptionNav: Readonly<Record<string, Label>> = {
  "webuiRu.encryptionNav.gateway": {
    "original": "Encryption Gateway",
    "ru": "Шлюз шифрования"
  },
  "webuiRu.encryptionNav.settings": {
    "original": "Settings",
    "ru": "Общие настройки"
  },
  "webuiRu.encryptionNav.externalKeys": {
    "original": "External Keys",
    "ru": "Внешние ключи"
  },
  "webuiRu.encryptionNav.pendingChanges": {
    "original": "Pending Key Changes",
    "ru": "Замена ключей"
  }
};

const domainNav: Readonly<Record<string, Label>> = {
  "webuiRu.spamDomainNav.domains": {
    "original": "Domains",
    "ru": "Домены"
  },
  "webuiRu.spamDomainNav.trusted": {
    "original": "Trusted",
    "ru": "Доверенные"
  },
  "webuiRu.spamDomainNav.blocked": {
    "original": "Blocked",
    "ru": "Заблокированные"
  },
  "webuiRu.spamDomainNav.redirectors": {
    "original": "Redirectors",
    "ru": "Редиректоры"
  }
};

const ipNav: Readonly<Record<string, Label>> = {
  "webuiRu.ipNav.addresses": { "original": "IP Addresses", "ru": "IP-адреса" },
  "webuiRu.ipNav.allowed": { "original": "Allowed", "ru": "Доверенные" },
  "webuiRu.ipNav.blocked": { "original": "Blocked", "ru": "Заблокированные" }
};

const senderNav: Readonly<Record<string, Label>> = {
  "webuiRu.senderNav.senders": { "original": "Senders", "ru": "Отправители" },
  "webuiRu.senderNav.safe": { "original": "Safe", "ru": "Доверенные" },
  "webuiRu.senderNav.blocked": { "original": "Blocked", "ru": "Заблокированные" }
};

const pendingKey: Readonly<Record<string, Label>> = {
  "webuiRu.pendingKey.editTitle": {
    "original": "pending key change",
    "ru": "Проверка замены ключа"
  },
  "webuiRu.pendingKey.status.active": {
    "original": "Active",
    "ru": "Подтвердить замену"
  },
  "webuiRu.pendingKey.status.rejected": {
    "original": "Reject the replacement key",
    "ru": "Отклонить замену"
  },
  "webuiRu.pendingKey.status.disabled": {
    "original": "Disabled",
    "ru": "Отключить ключ и отменить замену"
  },
  "webuiRu.pendingKey.status.pendingApproval": {
    "original": "Pending approval (the current key stays in use)",
    "ru": "Ожидает подтверждения"
  }
};

// Full create captions, separate from the noun used for edit/delete/count.
const createActions: Readonly<Record<string, Label>> = {
  'webuiRu.createAction.button/x:DnsServer': { original: 'DNS server', ru: 'Подключить провайдера DNS' },
  'webuiRu.createAction.title/x:DnsServer': { original: 'DNS server', ru: 'Подключить провайдера DNS' },
  'webuiRu.createAction.button/x:Certificate': { original: 'certificate', ru: 'Добавить сертификат' },
  'webuiRu.createAction.title/x:Certificate': { original: 'certificate', ru: 'Добавить сертификат' },
  'webuiRu.createAction.button/x:EventTracingLevel': { original: 'event', ru: 'Настроить уровень события' },
  'webuiRu.createAction.title/x:EventTracingLevel': { original: 'event', ru: 'Настроить уровень события' },
  'webuiRu.createAction.button/x:Directory': { original: 'directory', ru: 'Подключить внешний каталог' },
  'webuiRu.createAction.title/x:Directory': { original: 'directory', ru: 'Подключение внешнего каталога' },
};

const dataStoreNav: Readonly<Record<string, Label>> = {
  'webuiRu.dataStoreNav.root': { original: 'Data Store', ru: 'Хранилище данных' },
  'webuiRu.dataStoreNav.settings': { original: 'General Settings', ru: 'Основные настройки' },
  'webuiRu.dataStoreNav.backup': { original: 'Backup', ru: 'Резервирование' },
};

const labels: Readonly<Record<string, Label>> = { ...sieveNav, ...encryptionNav, ...domainNav, ...ipNav, ...senderNav, ...pendingKey, ...createActions, ...dataStoreNav };

// Only the caller can authorize translation for a known schema and RU.
export function webuiRuPresentationLabel(slot: string, original: string): string | undefined {
  if (!Object.hasOwn(labels, slot)) return undefined;
  const entry = labels[slot];
  return entry.original === original ? entry.ru : undefined;
}

type ActionForm = { original: string; display: string; action: string };
const actionForms: Readonly<Record<string, ActionForm>> = {
  'list/Mailbox/singular': { original: 'mailbox', display: 'папка', action: 'папку' },
  'list/x:DnsServer/singular': { original: 'DNS server', display: 'провайдер DNS', action: 'провайдера DNS' },
  'list/x:EventTracingLevel/singular': { original: 'event', display: 'уровень события', action: 'уровень события' },
  'list/x:Directory/singular': { original: 'directory', display: 'внешний каталог', action: 'внешний каталог' },
  "list/x:Account/User/singular": {
    "original": "user",
    "display": "почтовый ящик",
    "action": "почтовый ящик"
  },
  "list/x:Account/Group/singular": {
    "original": "group",
    "display": "общий ящик",
    "action": "общий ящик"
  },
  "list/x:NetworkListener/singular": {
    "original": "listener",
    "display": "прослушиватель",
    "action": "прослушиватель"
  },
  "list/x:MtaConnectionStrategy/singular": {
    "original": "strategy",
    "display": "профиль",
    "action": "профиль"
  },
  "list/x:MtaHook/singular": {
    "original": "hook",
    "display": "веб-хук MTA",
    "action": "веб-хук MTA"
  },
  "list/x:MtaMilter/singular": {
    "original": "milter",
    "display": "фильтр Milter",
    "action": "фильтр Milter"
  },
  "list/x:MtaInboundThrottle/singular": {
    "original": "throttle",
    "display": "лимит скорости приёма",
    "action": "лимит скорости приёма"
  },
  "list/x:MtaOutboundThrottle/singular": {
    "original": "throttle",
    "display": "лимит скорости отправки",
    "action": "лимит скорости отправки"
  },
  "list/x:MtaQueueQuota/singular": {
    "original": "quota",
    "display": "квота очереди",
    "action": "квоту очереди"
  },
  "list/x:MemoryLookupKeyValue/singular": {
    "original": "key",
    "display": "пара",
    "action": "пару"
  },
  "list/x:MailingList/singular": {
    "original": "mailing list",
    "display": "группа рассылки",
    "action": "группу рассылки"
  },
  "list/x:Role/singular": {
    "original": "role",
    "display": "роль доступа",
    "action": "роль доступа"
  },
  "list/x:Passkey/singular": {
    "original": "passkey",
    "display": "ключ входа",
    "action": "ключ входа"
  },
  "list/x:ExternalPublicKey/PendingExternalPublicKey/singular": {
    "original": "pending key change",
    "display": "замена ключа",
    "action": "запись о замене ключа"
  }
};

// undefined = not a scoped action; null = known action, but neutral fallback.
export function webuiRuEditorialActionName(
  language: string, slot: string, original: string, display: () => string,
): string | null | undefined {
  if (language.split(/[-_]/)[0].toLowerCase() !== 'ru' || !Object.hasOwn(actionForms, slot)) return undefined;
  const entry = actionForms[slot];
  return entry.original === original && display() === entry.display ? entry.action : null;
}
