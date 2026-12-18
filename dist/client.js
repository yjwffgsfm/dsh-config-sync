window.__ModuleLoader__.load({
  id: "@yjwffgsfm/dsh-config-sync",
  factory: (require) => {
    const module = { exports: {} };
    const exports = module.exports;
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// packages/ui/src/client.ts
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(client_exports);
var React = __toESM(require("react"), 1);

// packages/ui/src/logic.ts
function localeIdOf(value) {
  if (value === null || typeof value !== "object") return "";
  const active = value.active;
  return typeof active === "string" ? active : "";
}
function langFromLocaleId(id) {
  if (/^zh(?:-|$)/i.test(id)) return "zh";
  if (/^en(?:-|$)/i.test(id)) return "en";
  return void 0;
}
var PLAN_ACTION_LABELS = {
  create: { zh: "\u65B0\u589E", en: "Create" },
  update: { zh: "\u66F4\u65B0", en: "Update" },
  unchanged: { zh: "\u672A\u53D8\u5316", en: "Unchanged" },
  delete: { zh: "\u5220\u9664", en: "Delete" },
  conflict: { zh: "\u51B2\u7A81", en: "Conflict" },
  blocked: { zh: "\u963B\u585E", en: "Blocked" }
};
var PLAN_GROUP_LABELS = {
  profile: { zh: "Profile \u914D\u7F6E", en: "Profile" },
  "local-plugins": { zh: "\u672C\u5730\u6E90\u7801\u63D2\u4EF6", en: "Local plugins" },
  "plugin-settings": { zh: "\u63D2\u4EF6\u8BBE\u7F6E", en: "Plugin settings" },
  "plugin-data": { zh: "\u63D2\u4EF6\u6570\u636E", en: "Plugin data" },
  prompt: { zh: "\u5168\u5C40\u63D0\u793A\u8BCD", en: "Global prompts" },
  skills: { zh: "\u6280\u80FD", en: "Skills" },
  presets: { zh: "Agent \u9884\u8BBE", en: "Agent presets" },
  memory: { zh: "\u8BB0\u5FC6\uFF08soul-md\uFF09", en: "Memory (soul-md)" }
};
function planActionLabel(action, lang) {
  return PLAN_ACTION_LABELS[action]?.[lang] ?? action;
}
function planGroupLabel(group, lang) {
  return PLAN_GROUP_LABELS[group]?.[lang] ?? group;
}
var ISSUE_CODE_ZH = {
  DENIED_PATH: "\u5DF2\u6309\u6392\u9664\u540D\u5355\u8DF3\u8FC7",
  FILE_TOO_LARGE: "\u6587\u4EF6\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650",
  POSSIBLE_SECRET: "\u7591\u4F3C\u5305\u542B\u51ED\u636E",
  SYMLINK_SKIPPED: "\u7B26\u53F7\u94FE\u63A5\u5DF2\u8DF3\u8FC7",
  SYMLINK_ESCAPE: "\u8DEF\u5F84\u9003\u51FA\u6839\u76EE\u5F55",
  ROOT_UNMAPPED: "\u6839\u76EE\u5F55\u672A\u6620\u5C04",
  ROOT_UNCONFIRMED: "\u6839\u76EE\u5F55\u672A\u786E\u8BA4",
  SOURCE_MISSING: "\u6765\u6E90\u4E0D\u5B58\u5728",
  LINKED_PLUGIN_MISSING: "\u672C\u5730\u63D2\u4EF6\u76EE\u5F55\u4E0D\u5B58\u5728",
  LINKED_PLUGIN_INVALID: "\u672C\u5730\u63D2\u4EF6\u76EE\u5F55\u65E0\u6548",
  PACKAGE_JSON_INVALID: "package.json \u65E0\u6CD5\u89E3\u6790",
  PLUGIN_DATA_SCAN_FAILED: "\u63D2\u4EF6\u6570\u636E\u626B\u63CF\u5931\u8D25",
  NOT_A_FILE: "\u4E0D\u662F\u666E\u901A\u6587\u4EF6",
  NOT_A_DIRECTORY: "\u4E0D\u662F\u76EE\u5F55",
  DUPLICATE_SOURCE: "\u91CD\u590D\u6765\u6E90",
  FILE_MISSING: "\u6587\u4EF6\u4E0D\u5B58\u5728",
  LOCAL_PROBE_FAILED: "\u672C\u5730\u6587\u4EF6\u63A2\u6D4B\u5931\u8D25",
  UNSUPPORTED_MODE: "\u4E0D\u652F\u6301\u7684\u540C\u6B65\u6A21\u5F0F",
  ORPHANED_MANAGED_FILE: "\u53D7\u7BA1\u6587\u4EF6\u4E0D\u5728\u5FEB\u7167\u4E2D",
  HASH_MISMATCH: "\u6587\u4EF6\u54C8\u5E0C\u4E0D\u4E00\u81F4",
  SYNTAX_ERROR: "\u914D\u7F6E\u8BED\u6CD5\u9519\u8BEF",
  MISSING_BACKUP: "\u7F3A\u5C11\u5907\u4EFD\u6587\u4EF6",
  MISSING_REMOTE_HASH: "\u7F3A\u5C11\u8FDC\u7AEF\u54C8\u5E0C",
  JOURNAL_STATE: "\u4E8B\u52A1\u72B6\u6001\u5F02\u5E38",
  RECORD_NOT_COMMITTED: "\u4E8B\u52A1\u8BB0\u5F55\u672A\u63D0\u4EA4"
};
var ISSUE_TARGET_GROUP_ZH = {
  profile: "Profile \u914D\u7F6E",
  prompt: "\u63D0\u793A\u8BCD",
  skills: "\u6280\u80FD",
  presets: "\u9884\u8BBE",
  memory: "\u8BB0\u5FC6",
  "plugin-settings": "\u63D2\u4EF6\u8BBE\u7F6E",
  "plugin-data": "\u63D2\u4EF6\u6570\u636E",
  "local-plugins": "\u672C\u5730\u6E90\u7801\u63D2\u4EF6"
};
var ISSUE_TARGET_ROOT_ZH = {
  dshHome: "DSH \u914D\u7F6E\u6839",
  profileRoot: "Profile \u76EE\u5F55",
  agentsHome: "\u5171\u4EAB\u914D\u7F6E\u6839"
};
function bytesText(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} \u5B57\u8282`;
}
function issueCodeLabel(code, lang) {
  return lang === "zh" ? ISSUE_CODE_ZH[code] ?? code : code;
}
function issueMessageText(code, message, lang) {
  if (lang !== "zh") return message;
  if (code === "FILE_TOO_LARGE") {
    const match = /File size (\d+) exceeds limit (\d+)/i.exec(message);
    if (match) {
      const actual = Number(match[1]);
      const limit = Number(match[2]);
      return `\u6587\u4EF6\u5927\u5C0F ${bytesText(actual)}\uFF08${actual.toLocaleString("en-US")} \u5B57\u8282\uFF09\uFF0C\u8D85\u8FC7\u5355\u6587\u4EF6\u4E0A\u9650 ${bytesText(limit)}\uFF0C\u5DF2\u8DF3\u8FC7`;
    }
  }
  if (code === "DENIED_PATH") {
    const match = /^(segment|file) "(.+)" is on the denylist$/i.exec(message);
    if (match) {
      const kind = match[1]?.toLowerCase() === "file" ? "\u6587\u4EF6" : "\u76EE\u5F55";
      return `${kind}\u201C${match[2]}\u201D\u5728\u6392\u9664\u540D\u5355\u4E2D\uFF0C\u5DF2\u8DF3\u8FC7`;
    }
  }
  const fixed = {
    POSSIBLE_SECRET: "\u7ED3\u6784\u5316\u914D\u7F6E\u7591\u4F3C\u5305\u542B\u660E\u6587\u51ED\u636E\uFF0C\u5DF2\u8DF3\u8FC7",
    SYMLINK_SKIPPED: "\u7B26\u53F7\u94FE\u63A5\u4E0D\u8DDF\u968F\uFF0C\u5DF2\u8DF3\u8FC7",
    SYMLINK_ESCAPE: "\u8DEF\u5F84\u89E3\u6790\u8D85\u51FA\u6839\u76EE\u5F55\uFF0C\u5DF2\u8DF3\u8FC7",
    ROOT_UNMAPPED: "\u6839\u76EE\u5F55\u6CA1\u6709\u6620\u5C04\u5230\u672C\u673A\u8DEF\u5F84",
    ROOT_UNCONFIRMED: "\u6839\u76EE\u5F55\u5C1A\u672A\u786E\u8BA4",
    SOURCE_MISSING: "\u914D\u7F6E\u6765\u6E90\u4E0D\u5B58\u5728",
    LINKED_PLUGIN_MISSING: "\u672C\u5730 link: \u63D2\u4EF6\u6E90\u76EE\u5F55\u4E0D\u5B58\u5728",
    LINKED_PLUGIN_INVALID: "\u672C\u5730 link: \u63D2\u4EF6\u6E90\u4E0D\u662F\u666E\u901A\u76EE\u5F55",
    PACKAGE_JSON_INVALID: "Profile \u7684 package.json \u65E0\u6CD5\u89E3\u6790",
    PLUGIN_DATA_SCAN_FAILED: "\u65E0\u6CD5\u679A\u4E3E DSH \u914D\u7F6E\u6839\u7684\u63D2\u4EF6\u6570\u636E\u76EE\u5F55",
    NOT_A_FILE: "\u6765\u6E90\u4E0D\u662F\u666E\u901A\u6587\u4EF6",
    NOT_A_DIRECTORY: "\u6765\u6E90\u4E0D\u662F\u76EE\u5F55",
    DUPLICATE_SOURCE: "\u53E6\u4E00\u4E2A\u6765\u6E90\u5DF2\u7ECF\u751F\u6210\u4E86\u540C\u4E00\u76EE\u6807\u8DEF\u5F84",
    ORPHANED_MANAGED_FILE: "\u672C\u673A\u53D7\u7BA1\u6587\u4EF6\u4E0D\u5728\u5F53\u524D\u5FEB\u7167\u4E2D\uFF08\u5F53\u524D\u4E0D\u6267\u884C\u5220\u9664\uFF09",
    UNSUPPORTED_MODE: "\u5F53\u524D\u53EA\u652F\u6301\u4EC5\u914D\u7F6E\u4E0E\u914D\u7F6E\u52A0\u63D2\u4EF6\u4E24\u79CD\u540C\u6B65\u6A21\u5F0F"
  };
  return fixed[code] ?? message;
}
function issueTargetText(target, lang) {
  if (lang !== "zh") return target;
  const parts = target.split("|");
  if (parts.length < 3) return target;
  const [group, root, ...rest] = parts;
  const groupText = ISSUE_TARGET_GROUP_ZH[group ?? ""] ?? group;
  const rootText = ISSUE_TARGET_ROOT_ZH[root ?? ""] ?? root;
  return `${groupText}\uFF08${rootText}\uFF09\uFF1A${rest.join("|")}`;
}

// packages/ui/src/client.ts
var h = React.createElement;
var { useCallback, useEffect, useState, useSyncExternalStore } = React;
var inject = ["slots"];
var PACKAGE_ID = "@yjwffgsfm/dsh-config-sync";
var PANEL_ID = "dsh-config-sync";
var GROUPS = [
  { id: "profile", zh: "\u63D2\u4EF6\u4E0E Profile \u914D\u7F6E\uFF08package.json / lockfile\uFF09", en: "Plugins and profile config (package.json / lockfile)" },
  { id: "local-plugins", zh: "\u672C\u5730\u6E90\u7801\u63D2\u4EF6", en: "Linked local plugins" },
  { id: "plugin-settings", zh: "\u63D2\u4EF6\u8BBE\u7F6E", en: "Plugin settings" },
  { id: "plugin-data", zh: "\u63D2\u4EF6\u6570\u636E", en: "Plugin data" },
  { id: "prompt", zh: "\u5168\u5C40\u63D0\u793A\u8BCD", en: "Global prompts" },
  { id: "skills", zh: "\u6280\u80FD", en: "Skills" },
  { id: "presets", zh: "Agent \u9884\u8BBE", en: "Agent presets" },
  { id: "memory", zh: "\u8BB0\u5FC6\uFF08soul-md\uFF09", en: "Memory (soul-md)" }
];
var CSS = `
.cs-page{position:relative;padding:24px;width:100%;max-width:1120px;margin:0 auto;align-self:stretch;min-width:0;color:var(--dsw-alias-label-primary);display:flex;flex-direction:column;gap:16px;box-sizing:border-box;height:100%;max-height:100%;min-height:0;overflow:hidden}
.cs-header{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--dsw-alias-border-l1);padding-bottom:16px}
.cs-title-wrap{flex:1;min-width:220px}.cs-title{font-size:21px;line-height:28px;font-weight:700;margin:0}.cs-sub{font-size:12px;line-height:19px;color:var(--dsw-alias-label-secondary);margin:4px 0 0}
.cs-head-right{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-left:auto;min-width:0;max-width:620px}
.cs-toast{display:inline-flex;align-items:center;height:22px;max-width:420px;padding:0 9px;border-radius:11px;border:1px solid var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);font-size:12px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}
.cs-toast.error{min-height:22px;max-width:min(560px,90vw);padding:3px 9px;border-color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary);white-space:normal;overflow-wrap:anywhere}
.cs-version{font-size:12px;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;height:22px;white-space:nowrap;flex-shrink:0}
.cs-tabs{display:flex;gap:4px;flex-wrap:wrap;align-items:center}
.cs-tab{padding:7px 12px;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:13px}
.cs-tab.active{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-weight:600}
.cs-body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:16px}
.cs-stack{display:flex;flex-direction:column;gap:16px}.cs-stack.fill{flex:1;min-height:0}
.cs-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:16px;display:flex;flex-direction:column;gap:12px}
.cs-card.fill{flex:1;min-height:0}
.cs-card-title{font-size:14px;line-height:20px;font-weight:600;margin:0}.cs-grow{flex:1}.cs-hint{font-size:12px;line-height:19px;color:var(--dsw-alias-label-secondary);margin:0}
.cs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.cs-metric{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2);padding:12px;min-width:0}
.cs-metric-label{font-size:11px;color:var(--dsw-alias-label-secondary);margin-bottom:4px}.cs-metric-value{font-size:14px;font-weight:600;overflow-wrap:anywhere}
.cs-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.cs-inline{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}
.cs-btn{padding:7px 12px;min-height:32px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);cursor:pointer;font-size:12px}
.cs-btn.primary{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);font-weight:600}
.cs-btn.danger{border-color:var(--dsw-alias-state-error-primary);background:transparent;color:var(--dsw-alias-state-error-primary)}
.cs-btn.warn{border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}
.cs-btn.small{padding:2px 8px;min-height:24px;font-size:11px}
.cs-btn:disabled{opacity:.55;cursor:default}
.cs-input{width:100%;box-sizing:border-box;padding:6px 8px;border-radius:6px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:12px}
.cs-label{font-size:12px;color:var(--dsw-alias-label-secondary);margin-bottom:4px}.cs-field{display:flex;flex-direction:column;gap:4px}
.cs-table{width:100%;border-collapse:collapse;font-size:12px}.cs-th{text-align:left;padding:6px 8px;color:var(--dsw-alias-label-secondary);font-weight:500;white-space:nowrap;position:sticky;top:0;background:var(--dsw-alias-bg-layer-1);border-bottom:1px solid var(--dsw-alias-border-l1)}
.cs-td{padding:6px 8px;border-bottom:1px solid var(--dsw-alias-border-l1);vertical-align:top;overflow-wrap:anywhere}.cs-mono{font-family:Consolas,ui-monospace,monospace;font-size:11px;overflow-wrap:anywhere}
.cs-th.cs-action-head{padding-left:16px}.cs-th.cs-nowrap,.cs-td.cs-nowrap{white-space:nowrap;overflow-wrap:normal}
.cs-notice,.cs-error,.cs-warn{padding:9px 12px;border-radius:8px;font-size:12px;line-height:18px;overflow-wrap:anywhere}.cs-notice{border:1px solid var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}
.cs-error{border:1px solid var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary)}.cs-warn{border:1px solid var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent);color:var(--dsw-alias-state-warn-primary)}
.cs-menu-wrap{position:relative;margin-left:auto}.cs-menu{position:absolute;top:calc(100% + 6px);right:0;z-index:70;min-width:168px;padding:6px;display:flex;flex-direction:column;gap:4px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);box-shadow:0 10px 28px var(--dsw-alias-border-l2)}
.cs-menu-item{width:100%;padding:7px 10px;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer;font-size:12px;text-align:left}.cs-menu-item.danger{color:var(--dsw-alias-state-error-primary)}
.cs-progress{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);font-size:12px}
.cs-progress-row{display:flex;align-items:center;gap:8px;line-height:18px}.cs-spinner{width:12px;height:12px;flex-shrink:0;box-sizing:border-box;border-radius:50%;border:2px solid var(--dsw-alias-brand-primary);border-top-color:transparent;animation:cs-spin .8s linear infinite}
.cs-badge{display:inline-block;padding:2px 7px;border-radius:6px;font-size:11px;white-space:nowrap;border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.cs-badge.b-create{color:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary)}.cs-badge.b-update{color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}.cs-badge.b-conflict{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary)}.cs-badge.b-blocked,.cs-badge.b-delete{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.cs-scroll{overflow:auto;min-height:0}.cs-scroll.fill{flex:1}.cs-scroll-y{max-height:360px;overflow-y:auto;padding-right:4px;display:flex;flex-direction:column;gap:4px}
.cs-scope-row{display:flex;flex-direction:column;gap:4px;padding:3px 0}.cs-scope-children{display:flex;flex-direction:column;gap:3px;margin-left:22px;font-size:11px;color:var(--dsw-alias-label-secondary)}.cs-scope-item{display:flex;align-items:center;gap:6px}
.cs-warn-wrap{position:relative;display:inline-flex}.cs-warnings-pop{position:absolute;top:calc(100% + 8px);left:0;z-index:60;width:min(720px,78vw);max-height:340px;overflow-y:auto;padding:12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);box-shadow:0 10px 28px var(--dsw-alias-border-l2)}
.cs-check-line{display:flex;gap:8px;align-items:center;font-size:12px;color:var(--dsw-alias-label-secondary)}
.cs-dialog-mask{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.35)}
.cs-dialog{width:min(480px,92vw);padding:20px;border-radius:12px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);box-shadow:0 12px 36px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:12px}
@keyframes cs-spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
`;
function selectedGroupIds(syncGroups, plugins, localPlugins, pluginData) {
  return GROUPS.map((group) => group.id).filter((id) => {
    if (id === "profile") return plugins.length > 0;
    if (id === "local-plugins") return localPlugins.length > 0;
    if (id === "plugin-data") return pluginData.length > 0;
    return syncGroups.includes(id);
  });
}
function detectLang(ctx) {
  try {
    const fromService = langFromLocaleId(localeIdOf(ctx?.locale?.getSnapshot?.()));
    if (fromService !== void 0) return fromService;
  } catch {
  }
  try {
    const fromHtml = langFromLocaleId(document.documentElement.lang);
    if (fromHtml !== void 0) return fromHtml;
    const languages = navigator.languages && navigator.languages.length > 0 ? navigator.languages : [navigator.language ?? ""];
    for (const tag of languages) {
      const fromNavigator = langFromLocaleId(tag);
      if (fromNavigator !== void 0) return fromNavigator;
    }
  } catch {
  }
  return "zh";
}
function useLang(ctx) {
  return useSyncExternalStore(
    useCallback((callback) => {
      try {
        const off = ctx?.locale?.subscribe?.(callback);
        return typeof off === "function" ? off : () => void 0;
      } catch {
        return () => void 0;
      }
    }, [ctx]),
    useCallback(() => detectLang(ctx), [ctx]),
    () => "zh"
  );
}
var RequestError = class extends Error {
  constructor(status, message, code, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.name = "RequestError";
  }
};
function errorText(error) {
  return error instanceof Error ? error.message : String(error);
}
async function request(path, init) {
  const headers = new Headers(init?.headers);
  if (typeof init?.body === "string" && !headers.has("content-type")) headers.set("content-type", "application/json");
  if (!headers.has("accept")) headers.set("accept", "application/json");
  let response;
  try {
    response = await fetch(path, { credentials: "same-origin", ...init, headers });
  } catch (failure) {
    throw new Error(`\u8BF7\u6C42\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u63D2\u4EF6\u670D\u52A1\u662F\u5426\u8FD0\u884C\u3002(${errorText(failure)})`);
  }
  const text = await response.text();
  let data;
  let parsed = true;
  try {
    data = text.length === 0 ? void 0 : JSON.parse(text);
  } catch {
    parsed = false;
  }
  if (!response.ok) {
    const detail = parsed && typeof data?.error === "string" ? data.error : text.trim().slice(0, 300);
    throw new RequestError(
      response.status,
      detail.length > 0 ? detail : `\u8BF7\u6C42\u5931\u8D25\uFF08${response.status}\uFF09`,
      parsed && typeof data?.code === "string" ? data.code : void 0,
      parsed && typeof data?.details === "object" && data.details !== null ? data.details : void 0
    );
  }
  if (!parsed) throw new Error(`HTTP ${response.status}: response is not JSON`);
  if (data === void 0) throw new Error(`HTTP ${response.status}: empty response`);
  return data;
}
function formatTime(value, lang) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(lang === "zh" ? "zh-CN" : "en-US", { hour12: false });
}
function Metric(props) {
  return h(
    "div",
    { className: "cs-metric" },
    h("div", { className: "cs-metric-label" }, props.label),
    h("div", { className: "cs-metric-value" }, props.value ?? "\u2014")
  );
}
function IssueList(props) {
  if (props.issues.length === 0) return null;
  const issues = props.issues.slice(0, 20);
  const lang = props.lang ?? "en";
  return h(
    "div",
    { className: props.tone === "error" ? "cs-error" : "cs-warn", role: props.tone === "error" ? "alert" : "status" },
    ...issues.map((issue, index) => h(
      "div",
      { key: `${issue.code}-${index}` },
      h("strong", null, `${issueCodeLabel(issue.code, lang)}\uFF1A`),
      issueMessageText(issue.code, issue.message, lang),
      h("span", { className: "cs-mono" }, `\uFF08${issueTargetText(issue.target, lang)}\uFF09`)
    )),
    props.issues.length > issues.length ? h("div", { className: "cs-hint" }, `\u2026 +${props.issues.length - issues.length}`) : null
  );
}
function CheckList(props) {
  return h(
    "div",
    { role: "status", style: { display: "flex", flexDirection: "column", gap: "4px" } },
    ...props.checks.map((check, index) => h("div", {
      key: `${check.code}-${index}`,
      style: { fontSize: "12px", color: check.ok ? "var(--dsw-alias-state-success-primary)" : "var(--dsw-alias-state-error-primary)" }
    }, `${check.ok ? "\u2713" : "\u2715"} ${check.code}${check.target ? ` \xB7 ${check.target}` : ""} \u2014 ${check.message}`))
  );
}
function SidebarIcon() {
  return h(
    "svg",
    { width: 18, height: 18, viewBox: "0 0 64 64", fill: "none", "aria-hidden": true },
    h("path", { d: "M12 28a20 20 0 0 1 34-9", stroke: "currentColor", strokeWidth: 5, strokeLinecap: "round" }),
    h("path", { d: "M46 12v10H36", stroke: "currentColor", strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round" }),
    h("path", { d: "M52 36a20 20 0 0 1-34 9", stroke: "currentColor", strokeWidth: 5, strokeLinecap: "round" }),
    h("path", { d: "M18 52v-10h10", stroke: "currentColor", strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round" }),
    h("circle", { cx: 32, cy: 32, r: 4, fill: "currentColor" })
  );
}
function Dialog(props) {
  return h(
    "div",
    { className: "cs-dialog-mask" },
    h(
      "div",
      { role: "dialog", "aria-modal": true, "aria-label": props.title, className: "cs-dialog" },
      h("h2", { className: "cs-card-title" }, props.title),
      props.children,
      h("div", { className: "cs-row", style: { justifyContent: "flex-end" } }, props.actions)
    )
  );
}
function ConfigSyncPage(props) {
  const { ctx } = props;
  const lang = useLang(ctx);
  const t = useCallback((zh, en) => lang === "zh" ? zh : en, [lang]);
  const [status, setStatus] = useState(null);
  const [settings, setSettings] = useState({
    repoPath: "",
    profileName: "",
    dshHome: "",
    stateDir: "",
    autoOverwrite: false,
    remoteUrl: "",
    branch: "main",
    sshKeyPath: ""
  });
  const [planEnvelope, setPlanEnvelope] = useState(null);
  const [gitStatus, setGitStatus] = useState(null);
  const [tab, setTab] = useState("snapshot");
  const [syncGroups, setSyncGroups] = useState(GROUPS.map((group) => group.id));
  const [selectedEntryIds, setSelectedEntryIds] = useState([]);
  const [warningsOpen, setWarningsOpen] = useState(false);
  const [expandedScope, setExpandedScope] = useState([]);
  const [selectedPlugins, setSelectedPlugins] = useState(null);
  const [selectedLocalPlugins, setSelectedLocalPlugins] = useState(null);
  const [selectedPluginData, setSelectedPluginData] = useState(null);
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [gitConflict, setGitConflict] = useState(null);
  const [pullBlocked, setPullBlocked] = useState(null);
  const [moreActionsOpen, setMoreActionsOpen] = useState(false);
  const [gitProgress, setGitProgress] = useState(null);
  const [applyResult, setApplyResult] = useState(null);
  const [forceConfirm, setForceConfirm] = useState(false);
  const repoConfigured = String(status?.repoPath ?? "").trim().length > 0;
  const load = useCallback(async () => {
    const [statusResult, settingsResult, gitResult] = await Promise.allSettled([
      request("/dsh-config-sync/status"),
      request("/dsh-config-sync/settings"),
      request("/dsh-config-sync/git/status")
    ]);
    if (statusResult.status === "rejected") throw statusResult.reason;
    const next = statusResult.value;
    setStatus(next);
    setSelectedPlugins(null);
    setSelectedLocalPlugins(null);
    setSelectedPluginData(null);
    setPlanEnvelope((previous) => {
      if (previous === null) return null;
      if (next.snapshot?.snapshotId !== previous.plan.manifestSnapshotId) return null;
      if (next.localState.appliedSnapshotId === previous.plan.manifestSnapshotId) return null;
      return previous;
    });
    if (settingsResult.status === "rejected") throw settingsResult.reason;
    setSettings(settingsResult.value.settings);
    setGitStatus(gitResult.status === "fulfilled" ? gitResult.value : null);
  }, []);
  useEffect(() => {
    void load().catch((failure) => setError(errorText(failure)));
  }, [load]);
  useEffect(() => {
    if (notice === "") return;
    const timer = setTimeout(() => setNotice(""), 4e3);
    return () => clearTimeout(timer);
  }, [notice]);
  const run = useCallback(async (name, task) => {
    setBusy(name);
    setError("");
    setNotice("");
    try {
      await task();
    } catch (failure) {
      setNotice("");
      setError(errorText(failure));
    } finally {
      setBusy(null);
    }
  }, []);
  const refresh = useCallback(() => {
    void run("refresh", async () => {
      await load();
      setNotice(t("\u72B6\u6001\u5DF2\u5237\u65B0", "Status refreshed"));
    });
  }, [load, run, t]);
  const capture = useCallback(() => {
    if (!repoConfigured) {
      setTab("settings");
      setNotice(t("\u8BF7\u5148\u5728\u8BBE\u7F6E\u4E2D\u586B\u5199\u5E76\u4FDD\u5B58\u5FEB\u7167\u4ED3\u5E93\u76EE\u5F55", "Set and save a snapshot repository directory in Settings first"));
      return;
    }
    void run("capture", async () => {
      const plugins2 = selectedPlugins ?? status?.scope?.plugins ?? [];
      const localPlugins2 = selectedLocalPlugins ?? status?.scope?.localPlugins ?? [];
      const pluginData2 = selectedPluginData ?? status?.scope?.pluginData ?? [];
      const groups = selectedGroupIds(syncGroups, plugins2, localPlugins2, pluginData2);
      if (groups.length === 0) {
        setError(t("\u8BF7\u81F3\u5C11\u52FE\u9009\u4E00\u4E2A\u540C\u6B65\u8303\u56F4\u9879\u76EE", "Select at least one sync scope item"));
        return;
      }
      const result = await request("/dsh-config-sync/capture", {
        method: "POST",
        body: JSON.stringify({ groups, plugins: plugins2, localPlugins: localPlugins2, pluginData: pluginData2 })
      });
      setPlanEnvelope(null);
      setSelectedEntryIds([]);
      setWarningsOpen(false);
      const warnings = Array.isArray(result.warnings) ? result.warnings.length : 0;
      setNotice(`${t("\u5DF2\u6293\u53D6\u5FEB\u7167", "Captured snapshot")} ${result.snapshotId} \xB7 ${result.files} ${t("\u4E2A\u6587\u4EF6", "files")}` + (warnings > 0 ? ` \xB7 ${warnings} ${t("\u9879\u8B66\u544A", "warnings")}` : ""));
      await load();
    });
  }, [load, repoConfigured, run, selectedLocalPlugins, selectedPluginData, selectedPlugins, status, syncGroups, t]);
  const makePlan = useCallback(() => {
    if (!repoConfigured) {
      setTab("settings");
      setNotice(t("\u8BF7\u5148\u5728\u8BBE\u7F6E\u4E2D\u586B\u5199\u5E76\u4FDD\u5B58\u5FEB\u7167\u4ED3\u5E93\u76EE\u5F55", "Set and save a snapshot repository directory in Settings first"));
      return;
    }
    void run("plan", async () => {
      const result = await request("/dsh-config-sync/plan", { method: "POST", body: "{}" });
      setPlanEnvelope(result);
      setSelectedEntryIds(result.plan.entries.map((entry) => entry.id));
      setApplyResult(null);
      setTab("restore");
      setNotice(result.plan.blockers.length === 0 ? t("\u8BA1\u5212\u5DF2\u751F\u6210\uFF0C\u8BF7\u68C0\u67E5\u540E\u6267\u884C", "Plan generated; review it before applying") : t("\u8BA1\u5212\u5B58\u5728\u963B\u585E\u9879\uFF0C\u5148\u5904\u7406\u540E\u518D\u6267\u884C", "Plan has blockers and cannot be applied yet"));
    });
  }, [repoConfigured, run, t]);
  const applyPlan = useCallback(() => {
    if (planEnvelope === null) return;
    if (selectedEntryIds.length === 0) {
      setError(t("\u8BF7\u81F3\u5C11\u52FE\u9009\u4E00\u4E2A\u8981\u6062\u590D\u7684\u9879\u76EE", "Select at least one item to restore"));
      return;
    }
    const planId = planEnvelope.plan.planId;
    void run("apply", async () => {
      const result = await request("/dsh-config-sync/apply", {
        method: "POST",
        body: JSON.stringify({ planId, selectedIds: selectedEntryIds })
      });
      setApplyResult(result);
      if (result.ok) {
        if (result.install !== void 0 && !result.install.ok) {
          setError(`${t("\u914D\u7F6E\u5DF2\u5199\u5165\uFF0C\u4F46\u63D2\u4EF6\u4F9D\u8D56\u5B89\u88C5\u5931\u8D25\uFF1A", "Config files applied, but plugin install failed: ")}${result.install.error ?? ""}`);
        } else {
          const installNote = result.install?.ok ? ` \xB7 ${t("\u63D2\u4EF6\u4F9D\u8D56\u5DF2\u5B89\u88C5", "plugin dependencies installed")}` : "";
          setNotice(`${t("\u5E94\u7528\u5B8C\u6210\u5E76\u5DF2\u901A\u8FC7\u81EA\u68C0", "Applied and verified")} \xB7 ${result.applied.length} ${t("\u4E2A\u6587\u4EF6", "files")}${installNote}`);
        }
        setPlanEnvelope(null);
        setSelectedEntryIds([]);
        setTab("snapshot");
      } else {
        setError(result.error ?? t("\u5E94\u7528\u5931\u8D25", "Apply failed"));
      }
      await load();
    });
  }, [load, planEnvelope, run, selectedEntryIds, t]);
  const saveSettings = useCallback(() => {
    void run("settings", async () => {
      await request("/dsh-config-sync/settings", { method: "POST", body: JSON.stringify(settings) });
      setPlanEnvelope(null);
      setSelectedEntryIds([]);
      setApplyResult(null);
      setNotice(t("\u8BBE\u7F6E\u5DF2\u4FDD\u5B58\uFF1B\u63D2\u4EF6\u53EF\u80FD\u4F1A\u91CD\u65B0\u52A0\u8F7D", "Settings saved; the plugin may reload"));
      await load();
    });
  }, [load, run, settings, t]);
  const saveGitSettings = useCallback(() => {
    void run("git-settings", async () => {
      await request("/dsh-config-sync/settings", {
        method: "POST",
        body: JSON.stringify({ remoteUrl: settings.remoteUrl, branch: settings.branch, sshKeyPath: settings.sshKeyPath })
      });
      setNotice(t("GitHub \u914D\u7F6E\u5DF2\u4FDD\u5B58", "GitHub settings saved"));
      await load();
    });
  }, [load, run, settings, t]);
  const gitAction = useCallback((action) => {
    void (async () => {
      setBusy(`git-${action}`);
      setError("");
      setNotice("");
      setGitConflict(null);
      setPullBlocked(null);
      setMoreActionsOpen(false);
      const progressStep = (activeZh, activeEn, doneZh, doneEn) => ({
        label: t(activeZh, activeEn),
        doneLabel: t(doneZh, doneEn),
        status: "active"
      });
      const initial = action === "pull-push" ? progressStep("\u6B63\u5728\u62C9\u53D6\u8FDC\u7AEF\u5E76\u5408\u5E76\u5386\u53F2\u2026", "Fetching remote and merging history\u2026", "\u5DF2\u62C9\u53D6\u8FDC\u7AEF\u5E76\u5408\u5E76\u5386\u53F2", "Fetched remote and merged history") : action === "push" ? progressStep("\u6B63\u5728\u63D0\u4EA4\u672C\u5730\u5FEB\u7167\u5E76\u63A8\u9001\u5230 GitHub\u2026", "Committing the local snapshot and pushing to GitHub\u2026", "\u5DF2\u63D0\u4EA4\u672C\u5730\u5FEB\u7167\u5E76\u63A8\u9001\u5230 GitHub", "Committed the local snapshot and pushed to GitHub") : action === "pull" ? progressStep("\u6B63\u5728\u4ECE GitHub \u62C9\u53D6\u2026", "Pulling from GitHub\u2026", "\u5DF2\u4ECE GitHub \u62C9\u53D6", "Pulled from GitHub") : action === "replace-local" ? progressStep("\u6B63\u5728\u7528\u8FDC\u7AEF\u5FEB\u7167\u66FF\u6362\u672C\u5730\u2026", "Replacing the local snapshot with the remote snapshot\u2026", "\u5DF2\u7528\u8FDC\u7AEF\u5FEB\u7167\u66FF\u6362\u672C\u5730", "Replaced the local snapshot with the remote snapshot") : progressStep("\u6B63\u5728\u63D0\u4EA4\u672C\u5730\u5FEB\u7167\u5E76\u5F3A\u5236\u63A8\u9001\u5230 GitHub\u2026", "Committing the local snapshot and force pushing to GitHub\u2026", "\u5DF2\u63D0\u4EA4\u672C\u5730\u5FEB\u7167\u5E76\u5F3A\u5236\u63A8\u9001\u5230 GitHub", "Committed the local snapshot and force pushed to GitHub");
      setGitProgress({ steps: [initial] });
      try {
        let result;
        if (action === "pull-push") {
          await request("/dsh-config-sync/git/pull-merge", { method: "POST", body: "{}" });
          setGitProgress({ steps: [
            { ...initial, status: "done" },
            progressStep("\u6B63\u5728\u63A8\u9001\u5230 GitHub\u2026", "Pushing to GitHub\u2026", "\u5DF2\u63A8\u9001\u5230 GitHub", "Pushed to GitHub")
          ] });
          await request("/dsh-config-sync/git/push", { method: "POST", body: "{}" });
        } else {
          result = await request(`/dsh-config-sync/git/${action}`, { method: "POST", body: "{}" });
        }
        if (action === "push") setNotice(t("\u5DF2\u63A8\u9001\u5230 GitHub", "Pushed to GitHub"));
        else if (action === "pull") {
          setNotice(result?.changed === false ? t("\u8FDC\u7AEF\u6CA1\u6709\u65B0\u5FEB\u7167\uFF0C\u672C\u5730\u5FEB\u7167\u5DF2\u662F\u6700\u65B0", "The remote has no new snapshot; the local snapshot is current") : t("\u5DF2\u4ECE GitHub \u62C9\u53D6\uFF0C\u53EF\u5230\u300C\u6062\u590D\u300D\u9875\u751F\u6210\u8BA1\u5212", "Pulled from GitHub; build a plan on the Restore tab"));
        } else if (action === "pull-push") setNotice(t("\u5DF2\u5148\u62C9\u53D6\u518D\u63A8\u9001", "Pulled and pushed"));
        else if (action === "replace-local") {
          setNotice(result?.backupRef ? t(`\u5DF2\u7528\u8FDC\u7AEF\u5FEB\u7167\u66FF\u6362\u672C\u5730\uFF0C\u65E7\u63D0\u4EA4\u5907\u4EFD\u4E3A ${result.backupRef}`, `Replaced local with the remote snapshot; previous commit backed up as ${result.backupRef}`) : t("\u672C\u5730\u5FEB\u7167\u5DF2\u4E0E\u8FDC\u7AEF\u4E00\u81F4\uFF0C\u65E0\u9700\u66FF\u6362", "The local snapshot already matches the remote; no replacement was needed"));
        } else setNotice(t("\u5DF2\u5F3A\u5236\u63A8\u9001\u5230 GitHub", "Force pushed to GitHub"));
        setGitProgress((previous) => previous === null ? previous : {
          ...previous,
          steps: previous.steps.map((step) => ({ ...step, status: "done" }))
        });
        await load();
      } catch (failure) {
        if (action === "push" && failure instanceof RequestError && failure.code === "GIT_CONFLICT") {
          setGitConflict(failure.message);
          setGitProgress(null);
          return;
        }
        if (action === "pull" && failure instanceof RequestError && failure.code === "GIT_PULL_BLOCKED") {
          setPullBlocked(failure.details ?? { relation: "diverged" });
          setGitProgress(null);
          return;
        }
        const message = errorText(failure);
        setError(message);
        setGitProgress((previous) => previous === null ? previous : {
          ...previous,
          steps: previous.steps.map((step) => step.status === "active" ? { ...step, status: "error" } : step),
          error: message
        });
      } finally {
        setBusy(null);
      }
    })();
  }, [load, t]);
  if (status === null && error === "") {
    return h(
      "div",
      { className: "cs-page", role: "status", "aria-live": "polite" },
      h("div", { className: "cs-hint" }, t("\u6B63\u5728\u8BFB\u53D6\u914D\u7F6E\u540C\u6B65\u72B6\u6001\u2026", "Loading config sync status\u2026"))
    );
  }
  const plugins = selectedPlugins ?? status?.scope?.plugins ?? [];
  const localPlugins = selectedLocalPlugins ?? status?.scope?.localPlugins ?? [];
  const pluginData = selectedPluginData ?? status?.scope?.pluginData ?? [];
  const localSet = new Set(status?.scope?.localPlugins ?? []);
  const related = status?.scope?.relatedDataByPlugin ?? {};
  const scopeDetails = {
    profile: status?.scope?.plugins ?? [],
    "local-plugins": status?.scope?.localPlugins ?? [],
    "plugin-data": status?.scope?.pluginData ?? []
  };
  const snapshotWarnings = status?.snapshot?.warnings ?? [];
  const captureGroups = selectedGroupIds(syncGroups, plugins, localPlugins, pluginData);
  const addRelated = (target, name, checked) => {
    for (const dir of related[name] ?? []) {
      if (checked) target.add(dir);
      else target.delete(dir);
    }
  };
  const togglePlugin = (name, checked) => {
    const nextPlugins = new Set(plugins);
    const nextLocal = new Set(localPlugins);
    const nextData = new Set(pluginData);
    if (checked) {
      nextPlugins.add(name);
      if (localSet.has(name)) nextLocal.add(name);
    } else {
      nextPlugins.delete(name);
      nextLocal.delete(name);
    }
    addRelated(nextData, name, checked);
    setSelectedPlugins([...nextPlugins]);
    setSelectedLocalPlugins([...nextLocal]);
    setSelectedPluginData([...nextData]);
  };
  const toggleLocalPlugin = (name, checked) => {
    const nextPlugins = new Set(plugins);
    const nextLocal = new Set(localPlugins);
    const nextData = new Set(pluginData);
    if (checked) {
      nextPlugins.add(name);
      nextLocal.add(name);
    } else {
      nextPlugins.delete(name);
      nextLocal.delete(name);
    }
    addRelated(nextData, name, checked);
    setSelectedPlugins([...nextPlugins]);
    setSelectedLocalPlugins([...nextLocal]);
    setSelectedPluginData([...nextData]);
  };
  const togglePluginData = (name, checked) => {
    const next = new Set(pluginData);
    if (checked) next.add(name);
    else next.delete(name);
    setSelectedPluginData([...next]);
  };
  const toggleScopeGroup = (groupId, checked) => {
    if (groupId === "profile") {
      const allPlugins = status?.scope?.plugins ?? [];
      const allLocal = status?.scope?.localPlugins ?? [];
      const nextData = new Set(pluginData);
      for (const name of allPlugins) addRelated(nextData, name, checked);
      setSelectedPlugins(checked ? [...allPlugins] : []);
      setSelectedLocalPlugins(checked ? [...allLocal] : []);
      setSelectedPluginData([...nextData]);
    } else if (groupId === "local-plugins") {
      const allLocal = status?.scope?.localPlugins ?? [];
      const nextPlugins = new Set(plugins);
      const nextData = new Set(pluginData);
      for (const name of allLocal) {
        if (checked) nextPlugins.add(name);
        else nextPlugins.delete(name);
        addRelated(nextData, name, checked);
      }
      setSelectedPlugins([...nextPlugins]);
      setSelectedLocalPlugins(checked ? [...allLocal] : []);
      setSelectedPluginData([...nextData]);
    } else if (groupId === "plugin-data") {
      setSelectedPluginData(checked ? [...status?.scope?.pluginData ?? []] : []);
    } else {
      setSyncGroups((previous) => {
        const next = new Set(previous);
        if (checked) next.add(groupId);
        else next.delete(groupId);
        return [...next];
      });
    }
  };
  const plan = planEnvelope?.plan;
  const selectedEntrySet = new Set(selectedEntryIds);
  const selectedEntries = plan === void 0 ? [] : plan.entries.filter((entry) => selectedEntrySet.has(entry.id));
  const selectedTargets = new Set(selectedEntries.map((entry) => `${entry.rootId}|${entry.relativePath}`));
  const relevant = (item) => item.target === "manifest" || selectedTargets.has(item.target);
  const selectionBlockers = plan === void 0 ? [] : plan.blockers.filter(relevant);
  const selectionWarnings = plan === void 0 ? [] : plan.warnings.filter(relevant);
  const planBlocked = plan === void 0 || selectedEntries.length === 0 || selectionBlockers.length > 0 || selectedEntries.some((entry) => entry.action === "conflict" || entry.action === "blocked" || entry.action === "delete");
  const toast = notice ? h("div", { className: "cs-toast", role: "status", "aria-live": "polite", title: notice }, notice) : error ? h("div", { className: "cs-toast error", role: "alert", title: error }, error) : null;
  const header = h(
    "div",
    { className: "cs-header" },
    h(
      "div",
      { className: "cs-title-wrap" },
      h("h1", { className: "cs-title" }, t("\u914D\u7F6E\u540C\u6B65", "Config sync")),
      h("p", { className: "cs-sub" }, t(
        "\u628A\u914D\u7F6E\u548C\u63D2\u4EF6\u4E00\u8D77\u8FC1\u79FB\uFF1A\u5148\u6293\u53D6\u3001\u9884\u89C8\u8BA1\u5212\uFF0C\u518D\u4E8B\u52A1\u5316\u843D\u5730\u5E76\u5728\u76EE\u6807\u673A\u5B89\u88C5\u63D2\u4EF6\u4F9D\u8D56\u3002\u4F1A\u8BDD\u4E0E\u5DE5\u4F5C\u533A\u6587\u4EF6\u9ED8\u8BA4\u4E0D\u5305\u542B\u3002",
        "Migrate configuration and plugins together: capture, review a plan, apply transactionally, then install plugin dependencies on the target. Sessions and workspace files are excluded by default."
      ))
    ),
    h(
      "div",
      { className: "cs-head-right" },
      toast,
      h("span", { className: "cs-version" }, `${t("\u7248\u672C", "Version")} ${status?.engineVersion ?? "\u2014"}`)
    )
  );
  const tabBar = h(
    "div",
    { className: "cs-tabs", role: "group", "aria-label": t("\u914D\u7F6E\u540C\u6B65\u89C6\u56FE", "Config sync views") },
    ...[["snapshot", t("\u5FEB\u7167", "Snapshot")], ["sync", t("\u540C\u6B65", "Sync")], ["restore", t("\u6062\u590D", "Restore")], ["settings", t("\u8BBE\u7F6E", "Settings")]].map(([key, label]) => h("button", {
      key,
      type: "button",
      className: `cs-tab${tab === key ? " active" : ""}`,
      "aria-pressed": tab === key,
      onClick: () => {
        setTab(key);
        setMoreActionsOpen(false);
      }
    }, label))
  );
  const summary = h(
    "div",
    { className: "cs-stack" },
    h(
      "div",
      { className: "cs-card" },
      h("h2", { className: "cs-card-title" }, t("\u5F53\u524D\u72B6\u6001", "Current state")),
      h(
        "div",
        { className: "cs-grid" },
        h(Metric, { label: t("\u4ED3\u5E93", "Repository"), value: status?.repoPath || t("\u672A\u914D\u7F6E", "not configured") }),
        h(Metric, { label: "Profile", value: status?.profileName ?? "\u2014" }),
        h(Metric, { label: t("\u5FEB\u7167", "Snapshot"), value: status?.snapshot ? formatTime(status.snapshot.createdAt, lang) : t("\u65E0", "none") }),
        h(Metric, { label: t("\u672C\u673A\u5DF2\u5E94\u7528", "Applied locally"), value: status?.localState.appliedSnapshotId ?? t("\u65E0", "none") }),
        h(Metric, { label: t("\u540C\u6B65\u9501", "Sync lock"), value: status?.lockHeld ? t("\u6301\u6709\u4E2D", "held") : t("\u7A7A\u95F2", "idle") })
      ),
      status?.repoProblem ? h("div", { className: "cs-warn" }, status.repoProblem) : null,
      !repoConfigured ? h(
        "div",
        { className: "cs-warn", role: "status" },
        h("div", null, t(
          "\u8FD8\u6CA1\u6709\u914D\u7F6E\u5FEB\u7167\u4ED3\u5E93\u76EE\u5F55\u3002\u8BF7\u5148\u5230\u300C\u8BBE\u7F6E\u300D\u586B\u5199 repoPath \u5E76\u4FDD\u5B58\uFF0C\u518D\u56DE\u6765\u751F\u6210\u914D\u7F6E\u5FEB\u7167\u6216\u6062\u590D\u8BA1\u5212\u3002",
          "No snapshot repository is configured. Open Settings, set repoPath and save it before capturing or building a recovery plan."
        )),
        h(
          "div",
          { className: "cs-row", style: { marginTop: "8px" } },
          h("button", { type: "button", className: "cs-btn", disabled: busy !== null, onClick: () => setTab("settings") }, t("\u53BB\u8BBE\u7F6E", "Open settings"))
        )
      ) : null,
      h(
        "div",
        { className: "cs-inline" },
        h("button", {
          type: "button",
          className: "cs-btn primary",
          disabled: busy !== null || !repoConfigured || captureGroups.length === 0,
          onClick: capture
        }, busy === "capture" ? t("\u751F\u6210\u4E2D\u2026", "Capturing\u2026") : t("\u751F\u6210\u914D\u7F6E\u5FEB\u7167", "Generate config snapshot")),
        snapshotWarnings.length > 0 ? h(
          "span",
          { className: "cs-warn-wrap" },
          h("button", {
            type: "button",
            className: "cs-btn warn",
            "aria-expanded": warningsOpen,
            onClick: () => setWarningsOpen((value) => !value)
          }, t(`\u26A0 \u6293\u53D6\u8B66\u544A ${snapshotWarnings.length} \u9879`, `\u26A0 Capture warnings (${snapshotWarnings.length})`)),
          warningsOpen ? h(
            "div",
            { role: "dialog", "aria-label": t("\u6293\u53D6\u8B66\u544A", "Capture warnings"), className: "cs-warnings-pop" },
            h(IssueList, { issues: snapshotWarnings, tone: "warn", lang })
          ) : null
        ) : null
      )
    ),
    h(
      "div",
      { className: "cs-card" },
      h("h2", { className: "cs-card-title" }, t("\u540C\u6B65\u8303\u56F4", "Sync scope")),
      h(
        "div",
        { className: "cs-scroll-y" },
        ...GROUPS.map((group) => {
          const details = scopeDetails[group.id] ?? [];
          const expanded = expandedScope.includes(group.id);
          const selectedItems = group.id === "profile" ? plugins : group.id === "local-plugins" ? localPlugins : group.id === "plugin-data" ? pluginData : [];
          const toggleItem = group.id === "profile" ? togglePlugin : group.id === "local-plugins" ? toggleLocalPlugin : group.id === "plugin-data" ? togglePluginData : void 0;
          const selectedCount = details.filter((name) => selectedItems.includes(name)).length;
          const allSelected = details.length > 0 && selectedCount === details.length;
          const indeterminate = details.length > 0 && selectedCount > 0 && selectedCount < details.length;
          return h(
            "div",
            { key: group.id, className: "cs-scope-row" },
            h(
              "div",
              { className: "cs-check-line" },
              h("input", {
                type: "checkbox",
                checked: details.length > 0 ? allSelected : syncGroups.includes(group.id),
                ref: details.length > 0 ? (element) => {
                  if (element) element.indeterminate = indeterminate;
                } : void 0,
                disabled: busy !== null,
                onChange: (event) => toggleScopeGroup(group.id, event.target.checked)
              }),
              h("span", null, lang === "zh" ? group.zh : group.en),
              details.length > 0 ? h("button", {
                type: "button",
                className: "cs-btn small",
                "aria-expanded": expanded,
                onClick: () => setExpandedScope((previous) => previous.includes(group.id) ? previous.filter((id) => id !== group.id) : [...previous, group.id])
              }, `${expanded ? "\u25BE" : "\u25B8"} ${details.length}`) : null
            ),
            expanded && details.length > 0 ? h(
              "div",
              { className: "cs-scope-children" },
              ...details.map((name) => h(
                "label",
                { key: name, className: "cs-scope-item" },
                h("input", {
                  type: "checkbox",
                  checked: selectedItems.includes(name),
                  disabled: busy !== null || toggleItem === void 0,
                  onChange: (event) => {
                    if (toggleItem !== void 0) toggleItem(name, event.target.checked);
                  }
                }),
                h("span", { className: "cs-mono" }, name)
              ))
            ) : null
          );
        })
      ),
      h("p", { className: "cs-hint" }, t(
        "\u4F1A\u8BDD\u3001\u9644\u4EF6\u548C\u5DE5\u4F5C\u533A\u6587\u4EF6\u59CB\u7EC8\u4E0D\u5305\u542B\u3002\u5199\u5165 Profile \u540E\u9700\u8981\u91CD\u65B0\u52A0\u8F7D\u6216\u91CD\u542F DSH\uFF1B\u9762\u677F\u663E\u793A\u201C\u6210\u529F\u201D\u4EE5 apply \u7684\u81EA\u68C0\u901A\u8FC7\u4E3A\u51C6\u3002",
        "Sessions, attachments and workspace files are always excluded. After writing profile config, reload or restart DSH; \u201CSuccess\u201D requires the apply self-check to pass."
      ))
    ),
    applyResult ? h(
      "div",
      { className: "cs-card" },
      h("h2", { className: "cs-card-title" }, t("\u4E0A\u6B21\u5E94\u7528\u7ED3\u679C", "Last apply result")),
      h(
        "div",
        { className: "cs-grid" },
        h(Metric, { label: t("\u7ED3\u679C", "Result"), value: applyResult.ok ? t("\u6210\u529F", "success") : t("\u5931\u8D25", "failed") }),
        h(Metric, { label: "Journal", value: applyResult.journalId || "\u2014" }),
        h(Metric, { label: t("\u5199\u5165\u6587\u4EF6", "Files applied"), value: applyResult.applied.length }),
        h(Metric, { label: t("\u5DF2\u56DE\u6EDA", "Rolled back"), value: applyResult.rolledBack ? t("\u662F", "yes") : t("\u5426", "no") }),
        h(Metric, { label: t("\u63D2\u4EF6\u5B89\u88C5", "Plugin install"), value: applyResult.install === void 0 ? t("\u672A\u6267\u884C", "not run") : applyResult.install.ok ? t("\u6210\u529F", "success") : t("\u5931\u8D25", "failed") })
      ),
      applyResult.error ? h("div", { className: "cs-error", role: "alert" }, applyResult.error) : null,
      applyResult.install?.ok === false ? h("div", { className: "cs-error", role: "alert" }, applyResult.install.error ?? "") : null,
      applyResult.install?.ok === false && applyResult.install.output ? h("pre", { className: "cs-mono" }, applyResult.install.output) : null,
      applyResult.verify ? h(CheckList, { checks: applyResult.verify.checks }) : null
    ) : null
  );
  const planView = h(
    "div",
    { className: "cs-stack fill" },
    h(
      "div",
      { className: "cs-card" },
      h(
        "div",
        { className: "cs-row" },
        h("h2", { className: "cs-card-title cs-grow" }, t("\u8BA1\u5212\u9884\u89C8", "Plan preview")),
        h("button", { type: "button", className: "cs-btn", disabled: busy !== null || !repoConfigured, onClick: makePlan }, t("\u751F\u6210\u6062\u590D\u8BA1\u5212", "Generate recovery plan"))
      ),
      plan === void 0 ? h("p", { className: "cs-hint" }, t("\u8FD8\u6CA1\u6709\u8BA1\u5212\u3002\u5148\u5728\u5FEB\u7167\u9875\u751F\u6210\u914D\u7F6E\u5FEB\u7167\uFF0C\u518D\u70B9\u300C\u751F\u6210\u6062\u590D\u8BA1\u5212\u300D\u3002", "No plan yet. Generate a config snapshot on the Snapshot tab first, then click Generate recovery plan.")) : h(
        React.Fragment,
        null,
        h("p", { className: "cs-hint" }, `${plan.planId} \xB7 ${plan.manifestSnapshotId} \xB7 ${plan.createdAt}`),
        h(
          "div",
          { className: "cs-grid" },
          h(Metric, { label: t("\u65B0\u589E", "Create"), value: plan.summary.create }),
          h(Metric, { label: t("\u66F4\u65B0", "Update"), value: plan.summary.update }),
          h(Metric, { label: t("\u672A\u53D8\u5316", "Unchanged"), value: plan.summary.unchanged }),
          h(Metric, { label: t("\u51B2\u7A81", "Conflict"), value: plan.summary.conflict }),
          h(Metric, { label: t("\u963B\u585E", "Blocked"), value: plan.summary.blocked })
        ),
        h(IssueList, { issues: selectionBlockers, tone: "error", lang }),
        h(IssueList, { issues: selectionWarnings, tone: "warn", lang }),
        h(
          "div",
          { className: "cs-row" },
          h("button", {
            type: "button",
            className: "cs-btn primary",
            disabled: busy !== null || planBlocked,
            "aria-describedby": planBlocked ? "config-sync-plan-blocked" : void 0,
            onClick: applyPlan
          }, busy === "apply" ? t("\u5E94\u7528\u4E2D\u2026", "Applying\u2026") : t("\u6267\u884C\u5DF2\u5BA1\u9605\u8BA1\u5212", "Apply reviewed plan")),
          planBlocked ? h("span", { id: "config-sync-plan-blocked", className: "cs-hint" }, t("\u9009\u4E2D\u9879\u5B58\u5728\u51B2\u7A81\u6216\u963B\u585E\uFF0C\u6216\u6CA1\u6709\u9009\u4E2D\u9879\u76EE\uFF1B\u8BF7\u8C03\u6574\u52FE\u9009\u3002", "Selected entries have conflicts or blockers, or nothing is selected; adjust the selection.")) : null
        )
      )
    ),
    plan !== void 0 ? h(
      "div",
      { className: "cs-card fill" },
      h(
        "div",
        { className: "cs-row" },
        h("h2", { className: "cs-card-title cs-grow" }, t("\u8981\u6062\u590D\u7684\u5185\u5BB9", "Items to restore")),
        h(
          "label",
          { className: "cs-hint" },
          h("input", {
            type: "checkbox",
            checked: plan.entries.length > 0 && selectedEntries.length === plan.entries.length,
            disabled: busy !== null || plan.entries.length === 0,
            onChange: (event) => setSelectedEntryIds(event.target.checked ? plan.entries.map((entry) => entry.id) : [])
          }),
          ` ${t("\u5168\u9009", "Select all")} \xB7 ${t("\u5DF2\u9009", "selected")} ${selectedEntries.length}/${plan.entries.length}`
        )
      ),
      plan.entries.length === 0 ? h("p", { className: "cs-hint" }, t("\u8FD9\u4E2A\u8BA1\u5212\u6CA1\u6709\u6587\u4EF6\u6761\u76EE\u3002", "This plan has no file entries.")) : h(
        "div",
        { className: "cs-scroll fill" },
        h(
          "table",
          { className: "cs-table" },
          h("thead", null, h(
            "tr",
            null,
            ...[["\u9009\u62E9", "Select", "cs-th"], ["\u52A8\u4F5C", "Action", "cs-th cs-action-head"], ["\u7EC4", "Group", "cs-th cs-nowrap"], ["\u76EE\u6807", "Target", "cs-th"], ["\u539F\u56E0", "Reason", "cs-th"]].map(([zh, en, className]) => h("th", { key: en, scope: "col", className }, t(zh, en)))
          )),
          h("tbody", null, ...plan.entries.map((entry) => h(
            "tr",
            { key: entry.id },
            h("td", { className: "cs-td" }, h("input", {
              type: "checkbox",
              "aria-label": entry.relativePath,
              checked: selectedEntrySet.has(entry.id),
              disabled: busy !== null,
              onChange: (event) => setSelectedEntryIds((previous) => {
                const next = new Set(previous);
                if (event.target.checked) next.add(entry.id);
                else next.delete(entry.id);
                return [...next];
              })
            })),
            h("td", { className: "cs-td" }, h("span", { className: `cs-badge b-${entry.action}` }, planActionLabel(entry.action, lang))),
            h("td", { className: "cs-td cs-nowrap", title: entry.group }, planGroupLabel(entry.group, lang)),
            h("td", { className: "cs-td" }, h("div", { className: "cs-mono" }, entry.targetPath ?? `${entry.rootId}|${entry.relativePath}`)),
            h("td", { className: "cs-td" }, entry.reason ?? "")
          )))
        )
      )
    ) : null
  );
  const gitProgressView = gitProgress === null ? null : h(
    "div",
    { className: "cs-progress", role: "status", "aria-live": "polite" },
    ...gitProgress.steps.map((step, index) => h(
      "div",
      { key: `${index}-${step.label}`, className: "cs-progress-row" },
      step.status === "active" ? h("span", { className: "cs-spinner", "aria-hidden": true }) : h("span", { style: { color: step.status === "done" ? "var(--dsw-alias-state-success-primary)" : step.status === "error" ? "var(--dsw-alias-state-error-primary)" : "var(--dsw-alias-label-secondary)" } }, step.status === "done" ? "\u2713" : step.status === "error" ? "\u2715" : "\xB7"),
      h("span", { style: { color: step.status === "pending" ? "var(--dsw-alias-label-secondary)" : "var(--dsw-alias-label-primary)" } }, step.status === "done" && step.doneLabel ? step.doneLabel : step.label)
    )),
    gitProgress.error ? h("div", { style: { color: "var(--dsw-alias-state-error-primary)", lineHeight: "18px" } }, gitProgress.error) : null
  );
  const gitReady = busy === null && repoConfigured && settings.remoteUrl.trim().length > 0;
  const relation = gitStatus?.relation;
  const branchSuffix = relation === "unrelated" ? ` \xB7 ${t("\u5386\u53F2\u5206\u53C9\uFF08\u65E0\u5171\u540C\u7956\u5148\uFF09", "diverged (no common ancestor)")}` : relation === "diverged" ? ` \xB7 ${t("\u5386\u53F2\u5206\u53C9", "diverged")} \u2191${gitStatus?.ahead ?? 0} \u2193${gitStatus?.behind ?? 0}` : gitStatus && (gitStatus.ahead > 0 || gitStatus.behind > 0) ? ` \xB7 \u2191${gitStatus.ahead} \u2193${gitStatus.behind}` : "";
  const syncView = h(
    "div",
    { className: "cs-stack" },
    h(
      "div",
      { className: "cs-card" },
      h(
        "div",
        { className: "cs-row" },
        h("h2", { className: "cs-card-title cs-grow" }, t("Git \u4ED3\u5E93\u72B6\u6001", "Git repository status")),
        h("button", { type: "button", className: "cs-btn", disabled: busy !== null, onClick: refresh }, t("\u5237\u65B0\u72B6\u6001", "Refresh status"))
      ),
      h(
        "div",
        { className: "cs-grid" },
        h(Metric, { label: t("Git \u4ED3\u5E93", "Git repository"), value: !repoConfigured ? t("\u672A\u914D\u7F6E", "not configured") : gitStatus?.hasGit ? t("\u5DF2\u521D\u59CB\u5316", "initialized") : t("\u672A\u521D\u59CB\u5316", "not initialized") }),
        h(Metric, { label: t("\u8FDC\u7AEF", "Remote"), value: gitStatus?.remoteUrl || settings.remoteUrl || t("\u672A\u914D\u7F6E", "not configured") }),
        h(Metric, { label: t("\u5206\u652F", "Branch"), value: `${gitStatus?.currentBranch ?? gitStatus?.branch ?? settings.branch}${branchSuffix}` }),
        h(Metric, { label: t("\u5DE5\u4F5C\u533A", "Working tree"), value: gitStatus?.hasGit ? gitStatus.dirty ? t("\u6709\u672A\u63D0\u4EA4\u6539\u52A8", "uncommitted changes") : t("\u5E72\u51C0", "clean") : "\u2014" }),
        h(Metric, { label: t("\u6700\u8FD1\u63D0\u4EA4", "Last commit"), value: gitStatus?.lastCommit ?? t("\u65E0", "none") })
      ),
      h(
        "div",
        { className: "cs-row", style: { position: "relative" } },
        h(
          "div",
          { className: "cs-inline" },
          h("button", { type: "button", className: "cs-btn primary", disabled: !gitReady, onClick: () => gitAction("push") }, busy === "git-push" ? t("\u63A8\u9001\u4E2D\u2026", "Pushing\u2026") : t("\u63A8\u9001\u5230 GitHub", "Push to GitHub")),
          h("button", { type: "button", className: "cs-btn", disabled: !gitReady, onClick: () => gitAction("pull") }, busy === "git-pull" ? t("\u62C9\u53D6\u4E2D\u2026", "Pulling\u2026") : t("\u4ECE GitHub \u62C9\u53D6", "Pull from GitHub"))
        ),
        h(
          "div",
          { className: "cs-menu-wrap" },
          h("button", {
            type: "button",
            className: "cs-btn",
            disabled: !gitReady,
            "aria-expanded": moreActionsOpen,
            onClick: () => setMoreActionsOpen((value) => !value)
          }, `${t("\u66F4\u591A\u64CD\u4F5C", "More")} ${moreActionsOpen ? "\u25B4" : "\u25BE"}`),
          moreActionsOpen ? h(
            "div",
            { className: "cs-menu", role: "menu" },
            h("button", {
              type: "button",
              role: "menuitem",
              className: "cs-menu-item",
              disabled: !gitReady,
              onClick: () => {
                setMoreActionsOpen(false);
                gitAction("pull-push");
              }
            }, busy === "git-pull-push" ? t("\u62C9\u53D6\u63A8\u9001\u4E2D\u2026", "Pulling and pushing\u2026") : t("\u5148\u62C9\u53D6\u518D\u63A8\u9001", "Pull then push")),
            h("button", {
              type: "button",
              role: "menuitem",
              className: "cs-menu-item danger",
              disabled: !gitReady,
              onClick: () => {
                setMoreActionsOpen(false);
                setForceConfirm(true);
              }
            }, t("\u5F3A\u5236\u63A8\u9001", "Force push"))
          ) : null
        )
      ),
      gitProgressView,
      h("p", { className: "cs-hint" }, t(
        "\u5206\u652F\u72B6\u6001\u6309\u672C\u5730\u5DF2\u6709\u7684\u8FDC\u7AEF\u5F15\u7528\u8BA1\u7B97\uFF1B\u300C\u5237\u65B0\u72B6\u6001\u300D\u4E0D\u4F1A\u5355\u72EC\u8054\u7F51\u3002",
        "Branch status uses the locally cached remote ref; Refresh status does not fetch."
      )),
      h("p", { className: "cs-hint" }, t(
        "\u63A8\u9001\u4F1A\u63D0\u4EA4\u672C\u5730\u5FEB\u7167\u4ED3\u5E93\u5E76\u63A8\u9001\uFF1B\u62C9\u53D6\u53EA\u505A\u5FEB\u8FDB\uFF0C\u672C\u5730\u6709\u672A\u63D0\u4EA4\u6539\u52A8\u65F6\u4F1A\u4E2D\u6B62\u3002\u5386\u53F2\u5206\u53C9\u65F6\u53EF\u5728\u63D0\u793A\u4E2D\u9009\u62E9\u7528\u8FDC\u7AEF\u5FEB\u7167\u66FF\u6362\u672C\u5730\uFF0C\u65E7\u63D0\u4EA4\u4F1A\u4FDD\u7559\u5907\u4EFD\u3002\u62C9\u53D6\u540E\u5230\u300C\u6062\u590D\u300D\u9875\u751F\u6210\u8BA1\u5212\u3002",
        "Push commits and pushes the local snapshot repository. Pull only fast-forwards and stops on uncommitted local changes. When histories have diverged, the prompt offers replacing the local snapshot with the remote one while backing up the previous commits. Build a plan on the Restore tab after pulling."
      ))
    )
  );
  const textField = (key, label, extra = {}) => {
    const id = `config-sync-setting-${key}`;
    return h(
      "div",
      { key, className: "cs-field" },
      h("label", { className: "cs-label", htmlFor: id }, label),
      h("input", {
        id,
        name: key,
        type: "text",
        autoComplete: "off",
        spellCheck: false,
        disabled: busy !== null,
        className: "cs-input",
        value: settings[key] ?? "",
        onChange: (event) => setSettings((previous) => ({ ...previous, [key]: event.target.value })),
        ...extra
      })
    );
  };
  const settingsView = h(
    "div",
    { className: "cs-stack" },
    h(
      "div",
      { className: "cs-card" },
      h("h2", { className: "cs-card-title" }, t("\u57FA\u672C\u8BBE\u7F6E", "Basic settings")),
      h("p", { className: "cs-hint" }, t("\u8FD9\u91CC\u7684\u8DEF\u5F84\u53EA\u4FDD\u5B58\u5728\u672C\u673A\u914D\u7F6E\uFF1B\u4FDD\u5B58\u901A\u8FC7 configEditor \u5B8C\u6210\uFF0C\u63D2\u4EF6\u53EF\u80FD\u91CD\u65B0\u52A0\u8F7D\u3002", "These paths are stored in local plugin configuration only. Saving uses configEditor and may reload the plugin.")),
      textField("repoPath", t("\u5FEB\u7167\u4ED3\u5E93\u76EE\u5F55", "Snapshot repository directory"), { placeholder: t("\u4F8B\u5982 D:\\dsh-config-sync-repo", "e.g. D:\\dsh-config-sync-repo") }),
      h("p", { className: "cs-hint" }, t("\u5FC5\u586B\uFF1A\u4FDD\u5B58\u914D\u7F6E\u5FEB\u7167\u7684\u672C\u5730\u76EE\u5F55\uFF1B\u6293\u53D6\u548C\u751F\u6210\u8BA1\u5212\u524D\u5148\u586B\u5199\u5E76\u4FDD\u5B58\u3002", "Required: local directory for configuration snapshots; fill and save it before capturing or planning.")),
      textField("profileName", t("Profile \u540D\u79F0", "Profile name")),
      textField("dshHome", t("DSH \u914D\u7F6E\u6839\uFF08\u7559\u7A7A\u81EA\u52A8\u63A2\u6D4B\uFF09", "DSH home (blank to auto-detect)")),
      textField("stateDir", t("\u672C\u5730\u72B6\u6001\u76EE\u5F55\uFF08\u7559\u7A7A\u81EA\u52A8\uFF09", "Local state directory (blank to auto)")),
      h(
        "label",
        { className: "cs-check-line" },
        h("input", {
          type: "checkbox",
          checked: settings.autoOverwrite,
          disabled: busy !== null,
          onChange: (event) => setSettings((previous) => ({ ...previous, autoOverwrite: event.target.checked }))
        }),
        h("span", { className: "cs-label" }, t("\u81EA\u52A8\u8986\u76D6\u51B2\u7A81\u6587\u4EF6\uFF08\u5199\u5165\u524D\u5907\u4EFD\uFF0C\u53EF\u56DE\u6EDA\uFF09", "Automatically overwrite conflicting files (backed up and rollback-capable)"))
      ),
      h("p", { className: "cs-hint" }, t("\u5F00\u542F\u540E\uFF0C\u76EE\u6807\u673A\u5DF2\u6709\u4F46\u5185\u5BB9\u4E0D\u540C\u7684\u6587\u4EF6\u4F1A\u6309\u201C\u66F4\u65B0\u201D\u5904\u7406\u5E76\u5148\u5907\u4EFD\uFF0C\u800C\u4E0D\u662F\u4F5C\u4E3A\u51B2\u7A81\u963B\u6B62\u8BA1\u5212\uFF1B\u5173\u95ED\u65F6\u51B2\u7A81\u5FC5\u987B\u4EBA\u5DE5\u5904\u7406\u3002", "When enabled, existing files with different content are planned as updates with backups instead of blocking conflicts. When disabled, conflicts require manual handling.")),
      h("div", { className: "cs-row" }, h("button", { type: "button", className: "cs-btn primary", disabled: busy !== null, onClick: saveSettings }, t("\u4FDD\u5B58\u8BBE\u7F6E", "Save settings")))
    ),
    h(
      "div",
      { className: "cs-card" },
      h("h2", { className: "cs-card-title" }, t("GitHub \u540C\u6B65\u8BBE\u7F6E", "GitHub sync settings")),
      h("p", { className: "cs-hint" }, t("\u8FDC\u7AEF\u662F\u672C\u5730\u5FEB\u7167\u4ED3\u5E93\u7684 Git \u4ED3\u5E93\u3002\u586B GitHub \u4ED3\u5E93\u5730\u5740\u540E\u5148\u63A8\u9001\u4E00\u6B21\u5B8C\u6210\u521D\u59CB\u5316\uFF1B\u65B0\u673A\u5668\u5728\u540C\u4E00\u76EE\u5F55\u62C9\u53D6\u3002", "The remote is the Git repository for your local snapshot repository. Set the GitHub repository and push once to initialize; pull it into the same directory on the new machine.")),
      !repoConfigured ? h(
        "div",
        { className: "cs-warn", role: "status" },
        h("div", null, t("\u8BF7\u5148\u5728\u300C\u8BBE\u7F6E\u300D\u91CC\u586B\u5199\u5FEB\u7167\u4ED3\u5E93\u76EE\u5F55 repoPath\u3002", "Set the snapshot repository directory repoPath in Settings first.")),
        h(
          "div",
          { className: "cs-row", style: { marginTop: "8px" } },
          h("button", { type: "button", className: "cs-btn", disabled: busy !== null, onClick: () => setTab("settings") }, t("\u53BB\u8BBE\u7F6E", "Open settings"))
        )
      ) : null,
      textField("remoteUrl", t("GitHub \u4ED3\u5E93", "GitHub repository"), { placeholder: t("\u4F8B\u5982 owner/repo \u6216 https://github.com/owner/repo.git", "e.g. owner/repo or https://github.com/owner/repo.git") }),
      textField("branch", t("\u5206\u652F", "Branch"), { placeholder: "main" }),
      textField("sshKeyPath", t("SSH \u79C1\u94A5\u8DEF\u5F84\uFF08\u53EF\u9009\uFF09", "SSH private key path (optional)"), { placeholder: t("\u7559\u7A7A\u4F7F\u7528 ssh \u914D\u7F6E\u6216 HTTPS \u51ED\u636E\u7BA1\u7406\u5668", "Leave blank to use ssh config or the HTTPS credential manager") }),
      h("div", { className: "cs-row" }, h("button", { type: "button", className: "cs-btn primary", disabled: busy !== null, onClick: saveGitSettings }, t("\u4FDD\u5B58 GitHub \u914D\u7F6E", "Save GitHub settings"))),
      h("p", { className: "cs-hint" }, t("HTTPS \u5730\u5740\u4F7F\u7528\u7CFB\u7EDF Git \u51ED\u636E\u7BA1\u7406\u5668\uFF0C\u63D2\u4EF6\u4E0D\u4FDD\u5B58\u5BC6\u7801\u6216 token\uFF1BSSH \u53EF\u586B\u79C1\u94A5\u8DEF\u5F84\uFF0C\u7559\u7A7A\u5219\u4F7F\u7528 ssh \u914D\u7F6E\u3002", "HTTPS uses the system Git credential manager; the plugin does not store passwords or tokens. SSH can use a private key path, or ssh config when left blank."))
    ),
    h(
      "div",
      { className: "cs-card" },
      h("h2", { className: "cs-card-title" }, t("\u672C\u673A\u6839\u6620\u5C04", "Local root mappings")),
      h("p", { className: "cs-hint" }, t("\u6E05\u5355\u53EA\u4FDD\u5B58 rootId \u4E0E\u76F8\u5BF9\u8DEF\u5F84\uFF1B\u65E0\u6CD5\u6620\u5C04\u6216\u672A\u786E\u8BA4\u7684\u6839\u4F1A\u963B\u6B62\u5199\u5165\uFF0C\u4E0D\u4F1A\u6298\u53E0\u6210\u522B\u7684\u8DEF\u5F84\u3002", "Manifests store only rootId and relative paths. Unmapped or unconfirmed roots block writes instead of collapsing to another path.")),
      h("p", { className: "cs-hint" }, t("dshHome \u4E0E profileRoot \u968F\u4E0A\u9762\u7684 dshHome / profileName \u66F4\u65B0\uFF1BagentsHome \u6765\u81EA DSH_AGENTS_HOME \u6216 ~/.agents\u3002", "dshHome and profileRoot follow dshHome / profileName above; agentsHome comes from DSH_AGENTS_HOME or ~/.agents.")),
      h(
        "div",
        { className: "cs-scroll" },
        h(
          "table",
          { className: "cs-table", "aria-label": t("\u672C\u673A\u6839\u6620\u5C04\u8868", "Local root mapping table") },
          h("thead", null, h(
            "tr",
            null,
            h("th", { scope: "col", className: "cs-th" }, "rootId"),
            h("th", { scope: "col", className: "cs-th" }, t("\u672C\u673A\u8DEF\u5F84", "Local path")),
            h("th", { scope: "col", className: "cs-th" }, t("\u786E\u8BA4", "Confirmed"))
          )),
          h("tbody", null, ...(status?.roots ?? []).map((root) => h(
            "tr",
            { key: root.id },
            h("td", { className: "cs-td" }, h("span", { className: "cs-mono" }, root.id)),
            h("td", { className: "cs-td" }, h("span", { className: "cs-mono" }, root.path)),
            h("td", { className: "cs-td" }, root.confirmed ? t("\u5DF2\u786E\u8BA4", "yes") : t("\u672A\u786E\u8BA4", "no"))
          )))
        )
      )
    )
  );
  const conflictDialog = gitConflict === null ? null : h(Dialog, {
    title: t("\u63A8\u9001\u51B2\u7A81", "Push conflict"),
    actions: h("button", { type: "button", className: "cs-btn primary", onClick: () => setGitConflict(null) }, t("\u77E5\u9053\u4E86", "OK"))
  }, h("p", { style: { margin: 0, fontSize: "13px", lineHeight: "20px" } }, gitConflict));
  const forceDialog = !forceConfirm ? null : h(Dialog, {
    title: t("\u786E\u8BA4\u5F3A\u5236\u63A8\u9001", "Confirm force push"),
    actions: [
      h("button", { key: "cancel", type: "button", className: "cs-btn", onClick: () => setForceConfirm(false) }, t("\u53D6\u6D88", "Cancel")),
      h("button", {
        key: "force",
        type: "button",
        className: "cs-btn danger",
        onClick: () => {
          setForceConfirm(false);
          gitAction("force-push");
        }
      }, t("\u786E\u8BA4\u5F3A\u5236\u63A8\u9001", "Force push"))
    ]
  }, h(
    "p",
    { style: { margin: 0, fontSize: "13px", lineHeight: "20px" } },
    t("\u5F3A\u5236\u63A8\u9001\u4F1A\u7528\u672C\u5730\u5FEB\u7167\u5386\u53F2\u8986\u76D6\u8FDC\u7AEF\u5206\u652F\uFF0C\u53EF\u80FD\u4E22\u5931\u8FDC\u7AEF\u63D0\u4EA4\uFF0C\u4E14\u65E0\u6CD5\u5728\u63D2\u4EF6\u5185\u64A4\u9500\u3002", "Force push overwrites the remote branch history with the local snapshot history, may discard remote commits, and cannot be undone in this plugin.")
  ));
  const pullBlockedDialog = pullBlocked === null ? null : h(
    Dialog,
    {
      title: pullBlocked.relation === "unrelated" ? t("\u5FEB\u7167\u5386\u53F2\u6CA1\u6709\u5171\u540C\u7956\u5148", "Snapshot histories have no common ancestor") : t("\u5FEB\u7167\u5386\u53F2\u5DF2\u5206\u53C9", "Snapshot histories have diverged"),
      actions: [
        h("button", { key: "cancel", type: "button", className: "cs-btn", onClick: () => setPullBlocked(null) }, t("\u53D6\u6D88", "Cancel")),
        h("button", {
          key: "replace",
          type: "button",
          className: "cs-btn primary",
          onClick: () => {
            setPullBlocked(null);
            gitAction("replace-local");
          }
        }, t("\u7528\u8FDC\u7AEF\u5FEB\u7167\u66FF\u6362\u672C\u5730", "Replace local with remote snapshot"))
      ]
    },
    h(
      "p",
      { style: { margin: 0, fontSize: "13px", lineHeight: "20px" } },
      pullBlocked.relation === "unrelated" ? t("\u672C\u5730\u548C\u8FDC\u7AEF\u5FEB\u7167\u6CA1\u6709\u5171\u540C\u5386\u53F2\uFF0C\u4E0D\u80FD\u5FEB\u8FDB\u3002\u8FD9\u6B21\u62C9\u53D6\u6CA1\u6709\u6539\u52A8\u672C\u5730\u4ED3\u5E93\u3002", "The local and remote snapshots have no shared history, so the pull cannot fast-forward. This pull did not change the local repository.") : t("\u672C\u5730\u548C\u8FDC\u7AEF\u5FEB\u7167\u5404\u81EA\u6709\u65B0\u63D0\u4EA4\uFF0C\u5386\u53F2\u5DF2\u7ECF\u5206\u53C9\uFF0C\u4E0D\u80FD\u5FEB\u8FDB\u3002\u8FD9\u6B21\u62C9\u53D6\u6CA1\u6709\u6539\u52A8\u672C\u5730\u4ED3\u5E93\u3002", "The local and remote snapshots each have commits the other lacks, so the pull cannot fast-forward. This pull did not change the local repository.")
    ),
    h(
      "p",
      { className: "cs-mono", style: { margin: 0, lineHeight: "18px" } },
      `${t("\u672C\u5730\u63D0\u4EA4", "Local commit")} ${pullBlocked.localCommit ?? "\u2014"} \xB7 ${t("\u8FDC\u7AEF\u63D0\u4EA4", "Remote commit")} ${pullBlocked.remoteCommit ?? "\u2014"} \xB7 ${t("\u672C\u5730\u72EC\u6709", "Local only")} ${pullBlocked.localOnly ?? "\u2014"} \xB7 ${t("\u8FDC\u7AEF\u72EC\u6709", "Remote only")} ${pullBlocked.remoteOnly ?? "\u2014"}`
    ),
    h(
      "p",
      { style: { margin: 0, fontSize: "13px", lineHeight: "20px" } },
      t("\u66FF\u6362\u4F1A\u7528\u8FDC\u7AEF\u5FEB\u7167\u66F4\u65B0\u672C\u5730\u5206\u652F\uFF0C\u5E76\u628A\u539F\u63D0\u4EA4\u4FDD\u5B58\u5230\u5907\u4EFD\u5F15\u7528\uFF1B\u4E0D\u4F1A\u5220\u9664\u672A\u8DDF\u8E2A\u6587\u4EF6\uFF0C\u4E5F\u4E0D\u4F1A\u4FEE\u6539\u672C\u673A\u914D\u7F6E\u3002\u4E4B\u540E\u8BF7\u5230\u300C\u6062\u590D\u300D\u9875\u751F\u6210\u8BA1\u5212\u3002", "Replacement updates the local branch from the remote snapshot and saves the previous commit in a backup ref. It does not delete untracked files or change this machine's configuration. Build a plan on the Restore tab afterwards.")
    )
  );
  return h(
    "div",
    { className: "cs-page", "aria-busy": busy !== null },
    h("style", null, CSS),
    header,
    tabBar,
    conflictDialog,
    forceDialog,
    pullBlockedDialog,
    h(
      "div",
      { className: "cs-body" },
      tab === "snapshot" ? summary : null,
      tab === "restore" ? planView : null,
      tab === "sync" ? syncView : null,
      tab === "settings" ? settingsView : null
    )
  );
}
function apply(ctx) {
  try {
    const Panel = (props) => h(ConfigSyncPage, { ...props, ctx });
    ctx.slots.inject("main", () => ctx.slots.inject("sidebar.panellist", () => {
      const offPanel = ctx.slots.register({ name: "main", key: PANEL_ID }, Panel);
      const offRow = ctx.slots.register({
        name: "sidebar.panellist",
        id: PANEL_ID,
        order: 36,
        label: () => detectLang(ctx) === "zh" ? "\u914D\u7F6E\u540C\u6B65" : "Config sync"
      }, SidebarIcon);
      return () => {
        if (typeof offRow === "function") offRow();
        if (typeof offPanel === "function") offPanel();
      };
    }));
  } catch (error) {
    try {
      console.warn(`[${PACKAGE_ID}] failed to register UI`, error);
    } catch {
    }
  }
}

    return module.exports;
  }
});
