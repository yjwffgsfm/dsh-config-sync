window.__ModuleLoader__.load({
  id: "@dsh-config-sync/dsh-plugin",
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
var PACKAGE_ID = "@dsh-config-sync/dsh-plugin";
var PANEL_ID = "dsh-config-sync";
var SYNC_GROUP_OPTIONS = [
  { id: "profile", zh: "\u63D2\u4EF6\u4E0E Profile \u914D\u7F6E\uFF08package.json / lockfile\uFF09", en: "Plugins and profile config (package.json / lockfile)" },
  { id: "local-plugins", zh: "\u672C\u5730\u6E90\u7801\u63D2\u4EF6", en: "Linked local plugins" },
  { id: "plugin-settings", zh: "\u63D2\u4EF6\u8BBE\u7F6E", en: "Plugin settings" },
  { id: "plugin-data", zh: "\u63D2\u4EF6\u6570\u636E", en: "Plugin data" },
  { id: "prompt", zh: "\u5168\u5C40\u63D0\u793A\u8BCD", en: "Global prompts" },
  { id: "skills", zh: "\u6280\u80FD", en: "Skills" },
  { id: "presets", zh: "Agent \u9884\u8BBE", en: "Agent presets" },
  { id: "memory", zh: "\u8BB0\u5FC6\uFF08soul-md\uFF09", en: "Memory (soul-md)" }
];
function selectedGroupIds(syncGroups, plugins, localPlugins, pluginData) {
  return SYNC_GROUP_OPTIONS.map((group) => group.id).filter((id) => {
    if (id === "profile") return plugins.length > 0;
    if (id === "local-plugins") return localPlugins.length > 0;
    if (id === "plugin-data") return pluginData.length > 0;
    return syncGroups.includes(id);
  });
}
var S = {
  page: {
    position: "relative",
    padding: "24px",
    width: "100%",
    maxWidth: "1120px",
    margin: "0 auto",
    alignSelf: "stretch",
    minWidth: 0,
    color: "var(--dsw-alias-label-primary)",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    boxSizing: "border-box",
    height: "100%",
    maxHeight: "100%",
    minHeight: 0,
    overflow: "hidden"
  },
  header: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    flexWrap: "wrap",
    borderBottom: "1px solid var(--dsw-alias-border-l1)",
    paddingBottom: "16px"
  },
  title: {
    fontSize: "21px",
    lineHeight: "28px",
    fontWeight: 700,
    margin: 0
  },
  sub: {
    fontSize: "12px",
    lineHeight: "19px",
    color: "var(--dsw-alias-label-secondary)",
    margin: "4px 0 0"
  },
  tabs: { display: "flex", gap: "4px", flexWrap: "wrap", alignItems: "center" },
  tab: {
    padding: "7px 12px",
    borderRadius: "8px",
    border: "1px solid transparent",
    background: "transparent",
    color: "var(--dsw-alias-label-secondary)",
    cursor: "pointer",
    fontSize: "13px"
  },
  tabActive: {
    padding: "7px 12px",
    borderRadius: "8px",
    border: "1px solid var(--dsw-alias-border-l2)",
    background: "var(--dsw-alias-bg-layer-2)",
    color: "var(--dsw-alias-label-primary)",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: 600
  },
  card: {
    border: "1px solid var(--dsw-alias-border-l1)",
    borderRadius: "12px",
    background: "var(--dsw-alias-bg-layer-1)",
    padding: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "12px"
  },
  cardTitle: { fontSize: "14px", lineHeight: "20px", fontWeight: 600, margin: 0 },
  hint: { fontSize: "12px", lineHeight: "19px", color: "var(--dsw-alias-label-secondary)", margin: 0 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "10px" },
  metric: {
    border: "1px solid var(--dsw-alias-border-l1)",
    borderRadius: "10px",
    background: "var(--dsw-alias-bg-layer-2)",
    padding: "12px",
    minWidth: 0
  },
  metricLabel: { fontSize: "11px", color: "var(--dsw-alias-label-secondary)", marginBottom: "4px" },
  metricValue: { fontSize: "14px", fontWeight: 600, overflowWrap: "anywhere", color: "var(--dsw-alias-label-primary)" },
  row: { display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" },
  btn: {
    padding: "7px 12px",
    borderRadius: "8px",
    border: "1px solid var(--dsw-alias-border-l2)",
    background: "var(--dsw-alias-bg-base)",
    color: "var(--dsw-alias-label-primary)",
    cursor: "pointer",
    fontSize: "12px"
  },
  btnPrimary: {
    padding: "7px 12px",
    minHeight: "32px",
    boxSizing: "border-box",
    display: "inline-flex",
    alignItems: "center",
    borderRadius: "8px",
    border: "1px solid var(--dsw-alias-brand-primary)",
    background: "var(--dsw-alias-bg-base)",
    color: "var(--dsw-alias-brand-primary)",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: 600
  },
  btnDanger: {
    padding: "7px 12px",
    borderRadius: "8px",
    border: "1px solid var(--dsw-alias-state-error-primary)",
    background: "transparent",
    color: "var(--dsw-alias-state-error-primary)",
    cursor: "pointer",
    fontSize: "12px"
  },
  input: {
    width: "135px",
    boxSizing: "border-box",
    padding: "6px 8px",
    borderRadius: "6px",
    border: "1px solid var(--dsw-alias-border-l2)",
    background: "var(--dsw-alias-bg-base)",
    color: "var(--dsw-alias-label-primary)",
    fontSize: "12px"
  },
  label: { fontSize: "12px", color: "var(--dsw-alias-label-secondary)", marginBottom: "4px" },
  field: { display: "flex", flexDirection: "column", gap: "4px" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: "12px" },
  th: {
    textAlign: "left",
    padding: "6px 8px",
    color: "var(--dsw-alias-label-secondary)",
    fontWeight: 500,
    whiteSpace: "nowrap",
    position: "sticky",
    top: 0,
    background: "var(--dsw-alias-bg-layer-1)",
    borderBottom: "1px solid var(--dsw-alias-border-l1)"
  },
  td: { padding: "6px 8px", borderBottom: "1px solid var(--dsw-alias-border-l1)", verticalAlign: "top", overflowWrap: "anywhere" },
  mono: { fontFamily: "Consolas, ui-monospace, monospace", fontSize: "11px", overflowWrap: "anywhere" },
  notice: { padding: "9px 12px", borderRadius: "8px", border: "1px solid var(--dsw-alias-brand-primary)", background: "color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent)", fontSize: "12px", lineHeight: "18px" },
  error: { padding: "9px 12px", borderRadius: "8px", border: "1px solid var(--dsw-alias-state-error-primary)", background: "color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent)", color: "var(--dsw-alias-state-error-primary)", fontSize: "12px", lineHeight: "18px", overflowWrap: "anywhere" },
  warn: { padding: "9px 12px", borderRadius: "8px", border: "1px solid var(--dsw-alias-state-warn-primary)", backgroundColor: "color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent)", color: "var(--dsw-alias-state-warn-primary)", fontSize: "12px", lineHeight: "18px", overflowWrap: "anywhere" },
  toast: {
    display: "inline-flex",
    alignItems: "center",
    height: "22px",
    maxWidth: "420px",
    padding: "0 9px",
    borderRadius: "11px",
    border: "1px solid var(--dsw-alias-brand-primary)",
    background: "color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent)",
    color: "var(--dsw-alias-label-primary)",
    fontSize: "12px",
    lineHeight: "16px",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    boxSizing: "border-box"
  },
  toastError: {
    display: "inline-flex",
    alignItems: "center",
    minHeight: "22px",
    maxWidth: "min(560px, 90vw)",
    padding: "3px 9px",
    borderRadius: "11px",
    border: "1px solid var(--dsw-alias-state-error-primary)",
    background: "color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent)",
    color: "var(--dsw-alias-state-error-primary)",
    fontSize: "12px",
    lineHeight: "16px",
    whiteSpace: "normal",
    overflowWrap: "anywhere",
    boxSizing: "border-box"
  },
  warnToggle: {
    padding: "7px 12px",
    minHeight: "32px",
    boxSizing: "border-box",
    display: "inline-flex",
    alignItems: "center",
    borderRadius: "8px",
    border: "1px solid var(--dsw-alias-state-warn-primary)",
    background: "var(--dsw-alias-bg-base)",
    color: "var(--dsw-alias-state-warn-primary)",
    cursor: "pointer",
    fontSize: "12px"
  },
  menu: {
    position: "absolute",
    top: "calc(100% + 6px)",
    right: 0,
    zIndex: 70,
    minWidth: "168px",
    padding: "6px",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    borderRadius: "8px",
    border: "1px solid var(--dsw-alias-border-l2)",
    background: "var(--dsw-alias-bg-layer-2)",
    boxShadow: "0 10px 28px var(--dsw-alias-border-l2)"
  },
  menuItem: {
    width: "100%",
    padding: "7px 10px",
    border: "none",
    borderRadius: "6px",
    background: "transparent",
    color: "var(--dsw-alias-label-primary)",
    cursor: "pointer",
    fontSize: "12px",
    textAlign: "left"
  },
  menuItemDanger: {
    width: "100%",
    padding: "7px 10px",
    border: "none",
    borderRadius: "6px",
    background: "transparent",
    color: "var(--dsw-alias-state-error-primary)",
    cursor: "pointer",
    fontSize: "12px",
    textAlign: "left"
  },
  progressBox: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid var(--dsw-alias-border-l1)",
    background: "var(--dsw-alias-bg-layer-1)",
    fontSize: "12px"
  },
  progressRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    lineHeight: "18px"
  },
  spinner: {
    width: "12px",
    height: "12px",
    flexShrink: 0,
    boxSizing: "border-box",
    borderRadius: "50%",
    border: "2px solid var(--dsw-alias-brand-primary)",
    borderTopColor: "transparent",
    animation: "dsh-config-sync-spin 0.8s linear infinite"
  }
};
function detectLang(ctx) {
  try {
    const snapshot = ctx?.locale?.getSnapshot?.();
    const fromService = langFromLocaleId(localeIdOf(snapshot));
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
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = "RequestError";
  }
};
async function request(path, init) {
  const headers = new Headers(init?.headers);
  if (typeof init?.body === "string" && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  if (!headers.has("accept")) headers.set("accept", "application/json");
  let response;
  try {
    response = await fetch(path, {
      credentials: "same-origin",
      ...init,
      headers
    });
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
      parsed && typeof data?.code === "string" ? data.code : void 0
    );
  }
  if (!parsed) throw new Error(`HTTP ${response.status}: response is not JSON`);
  if (data === void 0) throw new Error(`HTTP ${response.status}: empty response`);
  return data;
}
function errorText(error) {
  return error instanceof Error ? error.message : String(error);
}
function formatTime(value, lang) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(lang === "zh" ? "zh-CN" : "en-US", { hour12: false });
}
function badgeStyle(action) {
  const base = { display: "inline-block", padding: "2px 7px", borderRadius: "6px", fontSize: "11px", whiteSpace: "nowrap" };
  if (action === "create") return { ...base, color: "var(--dsw-alias-state-success-primary)", border: "1px solid var(--dsw-alias-state-success-primary)" };
  if (action === "update") return { ...base, color: "var(--dsw-alias-brand-primary)", border: "1px solid var(--dsw-alias-brand-primary)" };
  if (action === "conflict") return { ...base, color: "var(--dsw-alias-state-warn-primary)", border: "1px solid var(--dsw-alias-state-warn-primary)" };
  if (action === "blocked" || action === "delete") return { ...base, color: "var(--dsw-alias-state-error-primary)", border: "1px solid var(--dsw-alias-state-error-primary)" };
  return { ...base, color: "var(--dsw-alias-label-secondary)", border: "1px solid var(--dsw-alias-border-l1)" };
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
function Metric(props) {
  return h(
    "div",
    { style: S.metric },
    h("div", { style: S.metricLabel }, props.label),
    h("div", { style: S.metricValue }, props.value ?? "\u2014")
  );
}
function IssueList(props) {
  if (props.issues.length === 0) return null;
  const shown = props.issues.slice(0, 20);
  const issueLang = props.lang ?? "en";
  return h(
    "div",
    {
      style: props.tone === "error" ? S.error : S.warn,
      role: props.tone === "error" ? "alert" : "status"
    },
    ...shown.map((issue, index) => h(
      "div",
      { key: `${issue.code}-${index}` },
      h("strong", null, `${issueCodeLabel(issue.code, issueLang)}\uFF1A`),
      issueMessageText(issue.code, issue.message, issueLang),
      h("span", { style: S.mono }, `\uFF08${issueTargetText(issue.target, issueLang)}\uFF09`)
    )),
    props.issues.length > shown.length ? h("div", { style: S.hint }, `\u2026 +${props.issues.length - shown.length}`) : null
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
  const [syncGroups, setSyncGroups] = useState(SYNC_GROUP_OPTIONS.map((group) => group.id));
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
  const [moreActionsOpen, setMoreActionsOpen] = useState(false);
  const [gitProgress, setGitProgress] = useState(null);
  const [applyResult, setApplyResult] = useState(null);
  const repoConfigured = (status?.repoPath ?? "").trim().length > 0;
  const load = useCallback(async () => {
    const [statusResult, settingsResult, gitStatusResult] = await Promise.allSettled([
      request("/dsh-config-sync/status"),
      request("/dsh-config-sync/settings"),
      request("/dsh-config-sync/git/status")
    ]);
    if (statusResult.status === "rejected") throw statusResult.reason;
    const nextStatus = statusResult.value;
    setStatus(nextStatus);
    setPlanEnvelope((previous) => {
      if (previous === null) return null;
      if (nextStatus.snapshot?.snapshotId !== previous.plan.manifestSnapshotId) return null;
      if (nextStatus.localState.appliedSnapshotId === previous.plan.manifestSnapshotId) return null;
      return previous;
    });
    if (settingsResult.status === "rejected") throw settingsResult.reason;
    setSettings(settingsResult.value.settings);
    if (gitStatusResult.status === "fulfilled") setGitStatus(gitStatusResult.value);
    else setGitStatus(null);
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
      const plugins = selectedPlugins ?? status?.scope?.plugins ?? [];
      const localPlugins = selectedLocalPlugins ?? status?.scope?.localPlugins ?? [];
      const pluginData = selectedPluginData ?? status?.scope?.pluginData ?? [];
      const groups = selectedGroupIds(syncGroups, plugins, localPlugins, pluginData);
      if (groups.length === 0) {
        setError(t("\u8BF7\u81F3\u5C11\u52FE\u9009\u4E00\u4E2A\u540C\u6B65\u8303\u56F4\u9879\u76EE", "Select at least one sync scope item"));
        return;
      }
      const result = await request("/dsh-config-sync/capture", {
        method: "POST",
        body: JSON.stringify({ groups, plugins, localPlugins, pluginData })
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
      await request("/dsh-config-sync/settings", {
        method: "POST",
        body: JSON.stringify(settings)
      });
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
        body: JSON.stringify({
          remoteUrl: settings.remoteUrl,
          branch: settings.branch,
          sshKeyPath: settings.sshKeyPath
        })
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
      setMoreActionsOpen(false);
      const initialSteps = action === "pull-push" ? [
        { label: t("\u6B63\u5728\u62C9\u53D6\u8FDC\u7AEF\u5E76\u5408\u5E76\u5386\u53F2\u2026", "Fetching remote and merging history\u2026"), status: "active" }
      ] : [{
        label: action === "push" ? t("\u6B63\u5728\u63D0\u4EA4\u672C\u5730\u5FEB\u7167\u5E76\u63A8\u9001\u5230 GitHub\u2026", "Committing the local snapshot and pushing to GitHub\u2026") : action === "pull" ? t("\u6B63\u5728\u4ECE GitHub \u62C9\u53D6\u2026", "Pulling from GitHub\u2026") : t("\u6B63\u5728\u63D0\u4EA4\u672C\u5730\u5FEB\u7167\u5E76\u5F3A\u5236\u63A8\u9001\u5230 GitHub\u2026", "Committing the local snapshot and force pushing to GitHub\u2026"),
        status: "active"
      }];
      setGitProgress({ action, steps: initialSteps });
      try {
        if (action === "pull-push") {
          await request("/dsh-config-sync/git/pull-merge", { method: "POST", body: "{}" });
          setGitProgress((previous) => previous === null ? previous : {
            ...previous,
            steps: [
              { ...previous.steps[0], status: "done" },
              { label: t("\u6B63\u5728\u63A8\u9001\u5230 GitHub\u2026", "Pushing to GitHub\u2026"), status: "active" }
            ]
          });
          await request("/dsh-config-sync/git/push", { method: "POST", body: "{}" });
        } else {
          await request(
            `/dsh-config-sync/git/${action}`,
            { method: "POST", body: "{}" }
          );
        }
        if (action === "push") setNotice(t("\u5DF2\u63A8\u9001\u5230 GitHub", "Pushed to GitHub"));
        else if (action === "pull") setNotice(t("\u5DF2\u4ECE GitHub \u62C9\u53D6\uFF0C\u53EF\u5230\u300C\u6062\u590D\u300D\u9875\u751F\u6210\u8BA1\u5212", "Pulled from GitHub; build a plan on the Restore tab"));
        else if (action === "pull-push") setNotice(t("\u5DF2\u5148\u62C9\u53D6\u518D\u63A8\u9001", "Pulled and pushed"));
        else setNotice(t("\u5DF2\u5F3A\u5236\u63A8\u9001\u5230 GitHub", "Force pushed to GitHub"));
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
        const message = errorText(failure);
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
      { style: S.page, role: "status", "aria-live": "polite" },
      h("div", { style: S.hint }, t("\u6B63\u5728\u8BFB\u53D6\u914D\u7F6E\u540C\u6B65\u72B6\u6001\u2026", "Loading config sync status\u2026"))
    );
  }
  const summaryRows = [
    { label: t("\u4ED3\u5E93", "Repository"), value: status?.repoPath || t("\u672A\u914D\u7F6E", "not configured") },
    { label: t("Profile", "Profile"), value: status?.profileName ?? "\u2014" },
    { label: t("\u5FEB\u7167", "Snapshot"), value: status?.snapshot ? formatTime(status.snapshot.createdAt, lang) : t("\u65E0", "none") },
    { label: t("\u672C\u673A\u5DF2\u5E94\u7528", "Applied locally"), value: status?.localState.appliedSnapshotId ?? t("\u65E0", "none") },
    { label: t("\u540C\u6B65\u9501", "Sync lock"), value: status?.lockHeld ? t("\u6301\u6709\u4E2D", "held") : t("\u7A7A\u95F2", "idle") }
  ];
  const scopeDetails = {
    profile: status?.scope?.plugins ?? [],
    "local-plugins": status?.scope?.localPlugins ?? [],
    "plugin-data": status?.scope?.pluginData ?? []
  };
  const snapshotWarnings = status?.snapshot?.warnings ?? [];
  const effectivePlugins = selectedPlugins ?? status?.scope?.plugins ?? [];
  const effectiveLocalPlugins = selectedLocalPlugins ?? status?.scope?.localPlugins ?? [];
  const effectivePluginData = selectedPluginData ?? status?.scope?.pluginData ?? [];
  const localPluginSet = new Set(status?.scope?.localPlugins ?? []);
  const relatedDataByPlugin = status?.scope?.relatedDataByPlugin ?? {};
  const captureGroups = selectedGroupIds(syncGroups, effectivePlugins, effectiveLocalPlugins, effectivePluginData);
  const applyLinkedData = (nextData, pluginName, checked) => {
    for (const dataDir of relatedDataByPlugin[pluginName] ?? []) {
      if (checked) nextData.add(dataDir);
      else nextData.delete(dataDir);
    }
  };
  const togglePlugin = (name, checked) => {
    const nextPlugins = new Set(effectivePlugins);
    const nextLocal = new Set(effectiveLocalPlugins);
    const nextData = new Set(effectivePluginData);
    if (checked) {
      nextPlugins.add(name);
      if (localPluginSet.has(name)) nextLocal.add(name);
    } else {
      nextPlugins.delete(name);
      nextLocal.delete(name);
    }
    applyLinkedData(nextData, name, checked);
    setSelectedPlugins([...nextPlugins]);
    setSelectedLocalPlugins([...nextLocal]);
    setSelectedPluginData([...nextData]);
  };
  const toggleLocalPlugin = (name, checked) => {
    const nextLocal = new Set(effectiveLocalPlugins);
    const nextPlugins = new Set(effectivePlugins);
    const nextData = new Set(effectivePluginData);
    if (checked) {
      nextLocal.add(name);
      nextPlugins.add(name);
    } else {
      nextLocal.delete(name);
      nextPlugins.delete(name);
    }
    applyLinkedData(nextData, name, checked);
    setSelectedLocalPlugins([...nextLocal]);
    setSelectedPlugins([...nextPlugins]);
    setSelectedPluginData([...nextData]);
  };
  const togglePluginData = (name, checked) => {
    const nextData = new Set(effectivePluginData);
    if (checked) nextData.add(name);
    else nextData.delete(name);
    setSelectedPluginData([...nextData]);
  };
  const toggleScopeGroup = (groupId, checked) => {
    if (groupId === "profile") {
      const allPlugins = status?.scope?.plugins ?? [];
      const allLocal = status?.scope?.localPlugins ?? [];
      const nextData = new Set(effectivePluginData);
      for (const name of allPlugins) applyLinkedData(nextData, name, checked);
      setSelectedPlugins(checked ? [...allPlugins] : []);
      setSelectedLocalPlugins(checked ? [...allLocal] : []);
      setSelectedPluginData([...nextData]);
      return;
    }
    if (groupId === "local-plugins") {
      const allLocal = status?.scope?.localPlugins ?? [];
      const nextPlugins = new Set(effectivePlugins);
      const nextData = new Set(effectivePluginData);
      for (const name of allLocal) {
        if (checked) nextPlugins.add(name);
        else nextPlugins.delete(name);
        applyLinkedData(nextData, name, checked);
      }
      setSelectedPlugins([...nextPlugins]);
      setSelectedLocalPlugins(checked ? [...allLocal] : []);
      setSelectedPluginData([...nextData]);
      return;
    }
    if (groupId === "plugin-data") {
      setSelectedPluginData(checked ? [...status?.scope?.pluginData ?? []] : []);
      return;
    }
    setSyncGroups((previous) => {
      const next = new Set(previous);
      if (checked) next.add(groupId);
      else next.delete(groupId);
      return [...next];
    });
  };
  const plan = planEnvelope?.plan;
  const selectedEntries = plan === void 0 ? [] : plan.entries.filter((entry) => selectedEntryIds.includes(entry.id));
  const selectedTargets = new Set(selectedEntries.map((entry) => `${entry.rootId}|${entry.relativePath}`));
  const selectionBlockers = plan === void 0 ? [] : plan.blockers.filter((blocker) => blocker.target === "manifest" || selectedTargets.has(blocker.target));
  const selectionWarnings = plan === void 0 ? [] : plan.warnings.filter((warning) => warning.target === "manifest" || selectedTargets.has(warning.target));
  const planBlocked = plan === void 0 || selectedEntries.length === 0 || selectionBlockers.length > 0 || selectedEntries.some((entry) => entry.action === "conflict" || entry.action === "blocked" || entry.action === "delete");
  const toast = notice ? h("div", { style: S.toast, role: "status", "aria-live": "polite", title: notice }, notice) : error ? h("div", { style: S.toastError, role: "alert", title: error }, error) : null;
  const header = h(
    "div",
    { style: S.header },
    h(
      "div",
      { style: { flex: 1, minWidth: "220px" } },
      h("h1", { style: S.title }, t("\u914D\u7F6E\u540C\u6B65", "Config sync")),
      h(
        "p",
        { style: S.sub },
        t(
          "\u628A\u914D\u7F6E\u548C\u63D2\u4EF6\u4E00\u8D77\u8FC1\u79FB\uFF1A\u5148\u6293\u53D6\u3001\u9884\u89C8\u8BA1\u5212\uFF0C\u518D\u4E8B\u52A1\u5316\u843D\u5730\u5E76\u5728\u76EE\u6807\u673A\u5B89\u88C5\u63D2\u4EF6\u4F9D\u8D56\u3002\u4F1A\u8BDD\u4E0E\u5DE5\u4F5C\u533A\u6587\u4EF6\u9ED8\u8BA4\u4E0D\u5305\u542B\u3002",
          "Migrate configuration and plugins together: capture, review a plan, apply transactionally, then install plugin dependencies on the target. Sessions and workspace files are excluded by default."
        )
      )
    ),
    h(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: "10px",
          marginLeft: "auto",
          minWidth: 0,
          maxWidth: "620px"
        }
      },
      toast,
      h("span", {
        style: { ...S.hint, display: "inline-flex", alignItems: "center", height: "22px", whiteSpace: "nowrap", flexShrink: 0 }
      }, `${t("\u7248\u672C", "Version")} ${status?.engineVersion ?? "\u2014"}`)
    )
  );
  const tabs = [
    ["snapshot", t("\u5FEB\u7167", "Snapshot")],
    ["sync", t("\u540C\u6B65", "Sync")],
    ["restore", t("\u6062\u590D", "Restore")],
    ["settings", t("\u8BBE\u7F6E", "Settings")]
  ];
  const tabBar = h(
    "div",
    {
      style: S.tabs,
      role: "group",
      "aria-label": t("\u914D\u7F6E\u540C\u6B65\u89C6\u56FE", "Config sync views")
    },
    ...tabs.map(([key, label]) => h("button", {
      key,
      type: "button",
      style: tab === key ? S.tabActive : S.tab,
      "aria-pressed": tab === key,
      onClick: () => {
        setTab(key);
        setMoreActionsOpen(false);
      }
    }, label))
  );
  const overview = h(
    "div",
    { style: { display: "flex", flexDirection: "column", gap: "16px" } },
    h(
      "div",
      { style: S.card },
      h("h2", { style: S.cardTitle }, t("\u5F53\u524D\u72B6\u6001", "Current state")),
      h("div", { style: S.grid }, ...summaryRows.map((row) => h(Metric, { key: row.label, label: row.label, value: row.value }))),
      status?.repoProblem ? h("div", { style: S.warn }, status.repoProblem) : null,
      !repoConfigured ? h(
        "div",
        { style: S.warn, role: "status" },
        h("div", null, t(
          "\u8FD8\u6CA1\u6709\u914D\u7F6E\u5FEB\u7167\u4ED3\u5E93\u76EE\u5F55\u3002\u8BF7\u5148\u5230\u300C\u8BBE\u7F6E\u300D\u586B\u5199 repoPath \u5E76\u4FDD\u5B58\uFF0C\u518D\u56DE\u6765\u751F\u6210\u914D\u7F6E\u5FEB\u7167\u6216\u6062\u590D\u8BA1\u5212\u3002",
          "No snapshot repository is configured. Open Settings, set repoPath and save it before capturing or building a recovery plan."
        )),
        h(
          "div",
          { style: { ...S.row, marginTop: "8px" } },
          h("button", {
            type: "button",
            style: S.btn,
            disabled: busy !== null,
            onClick: () => setTab("settings")
          }, t("\u53BB\u8BBE\u7F6E", "Open settings"))
        )
      ) : null,
      h(
        "div",
        { style: { display: "inline-flex", alignItems: "center", gap: "8px" } },
        h(
          "button",
          { type: "button", style: S.btnPrimary, disabled: busy !== null || !repoConfigured || captureGroups.length === 0, onClick: capture },
          busy === "capture" ? t("\u751F\u6210\u4E2D\u2026", "Capturing\u2026") : t("\u751F\u6210\u914D\u7F6E\u5FEB\u7167", "Generate config snapshot")
        ),
        snapshotWarnings.length > 0 ? h(
          "span",
          { style: { position: "relative", display: "inline-flex" } },
          h("button", {
            type: "button",
            style: S.warnToggle,
            "aria-expanded": warningsOpen,
            onClick: () => setWarningsOpen((previous) => !previous)
          }, t(`\u26A0 \u6293\u53D6\u8B66\u544A ${snapshotWarnings.length} \u9879`, `\u26A0 Capture warnings (${snapshotWarnings.length})`)),
          warningsOpen ? h("div", {
            role: "dialog",
            "aria-label": t("\u6293\u53D6\u8B66\u544A", "Capture warnings"),
            style: {
              position: "absolute",
              top: "calc(100% + 8px)",
              left: 0,
              zIndex: 60,
              width: "min(720px, 78vw)",
              maxHeight: "340px",
              overflowY: "auto",
              padding: "12px",
              borderRadius: "10px",
              border: "1px solid var(--dsw-alias-border-l2)",
              background: "var(--dsw-alias-bg-layer-2)",
              boxShadow: "0 10px 28px var(--dsw-alias-border-l2)"
            }
          }, h(IssueList, { issues: snapshotWarnings, tone: "warn", lang })) : null
        ) : null
      )
    ),
    h(
      "div",
      { style: S.card },
      h("h2", { style: S.cardTitle }, t("\u540C\u6B65\u8303\u56F4", "Sync scope")),
      h(
        "div",
        {
          style: {
            display: "flex",
            flexDirection: "column",
            gap: "4px",
            maxHeight: "360px",
            overflowY: "auto",
            paddingRight: "4px"
          }
        },
        ...SYNC_GROUP_OPTIONS.map((group) => {
          const details = scopeDetails[group.id] ?? [];
          const expanded = expandedScope.includes(group.id);
          const selectedItems = group.id === "profile" ? effectivePlugins : group.id === "local-plugins" ? effectiveLocalPlugins : group.id === "plugin-data" ? effectivePluginData : [];
          const toggleItem = group.id === "profile" ? togglePlugin : group.id === "local-plugins" ? toggleLocalPlugin : group.id === "plugin-data" ? togglePluginData : void 0;
          const selectedCount = details.filter((name) => selectedItems.includes(name)).length;
          const allSelected = details.length > 0 && selectedCount === details.length;
          const indeterminate = details.length > 0 && selectedCount > 0 && selectedCount < details.length;
          const parentChecked = details.length > 0 ? allSelected : syncGroups.includes(group.id);
          return h(
            "div",
            { key: group.id, style: { display: "flex", flexDirection: "column", gap: "4px", padding: "3px 0" } },
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" } },
              h("input", {
                type: "checkbox",
                checked: parentChecked,
                ref: details.length > 0 ? (element) => {
                  if (element) element.indeterminate = indeterminate;
                } : void 0,
                disabled: busy !== null,
                onChange: (event) => toggleScopeGroup(group.id, event.target.checked)
              }),
              h("span", { style: { color: "var(--dsw-alias-label-primary)" } }, lang === "zh" ? group.zh : group.en),
              details.length > 0 ? h("button", {
                type: "button",
                style: { ...S.btn, padding: "2px 8px", fontSize: "11px" },
                "aria-expanded": expanded,
                onClick: () => setExpandedScope((previous) => previous.includes(group.id) ? previous.filter((id) => id !== group.id) : [...previous, group.id])
              }, `${expanded ? "\u25BE" : "\u25B8"} ${details.length}`) : null
            ),
            expanded && details.length > 0 ? h("div", {
              style: { display: "flex", flexDirection: "column", gap: "3px", marginLeft: "22px", fontSize: "11px", color: "var(--dsw-alias-label-secondary)" }
            }, ...details.map((name) => h(
              "label",
              { key: name, style: { display: "flex", alignItems: "center", gap: "6px" } },
              h("input", {
                type: "checkbox",
                checked: selectedItems.includes(name),
                disabled: busy !== null || toggleItem === void 0,
                onChange: (event) => {
                  if (toggleItem === void 0) return;
                  toggleItem(name, event.target.checked);
                }
              }),
              h("span", { style: S.mono }, name)
            ))) : null
          );
        })
      ),
      h(
        "p",
        { style: S.hint },
        t(
          "\u4F1A\u8BDD\u3001\u9644\u4EF6\u548C\u5DE5\u4F5C\u533A\u6587\u4EF6\u59CB\u7EC8\u4E0D\u5305\u542B\u3002\u5199\u5165 Profile \u540E\u9700\u8981\u91CD\u65B0\u52A0\u8F7D\u6216\u91CD\u542F DSH\uFF1B\u9762\u677F\u663E\u793A\u201C\u6210\u529F\u201D\u4EE5 apply \u7684\u81EA\u68C0\u901A\u8FC7\u4E3A\u51C6\u3002",
          "Sessions, attachments and workspace files are always excluded. After writing profile config, reload or restart DSH; \u201CSuccess\u201D requires the apply self-check to pass."
        )
      )
    ),
    applyResult ? h(
      "div",
      { style: S.card },
      h("h2", { style: S.cardTitle }, t("\u4E0A\u6B21\u5E94\u7528\u7ED3\u679C", "Last apply result")),
      h(
        "div",
        { style: S.grid },
        h(Metric, { label: t("\u7ED3\u679C", "Result"), value: applyResult.ok ? t("\u6210\u529F", "success") : t("\u5931\u8D25", "failed") }),
        h(Metric, { label: t("Journal", "Journal"), value: applyResult.journalId || "\u2014" }),
        h(Metric, { label: t("\u5199\u5165\u6587\u4EF6", "Files applied"), value: applyResult.applied.length }),
        h(Metric, { label: t("\u5DF2\u56DE\u6EDA", "Rolled back"), value: applyResult.rolledBack ? t("\u662F", "yes") : t("\u5426", "no") }),
        h(Metric, {
          label: t("\u63D2\u4EF6\u5B89\u88C5", "Plugin install"),
          value: applyResult.install === void 0 ? t("\u672A\u6267\u884C", "not run") : applyResult.install.ok ? t("\u6210\u529F", "success") : t("\u5931\u8D25", "failed")
        })
      ),
      applyResult.error ? h("div", { style: S.error, role: "alert" }, applyResult.error) : null,
      applyResult.install?.ok === false ? h("div", { style: S.error, role: "alert" }, applyResult.install.error ?? "") : null,
      applyResult.install?.ok === false && applyResult.install.output ? h("pre", { style: S.mono }, applyResult.install.output) : null,
      applyResult.verify ? h(CheckList, { checks: applyResult.verify.checks }) : null
    ) : null
  );
  const planView = h(
    "div",
    { style: { display: "flex", flexDirection: "column", gap: "16px", flex: 1, minHeight: 0 } },
    h(
      "div",
      { style: S.card },
      h(
        "div",
        { style: S.row },
        h("h2", { style: { ...S.cardTitle, flex: 1 } }, t("\u8BA1\u5212\u9884\u89C8", "Plan preview")),
        h("button", { type: "button", style: S.btn, disabled: busy !== null || !repoConfigured, onClick: makePlan }, t("\u751F\u6210\u6062\u590D\u8BA1\u5212", "Generate recovery plan"))
      ),
      plan === void 0 ? h("p", { style: S.hint }, t("\u8FD8\u6CA1\u6709\u8BA1\u5212\u3002\u5148\u5728\u5FEB\u7167\u9875\u751F\u6210\u914D\u7F6E\u5FEB\u7167\uFF0C\u518D\u70B9\u300C\u751F\u6210\u6062\u590D\u8BA1\u5212\u300D\u3002", "No plan yet. Generate a config snapshot on the Snapshot tab first, then click Generate recovery plan.")) : h(
        React.Fragment,
        null,
        h("p", { style: S.hint }, `${plan.planId} \xB7 ${plan.manifestSnapshotId} \xB7 ${plan.createdAt}`),
        h(
          "div",
          { style: S.grid },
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
          { style: S.row },
          h("button", {
            type: "button",
            style: S.btnPrimary,
            disabled: busy !== null || planBlocked,
            "aria-describedby": planBlocked ? "config-sync-plan-blocked" : void 0,
            onClick: applyPlan
          }, busy === "apply" ? t("\u5E94\u7528\u4E2D\u2026", "Applying\u2026") : t("\u6267\u884C\u5DF2\u5BA1\u9605\u8BA1\u5212", "Apply reviewed plan")),
          planBlocked ? h("span", { id: "config-sync-plan-blocked", style: S.hint }, t("\u9009\u4E2D\u9879\u5B58\u5728\u51B2\u7A81\u6216\u963B\u585E\uFF0C\u6216\u6CA1\u6709\u9009\u4E2D\u9879\u76EE\uFF1B\u8BF7\u8C03\u6574\u52FE\u9009\u3002", "Selected entries have conflicts or blockers, or nothing is selected; adjust the selection.")) : null
        )
      )
    ),
    plan !== void 0 ? h(
      "div",
      { style: { ...S.card, flex: 1, minHeight: 0 } },
      h(
        "div",
        { style: S.row },
        h("h2", { style: { ...S.cardTitle, flex: 1 } }, t("\u8981\u6062\u590D\u7684\u5185\u5BB9", "Items to restore")),
        h(
          "label",
          { style: S.hint },
          h("input", {
            type: "checkbox",
            checked: plan.entries.length > 0 && selectedEntries.length === plan.entries.length,
            disabled: busy !== null || plan.entries.length === 0,
            onChange: (event) => setSelectedEntryIds(event.target.checked ? plan.entries.map((entry) => entry.id) : [])
          }),
          ` ${t("\u5168\u9009", "Select all")} \xB7 ${t("\u5DF2\u9009", "selected")} ${selectedEntries.length}/${plan.entries.length}`
        )
      ),
      plan.entries.length === 0 ? h("p", { style: S.hint }, t("\u8FD9\u4E2A\u8BA1\u5212\u6CA1\u6709\u6587\u4EF6\u6761\u76EE\u3002", "This plan has no file entries.")) : h(
        "div",
        { style: { flex: 1, minHeight: 0, overflow: "auto" } },
        h(
          "table",
          { style: S.table },
          h("thead", null, h(
            "tr",
            null,
            h("th", { scope: "col", style: S.th }, t("\u9009\u62E9", "Select")),
            h("th", { scope: "col", style: S.th }, t("\u52A8\u4F5C", "Action")),
            h("th", { scope: "col", style: S.th }, t("\u7EC4", "Group")),
            h("th", { scope: "col", style: S.th }, t("\u76EE\u6807", "Target")),
            h("th", { scope: "col", style: S.th }, t("\u539F\u56E0", "Reason"))
          )),
          h("tbody", null, ...plan.entries.map((entry) => h(
            "tr",
            { key: entry.id },
            h(
              "td",
              { style: S.td },
              h("input", {
                type: "checkbox",
                "aria-label": entry.relativePath,
                checked: selectedEntryIds.includes(entry.id),
                disabled: busy !== null,
                onChange: (event) => setSelectedEntryIds((previous) => {
                  const next = new Set(previous);
                  if (event.target.checked) next.add(entry.id);
                  else next.delete(entry.id);
                  return [...next];
                })
              })
            ),
            h("td", { style: S.td }, h("span", { style: badgeStyle(entry.action) }, entry.action)),
            h("td", { style: S.td }, entry.group),
            h("td", { style: S.td }, h("div", { style: S.mono }, entry.targetPath ?? `${entry.rootId}|${entry.relativePath}`)),
            h("td", { style: S.td }, entry.reason ?? "")
          )))
        )
      )
    ) : null
  );
  const gitProgressView = gitProgress === null ? null : h(
    "div",
    {
      style: S.progressBox,
      role: "status",
      "aria-live": "polite"
    },
    ...gitProgress.steps.map((step, index) => h(
      "div",
      { key: `${index}-${step.label}`, style: S.progressRow },
      step.status === "active" ? h("span", { style: S.spinner, "aria-hidden": true }) : h("span", {
        style: {
          color: step.status === "done" ? "var(--dsw-alias-state-success-primary)" : step.status === "error" ? "var(--dsw-alias-state-error-primary)" : "var(--dsw-alias-label-secondary)"
        }
      }, step.status === "done" ? "\u2713" : step.status === "error" ? "\u2715" : "\xB7"),
      h("span", {
        style: {
          color: step.status === "pending" ? "var(--dsw-alias-label-secondary)" : "var(--dsw-alias-label-primary)"
        }
      }, step.label)
    )),
    gitProgress.error ? h("div", {
      style: { color: "var(--dsw-alias-state-error-primary)", lineHeight: "18px" }
    }, gitProgress.error) : null
  );
  const syncView = h(
    "div",
    { style: { display: "flex", flexDirection: "column", gap: "16px" } },
    h(
      "div",
      { style: S.card },
      h(
        "div",
        { style: S.row },
        h("h2", { style: { ...S.cardTitle, flex: 1 } }, t("Git \u4ED3\u5E93\u72B6\u6001", "Git repository status")),
        h("button", { type: "button", style: S.btn, disabled: busy !== null, onClick: refresh }, t("\u5237\u65B0\u72B6\u6001", "Refresh status"))
      ),
      h(
        "div",
        { style: S.grid },
        h(Metric, { label: t("Git \u4ED3\u5E93", "Git repository"), value: !repoConfigured ? t("\u672A\u914D\u7F6E", "not configured") : gitStatus?.hasGit ? t("\u5DF2\u521D\u59CB\u5316", "initialized") : t("\u672A\u521D\u59CB\u5316", "not initialized") }),
        h(Metric, { label: t("\u8FDC\u7AEF", "Remote"), value: gitStatus?.remoteUrl || settings.remoteUrl || t("\u672A\u914D\u7F6E", "not configured") }),
        h(Metric, {
          label: t("\u5206\u652F", "Branch"),
          value: `${gitStatus?.currentBranch ?? gitStatus?.branch ?? settings.branch}${gitStatus && (gitStatus.ahead > 0 || gitStatus.behind > 0) ? ` \xB7 \u2191${gitStatus.ahead} \u2193${gitStatus.behind}` : ""}`
        }),
        h(Metric, { label: t("\u5DE5\u4F5C\u533A", "Working tree"), value: gitStatus?.hasGit ? gitStatus.dirty ? t("\u6709\u672A\u63D0\u4EA4\u6539\u52A8", "uncommitted changes") : t("\u5E72\u51C0", "clean") : "\u2014" }),
        h(Metric, { label: t("\u6700\u8FD1\u63D0\u4EA4", "Last commit"), value: gitStatus?.lastCommit ?? t("\u65E0", "none") })
      ),
      h(
        "div",
        { style: { ...S.row, position: "relative", alignItems: "center" } },
        h(
          "div",
          { style: { display: "inline-flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          h("button", {
            type: "button",
            style: S.btnPrimary,
            disabled: busy !== null || !repoConfigured || settings.remoteUrl.trim().length === 0,
            onClick: () => gitAction("push")
          }, busy === "git-push" ? t("\u63A8\u9001\u4E2D\u2026", "Pushing\u2026") : t("\u63A8\u9001\u5230 GitHub", "Push to GitHub")),
          h("button", {
            type: "button",
            style: S.btn,
            disabled: busy !== null || !repoConfigured || settings.remoteUrl.trim().length === 0,
            onClick: () => gitAction("pull")
          }, busy === "git-pull" ? t("\u62C9\u53D6\u4E2D\u2026", "Pulling\u2026") : t("\u4ECE GitHub \u62C9\u53D6", "Pull from GitHub"))
        ),
        h(
          "div",
          { style: { position: "relative", marginLeft: "auto" } },
          h("button", {
            type: "button",
            style: S.btn,
            disabled: busy !== null || !repoConfigured || settings.remoteUrl.trim().length === 0,
            "aria-expanded": moreActionsOpen,
            onClick: () => setMoreActionsOpen((previous) => !previous)
          }, `${t("\u66F4\u591A\u64CD\u4F5C", "More")} ${moreActionsOpen ? "\u25B4" : "\u25BE"}`),
          moreActionsOpen ? h(
            "div",
            { style: S.menu, role: "menu" },
            h("button", {
              type: "button",
              role: "menuitem",
              style: S.menuItem,
              disabled: busy !== null || !repoConfigured || settings.remoteUrl.trim().length === 0,
              onClick: () => {
                setMoreActionsOpen(false);
                gitAction("pull-push");
              }
            }, busy === "git-pull-push" ? t("\u62C9\u53D6\u63A8\u9001\u4E2D\u2026", "Pulling and pushing\u2026") : t("\u5148\u62C9\u53D6\u518D\u63A8\u9001", "Pull then push")),
            h("button", {
              type: "button",
              role: "menuitem",
              style: S.menuItemDanger,
              disabled: busy !== null || !repoConfigured || settings.remoteUrl.trim().length === 0,
              onClick: () => {
                setMoreActionsOpen(false);
                gitAction("force-push");
              }
            }, busy === "git-force-push" ? t("\u5F3A\u5236\u63A8\u9001\u4E2D\u2026", "Force pushing\u2026") : t("\u5F3A\u5236\u63A8\u9001", "Force push"))
          ) : null
        )
      ),
      gitProgressView,
      h(
        "p",
        { style: S.hint },
        t(
          "\u63A8\u9001\u4F1A\u63D0\u4EA4\u672C\u5730\u5FEB\u7167\u4ED3\u5E93\u5E76\u63A8\u9001\uFF1B\u62C9\u53D6\u53EA\u505A\u5FEB\u8FDB\uFF0C\u672C\u5730\u6709\u672A\u63D0\u4EA4\u6539\u52A8\u65F6\u4F1A\u4E2D\u6B62\u3002\u62C9\u53D6\u540E\u5230\u300C\u6062\u590D\u300D\u9875\u751F\u6210\u8BA1\u5212\u3002",
          "Push commits the local snapshot repository and pushes it. Pull only fast-forwards and stops on uncommitted local changes. Build a plan on the Restore tab after pulling."
        )
      )
    ),
    h(
      "div",
      { style: S.card },
      h("h2", { style: S.cardTitle }, t("GitHub \u540C\u6B65\u8BBE\u7F6E", "GitHub sync settings")),
      h(
        "p",
        { style: S.hint },
        t(
          "\u8FDC\u7AEF\u662F\u672C\u5730\u5FEB\u7167\u4ED3\u5E93\u7684 Git \u4ED3\u5E93\u3002\u586B GitHub \u4ED3\u5E93\u5730\u5740\u540E\u5148\u63A8\u9001\u4E00\u6B21\u5B8C\u6210\u521D\u59CB\u5316\uFF1B\u65B0\u673A\u5668\u5728\u540C\u4E00\u76EE\u5F55\u62C9\u53D6\u3002",
          "The remote is the Git repository for this local snapshot repository. Set the GitHub repository and push once to initialize; pull it into the same directory on the new machine."
        )
      ),
      !repoConfigured ? h(
        "div",
        { style: S.warn, role: "status" },
        h("div", null, t("\u8BF7\u5148\u5728\u300C\u8BBE\u7F6E\u300D\u91CC\u586B\u5199\u5FEB\u7167\u4ED3\u5E93\u76EE\u5F55 repoPath\u3002", "Set the snapshot repository directory repoPath in Settings first.")),
        h(
          "div",
          { style: { ...S.row, marginTop: "8px" } },
          h("button", { type: "button", style: S.btn, disabled: busy !== null, onClick: () => setTab("settings") }, t("\u53BB\u8BBE\u7F6E", "Open settings"))
        )
      ) : null,
      h(
        "div",
        { style: S.field },
        h("label", { style: S.label, htmlFor: "config-sync-git-remote" }, t("GitHub \u4ED3\u5E93", "GitHub repository")),
        h("input", {
          id: "config-sync-git-remote",
          name: "remoteUrl",
          type: "text",
          autoComplete: "off",
          spellCheck: false,
          disabled: busy !== null,
          style: { ...S.input, width: "100%" },
          value: settings.remoteUrl,
          placeholder: t("\u4F8B\u5982 owner/repo \u6216 https://github.com/owner/repo.git", "e.g. owner/repo or https://github.com/owner/repo.git"),
          onChange: (event) => setSettings((previous) => ({ ...previous, remoteUrl: event.target.value }))
        })
      ),
      h(
        "div",
        { style: S.field },
        h("label", { style: S.label, htmlFor: "config-sync-git-branch" }, t("\u5206\u652F", "Branch")),
        h("input", {
          id: "config-sync-git-branch",
          name: "branch",
          type: "text",
          autoComplete: "off",
          spellCheck: false,
          disabled: busy !== null,
          style: { ...S.input, width: "100%" },
          value: settings.branch,
          placeholder: "main",
          onChange: (event) => setSettings((previous) => ({ ...previous, branch: event.target.value }))
        })
      ),
      h(
        "div",
        { style: S.field },
        h("label", { style: S.label, htmlFor: "config-sync-git-key" }, t("SSH \u79C1\u94A5\u8DEF\u5F84\uFF08\u53EF\u9009\uFF09", "SSH private key path (optional)")),
        h("input", {
          id: "config-sync-git-key",
          name: "sshKeyPath",
          type: "text",
          autoComplete: "off",
          spellCheck: false,
          disabled: busy !== null,
          style: { ...S.input, width: "100%" },
          value: settings.sshKeyPath,
          placeholder: t("\u7559\u7A7A\u4F7F\u7528 ssh \u914D\u7F6E\u6216 HTTPS \u51ED\u636E\u7BA1\u7406\u5668", "Leave blank to use ssh config or the HTTPS credential manager"),
          onChange: (event) => setSettings((previous) => ({ ...previous, sshKeyPath: event.target.value }))
        })
      ),
      h(
        "div",
        { style: S.row },
        h(
          "button",
          { type: "button", style: S.btnPrimary, disabled: busy !== null, onClick: saveGitSettings },
          t("\u4FDD\u5B58 GitHub \u914D\u7F6E", "Save GitHub settings")
        )
      ),
      h(
        "p",
        { style: S.hint },
        t(
          "HTTPS \u5730\u5740\u4F7F\u7528\u7CFB\u7EDF Git \u51ED\u636E\u7BA1\u7406\u5668\uFF0C\u63D2\u4EF6\u4E0D\u4FDD\u5B58\u5BC6\u7801\u6216 token\uFF1BSSH \u53EF\u586B\u79C1\u94A5\u8DEF\u5F84\uFF0C\u7559\u7A7A\u5219\u4F7F\u7528 ssh \u914D\u7F6E\u3002",
          "HTTPS uses the system Git credential manager; the plugin does not store passwords or tokens. SSH can use a private key path, or ssh config when left blank."
        )
      )
    )
  );
  const settingsView = h(
    "div",
    { style: { display: "flex", flexDirection: "column", gap: "16px" } },
    h(
      "div",
      { style: S.card },
      h("h2", { style: S.cardTitle }, t("\u57FA\u672C\u8BBE\u7F6E", "Basic settings")),
      h(
        "p",
        { style: S.hint },
        t(
          "\u8FD9\u91CC\u7684\u8DEF\u5F84\u53EA\u4FDD\u5B58\u5728\u672C\u673A\u914D\u7F6E\uFF1B\u4FDD\u5B58\u901A\u8FC7 configEditor \u5B8C\u6210\uFF0C\u63D2\u4EF6\u53EF\u80FD\u91CD\u65B0\u52A0\u8F7D\u3002",
          "These paths are stored in local plugin configuration only. Saving uses configEditor and may reload the plugin."
        )
      ),
      ...[
        ["repoPath", t("\u5FEB\u7167\u4ED3\u5E93\u76EE\u5F55", "Snapshot repository directory")],
        ["profileName", t("Profile \u540D\u79F0", "Profile name")],
        ["dshHome", t("DSH \u914D\u7F6E\u6839\uFF08\u7559\u7A7A\u81EA\u52A8\u63A2\u6D4B\uFF09", "DSH home (blank to auto-detect)")],
        ["stateDir", t("\u672C\u5730\u72B6\u6001\u76EE\u5F55\uFF08\u7559\u7A7A\u81EA\u52A8\uFF09", "Local state directory (blank to auto)")]
      ].map(([key, label]) => {
        const inputId = `config-sync-setting-${key}`;
        return h(
          "div",
          { key, style: S.field },
          h("label", { style: S.label, htmlFor: inputId }, label),
          h("input", {
            id: inputId,
            name: key,
            type: "text",
            autoComplete: "off",
            spellCheck: false,
            disabled: busy !== null,
            style: { ...S.input, width: "100%" },
            value: settings[key] ?? "",
            placeholder: key === "repoPath" ? t("\u4F8B\u5982 D:\\dsh-config-sync-repo", "e.g. D:\\dsh-config-sync-repo") : "",
            onChange: (event) => setSettings((previous) => ({ ...previous, [key]: event.target.value }))
          }),
          key === "repoPath" ? h("p", { style: S.hint }, t("\u5FC5\u586B\uFF1A\u4FDD\u5B58\u914D\u7F6E\u5FEB\u7167\u7684\u672C\u5730\u76EE\u5F55\uFF1B\u6293\u53D6\u548C\u751F\u6210\u8BA1\u5212\u524D\u5148\u586B\u5199\u5E76\u4FDD\u5B58\u3002", "Required: local directory for configuration snapshots; fill and save it before capturing or planning.")) : null
        );
      }),
      h(
        "label",
        { style: S.row },
        h("input", {
          type: "checkbox",
          checked: settings.autoOverwrite,
          disabled: busy !== null,
          onChange: (event) => setSettings((previous) => ({ ...previous, autoOverwrite: event.target.checked }))
        }),
        h(
          "span",
          { style: S.label },
          t("\u81EA\u52A8\u8986\u76D6\u51B2\u7A81\u6587\u4EF6\uFF08\u5199\u5165\u524D\u5907\u4EFD\uFF0C\u53EF\u56DE\u6EDA\uFF09", "Automatically overwrite conflicting files (backed up and rollback-capable)")
        )
      ),
      h(
        "p",
        { style: S.hint },
        t(
          "\u5F00\u542F\u540E\uFF0C\u76EE\u6807\u673A\u5DF2\u6709\u4F46\u5185\u5BB9\u4E0D\u540C\u7684\u6587\u4EF6\u4F1A\u6309\u201C\u66F4\u65B0\u201D\u5904\u7406\u5E76\u5148\u5907\u4EFD\uFF0C\u800C\u4E0D\u662F\u4F5C\u4E3A\u51B2\u7A81\u963B\u6B62\u8BA1\u5212\uFF1B\u5173\u95ED\u65F6\u51B2\u7A81\u5FC5\u987B\u4EBA\u5DE5\u5904\u7406\u3002",
          "When enabled, existing files with different content are planned as updates with backups instead of blocking conflicts. When disabled, conflicts require manual handling."
        )
      ),
      h(
        "div",
        { style: S.row },
        h("button", { type: "button", style: S.btnPrimary, disabled: busy !== null, onClick: saveSettings }, t("\u4FDD\u5B58\u8BBE\u7F6E", "Save settings"))
      )
    ),
    h(
      "div",
      { style: S.card },
      h("h2", { style: S.cardTitle }, t("\u672C\u673A\u6839\u6620\u5C04", "Local root mappings")),
      h(
        "p",
        { style: S.hint },
        t(
          "\u6E05\u5355\u53EA\u4FDD\u5B58 rootId \u4E0E\u76F8\u5BF9\u8DEF\u5F84\uFF1B\u65E0\u6CD5\u6620\u5C04\u6216\u672A\u786E\u8BA4\u7684\u6839\u4F1A\u963B\u6B62\u5199\u5165\uFF0C\u4E0D\u4F1A\u6298\u53E0\u6210\u522B\u7684\u8DEF\u5F84\u3002",
          "Manifests store only rootId and relative paths. Unmapped or unconfirmed roots block writes instead of collapsing to another path."
        )
      ),
      h(
        "p",
        { style: S.hint },
        t(
          "dshHome \u4E0E profileRoot \u968F\u4E0A\u9762\u7684 dshHome / profileName \u66F4\u65B0\uFF1BagentsHome \u6765\u81EA DSH_AGENTS_HOME \u6216 ~/.agents\u3002",
          "dshHome and profileRoot follow dshHome / profileName above; agentsHome comes from DSH_AGENTS_HOME or ~/.agents."
        )
      ),
      h(
        "div",
        { style: { overflowX: "auto" } },
        h(
          "table",
          { style: S.table, "aria-label": t("\u672C\u673A\u6839\u6620\u5C04\u8868", "Local root mapping table") },
          h("thead", null, h(
            "tr",
            null,
            h("th", { scope: "col", style: S.th }, "rootId"),
            h("th", { scope: "col", style: S.th }, t("\u672C\u673A\u8DEF\u5F84", "Local path")),
            h("th", { scope: "col", style: S.th }, t("\u786E\u8BA4", "Confirmed"))
          )),
          h("tbody", null, ...(status?.roots ?? []).map((root) => h(
            "tr",
            { key: root.id },
            h("td", { style: S.td }, h("span", { style: S.mono }, root.id)),
            h("td", { style: S.td }, h("span", { style: S.mono }, root.path)),
            h("td", { style: S.td }, root.confirmed ? t("\u5DF2\u786E\u8BA4", "yes") : t("\u672A\u786E\u8BA4", "no"))
          )))
        )
      )
    )
  );
  const conflictDialog = gitConflict === null ? null : h(
    "div",
    {
      style: {
        position: "fixed",
        inset: 0,
        zIndex: 1e3,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        background: "rgba(0, 0, 0, 0.35)"
      }
    },
    h(
      "div",
      {
        role: "dialog",
        "aria-modal": true,
        "aria-label": t("\u63A8\u9001\u51B2\u7A81", "Push conflict"),
        style: {
          width: "min(480px, 92vw)",
          padding: "20px",
          borderRadius: "12px",
          border: "1px solid var(--dsw-alias-border-l2)",
          background: "var(--dsw-alias-bg-layer-2)",
          boxShadow: "0 12px 36px rgba(0, 0, 0, 0.3)",
          display: "flex",
          flexDirection: "column",
          gap: "12px"
        }
      },
      h("h2", { style: S.cardTitle }, t("\u63A8\u9001\u51B2\u7A81", "Push conflict")),
      h("p", { style: { margin: 0, fontSize: "13px", lineHeight: "20px" } }, gitConflict),
      h(
        "div",
        { style: { display: "flex", justifyContent: "flex-end" } },
        h("button", { type: "button", style: S.btnPrimary, onClick: () => setGitConflict(null) }, t("\u77E5\u9053\u4E86", "OK"))
      )
    )
  );
  return h(
    "div",
    { style: S.page, "aria-busy": busy !== null },
    h("style", null, "@keyframes dsh-config-sync-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}"),
    header,
    tabBar,
    conflictDialog,
    h(
      "div",
      {
        style: {
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          display: "flex",
          flexDirection: "column",
          gap: "16px"
        }
      },
      tab === "snapshot" ? overview : null,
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
        label: () => {
          const lang = detectLang(ctx);
          return lang === "zh" ? "\u914D\u7F6E\u540C\u6B65" : "Config sync";
        }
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
