import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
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

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/identity.js"(exports) {
    "use strict";
    var ALIAS = Symbol.for("yaml.alias");
    var DOC = Symbol.for("yaml.document");
    var MAP = Symbol.for("yaml.map");
    var PAIR = Symbol.for("yaml.pair");
    var SCALAR = Symbol.for("yaml.scalar");
    var SEQ = Symbol.for("yaml.seq");
    var NODE_TYPE = Symbol.for("yaml.node.type");
    var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
    var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
    var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
    var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
    var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
    var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
    function isCollection(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case MAP:
          case SEQ:
            return true;
        }
      return false;
    }
    function isNode(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case ALIAS:
          case MAP:
          case SCALAR:
          case SEQ:
            return true;
        }
      return false;
    }
    var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;
    exports.ALIAS = ALIAS;
    exports.DOC = DOC;
    exports.MAP = MAP;
    exports.NODE_TYPE = NODE_TYPE;
    exports.PAIR = PAIR;
    exports.SCALAR = SCALAR;
    exports.SEQ = SEQ;
    exports.hasAnchor = hasAnchor;
    exports.isAlias = isAlias;
    exports.isCollection = isCollection;
    exports.isDocument = isDocument;
    exports.isMap = isMap;
    exports.isNode = isNode;
    exports.isPair = isPair;
    exports.isScalar = isScalar;
    exports.isSeq = isSeq;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/visit.js
var require_visit = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/visit.js"(exports) {
    "use strict";
    var identity = require_identity();
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove node");
    function visit(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        visit_(null, node, visitor_, Object.freeze([]));
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    function visit_(key, node, visitor, path) {
      const ctrl = callVisitor(key, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visit_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = visit_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = visit_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = visit_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    async function visitAsync(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        await visitAsync_(null, node, visitor_, Object.freeze([]));
    }
    visitAsync.BREAK = BREAK;
    visitAsync.SKIP = SKIP;
    visitAsync.REMOVE = REMOVE;
    async function visitAsync_(key, node, visitor, path) {
      const ctrl = await callVisitor(key, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visitAsync_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = await visitAsync_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = await visitAsync_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = await visitAsync_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    function initVisitor(visitor) {
      if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
        return Object.assign({
          Alias: visitor.Node,
          Map: visitor.Node,
          Scalar: visitor.Node,
          Seq: visitor.Node
        }, visitor.Value && {
          Map: visitor.Value,
          Scalar: visitor.Value,
          Seq: visitor.Value
        }, visitor.Collection && {
          Map: visitor.Collection,
          Seq: visitor.Collection
        }, visitor);
      }
      return visitor;
    }
    function callVisitor(key, node, visitor, path) {
      if (typeof visitor === "function")
        return visitor(key, node, path);
      if (identity.isMap(node))
        return visitor.Map?.(key, node, path);
      if (identity.isSeq(node))
        return visitor.Seq?.(key, node, path);
      if (identity.isPair(node))
        return visitor.Pair?.(key, node, path);
      if (identity.isScalar(node))
        return visitor.Scalar?.(key, node, path);
      if (identity.isAlias(node))
        return visitor.Alias?.(key, node, path);
      return void 0;
    }
    function replaceNode(key, path, node) {
      const parent = path[path.length - 1];
      if (identity.isCollection(parent)) {
        parent.items[key] = node;
      } else if (identity.isPair(parent)) {
        if (key === "key")
          parent.key = node;
        else
          parent.value = node;
      } else if (identity.isDocument(parent)) {
        parent.contents = node;
      } else {
        const pt = identity.isAlias(parent) ? "alias" : "scalar";
        throw new Error(`Cannot replace node with ${pt} parent`);
      }
    }
    exports.visit = visit;
    exports.visitAsync = visitAsync;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/directives.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    var escapeChars = {
      "!": "%21",
      ",": "%2C",
      "[": "%5B",
      "]": "%5D",
      "{": "%7B",
      "}": "%7D"
    };
    var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
    var Directives = class _Directives {
      constructor(yaml, tags) {
        this.docStart = null;
        this.docEnd = false;
        this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
        this.tags = Object.assign({}, _Directives.defaultTags, tags);
      }
      clone() {
        const copy = new _Directives(this.yaml, this.tags);
        copy.docStart = this.docStart;
        return copy;
      }
      /**
       * During parsing, get a Directives instance for the current document and
       * update the stream state according to the current version's spec.
       */
      atDocument() {
        const res = new _Directives(this.yaml, this.tags);
        switch (this.yaml.version) {
          case "1.1":
            this.atNextDocument = true;
            break;
          case "1.2":
            this.atNextDocument = false;
            this.yaml = {
              explicit: _Directives.defaultYaml.explicit,
              version: "1.2"
            };
            this.tags = Object.assign({}, _Directives.defaultTags);
            break;
        }
        return res;
      }
      /**
       * @param onError - May be called even if the action was successful
       * @returns `true` on success
       */
      add(line, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line.trim().split(/[ \t]+/);
        const name = parts.shift();
        switch (name) {
          case "%TAG": {
            if (parts.length !== 2) {
              onError(0, "%TAG directive should contain exactly two parts");
              if (parts.length < 2)
                return false;
            }
            const [handle, prefix] = parts;
            this.tags[handle] = prefix;
            return true;
          }
          case "%YAML": {
            this.yaml.explicit = true;
            if (parts.length !== 1) {
              onError(0, "%YAML directive should contain exactly one part");
              return false;
            }
            const [version] = parts;
            if (version === "1.1" || version === "1.2") {
              this.yaml.version = version;
              return true;
            } else {
              const isValid = /^\d+\.\d+$/.test(version);
              onError(6, `Unsupported YAML version ${version}`, isValid);
              return false;
            }
          }
          default:
            onError(0, `Unknown directive ${name}`, true);
            return false;
        }
      }
      /**
       * Resolves a tag, matching handles to those defined in %TAG directives.
       *
       * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
       *   `'!local'` tag, or `null` if unresolvable.
       */
      tagName(source, onError) {
        if (source === "!")
          return "!";
        if (source[0] !== "!") {
          onError(`Not a valid tag: ${source}`);
          return null;
        }
        if (source[1] === "<") {
          const verbatim = source.slice(2, -1);
          if (verbatim === "!" || verbatim === "!!") {
            onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
            return null;
          }
          if (source[source.length - 1] !== ">")
            onError("Verbatim tags must end with a >");
          return verbatim;
        }
        const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
        if (!suffix)
          onError(`The ${source} tag has no suffix`);
        const prefix = this.tags[handle];
        if (prefix) {
          try {
            return prefix + decodeURIComponent(suffix);
          } catch (error) {
            onError(String(error));
            return null;
          }
        }
        if (handle === "!")
          return source;
        onError(`Could not resolve tag: ${source}`);
        return null;
      }
      /**
       * Given a fully resolved tag, returns its printable string form,
       * taking into account current tag prefixes and defaults.
       */
      tagString(tag) {
        for (const [handle, prefix] of Object.entries(this.tags)) {
          if (tag.startsWith(prefix))
            return handle + escapeTagName(tag.substring(prefix.length));
        }
        return tag[0] === "!" ? tag : `!<${tag}>`;
      }
      toString(doc) {
        const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
        const tagEntries = Object.entries(this.tags);
        let tagNames;
        if (doc && tagEntries.length > 0 && identity.isNode(doc.contents)) {
          const tags = {};
          visit.visit(doc.contents, (_key, node) => {
            if (identity.isNode(node) && node.tag)
              tags[node.tag] = true;
          });
          tagNames = Object.keys(tags);
        } else
          tagNames = [];
        for (const [handle, prefix] of tagEntries) {
          if (handle === "!!" && prefix === "tag:yaml.org,2002:")
            continue;
          if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
            lines.push(`%TAG ${handle} ${prefix}`);
        }
        return lines.join("\n");
      }
    };
    Directives.defaultYaml = { explicit: false, version: "1.2" };
    Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
    exports.Directives = Directives;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/anchors.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    function anchorIsValid(anchor) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
        const sa = JSON.stringify(anchor);
        const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
        throw new Error(msg);
      }
      return true;
    }
    function anchorNames(root) {
      const anchors = /* @__PURE__ */ new Set();
      visit.visit(root, {
        Value(_key, node) {
          if (node.anchor)
            anchors.add(node.anchor);
        }
      });
      return anchors;
    }
    function findNewAnchor(prefix, exclude) {
      for (let i = 1; true; ++i) {
        const name = `${prefix}${i}`;
        if (!exclude.has(name))
          return name;
      }
    }
    function createNodeAnchors(doc, prefix) {
      const aliasObjects = [];
      const sourceObjects = /* @__PURE__ */ new Map();
      let prevAnchors = null;
      return {
        onAnchor: (source) => {
          aliasObjects.push(source);
          prevAnchors ?? (prevAnchors = anchorNames(doc));
          const anchor = findNewAnchor(prefix, prevAnchors);
          prevAnchors.add(anchor);
          return anchor;
        },
        /**
         * With circular references, the source node is only resolved after all
         * of its child nodes are. This is why anchors are set only after all of
         * the nodes have been created.
         */
        setAnchors: () => {
          for (const source of aliasObjects) {
            const ref = sourceObjects.get(source);
            if (typeof ref === "object" && ref.anchor && (identity.isScalar(ref.node) || identity.isCollection(ref.node))) {
              ref.node.anchor = ref.anchor;
            } else {
              const error = new Error("Failed to resolve repeated object (this should not happen)");
              error.source = source;
              throw error;
            }
          }
        },
        sourceObjects
      };
    }
    exports.anchorIsValid = anchorIsValid;
    exports.anchorNames = anchorNames;
    exports.createNodeAnchors = createNodeAnchors;
    exports.findNewAnchor = findNewAnchor;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/applyReviver.js"(exports) {
    "use strict";
    function applyReviver(reviver, obj, key, val) {
      if (val && typeof val === "object") {
        if (Array.isArray(val)) {
          for (let i = 0, len = val.length; i < len; ++i) {
            const v0 = val[i];
            const v1 = applyReviver(reviver, val, String(i), v0);
            if (v1 === void 0)
              delete val[i];
            else if (v1 !== v0)
              val[i] = v1;
          }
        } else if (val instanceof Map) {
          for (const k of Array.from(val.keys())) {
            const v0 = val.get(k);
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              val.delete(k);
            else if (v1 !== v0)
              val.set(k, v1);
          }
        } else if (val instanceof Set) {
          for (const v0 of Array.from(val)) {
            const v1 = applyReviver(reviver, val, v0, v0);
            if (v1 === void 0)
              val.delete(v0);
            else if (v1 !== v0) {
              val.delete(v0);
              val.add(v1);
            }
          }
        } else {
          for (const [k, v0] of Object.entries(val)) {
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              delete val[k];
            else if (v1 !== v0)
              val[k] = v1;
          }
        }
      }
      return reviver.call(obj, key, val);
    }
    exports.applyReviver = applyReviver;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/toJS.js"(exports) {
    "use strict";
    var identity = require_identity();
    function toJS(value, arg, ctx) {
      if (Array.isArray(value))
        return value.map((v, i) => toJS(v, String(i), ctx));
      if (value && typeof value.toJSON === "function") {
        if (!ctx || !identity.hasAnchor(value))
          return value.toJSON(arg, ctx);
        const data = { aliasCount: 0, count: 1, res: void 0 };
        ctx.anchors.set(value, data);
        ctx.onCreate = (res2) => {
          data.res = res2;
          delete ctx.onCreate;
        };
        const res = value.toJSON(arg, ctx);
        if (ctx.onCreate)
          ctx.onCreate(res);
        return res;
      }
      if (typeof value === "bigint" && !ctx?.keep)
        return Number(value);
      return value;
    }
    exports.toJS = toJS;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Node.js"(exports) {
    "use strict";
    var applyReviver = require_applyReviver();
    var identity = require_identity();
    var toJS = require_toJS();
    var NodeBase = class {
      constructor(type) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: type });
      }
      /** Create a copy of this node.  */
      clone() {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** A plain JavaScript representation of this node. */
      toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        if (!identity.isDocument(doc))
          throw new TypeError("A document argument is required");
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc,
          keep: true,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this, "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
    };
    exports.NodeBase = NodeBase;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Alias.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var visit = require_visit();
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var Alias = class extends Node.NodeBase {
      constructor(source) {
        super(identity.ALIAS);
        this.source = source;
        Object.defineProperty(this, "tag", {
          set() {
            throw new Error("Alias nodes cannot have tags");
          }
        });
      }
      /**
       * Resolve the value of this alias within `doc`, finding the last
       * instance of the `source` anchor before this node.
       */
      resolve(doc, ctx) {
        if (ctx?.maxAliasCount === 0)
          throw new ReferenceError("Alias resolution is disabled");
        let nodes;
        if (ctx?.aliasResolveCache) {
          nodes = ctx.aliasResolveCache;
        } else {
          nodes = [];
          visit.visit(doc, {
            Node: (_key, node) => {
              if (identity.isAlias(node) || identity.hasAnchor(node))
                nodes.push(node);
            }
          });
          if (ctx)
            ctx.aliasResolveCache = nodes;
        }
        let found = void 0;
        for (const node of nodes) {
          if (node === this)
            break;
          if (node.anchor === this.source)
            found = node;
        }
        if (found && ctx) {
          const { anchors: anchors2, doc: doc2, maxAliasCount } = ctx;
          let data = anchors2.get(found);
          if (!data) {
            toJS.toJS(found, null, ctx);
            data = anchors2.get(found);
          }
          if (data?.res === void 0) {
            const msg = "This should not happen: Alias anchor was not resolved?";
            throw new ReferenceError(msg);
          }
          if (maxAliasCount >= 0) {
            data.count += 1;
            if (data.aliasCount === 0)
              data.aliasCount = getAliasCount(doc2, found, anchors2);
            if (data.count * data.aliasCount > maxAliasCount) {
              const msg = "Excessive alias count indicates a resource exhaustion attack";
              throw new ReferenceError(msg);
            }
          }
        }
        return found;
      }
      toJSON(_arg, ctx) {
        if (!ctx)
          return { source: this.source };
        const source = this.resolve(ctx.doc, ctx);
        if (!source) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new ReferenceError(msg);
        }
        return ctx.anchors.get(source).res;
      }
      toString(ctx, _onComment, _onChompKeep) {
        const src = `*${this.source}`;
        if (ctx) {
          anchors.anchorIsValid(this.source);
          if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
            const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
            throw new Error(msg);
          }
          if (ctx.implicitKey)
            return `${src} `;
        }
        return src;
      }
    };
    function getAliasCount(doc, node, anchors2) {
      if (identity.isAlias(node)) {
        const source = node.resolve(doc);
        const anchor = anchors2 && source && anchors2.get(source);
        return anchor ? anchor.count * anchor.aliasCount : 0;
      } else if (identity.isCollection(node)) {
        let count = 0;
        for (const item of node.items) {
          const c = getAliasCount(doc, item, anchors2);
          if (c > count)
            count = c;
        }
        return count;
      } else if (identity.isPair(node)) {
        const kc = getAliasCount(doc, node.key, anchors2);
        const vc = getAliasCount(doc, node.value, anchors2);
        return Math.max(kc, vc);
      }
      return 1;
    }
    exports.Alias = Alias;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
    var Scalar = class extends Node.NodeBase {
      constructor(value) {
        super(identity.SCALAR);
        this.value = value;
      }
      toJSON(arg, ctx) {
        return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
      }
      toString() {
        return String(this.value);
      }
    };
    Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
    Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
    Scalar.PLAIN = "PLAIN";
    Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
    Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
    exports.Scalar = Scalar;
    exports.isScalarValue = isScalarValue;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/createNode.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var defaultTagPrefix = "tag:yaml.org,2002:";
    function findTagObject(value, tagName, tags) {
      if (tagName) {
        const match = tags.filter((t) => t.tag === tagName);
        const tagObj = match.find((t) => !t.format) ?? match[0];
        if (!tagObj)
          throw new Error(`Tag ${tagName} not found`);
        return tagObj;
      }
      return tags.find((t) => t.identify?.(value) && !t.format);
    }
    function createNode(value, tagName, ctx) {
      if (identity.isDocument(value))
        value = value.contents;
      if (identity.isNode(value))
        return value;
      if (identity.isPair(value)) {
        const map = ctx.schema[identity.MAP].createNode?.(ctx.schema, null, ctx);
        map.items.push(value);
        return map;
      }
      if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
        value = value.valueOf();
      }
      const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
      let ref = void 0;
      if (aliasDuplicateObjects && value && typeof value === "object") {
        ref = sourceObjects.get(value);
        if (ref) {
          ref.anchor ?? (ref.anchor = onAnchor(value));
          return new Alias.Alias(ref.anchor);
        } else {
          ref = { anchor: null, node: null };
          sourceObjects.set(value, ref);
        }
      }
      if (tagName?.startsWith("!!"))
        tagName = defaultTagPrefix + tagName.slice(2);
      let tagObj = findTagObject(value, tagName, schema.tags);
      if (!tagObj) {
        if (value && typeof value.toJSON === "function") {
          value = value.toJSON();
        }
        if (!value || typeof value !== "object") {
          const node2 = new Scalar.Scalar(value);
          if (ref)
            ref.node = node2;
          return node2;
        }
        tagObj = value instanceof Map ? schema[identity.MAP] : Symbol.iterator in Object(value) ? schema[identity.SEQ] : schema[identity.MAP];
      }
      if (onTagObj) {
        onTagObj(tagObj);
        delete ctx.onTagObj;
      }
      const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
      if (tagName)
        node.tag = tagName;
      else if (!tagObj.default)
        node.tag = tagObj.tag;
      if (ref)
        ref.node = node;
      return node;
    }
    exports.createNode = createNode;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Collection.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var identity = require_identity();
    var Node = require_Node();
    function collectionFromPath(schema, path, value) {
      let v = value;
      for (let i = path.length - 1; i >= 0; --i) {
        const k = path[i];
        if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
          const a = [];
          a[k] = v;
          v = a;
        } else {
          v = /* @__PURE__ */ new Map([[k, v]]);
        }
      }
      return createNode.createNode(v, void 0, {
        aliasDuplicateObjects: false,
        keepUndefined: false,
        onAnchor: () => {
          throw new Error("This should not happen, please report a bug.");
        },
        schema,
        sourceObjects: /* @__PURE__ */ new Map()
      });
    }
    var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
    var Collection = class extends Node.NodeBase {
      constructor(type, schema) {
        super(type);
        Object.defineProperty(this, "schema", {
          value: schema,
          configurable: true,
          enumerable: false,
          writable: true
        });
      }
      /**
       * Create a copy of this collection.
       *
       * @param schema - If defined, overwrites the original's schema
       */
      clone(schema) {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (schema)
          copy.schema = schema;
        copy.items = copy.items.map((it) => identity.isNode(it) || identity.isPair(it) ? it.clone(schema) : it);
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /**
       * Adds a value to the collection. For `!!map` and `!!omap` the value must
       * be a Pair instance or a `{ key, value }` object, which may not have a key
       * that already exists in the map.
       */
      addIn(path, value) {
        if (isEmptyPath(path))
          this.add(value);
        else {
          const [key, ...rest] = path;
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.addIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
      /**
       * Removes a value from the collection.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.delete(key);
        const node = this.get(key, true);
        if (identity.isCollection(node))
          return node.deleteIn(rest);
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        const [key, ...rest] = path;
        const node = this.get(key, true);
        if (rest.length === 0)
          return !keepScalar && identity.isScalar(node) ? node.value : node;
        else
          return identity.isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
      }
      hasAllNullValues(allowScalar) {
        return this.items.every((node) => {
          if (!identity.isPair(node))
            return false;
          const n = node.value;
          return n == null || allowScalar && identity.isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
        });
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       */
      hasIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.has(key);
        const node = this.get(key, true);
        return identity.isCollection(node) ? node.hasIn(rest) : false;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        const [key, ...rest] = path;
        if (rest.length === 0) {
          this.set(key, value);
        } else {
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.setIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
    };
    exports.Collection = Collection;
    exports.collectionFromPath = collectionFromPath;
    exports.isEmptyPath = isEmptyPath;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyComment.js"(exports) {
    "use strict";
    var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
    function indentComment(comment, indent) {
      if (/^\n+$/.test(comment))
        return comment.substring(1);
      return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
    }
    var lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;
    exports.indentComment = indentComment;
    exports.lineComment = lineComment;
    exports.stringifyComment = stringifyComment;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/foldFlowLines.js"(exports) {
    "use strict";
    var FOLD_FLOW = "flow";
    var FOLD_BLOCK = "block";
    var FOLD_QUOTED = "quoted";
    function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
      if (!lineWidth || lineWidth < 0)
        return text;
      if (lineWidth < minContentWidth)
        minContentWidth = 0;
      const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
      if (text.length <= endStep)
        return text;
      const folds = [];
      const escapedFolds = {};
      let end = lineWidth - indent.length;
      if (typeof indentAtStart === "number") {
        if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
          folds.push(0);
        else
          end = lineWidth - indentAtStart;
      }
      let split = void 0;
      let prev = void 0;
      let overflow = false;
      let i = -1;
      let escStart = -1;
      let escEnd = -1;
      if (mode === FOLD_BLOCK) {
        i = consumeMoreIndentedLines(text, i, indent.length);
        if (i !== -1)
          end = i + endStep;
      }
      for (let ch; ch = text[i += 1]; ) {
        if (mode === FOLD_QUOTED && ch === "\\") {
          escStart = i;
          switch (text[i + 1]) {
            case "x":
              i += 3;
              break;
            case "u":
              i += 5;
              break;
            case "U":
              i += 9;
              break;
            default:
              i += 1;
          }
          escEnd = i;
        }
        if (ch === "\n") {
          if (mode === FOLD_BLOCK)
            i = consumeMoreIndentedLines(text, i, indent.length);
          end = i + indent.length + endStep;
          split = void 0;
        } else {
          if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
            const next = text[i + 1];
            if (next && next !== " " && next !== "\n" && next !== "	")
              split = i;
          }
          if (i >= end) {
            if (split) {
              folds.push(split);
              end = split + endStep;
              split = void 0;
            } else if (mode === FOLD_QUOTED) {
              while (prev === " " || prev === "	") {
                prev = ch;
                ch = text[i += 1];
                overflow = true;
              }
              const j = i > escEnd + 1 ? i - 2 : escStart - 1;
              if (escapedFolds[j])
                return text;
              folds.push(j);
              escapedFolds[j] = true;
              end = j + endStep;
              split = void 0;
            } else {
              overflow = true;
            }
          }
        }
        prev = ch;
      }
      if (overflow && onOverflow)
        onOverflow();
      if (folds.length === 0)
        return text;
      if (onFold)
        onFold();
      let res = text.slice(0, folds[0]);
      for (let i2 = 0; i2 < folds.length; ++i2) {
        const fold = folds[i2];
        const end2 = folds[i2 + 1] || text.length;
        if (fold === 0)
          res = `
${indent}${text.slice(0, end2)}`;
        else {
          if (mode === FOLD_QUOTED && escapedFolds[fold])
            res += `${text[fold]}\\`;
          res += `
${indent}${text.slice(fold + 1, end2)}`;
        }
      }
      return res;
    }
    function consumeMoreIndentedLines(text, i, indent) {
      let end = i;
      let start = i + 1;
      let ch = text[start];
      while (ch === " " || ch === "	") {
        if (i < start + indent) {
          ch = text[++i];
        } else {
          do {
            ch = text[++i];
          } while (ch && ch !== "\n");
          end = i;
          start = i + 1;
          ch = text[start];
        }
      }
      return end;
    }
    exports.FOLD_BLOCK = FOLD_BLOCK;
    exports.FOLD_FLOW = FOLD_FLOW;
    exports.FOLD_QUOTED = FOLD_QUOTED;
    exports.foldFlowLines = foldFlowLines;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyString.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var foldFlowLines = require_foldFlowLines();
    var getFoldOptions = (ctx, isBlock) => ({
      indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
      lineWidth: ctx.options.lineWidth,
      minContentWidth: ctx.options.minContentWidth
    });
    var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
    function lineLengthOverLimit(str, lineWidth, indentLength) {
      if (!lineWidth || lineWidth < 0)
        return false;
      const limit = lineWidth - indentLength;
      const strLen = str.length;
      if (strLen <= limit)
        return false;
      for (let i = 0, start = 0; i < strLen; ++i) {
        if (str[i] === "\n") {
          if (i - start > limit)
            return true;
          start = i + 1;
          if (strLen - start <= limit)
            return false;
        }
      }
      return true;
    }
    function doubleQuotedString(value, ctx) {
      const json = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str = "";
      let start = 0;
      for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
        if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
          str += json.slice(start, i) + "\\ ";
          i += 1;
          start = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json[i + 1]) {
            case "u":
              {
                str += json.slice(start, i);
                const code = json.substr(i + 2, 4);
                switch (code) {
                  case "0000":
                    str += "\\0";
                    break;
                  case "0007":
                    str += "\\a";
                    break;
                  case "000b":
                    str += "\\v";
                    break;
                  case "001b":
                    str += "\\e";
                    break;
                  case "0085":
                    str += "\\N";
                    break;
                  case "00a0":
                    str += "\\_";
                    break;
                  case "2028":
                    str += "\\L";
                    break;
                  case "2029":
                    str += "\\P";
                    break;
                  default:
                    if (code.substr(0, 2) === "00")
                      str += "\\x" + code.substr(2);
                    else
                      str += json.substr(i, 6);
                }
                i += 5;
                start = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
                i += 1;
              } else {
                str += json.slice(start, i) + "\n\n";
                while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                  str += "\n";
                  i += 2;
                }
                str += indent;
                if (json[i + 2] === " ")
                  str += "\\";
                i += 1;
                start = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str = start ? str + json.slice(start) : json;
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
    }
    function singleQuotedString(value, ctx) {
      if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
        return doubleQuotedString(value, ctx);
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
      return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function quotedString(value, ctx) {
      const { singleQuote } = ctx.options;
      let qs;
      if (singleQuote === false)
        qs = doubleQuotedString;
      else {
        const hasDouble = value.includes('"');
        const hasSingle = value.includes("'");
        if (hasDouble && !hasSingle)
          qs = singleQuotedString;
        else if (hasSingle && !hasDouble)
          qs = doubleQuotedString;
        else
          qs = singleQuote ? singleQuotedString : doubleQuotedString;
      }
      return qs(value, ctx);
    }
    var blockEndNewlines;
    try {
      blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
    } catch {
      blockEndNewlines = /\n+(?!\n|$)/g;
    }
    function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
      const { blockQuote, commentString, lineWidth } = ctx.options;
      if (!blockQuote || /\n[\t ]+$/.test(value)) {
        return quotedString(value, ctx);
      }
      const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
      const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal ? "|\n" : ">\n";
      let chomp;
      let endStart;
      for (endStart = value.length; endStart > 0; --endStart) {
        const ch = value[endStart - 1];
        if (ch !== "\n" && ch !== "	" && ch !== " ")
          break;
      }
      let end = value.substring(endStart);
      const endNlPos = end.indexOf("\n");
      if (endNlPos === -1) {
        chomp = "-";
      } else if (value === end || endNlPos !== end.length - 1) {
        chomp = "+";
        if (onChompKeep)
          onChompKeep();
      } else {
        chomp = "";
      }
      if (end) {
        value = value.slice(0, -end.length);
        if (end[end.length - 1] === "\n")
          end = end.slice(0, -1);
        end = end.replace(blockEndNewlines, `$&${indent}`);
      }
      let startWithSpace = false;
      let startEnd;
      let startNlPos = -1;
      for (startEnd = 0; startEnd < value.length; ++startEnd) {
        const ch = value[startEnd];
        if (ch === " ")
          startWithSpace = true;
        else if (ch === "\n")
          startNlPos = startEnd;
        else
          break;
      }
      let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
      if (start) {
        value = value.substring(start.length);
        start = start.replace(/\n+/g, `$&${indent}`);
      }
      const indentSize = indent ? "2" : "1";
      let header = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body = foldFlowLines.foldFlowLines(`${start}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header}
${indent}${body}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header}
${indent}${start}${value}${end}`;
    }
    function plainString(item, ctx, onComment, onChompKeep) {
      const { type, value } = item;
      const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
      if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
        return quotedString(value, ctx);
      }
      if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
        return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
      }
      if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) {
        return blockString(item, ctx, onComment, onChompKeep);
      }
      if (containsDocumentMarker(value)) {
        if (indent === "") {
          ctx.forceBlockIndent = true;
          return blockString(item, ctx, onComment, onChompKeep);
        } else if (implicitKey && indent === indentStep) {
          return quotedString(value, ctx);
        }
      }
      const str = value.replace(/\n+/g, `$&
${indent}`);
      if (actualString) {
        const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
        const { compat, tags } = ctx.doc.schema;
        if (tags.some(test) || compat?.some(test))
          return quotedString(value, ctx);
      }
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function stringifyString(item, ctx, onComment, onChompKeep) {
      const { implicitKey, inFlow } = ctx;
      const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
      let { type } = item;
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
          type = Scalar.Scalar.QUOTE_DOUBLE;
      }
      const _stringify = (_type) => {
        switch (_type) {
          case Scalar.Scalar.BLOCK_FOLDED:
          case Scalar.Scalar.BLOCK_LITERAL:
            return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
          case Scalar.Scalar.QUOTE_DOUBLE:
            return doubleQuotedString(ss.value, ctx);
          case Scalar.Scalar.QUOTE_SINGLE:
            return singleQuotedString(ss.value, ctx);
          case Scalar.Scalar.PLAIN:
            return plainString(ss, ctx, onComment, onChompKeep);
          default:
            return null;
        }
      };
      let res = _stringify(type);
      if (res === null) {
        const { defaultKeyType, defaultStringType } = ctx.options;
        const t = implicitKey && defaultKeyType || defaultStringType;
        res = _stringify(t);
        if (res === null)
          throw new Error(`Unsupported default string type ${t}`);
      }
      return res;
    }
    exports.stringifyString = stringifyString;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringify.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var identity = require_identity();
    var stringifyComment = require_stringifyComment();
    var stringifyString = require_stringifyString();
    function createStringifyContext(doc, options) {
      const opt = Object.assign({
        blockQuote: true,
        commentString: stringifyComment.stringifyComment,
        defaultKeyType: null,
        defaultStringType: "PLAIN",
        directives: null,
        doubleQuotedAsJSON: false,
        doubleQuotedMinMultiLineLength: 40,
        falseStr: "false",
        flowCollectionPadding: true,
        indentSeq: true,
        lineWidth: 80,
        minContentWidth: 20,
        nullStr: "null",
        simpleKeys: false,
        singleQuote: null,
        trailingComma: false,
        trueStr: "true",
        verifyAliasOrder: true
      }, doc.schema.toStringOptions, options);
      let inFlow;
      switch (opt.collectionStyle) {
        case "block":
          inFlow = false;
          break;
        case "flow":
          inFlow = true;
          break;
        default:
          inFlow = null;
      }
      return {
        anchors: /* @__PURE__ */ new Set(),
        doc,
        flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
        inFlow,
        options: opt
      };
    }
    function getTagObject(tags, item) {
      if (item.tag) {
        const match = tags.filter((t) => t.tag === item.tag);
        if (match.length > 0)
          return match.find((t) => t.format === item.format) ?? match[0];
      }
      let tagObj = void 0;
      let obj;
      if (identity.isScalar(item)) {
        obj = item.value;
        let match = tags.filter((t) => t.identify?.(obj));
        if (match.length > 1) {
          const testMatch = match.filter((t) => t.test);
          if (testMatch.length > 0)
            match = testMatch;
        }
        tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
      } else {
        obj = item;
        tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
      }
      if (!tagObj) {
        const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
        throw new Error(`Tag not resolved for ${name} value`);
      }
      return tagObj;
    }
    function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
      if (!doc.directives)
        return "";
      const props = [];
      const anchor = (identity.isScalar(node) || identity.isCollection(node)) && node.anchor;
      if (anchor && anchors.anchorIsValid(anchor)) {
        anchors$1.add(anchor);
        props.push(`&${anchor}`);
      }
      const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
      if (tag)
        props.push(doc.directives.tagString(tag));
      return props.join(" ");
    }
    function stringify(item, ctx, onComment, onChompKeep) {
      if (identity.isPair(item))
        return item.toString(ctx, onComment, onChompKeep);
      if (identity.isAlias(item)) {
        if (ctx.doc.directives)
          return item.toString(ctx);
        if (ctx.resolvedAliases?.has(item)) {
          throw new TypeError(`Cannot stringify circular structure without alias nodes`);
        } else {
          if (ctx.resolvedAliases)
            ctx.resolvedAliases.add(item);
          else
            ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
          item = item.resolve(ctx.doc);
        }
      }
      let tagObj = void 0;
      const node = identity.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
      tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
      const props = stringifyProps(node, tagObj, ctx);
      if (props.length > 0)
        ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
      const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
      if (!props)
        return str;
      return identity.isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
    }
    exports.createStringifyContext = createStringifyContext;
    exports.stringify = stringify;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyPair.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
      const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
      let keyComment = identity.isNode(key) && key.comment || null;
      if (simpleKeys) {
        if (keyComment) {
          throw new Error("With simple keys, key nodes cannot have comments");
        }
        if (identity.isCollection(key) || !identity.isNode(key) && typeof key === "object") {
          const msg = "With simple keys, collection cannot be used as a key value";
          throw new Error(msg);
        }
      }
      let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || identity.isCollection(key) || (identity.isScalar(key) ? key.type === Scalar.Scalar.BLOCK_FOLDED || key.type === Scalar.Scalar.BLOCK_LITERAL : typeof key === "object"));
      ctx = Object.assign({}, ctx, {
        allNullValues: false,
        implicitKey: !explicitKey && (simpleKeys || !allNullValues),
        indent: indent + indentStep
      });
      let keyCommentDone = false;
      let chompKeep = false;
      let str = stringify.stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
      if (!explicitKey && !ctx.inFlow && str.length > 1024) {
        if (simpleKeys)
          throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
        explicitKey = true;
      }
      if (ctx.inFlow) {
        if (allNullValues || value == null) {
          if (keyCommentDone && onComment)
            onComment();
          return str === "" ? "?" : explicitKey ? `? ${str}` : str;
        }
      } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
        str = `? ${str}`;
        if (keyComment && !keyCommentDone) {
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        } else if (chompKeep && onChompKeep)
          onChompKeep();
        return str;
      }
      if (keyCommentDone)
        keyComment = null;
      if (explicitKey) {
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        str = `? ${str}
${indent}:`;
      } else {
        str = `${str}:`;
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
      }
      let vsb, vcb, valueComment;
      if (identity.isNode(value)) {
        vsb = !!value.spaceBefore;
        vcb = value.commentBefore;
        valueComment = value.comment;
      } else {
        vsb = false;
        vcb = null;
        valueComment = null;
        if (value && typeof value === "object")
          value = doc.createNode(value);
      }
      ctx.implicitKey = false;
      if (!explicitKey && !keyComment && identity.isScalar(value))
        ctx.indentAtStart = str.length + 1;
      chompKeep = false;
      if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
        ctx.indent = ctx.indent.substring(2);
      }
      let valueCommentDone = false;
      const valueStr = stringify.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
      let ws = " ";
      if (keyComment || vsb || vcb) {
        ws = vsb ? "\n" : "";
        if (vcb) {
          const cs = commentString(vcb);
          ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
        }
        if (valueStr === "" && !ctx.inFlow) {
          if (ws === "\n" && valueComment)
            ws = "\n\n";
        } else {
          ws += `
${ctx.indent}`;
        }
      } else if (!explicitKey && identity.isCollection(value)) {
        const vs0 = valueStr[0];
        const nl0 = valueStr.indexOf("\n");
        const hasNewline = nl0 !== -1;
        const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
        if (hasNewline || !flow) {
          let hasPropsLine = false;
          if (hasNewline && (vs0 === "&" || vs0 === "!")) {
            let sp0 = valueStr.indexOf(" ");
            if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
              sp0 = valueStr.indexOf(" ", sp0 + 1);
            }
            if (sp0 === -1 || nl0 < sp0)
              hasPropsLine = true;
          }
          if (!hasPropsLine)
            ws = `
${ctx.indent}`;
        }
      } else if (valueStr === "" || valueStr[0] === "\n") {
        ws = "";
      }
      str += ws + valueStr;
      if (ctx.inFlow) {
        if (valueCommentDone && onComment)
          onComment();
      } else if (valueComment && !valueCommentDone) {
        str += stringifyComment.lineComment(str, ctx.indent, commentString(valueComment));
      } else if (chompKeep && onChompKeep) {
        onChompKeep();
      }
      return str;
    }
    exports.stringifyPair = stringifyPair;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/log.js
var require_log = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/log.js"(exports) {
    "use strict";
    var node_process = __require("process");
    function debug(logLevel, ...messages) {
      if (logLevel === "debug")
        console.log(...messages);
    }
    function warn(logLevel, warning) {
      if (logLevel === "debug" || logLevel === "warn") {
        if (typeof node_process.emitWarning === "function")
          node_process.emitWarning(warning);
        else
          console.warn(warning);
      }
    }
    exports.debug = debug;
    exports.warn = warn;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/merge.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var MERGE_KEY = "<<";
    var merge = {
      identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
      default: "key",
      tag: "tag:yaml.org,2002:merge",
      test: /^<<$/,
      resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
        addToJSMap: addMergeToJSMap
      }),
      stringify: () => MERGE_KEY
    };
    var isMergeKey = (ctx, key) => (merge.identify(key) || identity.isScalar(key) && (!key.type || key.type === Scalar.Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
    function addMergeToJSMap(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (identity.isSeq(source))
        for (const it of source.items)
          mergeValue(ctx, map, it);
      else if (Array.isArray(source))
        for (const it of source)
          mergeValue(ctx, map, it);
      else
        mergeValue(ctx, map, source);
    }
    function mergeValue(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (!identity.isMap(source))
        throw new Error("Merge sources must be maps or map aliases");
      const srcMap = source.toJSON(null, ctx, Map);
      for (const [key, value2] of srcMap) {
        if (map instanceof Map) {
          if (!map.has(key))
            map.set(key, value2);
        } else if (map instanceof Set) {
          map.add(key);
        } else if (!Object.prototype.hasOwnProperty.call(map, key)) {
          Object.defineProperty(map, key, {
            value: value2,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return map;
    }
    function resolveAliasValue(ctx, value) {
      return ctx && identity.isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
    }
    exports.addMergeToJSMap = addMergeToJSMap;
    exports.isMergeKey = isMergeKey;
    exports.merge = merge;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/addPairToJSMap.js"(exports) {
    "use strict";
    var log = require_log();
    var merge = require_merge();
    var stringify = require_stringify();
    var identity = require_identity();
    var toJS = require_toJS();
    function addPairToJSMap(ctx, map, { key, value }) {
      if (identity.isNode(key) && key.addToJSMap)
        key.addToJSMap(ctx, map, value);
      else if (merge.isMergeKey(ctx, key))
        merge.addMergeToJSMap(ctx, map, value);
      else {
        const jsKey = toJS.toJS(key, "", ctx);
        if (map instanceof Map) {
          map.set(jsKey, toJS.toJS(value, jsKey, ctx));
        } else if (map instanceof Set) {
          map.add(jsKey);
        } else {
          const stringKey = stringifyKey(key, jsKey, ctx);
          const jsValue = toJS.toJS(value, stringKey, ctx);
          if (stringKey in map)
            Object.defineProperty(map, stringKey, {
              value: jsValue,
              writable: true,
              enumerable: true,
              configurable: true
            });
          else
            map[stringKey] = jsValue;
        }
      }
      return map;
    }
    function stringifyKey(key, jsKey, ctx) {
      if (jsKey === null)
        return "";
      if (typeof jsKey !== "object")
        return String(jsKey);
      if (identity.isNode(key) && ctx?.doc) {
        const strCtx = stringify.createStringifyContext(ctx.doc, {});
        strCtx.anchors = /* @__PURE__ */ new Set();
        for (const node of ctx.anchors.keys())
          strCtx.anchors.add(node.anchor);
        strCtx.inFlow = true;
        strCtx.inStringifyKey = true;
        const strKey = key.toString(strCtx);
        if (!ctx.mapKeyWarned) {
          let jsonStr = JSON.stringify(strKey);
          if (jsonStr.length > 40)
            jsonStr = jsonStr.substring(0, 36) + '..."';
          log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
          ctx.mapKeyWarned = true;
        }
        return strKey;
      }
      return JSON.stringify(jsKey);
    }
    exports.addPairToJSMap = addPairToJSMap;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Pair.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyPair = require_stringifyPair();
    var addPairToJSMap = require_addPairToJSMap();
    var identity = require_identity();
    function createPair(key, value, ctx) {
      const k = createNode.createNode(key, void 0, ctx);
      const v = createNode.createNode(value, void 0, ctx);
      return new Pair(k, v);
    }
    var Pair = class _Pair {
      constructor(key, value = null) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.PAIR });
        this.key = key;
        this.value = value;
      }
      clone(schema) {
        let { key, value } = this;
        if (identity.isNode(key))
          key = key.clone(schema);
        if (identity.isNode(value))
          value = value.clone(schema);
        return new _Pair(key, value);
      }
      toJSON(_, ctx) {
        const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        return addPairToJSMap.addPairToJSMap(ctx, pair, this);
      }
      toString(ctx, onComment, onChompKeep) {
        return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
      }
    };
    exports.Pair = Pair;
    exports.createPair = createPair;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyCollection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyCollection(collection, ctx, options) {
      const flow = ctx.inFlow ?? collection.flow;
      const stringify2 = flow ? stringifyFlowCollection : stringifyBlockCollection;
      return stringify2(collection, ctx, options);
    }
    function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
      const { indent, options: { commentString } } = ctx;
      const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
      let chompKeep = false;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment2 = null;
        if (identity.isNode(item)) {
          if (!chompKeep && item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
          if (item.comment)
            comment2 = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (!chompKeep && ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
          }
        }
        chompKeep = false;
        let str2 = stringify.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
        if (comment2)
          str2 += stringifyComment.lineComment(str2, itemIndent, commentString(comment2));
        if (chompKeep && comment2)
          chompKeep = false;
        lines.push(blockItemPrefix + str2);
      }
      let str;
      if (lines.length === 0) {
        str = flowChars.start + flowChars.end;
      } else {
        str = lines[0];
        for (let i = 1; i < lines.length; ++i) {
          const line = lines[i];
          str += line ? `
${indent}${line}` : "\n";
        }
      }
      if (comment) {
        str += "\n" + stringifyComment.indentComment(commentString(comment), indent);
        if (onComment)
          onComment();
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str;
    }
    function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
      const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
      itemIndent += indentStep;
      const itemCtx = Object.assign({}, ctx, {
        indent: itemIndent,
        inFlow: true,
        type: null
      });
      let reqNewline = false;
      let linesAtValue = 0;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment = null;
        if (identity.isNode(item)) {
          if (item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, false);
          if (item.comment)
            comment = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, false);
            if (ik.comment)
              reqNewline = true;
          }
          const iv = identity.isNode(item.value) ? item.value : null;
          if (iv) {
            if (iv.comment)
              comment = iv.comment;
            if (iv.commentBefore)
              reqNewline = true;
          } else if (item.value == null && ik?.comment) {
            comment = ik.comment;
          }
        }
        if (comment)
          reqNewline = true;
        let str = stringify.stringify(item, itemCtx, () => comment = null);
        reqNewline || (reqNewline = lines.length > linesAtValue || str.includes("\n"));
        if (i < items.length - 1) {
          str += ",";
        } else if (ctx.options.trailingComma) {
          if (ctx.options.lineWidth > 0) {
            reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
          }
          if (reqNewline) {
            str += ",";
          }
        }
        if (comment)
          str += stringifyComment.lineComment(str, itemIndent, commentString(comment));
        lines.push(str);
        linesAtValue = lines.length;
      }
      const { start, end } = flowChars;
      if (lines.length === 0) {
        return start + end;
      } else {
        if (!reqNewline) {
          const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str = start;
          for (const line of lines)
            str += line ? `
${indentStep}${indent}${line}` : "\n";
          return `${str}
${indent}${end}`;
        } else {
          return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
        }
      }
    }
    function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
      if (comment && chompKeep)
        comment = comment.replace(/^\n+/, "");
      if (comment) {
        const ic = stringifyComment.indentComment(commentString(comment), indent);
        lines.push(ic.trimStart());
      }
    }
    exports.stringifyCollection = stringifyCollection;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/YAMLMap.js"(exports) {
    "use strict";
    var stringifyCollection = require_stringifyCollection();
    var addPairToJSMap = require_addPairToJSMap();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    function findPair(items, key) {
      const k = identity.isScalar(key) ? key.value : key;
      for (const it of items) {
        if (identity.isPair(it)) {
          if (it.key === key || it.key === k)
            return it;
          if (identity.isScalar(it.key) && it.key.value === k)
            return it;
        }
      }
      return void 0;
    }
    var YAMLMap = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:map";
      }
      constructor(schema) {
        super(identity.MAP, schema);
        this.items = [];
      }
      /**
       * A generic collection parsing method that can be extended
       * to other node classes that inherit from YAMLMap
       */
      static from(schema, obj, ctx) {
        const { keepUndefined, replacer } = ctx;
        const map = new this(schema);
        const add = (key, value) => {
          if (typeof replacer === "function")
            value = replacer.call(obj, key, value);
          else if (Array.isArray(replacer) && !replacer.includes(key))
            return;
          if (value !== void 0 || keepUndefined)
            map.items.push(Pair.createPair(key, value, ctx));
        };
        if (obj instanceof Map) {
          for (const [key, value] of obj)
            add(key, value);
        } else if (obj && typeof obj === "object") {
          for (const key of Object.keys(obj))
            add(key, obj[key]);
        }
        if (typeof schema.sortMapEntries === "function") {
          map.items.sort(schema.sortMapEntries);
        }
        return map;
      }
      /**
       * Adds a value to the collection.
       *
       * @param overwrite - If not set `true`, using a key that is already in the
       *   collection will throw. Otherwise, overwrites the previous value.
       */
      add(pair, overwrite) {
        let _pair;
        if (identity.isPair(pair))
          _pair = pair;
        else if (!pair || typeof pair !== "object" || !("key" in pair)) {
          _pair = new Pair.Pair(pair, pair?.value);
        } else
          _pair = new Pair.Pair(pair.key, pair.value);
        const prev = findPair(this.items, _pair.key);
        const sortEntries = this.schema?.sortMapEntries;
        if (prev) {
          if (!overwrite)
            throw new Error(`Key ${_pair.key} already set`);
          if (identity.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
            prev.value.value = _pair.value;
          else
            prev.value = _pair.value;
        } else if (sortEntries) {
          const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
          if (i === -1)
            this.items.push(_pair);
          else
            this.items.splice(i, 0, _pair);
        } else {
          this.items.push(_pair);
        }
      }
      delete(key) {
        const it = findPair(this.items, key);
        if (!it)
          return false;
        const del = this.items.splice(this.items.indexOf(it), 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const it = findPair(this.items, key);
        const node = it?.value;
        return (!keepScalar && identity.isScalar(node) ? node.value : node) ?? void 0;
      }
      has(key) {
        return !!findPair(this.items, key);
      }
      set(key, value) {
        this.add(new Pair.Pair(key, value), true);
      }
      /**
       * @param ctx - Conversion context, originally set in Document#toJS()
       * @param {Class} Type - If set, forces the returned collection type
       * @returns Instance of Type, Map, or Object
       */
      toJSON(_, ctx, Type) {
        const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const item of this.items)
          addPairToJSMap.addPairToJSMap(ctx, map, item);
        return map;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        for (const item of this.items) {
          if (!identity.isPair(item))
            throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
        }
        if (!ctx.allNullValues && this.hasAllNullValues(false))
          ctx = Object.assign({}, ctx, { allNullValues: true });
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "",
          flowChars: { start: "{", end: "}" },
          itemIndent: ctx.indent || "",
          onChompKeep,
          onComment
        });
      }
    };
    exports.YAMLMap = YAMLMap;
    exports.findPair = findPair;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/map.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLMap = require_YAMLMap();
    var map = {
      collection: "map",
      default: true,
      nodeClass: YAMLMap.YAMLMap,
      tag: "tag:yaml.org,2002:map",
      resolve(map2, onError) {
        if (!identity.isMap(map2))
          onError("Expected a mapping for this tag");
        return map2;
      },
      createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
    };
    exports.map = map;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/YAMLSeq.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyCollection = require_stringifyCollection();
    var Collection = require_Collection();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var toJS = require_toJS();
    var YAMLSeq = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:seq";
      }
      constructor(schema) {
        super(identity.SEQ, schema);
        this.items = [];
      }
      add(value) {
        this.items.push(value);
      }
      /**
       * Removes a value from the collection.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       *
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return false;
        const del = this.items.splice(idx, 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return void 0;
        const it = this.items[idx];
        return !keepScalar && identity.isScalar(it) ? it.value : it;
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       */
      has(key) {
        const idx = asItemIndex(key);
        return typeof idx === "number" && idx < this.items.length;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       *
       * If `key` does not contain a representation of an integer, this will throw.
       * It may be wrapped in a `Scalar`.
       */
      set(key, value) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          throw new Error(`Expected a valid index, not ${key}.`);
        const prev = this.items[idx];
        if (identity.isScalar(prev) && Scalar.isScalarValue(value))
          prev.value = value;
        else
          this.items[idx] = value;
      }
      toJSON(_, ctx) {
        const seq = [];
        if (ctx?.onCreate)
          ctx.onCreate(seq);
        let i = 0;
        for (const item of this.items)
          seq.push(toJS.toJS(item, String(i++), ctx));
        return seq;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "- ",
          flowChars: { start: "[", end: "]" },
          itemIndent: (ctx.indent || "") + "  ",
          onChompKeep,
          onComment
        });
      }
      static from(schema, obj, ctx) {
        const { replacer } = ctx;
        const seq = new this(schema);
        if (obj && Symbol.iterator in Object(obj)) {
          let i = 0;
          for (let it of obj) {
            if (typeof replacer === "function") {
              const key = obj instanceof Set ? it : String(i++);
              it = replacer.call(obj, key, it);
            }
            seq.items.push(createNode.createNode(it, void 0, ctx));
          }
        }
        return seq;
      }
    };
    function asItemIndex(key) {
      let idx = identity.isScalar(key) ? key.value : key;
      if (idx && typeof idx === "string")
        idx = Number(idx);
      return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
    }
    exports.YAMLSeq = YAMLSeq;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/seq.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLSeq = require_YAMLSeq();
    var seq = {
      collection: "seq",
      default: true,
      nodeClass: YAMLSeq.YAMLSeq,
      tag: "tag:yaml.org,2002:seq",
      resolve(seq2, onError) {
        if (!identity.isSeq(seq2))
          onError("Expected a sequence for this tag");
        return seq2;
      },
      createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
    };
    exports.seq = seq;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/string.js"(exports) {
    "use strict";
    var stringifyString = require_stringifyString();
    var string = {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str) => str,
      stringify(item, ctx, onComment, onChompKeep) {
        ctx = Object.assign({ actualString: true }, ctx);
        return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
      }
    };
    exports.string = string;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/null.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var nullTag = {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^(?:~|[Nn]ull|NULL)?$/,
      resolve: () => new Scalar.Scalar(null),
      stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
    };
    exports.nullTag = nullTag;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var boolTag = {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
      resolve: (str) => new Scalar.Scalar(str[0] === "t" || str[0] === "T"),
      stringify({ source, value }, ctx) {
        if (source && boolTag.test.test(source)) {
          const sv = source[0] === "t" || source[0] === "T";
          if (value === sv)
            return source;
        }
        return value ? ctx.options.trueStr : ctx.options.falseStr;
      }
    };
    exports.boolTag = boolTag;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyNumber.js"(exports) {
    "use strict";
    function stringifyNumber({ format, minFractionDigits, tag, value }) {
      if (typeof value === "bigint")
        return String(value);
      const num = typeof value === "number" ? value : Number(value);
      if (!isFinite(num))
        return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
      let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
      if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
        let i = n.indexOf(".");
        if (i < 0) {
          i = n.length;
          n += ".";
        }
        let d = minFractionDigits - (n.length - i - 1);
        while (d-- > 0)
          n += "0";
      }
      return n;
    }
    exports.stringifyNumber = stringifyNumber;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str));
        const dot = str.indexOf(".");
        if (dot !== -1 && str[str.length - 1] === "0")
          node.minFractionDigits = str.length - dot - 1;
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    var intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value) && value >= 0)
        return prefix + value.toString(radix);
      return stringifyNumber.stringifyNumber(node);
    }
    var intOct = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^0o[0-7]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports.schema = schema;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/json/schema.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var map = require_map();
    var seq = require_seq();
    function intIdentify(value) {
      return typeof value === "bigint" || Number.isInteger(value);
    }
    var stringifyJSON = ({ value }) => JSON.stringify(value);
    var jsonScalars = [
      {
        identify: (value) => typeof value === "string",
        default: true,
        tag: "tag:yaml.org,2002:str",
        resolve: (str) => str,
        stringify: stringifyJSON
      },
      {
        identify: (value) => value == null,
        createNode: () => new Scalar.Scalar(null),
        default: true,
        tag: "tag:yaml.org,2002:null",
        test: /^null$/,
        resolve: () => null,
        stringify: stringifyJSON
      },
      {
        identify: (value) => typeof value === "boolean",
        default: true,
        tag: "tag:yaml.org,2002:bool",
        test: /^true$|^false$/,
        resolve: (str) => str === "true",
        stringify: stringifyJSON
      },
      {
        identify: intIdentify,
        default: true,
        tag: "tag:yaml.org,2002:int",
        test: /^-?(?:0|[1-9][0-9]*)$/,
        resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
        stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
      },
      {
        identify: (value) => typeof value === "number",
        default: true,
        tag: "tag:yaml.org,2002:float",
        test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
        resolve: (str) => parseFloat(str),
        stringify: stringifyJSON
      }
    ];
    var jsonError = {
      default: true,
      tag: "",
      test: /^/,
      resolve(str, onError) {
        onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
        return str;
      }
    };
    var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
    exports.schema = schema;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/binary.js"(exports) {
    "use strict";
    var node_buffer = __require("buffer");
    var Scalar = require_Scalar();
    var stringifyString = require_stringifyString();
    var binary = {
      identify: (value) => value instanceof Uint8Array,
      // Buffer inherits from Uint8Array
      default: false,
      tag: "tag:yaml.org,2002:binary",
      /**
       * Returns a Buffer in node and an Uint8Array in browsers
       *
       * To use the resulting buffer as an image, you'll want to do something like:
       *
       *   const blob = new Blob([buffer], { type: 'image/jpeg' })
       *   document.querySelector('#photo').src = URL.createObjectURL(blob)
       */
      resolve(src, onError) {
        if (typeof node_buffer.Buffer === "function") {
          return node_buffer.Buffer.from(src, "base64");
        } else if (typeof atob === "function") {
          const str = atob(src.replace(/[\n\r]/g, ""));
          const buffer = new Uint8Array(str.length);
          for (let i = 0; i < str.length; ++i)
            buffer[i] = str.charCodeAt(i);
          return buffer;
        } else {
          onError("This environment does not support reading binary tags; either Buffer or atob is required");
          return src;
        }
      },
      stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
        if (!value)
          return "";
        const buf = value;
        let str;
        if (typeof node_buffer.Buffer === "function") {
          str = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
        } else if (typeof btoa === "function") {
          let s = "";
          for (let i = 0; i < buf.length; ++i)
            s += String.fromCharCode(buf[i]);
          str = btoa(s);
        } else {
          throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
        }
        type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
        if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
          const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
          const n = Math.ceil(str.length / lineWidth);
          const lines = new Array(n);
          for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
            lines[i] = str.substr(o, lineWidth);
          }
          str = lines.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
        }
        return stringifyString.stringifyString({ comment, type, value: str }, ctx, onComment, onChompKeep);
      }
    };
    exports.binary = binary;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/pairs.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLSeq = require_YAMLSeq();
    function resolvePairs(seq, onError) {
      if (identity.isSeq(seq)) {
        for (let i = 0; i < seq.items.length; ++i) {
          let item = seq.items[i];
          if (identity.isPair(item))
            continue;
          else if (identity.isMap(item)) {
            if (item.items.length > 1)
              onError("Each pair must have its own sequence indicator");
            const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
            if (item.commentBefore)
              pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
            if (item.comment) {
              const cn = pair.value ?? pair.key;
              cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
            }
            item = pair;
          }
          seq.items[i] = identity.isPair(item) ? item : new Pair.Pair(item);
        }
      } else
        onError("Expected a sequence for this tag");
      return seq;
    }
    function createPairs(schema, iterable, ctx) {
      const { replacer } = ctx;
      const pairs2 = new YAMLSeq.YAMLSeq(schema);
      pairs2.tag = "tag:yaml.org,2002:pairs";
      let i = 0;
      if (iterable && Symbol.iterator in Object(iterable))
        for (let it of iterable) {
          if (typeof replacer === "function")
            it = replacer.call(iterable, String(i++), it);
          let key, value;
          if (Array.isArray(it)) {
            if (it.length === 2) {
              key = it[0];
              value = it[1];
            } else
              throw new TypeError(`Expected [key, value] tuple: ${it}`);
          } else if (it && it instanceof Object) {
            const keys = Object.keys(it);
            if (keys.length === 1) {
              key = keys[0];
              value = it[key];
            } else {
              throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
            }
          } else {
            key = it;
          }
          pairs2.items.push(Pair.createPair(key, value, ctx));
        }
      return pairs2;
    }
    var pairs = {
      collection: "seq",
      default: false,
      tag: "tag:yaml.org,2002:pairs",
      resolve: resolvePairs,
      createNode: createPairs
    };
    exports.createPairs = createPairs;
    exports.pairs = pairs;
    exports.resolvePairs = resolvePairs;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/omap.js"(exports) {
    "use strict";
    var identity = require_identity();
    var toJS = require_toJS();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var pairs = require_pairs();
    var YAMLOMap = class _YAMLOMap extends YAMLSeq.YAMLSeq {
      constructor() {
        super();
        this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
        this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
        this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
        this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
        this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
        this.tag = _YAMLOMap.tag;
      }
      /**
       * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
       * but TypeScript won't allow widening the signature of a child method.
       */
      toJSON(_, ctx) {
        if (!ctx)
          return super.toJSON(_);
        const map = /* @__PURE__ */ new Map();
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const pair of this.items) {
          let key, value;
          if (identity.isPair(pair)) {
            key = toJS.toJS(pair.key, "", ctx);
            value = toJS.toJS(pair.value, key, ctx);
          } else {
            key = toJS.toJS(pair, "", ctx);
          }
          if (map.has(key))
            throw new Error("Ordered maps must not include duplicate keys");
          map.set(key, value);
        }
        return map;
      }
      static from(schema, iterable, ctx) {
        const pairs$1 = pairs.createPairs(schema, iterable, ctx);
        const omap2 = new this();
        omap2.items = pairs$1.items;
        return omap2;
      }
    };
    YAMLOMap.tag = "tag:yaml.org,2002:omap";
    var omap = {
      collection: "seq",
      identify: (value) => value instanceof Map,
      nodeClass: YAMLOMap,
      default: false,
      tag: "tag:yaml.org,2002:omap",
      resolve(seq, onError) {
        const pairs$1 = pairs.resolvePairs(seq, onError);
        const seenKeys = [];
        for (const { key } of pairs$1.items) {
          if (identity.isScalar(key)) {
            if (seenKeys.includes(key.value)) {
              onError(`Ordered maps must not include duplicate keys: ${key.value}`);
            } else {
              seenKeys.push(key.value);
            }
          }
        }
        return Object.assign(new YAMLOMap(), pairs$1);
      },
      createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
    };
    exports.YAMLOMap = YAMLOMap;
    exports.omap = omap;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function boolStringify({ value, source }, ctx) {
      const boolObj = value ? trueTag : falseTag;
      if (source && boolObj.test.test(source))
        return source;
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
    var trueTag = {
      identify: (value) => value === true,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
      resolve: () => new Scalar.Scalar(true),
      stringify: boolStringify
    };
    var falseTag = {
      identify: (value) => value === false,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
      resolve: () => new Scalar.Scalar(false),
      stringify: boolStringify
    };
    exports.falseTag = falseTag;
    exports.trueTag = trueTag;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str.replace(/_/g, "")),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str.replace(/_/g, "")));
        const dot = str.indexOf(".");
        if (dot !== -1) {
          const f = str.substring(dot + 1).replace(/_/g, "");
          if (f[f.length - 1] === "0")
            node.minFractionDigits = f.length;
        }
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    function intResolve(str, offset, radix, { intAsBigInt }) {
      const sign = str[0];
      if (sign === "-" || sign === "+")
        offset += 1;
      str = str.substring(offset).replace(/_/g, "");
      if (intAsBigInt) {
        switch (radix) {
          case 2:
            str = `0b${str}`;
            break;
          case 8:
            str = `0o${str}`;
            break;
          case 16:
            str = `0x${str}`;
            break;
        }
        const n2 = BigInt(str);
        return sign === "-" ? BigInt(-1) * n2 : n2;
      }
      const n = parseInt(str, radix);
      return sign === "-" ? -1 * n : n;
    }
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value)) {
        const str = value.toString(radix);
        return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
      }
      return stringifyNumber.stringifyNumber(node);
    }
    var intBin = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "BIN",
      test: /^[-+]?0b[0-1_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 2, opt),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 1, 8, opt),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intBin = intBin;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/set.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSet = class _YAMLSet extends YAMLMap.YAMLMap {
      constructor(schema) {
        super(schema);
        this.tag = _YAMLSet.tag;
      }
      add(key) {
        let pair;
        if (identity.isPair(key))
          pair = key;
        else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
          pair = new Pair.Pair(key.key, null);
        else
          pair = new Pair.Pair(key, null);
        const prev = YAMLMap.findPair(this.items, pair.key);
        if (!prev)
          this.items.push(pair);
      }
      /**
       * If `keepPair` is `true`, returns the Pair matching `key`.
       * Otherwise, returns the value of that Pair's key.
       */
      get(key, keepPair) {
        const pair = YAMLMap.findPair(this.items, key);
        return !keepPair && identity.isPair(pair) ? identity.isScalar(pair.key) ? pair.key.value : pair.key : pair;
      }
      set(key, value) {
        if (typeof value !== "boolean")
          throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
        const prev = YAMLMap.findPair(this.items, key);
        if (prev && !value) {
          this.items.splice(this.items.indexOf(prev), 1);
        } else if (!prev && value) {
          this.items.push(new Pair.Pair(key));
        }
      }
      toJSON(_, ctx) {
        return super.toJSON(_, ctx, Set);
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        if (this.hasAllNullValues(true))
          return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
        else
          throw new Error("Set items must all have null values");
      }
      static from(schema, iterable, ctx) {
        const { replacer } = ctx;
        const set2 = new this(schema);
        if (iterable && Symbol.iterator in Object(iterable))
          for (let value of iterable) {
            if (typeof replacer === "function")
              value = replacer.call(iterable, value, value);
            set2.items.push(Pair.createPair(value, null, ctx));
          }
        return set2;
      }
    };
    YAMLSet.tag = "tag:yaml.org,2002:set";
    var set = {
      collection: "map",
      identify: (value) => value instanceof Set,
      nodeClass: YAMLSet,
      default: false,
      tag: "tag:yaml.org,2002:set",
      createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
      resolve(map, onError) {
        if (identity.isMap(map)) {
          if (map.hasAllNullValues(true))
            return Object.assign(new YAMLSet(), map);
          else
            onError("Set items must all have null values");
        } else
          onError("Expected a mapping for this tag");
        return map;
      }
    };
    exports.YAMLSet = YAMLSet;
    exports.set = set;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/timestamp.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    function parseSexagesimal(str, asBigInt) {
      const sign = str[0];
      const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
      const num = (n) => asBigInt ? BigInt(n) : Number(n);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
      return sign === "-" ? num(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num = (n) => n;
      if (typeof value === "bigint")
        num = (n) => BigInt(n);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num(-1);
      }
      const _60 = num(60);
      const parts = [value % _60];
      if (value < 60) {
        parts.unshift(0);
      } else {
        value = (value - parts[0]) / _60;
        parts.unshift(value % _60);
        if (value >= 60) {
          value = (value - parts[0]) / _60;
          parts.unshift(value);
        }
      }
      return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
    }
    var intTime = {
      identify: (value) => typeof value === "bigint" || Number.isInteger(value),
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
      resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
      stringify: stringifySexagesimal
    };
    var floatTime = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
      resolve: (str) => parseSexagesimal(str, false),
      stringify: stringifySexagesimal
    };
    var timestamp = {
      identify: (value) => value instanceof Date,
      default: true,
      tag: "tag:yaml.org,2002:timestamp",
      // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
      // may be omitted altogether, resulting in a date format. In such a case, the time part is
      // assumed to be 00:00:00Z (start of day, UTC).
      test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
      resolve(str) {
        const match = str.match(timestamp.test);
        if (!match)
          throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
        const [, year, month, day, hour, minute, second] = match.map(Number);
        const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
        let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
        const tz = match[8];
        if (tz && tz !== "Z") {
          let d = parseSexagesimal(tz, false);
          if (Math.abs(d) < 30)
            d *= 60;
          date -= 6e4 * d;
        }
        return new Date(date);
      },
      stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
    };
    exports.floatTime = floatTime;
    exports.intTime = intTime;
    exports.timestamp = timestamp;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool2();
    var float = require_float2();
    var int = require_int2();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int.intBin,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports.schema = schema;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/tags.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = require_schema();
    var schema$1 = require_schema2();
    var binary = require_binary();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var schema$2 = require_schema3();
    var set = require_set();
    var timestamp = require_timestamp();
    var schemas = /* @__PURE__ */ new Map([
      ["core", schema.schema],
      ["failsafe", [map.map, seq.seq, string.string]],
      ["json", schema$1.schema],
      ["yaml11", schema$2.schema],
      ["yaml-1.1", schema$2.schema]
    ]);
    var tagsByName = {
      binary: binary.binary,
      bool: bool.boolTag,
      float: float.float,
      floatExp: float.floatExp,
      floatNaN: float.floatNaN,
      floatTime: timestamp.floatTime,
      int: int.int,
      intHex: int.intHex,
      intOct: int.intOct,
      intTime: timestamp.intTime,
      map: map.map,
      merge: merge.merge,
      null: _null.nullTag,
      omap: omap.omap,
      pairs: pairs.pairs,
      seq: seq.seq,
      set: set.set,
      timestamp: timestamp.timestamp
    };
    var coreKnownTags = {
      "tag:yaml.org,2002:binary": binary.binary,
      "tag:yaml.org,2002:merge": merge.merge,
      "tag:yaml.org,2002:omap": omap.omap,
      "tag:yaml.org,2002:pairs": pairs.pairs,
      "tag:yaml.org,2002:set": set.set,
      "tag:yaml.org,2002:timestamp": timestamp.timestamp
    };
    function getTags(customTags, schemaName, addMergeTag) {
      const schemaTags = schemas.get(schemaName);
      if (schemaTags && !customTags) {
        return addMergeTag && !schemaTags.includes(merge.merge) ? schemaTags.concat(merge.merge) : schemaTags.slice();
      }
      let tags = schemaTags;
      if (!tags) {
        if (Array.isArray(customTags))
          tags = [];
        else {
          const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
        }
      }
      if (Array.isArray(customTags)) {
        for (const tag of customTags)
          tags = tags.concat(tag);
      } else if (typeof customTags === "function") {
        tags = customTags(tags.slice());
      }
      if (addMergeTag)
        tags = tags.concat(merge.merge);
      return tags.reduce((tags2, tag) => {
        const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
        if (!tagObj) {
          const tagName = JSON.stringify(tag);
          const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
        }
        if (!tags2.includes(tagObj))
          tags2.push(tagObj);
        return tags2;
      }, []);
    }
    exports.coreKnownTags = coreKnownTags;
    exports.getTags = getTags;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/Schema.js"(exports) {
    "use strict";
    var identity = require_identity();
    var map = require_map();
    var seq = require_seq();
    var string = require_string();
    var tags = require_tags();
    var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    var Schema = class _Schema {
      constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
        this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
        this.name = typeof schema === "string" && schema || "core";
        this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
        this.tags = tags.getTags(customTags, this.name, merge);
        this.toStringOptions = toStringDefaults ?? null;
        Object.defineProperty(this, identity.MAP, { value: map.map });
        Object.defineProperty(this, identity.SCALAR, { value: string.string });
        Object.defineProperty(this, identity.SEQ, { value: seq.seq });
        this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
      }
      clone() {
        const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
        copy.tags = this.tags.slice();
        return copy;
      }
    };
    exports.Schema = Schema;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyDocument.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyDocument(doc, options) {
      const lines = [];
      let hasDirectives = options.directives === true;
      if (options.directives !== false && doc.directives) {
        const dir2 = doc.directives.toString(doc);
        if (dir2) {
          lines.push(dir2);
          hasDirectives = true;
        } else if (doc.directives.docStart)
          hasDirectives = true;
      }
      if (hasDirectives)
        lines.push("---");
      const ctx = stringify.createStringifyContext(doc, options);
      const { commentString } = ctx.options;
      if (doc.commentBefore) {
        if (lines.length !== 1)
          lines.unshift("");
        const cs = commentString(doc.commentBefore);
        lines.unshift(stringifyComment.indentComment(cs, ""));
      }
      let chompKeep = false;
      let contentComment = null;
      if (doc.contents) {
        if (identity.isNode(doc.contents)) {
          if (doc.contents.spaceBefore && hasDirectives)
            lines.push("");
          if (doc.contents.commentBefore) {
            const cs = commentString(doc.contents.commentBefore);
            lines.push(stringifyComment.indentComment(cs, ""));
          }
          ctx.forceBlockIndent = !!doc.comment;
          contentComment = doc.contents.comment;
        }
        const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
        let body = stringify.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body += stringifyComment.lineComment(body, "", commentString(contentComment));
        if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
          lines[lines.length - 1] = `--- ${body}`;
        } else
          lines.push(body);
      } else {
        lines.push(stringify.stringify(doc.contents, ctx));
      }
      if (doc.directives?.docEnd) {
        if (doc.comment) {
          const cs = commentString(doc.comment);
          if (cs.includes("\n")) {
            lines.push("...");
            lines.push(stringifyComment.indentComment(cs, ""));
          } else {
            lines.push(`... ${cs}`);
          }
        } else {
          lines.push("...");
        }
      } else {
        let dc = doc.comment;
        if (dc && chompKeep)
          dc = dc.replace(/^\n+/, "");
        if (dc) {
          if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
            lines.push("");
          lines.push(stringifyComment.indentComment(commentString(dc), ""));
        }
      }
      return lines.join("\n") + "\n";
    }
    exports.stringifyDocument = stringifyDocument;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/Document.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var toJS = require_toJS();
    var Schema = require_Schema();
    var stringifyDocument = require_stringifyDocument();
    var anchors = require_anchors();
    var applyReviver = require_applyReviver();
    var createNode = require_createNode();
    var directives = require_directives();
    var Document = class _Document {
      constructor(value, replacer, options) {
        this.commentBefore = null;
        this.comment = null;
        this.errors = [];
        this.warnings = [];
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.DOC });
        let _replacer = null;
        if (typeof replacer === "function" || Array.isArray(replacer)) {
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const opt = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options);
        this.options = opt;
        let { version } = opt;
        if (options?._directives) {
          this.directives = options._directives.atDocument();
          if (this.directives.yaml.explicit)
            version = this.directives.yaml.version;
        } else
          this.directives = new directives.Directives({ version });
        this.setSchema(version, options);
        this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
      }
      /**
       * Create a deep copy of this Document and its contents.
       *
       * Custom Node values that inherit from `Object` still refer to their original instances.
       */
      clone() {
        const copy = Object.create(_Document.prototype, {
          [identity.NODE_TYPE]: { value: identity.DOC }
        });
        copy.commentBefore = this.commentBefore;
        copy.comment = this.comment;
        copy.errors = this.errors.slice();
        copy.warnings = this.warnings.slice();
        copy.options = Object.assign({}, this.options);
        if (this.directives)
          copy.directives = this.directives.clone();
        copy.schema = this.schema.clone();
        copy.contents = identity.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** Adds a value to the document. */
      add(value) {
        if (assertCollection(this.contents))
          this.contents.add(value);
      }
      /** Adds a value to the document. */
      addIn(path, value) {
        if (assertCollection(this.contents))
          this.contents.addIn(path, value);
      }
      /**
       * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
       *
       * If `node` already has an anchor, `name` is ignored.
       * Otherwise, the `node.anchor` value will be set to `name`,
       * or if an anchor with that name is already present in the document,
       * `name` will be used as a prefix for a new unique anchor.
       * If `name` is undefined, the generated anchor will use 'a' as a prefix.
       */
      createAlias(node, name) {
        if (!node.anchor) {
          const prev = anchors.anchorNames(this);
          node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          !name || prev.has(name) ? anchors.findNewAnchor(name || "a", prev) : name;
        }
        return new Alias.Alias(node.anchor);
      }
      createNode(value, replacer, options) {
        let _replacer = void 0;
        if (typeof replacer === "function") {
          value = replacer.call({ "": value }, "", value);
          _replacer = replacer;
        } else if (Array.isArray(replacer)) {
          const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
          const asStr = replacer.filter(keyToStr).map(String);
          if (asStr.length > 0)
            replacer = replacer.concat(asStr);
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
        const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(
          this,
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          anchorPrefix || "a"
        );
        const ctx = {
          aliasDuplicateObjects: aliasDuplicateObjects ?? true,
          keepUndefined: keepUndefined ?? false,
          onAnchor,
          onTagObj,
          replacer: _replacer,
          schema: this.schema,
          sourceObjects
        };
        const node = createNode.createNode(value, tag, ctx);
        if (flow && identity.isCollection(node))
          node.flow = true;
        setAnchors();
        return node;
      }
      /**
       * Convert a key and a value into a `Pair` using the current schema,
       * recursively wrapping all values as `Scalar` or `Collection` nodes.
       */
      createPair(key, value, options = {}) {
        const k = this.createNode(key, null, options);
        const v = this.createNode(value, null, options);
        return new Pair.Pair(k, v);
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        return assertCollection(this.contents) ? this.contents.delete(key) : false;
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        if (Collection.isEmptyPath(path)) {
          if (this.contents == null)
            return false;
          this.contents = null;
          return true;
        }
        return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      get(key, keepScalar) {
        return identity.isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
      }
      /**
       * Returns item at `path`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        if (Collection.isEmptyPath(path))
          return !keepScalar && identity.isScalar(this.contents) ? this.contents.value : this.contents;
        return identity.isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
      }
      /**
       * Checks if the document includes a value with the key `key`.
       */
      has(key) {
        return identity.isCollection(this.contents) ? this.contents.has(key) : false;
      }
      /**
       * Checks if the document includes a value at `path`.
       */
      hasIn(path) {
        if (Collection.isEmptyPath(path))
          return this.contents !== void 0;
        return identity.isCollection(this.contents) ? this.contents.hasIn(path) : false;
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      set(key, value) {
        if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, [key], value);
        } else if (assertCollection(this.contents)) {
          this.contents.set(key, value);
        }
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        if (Collection.isEmptyPath(path)) {
          this.contents = value;
        } else if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, Array.from(path), value);
        } else if (assertCollection(this.contents)) {
          this.contents.setIn(path, value);
        }
      }
      /**
       * Change the YAML version and schema used by the document.
       * A `null` version disables support for directives, explicit tags, anchors, and aliases.
       * It also requires the `schema` option to be given as a `Schema` instance value.
       *
       * Overrides all previously set schema options.
       */
      setSchema(version, options = {}) {
        if (typeof version === "number")
          version = String(version);
        let opt;
        switch (version) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version;
            else
              this.directives = new directives.Directives({ version });
            opt = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt = null;
            break;
          default: {
            const sv = JSON.stringify(version);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options.schema instanceof Object)
          this.schema = options.schema;
        else if (opt)
          this.schema = new Schema.Schema(Object.assign(opt, options));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
      /**
       * A JSON representation of the document `contents`.
       *
       * @param jsonArg Used by `JSON.stringify` to indicate the array index or
       *   property name.
       */
      toJSON(jsonArg, onAnchor) {
        return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
      }
      /** A YAML representation of the document. */
      toString(options = {}) {
        if (this.errors.length > 0)
          throw new Error("Document with errors cannot be stringified");
        if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
          const s = JSON.stringify(options.indent);
          throw new Error(`"indent" option must be a positive integer, not ${s}`);
        }
        return stringifyDocument.stringifyDocument(this, options);
      }
    };
    function assertCollection(contents) {
      if (identity.isCollection(contents))
        return true;
      throw new Error("Expected a YAML collection as document contents");
    }
    exports.Document = Document;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/errors.js
var require_errors = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/errors.js"(exports) {
    "use strict";
    var YAMLError = class extends Error {
      constructor(name, pos, code, message) {
        super();
        this.name = name;
        this.code = code;
        this.message = message;
        this.pos = pos;
      }
    };
    var YAMLParseError = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLParseError", pos, code, message);
      }
    };
    var YAMLWarning = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLWarning", pos, code, message);
      }
    };
    var prettifyError = (src, lc) => (error) => {
      if (error.pos[0] === -1)
        return;
      error.linePos = error.pos.map((pos) => lc.linePos(pos));
      const { line, col } = error.linePos[0];
      error.message += ` at line ${line}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count = 1;
        const end = error.linePos[1];
        if (end?.line === line && end.col > col) {
          count = Math.max(1, Math.min(end.col - col, 80 - ci));
        }
        const pointer = " ".repeat(ci) + "^".repeat(count);
        error.message += `:

${lineStr}
${pointer}
`;
      }
    };
    exports.YAMLError = YAMLError;
    exports.YAMLParseError = YAMLParseError;
    exports.YAMLWarning = YAMLWarning;
    exports.prettifyError = prettifyError;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-props.js"(exports) {
    "use strict";
    function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
      let spaceBefore = false;
      let atNewline = startOnNewline;
      let hasSpace = startOnNewline;
      let comment = "";
      let commentSep = "";
      let hasNewline = false;
      let reqSpace = false;
      let tab = null;
      let anchor = null;
      let tag = null;
      let newlineAfterProp = null;
      let comma = null;
      let found = null;
      let start = null;
      for (const token of tokens) {
        if (reqSpace) {
          if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
            onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
          reqSpace = false;
        }
        if (tab) {
          if (atNewline && token.type !== "comment" && token.type !== "newline") {
            onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
          }
          tab = null;
        }
        switch (token.type) {
          case "space":
            if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
              tab = token;
            }
            hasSpace = true;
            break;
          case "comment": {
            if (!hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = token.source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += commentSep + cb;
            commentSep = "";
            atNewline = false;
            break;
          }
          case "newline":
            if (atNewline) {
              if (comment)
                comment += token.source;
              else if (!found || indicator !== "seq-item-ind")
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor || tag)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          case "tag": {
            if (tag)
              onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
            tag = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          }
          case indicator:
            if (anchor || tag)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
            found = token;
            atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
            hasSpace = false;
            break;
          case "comma":
            if (flow) {
              if (comma)
                onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
              comma = token;
              atNewline = false;
              hasSpace = false;
              break;
            }
          // else fallthrough
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
            atNewline = false;
            hasSpace = false;
        }
      }
      const last = tokens[tokens.length - 1];
      const end = last ? last.offset + last.source.length : offset;
      if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
        onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      }
      if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      return {
        comma,
        found,
        spaceBefore,
        comment,
        hasNewline,
        anchor,
        tag,
        newlineAfterProp,
        end,
        start: start ?? end
      };
    }
    exports.resolveProps = resolveProps;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-contains-newline.js"(exports) {
    "use strict";
    function containsNewline(key) {
      if (!key)
        return null;
      switch (key.type) {
        case "alias":
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          if (key.source.includes("\n"))
            return true;
          if (key.end) {
            for (const st of key.end)
              if (st.type === "newline")
                return true;
          }
          return false;
        case "flow-collection":
          for (const it of key.items) {
            for (const st of it.start)
              if (st.type === "newline")
                return true;
            if (it.sep) {
              for (const st of it.sep)
                if (st.type === "newline")
                  return true;
            }
            if (containsNewline(it.key) || containsNewline(it.value))
              return true;
          }
          return false;
        default:
          return true;
      }
    }
    exports.containsNewline = containsNewline;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-flow-indent-check.js"(exports) {
    "use strict";
    var utilContainsNewline = require_util_contains_newline();
    function flowIndentCheck(indent, fc, onError) {
      if (fc?.type === "flow-collection") {
        const end = fc.end[0];
        if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) {
          const msg = "Flow end indicator should be more indented than parent";
          onError(end, "BAD_INDENT", msg, true);
        }
      }
    }
    exports.flowIndentCheck = flowIndentCheck;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-map-includes.js"(exports) {
    "use strict";
    var identity = require_identity();
    function mapIncludes(ctx, items, search) {
      const { uniqueKeys } = ctx.options;
      if (uniqueKeys === false)
        return false;
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity.isScalar(a) && identity.isScalar(b) && a.value === b.value;
      return items.some((pair) => isEqual(pair.key, search));
    }
    exports.mapIncludes = mapIncludes;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-block-map.js"(exports) {
    "use strict";
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    var utilMapIncludes = require_util_map_includes();
    var startColMsg = "All mapping items must start at the same column";
    function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLMap.YAMLMap;
      const map = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      let offset = bm.offset;
      let commentEnd = null;
      for (const collItem of bm.items) {
        const { start, key, sep: sep2, value } = collItem;
        const keyProps = resolveProps.resolveProps(start, {
          indicator: "explicit-key-ind",
          next: key ?? sep2?.[0],
          offset,
          onError,
          parentIndent: bm.indent,
          startOnNewline: true
        });
        const implicitKey = !keyProps.found;
        if (implicitKey) {
          if (key) {
            if (key.type === "block-seq")
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
            else if ("indent" in key && key.indent !== bm.indent)
              onError(offset, "BAD_INDENT", startColMsg);
          }
          if (!keyProps.anchor && !keyProps.tag && !sep2) {
            commentEnd = keyProps.end;
            if (keyProps.comment) {
              if (map.comment)
                map.comment += "\n" + keyProps.comment;
              else
                map.comment = keyProps.comment;
            }
            continue;
          }
          if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key)) {
            onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
          }
        } else if (keyProps.found?.indent !== bm.indent) {
          onError(offset, "BAD_INDENT", startColMsg);
        }
        ctx.atKey = true;
        const keyStart = keyProps.end;
        const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, key, onError);
        ctx.atKey = false;
        if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        const valueProps = resolveProps.resolveProps(sep2 ?? [], {
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: bm.indent,
          startOnNewline: !key || key.type === "block-scalar"
        });
        offset = valueProps.end;
        if (valueProps.found) {
          if (implicitKey) {
            if (value?.type === "block-map" && !valueProps.hasNewline)
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
            if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
              onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep2, null, valueProps, onError);
          if (ctx.schema.compat)
            utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
          offset = valueNode.range[2];
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        } else {
          if (implicitKey)
            onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
          if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        }
      }
      if (commentEnd && commentEnd < offset)
        onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
      map.range = [bm.offset, offset, commentEnd ?? offset];
      return map;
    }
    exports.resolveBlockMap = resolveBlockMap;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-block-seq.js"(exports) {
    "use strict";
    var YAMLSeq = require_YAMLSeq();
    var resolveProps = require_resolve_props();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLSeq.YAMLSeq;
      const seq = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = bs.offset;
      let commentEnd = null;
      for (const { start, value } of bs.items) {
        const props = resolveProps.resolveProps(start, {
          indicator: "seq-item-ind",
          next: value,
          offset,
          onError,
          parentIndent: bs.indent,
          startOnNewline: true
        });
        if (!props.found) {
          if (props.anchor || props.tag || value) {
            if (value?.type === "block-seq")
              onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
            else
              onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
          } else {
            commentEnd = props.end;
            if (props.comment)
              seq.comment = props.comment;
            continue;
          }
        }
        const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
        offset = node.range[2];
        seq.items.push(node);
      }
      seq.range = [bs.offset, offset, commentEnd ?? offset];
      return seq;
    }
    exports.resolveBlockSeq = resolveBlockSeq;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-end.js"(exports) {
    "use strict";
    function resolveEnd(end, offset, reqSpace, onError) {
      let comment = "";
      if (end) {
        let hasSpace = false;
        let sep2 = "";
        for (const token of end) {
          const { source, type } = token;
          switch (type) {
            case "space":
              hasSpace = true;
              break;
            case "comment": {
              if (reqSpace && !hasSpace)
                onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
              const cb = source.substring(1) || " ";
              if (!comment)
                comment = cb;
              else
                comment += sep2 + cb;
              sep2 = "";
              break;
            }
            case "newline":
              if (comment)
                sep2 += source;
              hasSpace = true;
              break;
            default:
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
          }
          offset += source.length;
        }
      }
      return { comment, offset };
    }
    exports.resolveEnd = resolveEnd;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-flow-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilMapIncludes = require_util_map_includes();
    var blockMsg = "Block collections are not allowed within flow collections";
    var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
    function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
      const isMap = fc.start.source === "{";
      const fcName = isMap ? "flow map" : "flow sequence";
      const NodeClass = tag?.nodeClass ?? (isMap ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
      const coll = new NodeClass(ctx.schema);
      coll.flow = true;
      const atRoot = ctx.atRoot;
      if (atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = fc.offset + fc.start.source.length;
      for (let i = 0; i < fc.items.length; ++i) {
        const collItem = fc.items[i];
        const { start, key, sep: sep2, value } = collItem;
        const props = resolveProps.resolveProps(start, {
          flow: fcName,
          indicator: "explicit-key-ind",
          next: key ?? sep2?.[0],
          offset,
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (!props.found) {
          if (!props.anchor && !props.tag && !sep2 && !value) {
            if (i === 0 && props.comma)
              onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
            else if (i < fc.items.length - 1)
              onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
            if (props.comment) {
              if (coll.comment)
                coll.comment += "\n" + props.comment;
              else
                coll.comment = props.comment;
            }
            offset = props.end;
            continue;
          }
          if (!isMap && ctx.options.strict && utilContainsNewline.containsNewline(key))
            onError(
              key,
              // checked by containsNewline()
              "MULTILINE_IMPLICIT_KEY",
              "Implicit keys of flow sequence pairs need to be on a single line"
            );
        }
        if (i === 0) {
          if (props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        } else {
          if (!props.comma)
            onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
          if (props.comment) {
            let prevItemComment = "";
            loop: for (const st of start) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
            if (prevItemComment) {
              let prev = coll.items[coll.items.length - 1];
              if (identity.isPair(prev))
                prev = prev.value ?? prev.key;
              if (prev.comment)
                prev.comment += "\n" + prevItemComment;
              else
                prev.comment = prevItemComment;
              props.comment = props.comment.substring(prevItemComment.length + 1);
            }
          }
        }
        if (!isMap && !sep2 && !props.found) {
          const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep2, null, props, onError);
          coll.items.push(valueNode);
          offset = valueNode.range[2];
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else {
          ctx.atKey = true;
          const keyStart = props.end;
          const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
          if (isBlock(key))
            onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
          ctx.atKey = false;
          const valueProps = resolveProps.resolveProps(sep2 ?? [], {
            flow: fcName,
            indicator: "map-value-ind",
            next: value,
            offset: keyNode.range[2],
            onError,
            parentIndent: fc.indent,
            startOnNewline: false
          });
          if (valueProps.found) {
            if (!isMap && !props.found && ctx.options.strict) {
              if (sep2)
                for (const st of sep2) {
                  if (st === valueProps.found)
                    break;
                  if (st.type === "newline") {
                    onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                    break;
                  }
                }
              if (props.start < valueProps.found.offset - 1024)
                onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
            }
          } else if (value) {
            if ("source" in value && value.source?.[0] === ":")
              onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
            else
              onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep2, null, valueProps, onError) : null;
          if (valueNode) {
            if (isBlock(value))
              onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
          } else if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          if (isMap) {
            const map = coll;
            if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
              onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
            map.items.push(pair);
          } else {
            const map = new YAMLMap.YAMLMap(ctx.schema);
            map.flow = true;
            map.items.push(pair);
            const endRange = (valueNode ?? keyNode).range;
            map.range = [keyNode.range[0], endRange[1], endRange[2]];
            coll.items.push(map);
          }
          offset = valueNode ? valueNode.range[2] : valueProps.end;
        }
      }
      const expectedEnd = isMap ? "}" : "]";
      const [ce, ...ee] = fc.end;
      let cePos = offset;
      if (ce?.source === expectedEnd)
        cePos = ce.offset + ce.source.length;
      else {
        const name = fcName[0].toUpperCase() + fcName.substring(1);
        const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
        onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
        if (ce && ce.source.length !== 1)
          ee.unshift(ce);
      }
      if (ee.length > 0) {
        const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
        if (end.comment) {
          if (coll.comment)
            coll.comment += "\n" + end.comment;
          else
            coll.comment = end.comment;
        }
        coll.range = [fc.offset, cePos, end.offset];
      } else {
        coll.range = [fc.offset, cePos, cePos];
      }
      return coll;
    }
    exports.resolveFlowCollection = resolveFlowCollection;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveBlockMap = require_resolve_block_map();
    var resolveBlockSeq = require_resolve_block_seq();
    var resolveFlowCollection = require_resolve_flow_collection();
    function resolveCollection(CN, ctx, token, onError, tagName, tag) {
      const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag);
      const Coll = coll.constructor;
      if (tagName === "!" || tagName === Coll.tagName) {
        coll.tag = Coll.tagName;
        return coll;
      }
      if (tagName)
        coll.tag = tagName;
      return coll;
    }
    function composeCollection(CN, ctx, token, props, onError) {
      const tagToken = props.tag;
      const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
      if (token.type === "block-seq") {
        const { anchor, newlineAfterProp: nl } = props;
        const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
        if (lastProp && (!nl || nl.offset < lastProp.offset)) {
          const message = "Missing newline after block sequence props";
          onError(lastProp, "MISSING_CHAR", message);
        }
      }
      const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
      if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
      let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
      if (!tag) {
        const kt = ctx.schema.knownTags[tagName];
        if (kt?.collection === expType) {
          ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
          tag = kt;
        } else {
          if (kt) {
            onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
          } else {
            onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
          }
          return resolveCollection(CN, ctx, token, onError, tagName);
        }
      }
      const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
      const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
      const node = identity.isNode(res) ? res : new Scalar.Scalar(res);
      node.range = coll.range;
      node.tag = tagName;
      if (tag?.format)
        node.format = tag.format;
      return node;
    }
    exports.composeCollection = composeCollection;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-block-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function resolveBlockScalar(ctx, scalar, onError) {
      const start = scalar.offset;
      const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
      if (!header)
        return { value: "", type: null, comment: "", range: [start, start, start] };
      const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines = scalar.source ? splitLines(scalar.source) : [];
      let chompStart = lines.length;
      for (let i = lines.length - 1; i >= 0; --i) {
        const content = lines[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
        let end2 = start + header.length;
        if (scalar.source)
          end2 += scalar.source.length;
        return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
      }
      let trimIndent = scalar.indent + header.indent;
      let offset = scalar.offset + header.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines[i];
        if (content === "" || content === "\r") {
          if (header.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message);
          }
          if (header.indent === 0)
            trimIndent = indent.length;
          contentStart = i;
          if (trimIndent === 0 && !ctx.atRoot) {
            const message = "Block scalar values in collections must be indented";
            onError(offset, "BAD_INDENT", message);
          }
          break;
        }
        offset += indent.length + content.length + 1;
      }
      for (let i = lines.length - 1; i >= chompStart; --i) {
        if (lines[i][0].length > trimIndent)
          chompStart = i + 1;
      }
      let value = "";
      let sep2 = "";
      let prevMoreIndented = false;
      for (let i = 0; i < contentStart; ++i)
        value += lines[i][0].slice(trimIndent) + "\n";
      for (let i = contentStart; i < chompStart; ++i) {
        let [indent, content] = lines[i];
        offset += indent.length + content.length + 1;
        const crlf = content[content.length - 1] === "\r";
        if (crlf)
          content = content.slice(0, -1);
        if (content && indent.length < trimIndent) {
          const src = header.indent ? "explicit indentation indicator" : "first line";
          const message = `Block scalar lines must not be less indented than their ${src}`;
          onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
          indent = "";
        }
        if (type === Scalar.Scalar.BLOCK_LITERAL) {
          value += sep2 + indent.slice(trimIndent) + content;
          sep2 = "\n";
        } else if (indent.length > trimIndent || content[0] === "	") {
          if (sep2 === " ")
            sep2 = "\n";
          else if (!prevMoreIndented && sep2 === "\n")
            sep2 = "\n\n";
          value += sep2 + indent.slice(trimIndent) + content;
          sep2 = "\n";
          prevMoreIndented = true;
        } else if (content === "") {
          if (sep2 === "\n")
            value += "\n";
          else
            sep2 = "\n";
        } else {
          value += sep2 + content;
          sep2 = " ";
          prevMoreIndented = false;
        }
      }
      switch (header.chomp) {
        case "-":
          break;
        case "+":
          for (let i = chompStart; i < lines.length; ++i)
            value += "\n" + lines[i][0].slice(trimIndent);
          if (value[value.length - 1] !== "\n")
            value += "\n";
          break;
        default:
          value += "\n";
      }
      const end = start + header.length + scalar.source.length;
      return { value, type, comment: header.comment, range: [start, end, end] };
    }
    function parseBlockScalarHeader({ offset, props }, strict, onError) {
      if (props[0].type !== "block-scalar-header") {
        onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
        return null;
      }
      const { source } = props[0];
      const mode = source[0];
      let indent = 0;
      let chomp = "";
      let error = -1;
      for (let i = 1; i < source.length; ++i) {
        const ch = source[i];
        if (!chomp && (ch === "-" || ch === "+"))
          chomp = ch;
        else {
          const n = Number(ch);
          if (!indent && n)
            indent = n;
          else if (error === -1)
            error = offset + i;
        }
      }
      if (error !== -1)
        onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
      let hasSpace = false;
      let comment = "";
      let length = source.length;
      for (let i = 1; i < props.length; ++i) {
        const token = props[i];
        switch (token.type) {
          case "space":
            hasSpace = true;
          // fallthrough
          case "newline":
            length += token.source.length;
            break;
          case "comment":
            if (strict && !hasSpace) {
              const message = "Comments must be separated from other tokens by white space characters";
              onError(token, "MISSING_CHAR", message);
            }
            length += token.source.length;
            comment = token.source.substring(1);
            break;
          case "error":
            onError(token, "UNEXPECTED_TOKEN", token.message);
            length += token.source.length;
            break;
          /* istanbul ignore next should not happen */
          default: {
            const message = `Unexpected token in block scalar header: ${token.type}`;
            onError(token, "UNEXPECTED_TOKEN", message);
            const ts = token.source;
            if (ts && typeof ts === "string")
              length += ts.length;
          }
        }
      }
      return { mode, indent, chomp, comment, length };
    }
    function splitLines(source) {
      const split = source.split(/\n( *)/);
      const first = split[0];
      const m = first.match(/^( *)/);
      const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
      const lines = [line0];
      for (let i = 1; i < split.length; i += 2)
        lines.push([split[i], split[i + 1]]);
      return lines;
    }
    exports.resolveBlockScalar = resolveBlockScalar;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-flow-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var resolveEnd = require_resolve_end();
    function resolveFlowScalar(scalar, strict, onError) {
      const { offset, type, source, end } = scalar;
      let _type;
      let value;
      const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
      switch (type) {
        case "scalar":
          _type = Scalar.Scalar.PLAIN;
          value = plainValue(source, _onError);
          break;
        case "single-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_SINGLE;
          value = singleQuotedValue(source, _onError);
          break;
        case "double-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_DOUBLE;
          value = doubleQuotedValue(source, _onError);
          break;
        /* istanbul ignore next should not happen */
        default:
          onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
          return {
            value: "",
            type: null,
            comment: "",
            range: [offset, offset + source.length, offset + source.length]
          };
      }
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
      return {
        value,
        type: _type,
        comment: re.comment,
        range: [offset, valueEnd, re.offset]
      };
    }
    function plainValue(source, onError) {
      let badChar = "";
      switch (source[0]) {
        /* istanbul ignore next should not happen */
        case "	":
          badChar = "a tab character";
          break;
        case ",":
          badChar = "flow indicator character ,";
          break;
        case "%":
          badChar = "directive indicator character %";
          break;
        case "|":
        case ">": {
          badChar = `block scalar indicator ${source[0]}`;
          break;
        }
        case "@":
        case "`": {
          badChar = `reserved character ${source[0]}`;
          break;
        }
      }
      if (badChar)
        onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
      return unfoldLines(source);
    }
    function singleQuotedValue(source, onError) {
      if (source[source.length - 1] !== "'" || source.length === 1)
        onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
      return unfoldLines(source.slice(1, -1)).replace(/''/g, "'");
    }
    function unfoldLines(source) {
      const line = /(.*?)\r?\n/sy;
      let match = line.exec(source);
      if (!match)
        return source;
      let trimEnd, trimBoth;
      try {
        trimEnd = new RegExp("(?<![ 	])[ 	]+$");
        trimBoth = new RegExp("^[ 	]+|(?<![ 	])[ 	]+$", "g");
      } catch {
        trimEnd = /[ \t]+$/;
        trimBoth = /^[ \t]+|[ \t]+$/g;
      }
      let res = match[1].replace(trimEnd, "");
      let sep2 = " ";
      let pos = line.lastIndex;
      while (match = line.exec(source)) {
        const lm = match[1].replace(trimBoth, "");
        if (lm === "") {
          if (sep2 === "\n")
            res += sep2;
          else
            sep2 = "\n";
        } else {
          res += sep2 + lm;
          sep2 = " ";
        }
        pos = line.lastIndex;
      }
      const last = /[ \t]*(.*)/sy;
      last.lastIndex = pos;
      match = last.exec(source);
      return res + sep2 + (match?.[1] ?? "");
    }
    function doubleQuotedValue(source, onError) {
      let res = "";
      for (let i = 1; i < source.length - 1; ++i) {
        const ch = source[i];
        if (ch === "\r" && source[i + 1] === "\n")
          continue;
        if (ch === "\n") {
          const { fold, offset } = foldNewline(source, i);
          res += fold;
          i = offset;
        } else if (ch === "\\") {
          let next = source[++i];
          const cc = escapeCodes[next];
          if (cc)
            res += cc;
          else if (next === "\n") {
            next = source[i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "\r" && source[i + 1] === "\n") {
            next = source[++i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "x" || next === "u" || next === "U") {
            const length = next === "x" ? 2 : next === "u" ? 4 : 8;
            res += parseCharCode(source, i + 1, length, onError);
            i += length;
          } else {
            const raw = source.substr(i - 1, 2);
            onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
            res += raw;
          }
        } else if (ch === " " || ch === "	") {
          const wsStart = i;
          let next = source[i + 1];
          while (next === " " || next === "	")
            next = source[++i + 1];
          if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
            res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
        } else {
          res += ch;
        }
      }
      if (source[source.length - 1] !== '"' || source.length === 1)
        onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
      return res;
    }
    function foldNewline(source, offset) {
      let fold = "";
      let ch = source[offset + 1];
      while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
        if (ch === "\r" && source[offset + 2] !== "\n")
          break;
        if (ch === "\n")
          fold += "\n";
        offset += 1;
        ch = source[offset + 1];
      }
      if (!fold)
        fold = " ";
      return { fold, offset };
    }
    var escapeCodes = {
      "0": "\0",
      // null character
      a: "\x07",
      // bell character
      b: "\b",
      // backspace
      e: "\x1B",
      // escape character
      f: "\f",
      // form feed
      n: "\n",
      // line feed
      r: "\r",
      // carriage return
      t: "	",
      // horizontal tab
      v: "\v",
      // vertical tab
      N: "\x85",
      // Unicode next line
      _: "\xA0",
      // Unicode non-breaking space
      L: "\u2028",
      // Unicode line separator
      P: "\u2029",
      // Unicode paragraph separator
      " ": " ",
      '"': '"',
      "/": "/",
      "\\": "\\",
      "	": "	"
    };
    function parseCharCode(source, offset, length, onError) {
      const cc = source.substr(offset, length);
      const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
      const code = ok ? parseInt(cc, 16) : NaN;
      try {
        return String.fromCodePoint(code);
      } catch {
        const raw = source.substr(offset - 2, length + 2);
        onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        return raw;
      }
    }
    exports.resolveFlowScalar = resolveFlowScalar;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    function composeScalar(ctx, token, tagToken, onError) {
      const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
      const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
      let tag;
      if (ctx.options.stringKeys && ctx.atKey) {
        tag = ctx.schema[identity.SCALAR];
      } else if (tagName)
        tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
      else if (token.type === "scalar")
        tag = findScalarTagByTest(ctx, value, token, onError);
      else
        tag = ctx.schema[identity.SCALAR];
      let scalar;
      try {
        const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar = identity.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar = new Scalar.Scalar(value);
      }
      scalar.range = range;
      scalar.source = value;
      if (type)
        scalar.type = type;
      if (tagName)
        scalar.tag = tagName;
      if (tag.format)
        scalar.format = tag.format;
      if (comment)
        scalar.comment = comment;
      return scalar;
    }
    function findScalarTagByName(schema, value, tagName, tagToken, onError) {
      if (tagName === "!")
        return schema[identity.SCALAR];
      const matchWithTest = [];
      for (const tag of schema.tags) {
        if (!tag.collection && tag.tag === tagName) {
          if (tag.default && tag.test)
            matchWithTest.push(tag);
          else
            return tag;
        }
      }
      for (const tag of matchWithTest)
        if (tag.test?.test(value))
          return tag;
      const kt = schema.knownTags[tagName];
      if (kt && !kt.collection) {
        schema.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
        return kt;
      }
      onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
      return schema[identity.SCALAR];
    }
    function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
      const tag = schema.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema[identity.SCALAR];
      if (schema.compat) {
        const compat = schema.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema[identity.SCALAR];
        if (tag.tag !== compat.tag) {
          const ts = directives.tagString(tag.tag);
          const cs = directives.tagString(compat.tag);
          const msg = `Value may be parsed as either ${ts} or ${cs}`;
          onError(token, "TAG_RESOLVE_FAILED", msg, true);
        }
      }
      return tag;
    }
    exports.composeScalar = composeScalar;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-empty-scalar-position.js"(exports) {
    "use strict";
    function emptyScalarPosition(offset, before, pos) {
      if (before) {
        pos ?? (pos = before.length);
        for (let i = pos - 1; i >= 0; --i) {
          let st = before[i];
          switch (st.type) {
            case "space":
            case "comment":
            case "newline":
              offset -= st.source.length;
              continue;
          }
          st = before[++i];
          while (st?.type === "space") {
            offset += st.source.length;
            st = before[++i];
          }
          break;
        }
      }
      return offset;
    }
    exports.emptyScalarPosition = emptyScalarPosition;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-node.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var composeCollection = require_compose_collection();
    var composeScalar = require_compose_scalar();
    var resolveEnd = require_resolve_end();
    var utilEmptyScalarPosition = require_util_empty_scalar_position();
    var CN = { composeNode, composeEmptyNode };
    function composeNode(ctx, token, props, onError) {
      const atKey = ctx.atKey;
      const { spaceBefore, comment, anchor, tag } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor || tag)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          try {
            node = composeCollection.composeCollection(CN, ctx, token, props, onError);
            if (anchor)
              node.anchor = anchor.source.substring(1);
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            onError(token, "RESOURCE_EXHAUSTION", message);
          }
          break;
        default: {
          const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
          onError(token, "UNEXPECTED_TOKEN", message);
          isSrcToken = false;
        }
      }
      node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
      if (anchor && node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      if (atKey && ctx.options.stringKeys && (!identity.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
        const msg = "With stringKeys, all keys must be strings";
        onError(tag ?? token, "NON_STRING_KEY", msg);
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        if (token.type === "scalar" && token.source === "")
          node.comment = comment;
        else
          node.commentBefore = comment;
      }
      if (ctx.options.keepSourceTokens && isSrcToken)
        node.srcToken = token;
      return node;
    }
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag, onError);
      if (anchor) {
        node.anchor = anchor.source.substring(1);
        if (node.anchor === "")
          onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        node.comment = comment;
        node.range[2] = end;
      }
      return node;
    }
    function composeAlias({ options }, { offset, source, end }, onError) {
      const alias = new Alias.Alias(source.substring(1));
      if (alias.source === "")
        onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
      if (alias.source.endsWith(":"))
        onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, options.strict, onError);
      alias.range = [offset, valueEnd, re.offset];
      if (re.comment)
        alias.comment = re.comment;
      return alias;
    }
    exports.composeEmptyNode = composeEmptyNode;
    exports.composeNode = composeNode;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-doc.js"(exports) {
    "use strict";
    var Document = require_Document();
    var composeNode = require_compose_node();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    function composeDoc(options, directives, { offset, start, value, end }, onError) {
      const opts = Object.assign({ _directives: directives }, options);
      const doc = new Document.Document(void 0, opts);
      const ctx = {
        atKey: false,
        atRoot: true,
        directives: doc.directives,
        options: doc.options,
        schema: doc.schema
      };
      const props = resolveProps.resolveProps(start, {
        indicator: "doc-start",
        next: value ?? end?.[0],
        offset,
        onError,
        parentIndent: 0,
        startOnNewline: true
      });
      if (props.found) {
        doc.directives.docStart = true;
        if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
          onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
      }
      doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start, null, props, onError);
      const contentEnd = doc.contents.range[2];
      const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
      if (re.comment)
        doc.comment = re.comment;
      doc.range = [offset, contentEnd, re.offset];
      return doc;
    }
    exports.composeDoc = composeDoc;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/composer.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var directives = require_directives();
    var Document = require_Document();
    var errors = require_errors();
    var identity = require_identity();
    var composeDoc = require_compose_doc();
    var resolveEnd = require_resolve_end();
    function getErrorPos(src) {
      if (typeof src === "number")
        return [src, src + 1];
      if (Array.isArray(src))
        return src.length === 2 ? src : [src[0], src[1]];
      const { offset, source } = src;
      return [offset, offset + (typeof source === "string" ? source.length : 1)];
    }
    function parsePrelude(prelude) {
      let comment = "";
      let atComment = false;
      let afterEmptyLine = false;
      for (let i = 0; i < prelude.length; ++i) {
        const source = prelude[i];
        switch (source[0]) {
          case "#":
            comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
            atComment = true;
            afterEmptyLine = false;
            break;
          case "%":
            if (prelude[i + 1]?.[0] !== "#")
              i += 1;
            atComment = false;
            break;
          default:
            if (!atComment)
              afterEmptyLine = true;
            atComment = false;
        }
      }
      return { comment, afterEmptyLine };
    }
    var Composer = class {
      constructor(options = {}) {
        this.doc = null;
        this.atDirectives = false;
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
        this.onError = (source, code, message, warning) => {
          const pos = getErrorPos(source);
          if (warning)
            this.warnings.push(new errors.YAMLWarning(pos, code, message));
          else
            this.errors.push(new errors.YAMLParseError(pos, code, message));
        };
        this.directives = new directives.Directives({ version: options.version || "1.2" });
        this.options = options;
      }
      decorate(doc, afterDoc) {
        const { comment, afterEmptyLine } = parsePrelude(this.prelude);
        if (comment) {
          const dc = doc.contents;
          if (afterDoc) {
            doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
          } else if (afterEmptyLine || doc.directives.docStart || !dc) {
            doc.commentBefore = comment;
          } else if (identity.isCollection(dc) && !dc.flow && dc.items.length > 0) {
            let it = dc.items[0];
            if (identity.isPair(it))
              it = it.key;
            const cb = it.commentBefore;
            it.commentBefore = cb ? `${comment}
${cb}` : comment;
          } else {
            const cb = dc.commentBefore;
            dc.commentBefore = cb ? `${comment}
${cb}` : comment;
          }
        }
        if (afterDoc) {
          for (let i = 0; i < this.errors.length; ++i)
            doc.errors.push(this.errors[i]);
          for (let i = 0; i < this.warnings.length; ++i)
            doc.warnings.push(this.warnings[i]);
        } else {
          doc.errors = this.errors;
          doc.warnings = this.warnings;
        }
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
      }
      /**
       * Current stream status information.
       *
       * Mostly useful at the end of input for an empty stream.
       */
      streamInfo() {
        return {
          comment: parsePrelude(this.prelude).comment,
          directives: this.directives,
          errors: this.errors,
          warnings: this.warnings
        };
      }
      /**
       * Compose tokens into documents.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *compose(tokens, forceDoc = false, endOffset = -1) {
        for (const token of tokens)
          yield* this.next(token);
        yield* this.end(forceDoc, endOffset);
      }
      /** Advance the composer by one CST token. */
      *next(token) {
        if (node_process.env.LOG_STREAM)
          console.dir(token, { depth: null });
        switch (token.type) {
          case "directive":
            this.directives.add(token.source, (offset, message, warning) => {
              const pos = getErrorPos(token);
              pos[0] += offset;
              this.onError(pos, "BAD_DIRECTIVE", message, warning);
            });
            this.prelude.push(token.source);
            this.atDirectives = true;
            break;
          case "document": {
            const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
            if (this.atDirectives && !doc.directives.docStart)
              this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
            this.decorate(doc, false);
            if (this.doc)
              yield this.doc;
            this.doc = doc;
            this.atDirectives = false;
            break;
          }
          case "byte-order-mark":
          case "space":
            break;
          case "comment":
          case "newline":
            this.prelude.push(token.source);
            break;
          case "error": {
            const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
            const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
            if (this.atDirectives || !this.doc)
              this.errors.push(error);
            else
              this.doc.errors.push(error);
            break;
          }
          case "doc-end": {
            if (!this.doc) {
              const msg = "Unexpected doc-end without preceding document";
              this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
              break;
            }
            this.doc.directives.docEnd = true;
            const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
            this.decorate(this.doc, true);
            if (end.comment) {
              const dc = this.doc.comment;
              this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
            }
            this.doc.range[2] = end.offset;
            break;
          }
          default:
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
        }
      }
      /**
       * Call at end of input to yield any remaining document.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *end(forceDoc = false, endOffset = -1) {
        if (this.doc) {
          this.decorate(this.doc, true);
          yield this.doc;
          this.doc = null;
        } else if (forceDoc) {
          const opts = Object.assign({ _directives: this.directives }, this.options);
          const doc = new Document.Document(void 0, opts);
          if (this.atDirectives)
            this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
          doc.range = [0, endOffset, endOffset];
          this.decorate(doc, false);
          yield doc;
        }
      }
    };
    exports.Composer = Composer;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst-scalar.js"(exports) {
    "use strict";
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    var errors = require_errors();
    var stringifyString = require_stringifyString();
    function resolveAsScalar(token, strict = true, onError) {
      if (token) {
        const _onError = (pos, code, message) => {
          const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
          if (onError)
            onError(offset, code, message);
          else
            throw new errors.YAMLParseError([offset, offset + 1], code, message);
        };
        switch (token.type) {
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
          case "block-scalar":
            return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
        }
      }
      return null;
    }
    function createScalarToken(value, context) {
      const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context;
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey,
        indent: indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      const end = context.end ?? [
        { type: "newline", offset: -1, indent, source: "\n" }
      ];
      switch (source[0]) {
        case "|":
        case ">": {
          const he = source.indexOf("\n");
          const head = source.substring(0, he);
          const body = source.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body };
        }
        case '"':
          return { type: "double-quoted-scalar", offset, indent, source, end };
        case "'":
          return { type: "single-quoted-scalar", offset, indent, source, end };
        default:
          return { type: "scalar", offset, indent, source, end };
      }
    }
    function setScalarValue(token, value, context = {}) {
      let { afterKey = false, implicitKey = false, inFlow = false, type } = context;
      let indent = "indent" in token ? token.indent : null;
      if (afterKey && typeof indent === "number")
        indent += 2;
      if (!type)
        switch (token.type) {
          case "single-quoted-scalar":
            type = "QUOTE_SINGLE";
            break;
          case "double-quoted-scalar":
            type = "QUOTE_DOUBLE";
            break;
          case "block-scalar": {
            const header = token.props[0];
            if (header.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
            break;
          }
          default:
            type = "PLAIN";
        }
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey: implicitKey || indent === null,
        indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      switch (source[0]) {
        case "|":
        case ">":
          setBlockScalarValue(token, source);
          break;
        case '"':
          setFlowScalarValue(token, source, "double-quoted-scalar");
          break;
        case "'":
          setFlowScalarValue(token, source, "single-quoted-scalar");
          break;
        default:
          setFlowScalarValue(token, source, "scalar");
      }
    }
    function setBlockScalarValue(token, source) {
      const he = source.indexOf("\n");
      const head = source.substring(0, he);
      const body = source.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header = token.props[0];
        if (header.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header.source = head;
        token.source = body;
      } else {
        const { offset } = token;
        const indent = "indent" in token ? token.indent : -1;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0))
          props.push({ type: "newline", offset: -1, indent, source: "\n" });
        for (const key of Object.keys(token))
          if (key !== "type" && key !== "offset")
            delete token[key];
        Object.assign(token, { type: "block-scalar", indent, props, source: body });
      }
    }
    function addEndtoBlockProps(props, end) {
      if (end)
        for (const st of end)
          switch (st.type) {
            case "space":
            case "comment":
              props.push(st);
              break;
            case "newline":
              props.push(st);
              return true;
          }
      return false;
    }
    function setFlowScalarValue(token, source, type) {
      switch (token.type) {
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          token.type = type;
          token.source = source;
          break;
        case "block-scalar": {
          const end = token.props.slice(1);
          let oa = source.length;
          if (token.props[0].type === "block-scalar-header")
            oa -= token.props[0].source.length;
          for (const tok of end)
            tok.offset += oa;
          delete token.props;
          Object.assign(token, { type, source, end });
          break;
        }
        case "block-map":
        case "block-seq": {
          const offset = token.offset + source.length;
          const nl = { type: "newline", offset, indent: token.indent, source: "\n" };
          delete token.items;
          Object.assign(token, { type, source, end: [nl] });
          break;
        }
        default: {
          const indent = "indent" in token ? token.indent : -1;
          const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
          for (const key of Object.keys(token))
            if (key !== "type" && key !== "offset")
              delete token[key];
          Object.assign(token, { type, indent, source, end });
        }
      }
    }
    exports.createScalarToken = createScalarToken;
    exports.resolveAsScalar = resolveAsScalar;
    exports.setScalarValue = setScalarValue;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst-stringify.js"(exports) {
    "use strict";
    var stringify = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
    function stringifyToken(token) {
      switch (token.type) {
        case "block-scalar": {
          let res = "";
          for (const tok of token.props)
            res += stringifyToken(tok);
          return res + token.source;
        }
        case "block-map":
        case "block-seq": {
          let res = "";
          for (const item of token.items)
            res += stringifyItem(item);
          return res;
        }
        case "flow-collection": {
          let res = token.start.source;
          for (const item of token.items)
            res += stringifyItem(item);
          for (const st of token.end)
            res += st.source;
          return res;
        }
        case "document": {
          let res = stringifyItem(token);
          if (token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
        default: {
          let res = token.source;
          if ("end" in token && token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
      }
    }
    function stringifyItem({ start, key, sep: sep2, value }) {
      let res = "";
      for (const st of start)
        res += st.source;
      if (key)
        res += stringifyToken(key);
      if (sep2)
        for (const st of sep2)
          res += st.source;
      if (value)
        res += stringifyToken(value);
      return res;
    }
    exports.stringify = stringify;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst-visit.js"(exports) {
    "use strict";
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove item");
    function visit(cst, visitor) {
      if ("type" in cst && cst.type === "document")
        cst = { start: cst.start, value: cst.value };
      _visit(Object.freeze([]), cst, visitor);
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    visit.itemAtPath = (cst, path) => {
      let item = cst;
      for (const [field, index] of path) {
        const tok = item?.[field];
        if (tok && "items" in tok) {
          item = tok.items[index];
        } else
          return void 0;
      }
      return item;
    };
    visit.parentCollection = (cst, path) => {
      const parent = visit.itemAtPath(cst, path.slice(0, -1));
      const field = path[path.length - 1][0];
      const coll = parent?.[field];
      if (coll && "items" in coll)
        return coll;
      throw new Error("Parent collection not found");
    };
    function _visit(path, item, visitor) {
      let ctrl = visitor(item, path);
      if (typeof ctrl === "symbol")
        return ctrl;
      for (const field of ["key", "value"]) {
        const token = item[field];
        if (token && "items" in token) {
          for (let i = 0; i < token.items.length; ++i) {
            const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              token.items.splice(i, 1);
              i -= 1;
            }
          }
          if (typeof ctrl === "function" && field === "key")
            ctrl = ctrl(item, path);
        }
      }
      return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
    }
    exports.visit = visit;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst.js"(exports) {
    "use strict";
    var cstScalar = require_cst_scalar();
    var cstStringify = require_cst_stringify();
    var cstVisit = require_cst_visit();
    var BOM = "\uFEFF";
    var DOCUMENT = "";
    var FLOW_END = "";
    var SCALAR = "";
    var isCollection = (token) => !!token && "items" in token;
    var isScalar = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
    function prettyToken(token) {
      switch (token) {
        case BOM:
          return "<BOM>";
        case DOCUMENT:
          return "<DOC>";
        case FLOW_END:
          return "<FLOW_END>";
        case SCALAR:
          return "<SCALAR>";
        default:
          return JSON.stringify(token);
      }
    }
    function tokenType(source) {
      switch (source) {
        case BOM:
          return "byte-order-mark";
        case DOCUMENT:
          return "doc-mode";
        case FLOW_END:
          return "flow-error-end";
        case SCALAR:
          return "scalar";
        case "---":
          return "doc-start";
        case "...":
          return "doc-end";
        case "":
        case "\n":
        case "\r\n":
          return "newline";
        case "-":
          return "seq-item-ind";
        case "?":
          return "explicit-key-ind";
        case ":":
          return "map-value-ind";
        case "{":
          return "flow-map-start";
        case "}":
          return "flow-map-end";
        case "[":
          return "flow-seq-start";
        case "]":
          return "flow-seq-end";
        case ",":
          return "comma";
      }
      switch (source[0]) {
        case " ":
        case "	":
          return "space";
        case "#":
          return "comment";
        case "%":
          return "directive-line";
        case "*":
          return "alias";
        case "&":
          return "anchor";
        case "!":
          return "tag";
        case "'":
          return "single-quoted-scalar";
        case '"':
          return "double-quoted-scalar";
        case "|":
        case ">":
          return "block-scalar-header";
      }
      return null;
    }
    exports.createScalarToken = cstScalar.createScalarToken;
    exports.resolveAsScalar = cstScalar.resolveAsScalar;
    exports.setScalarValue = cstScalar.setScalarValue;
    exports.stringify = cstStringify.stringify;
    exports.visit = cstVisit.visit;
    exports.BOM = BOM;
    exports.DOCUMENT = DOCUMENT;
    exports.FLOW_END = FLOW_END;
    exports.SCALAR = SCALAR;
    exports.isCollection = isCollection;
    exports.isScalar = isScalar;
    exports.prettyToken = prettyToken;
    exports.tokenType = tokenType;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/lexer.js"(exports) {
    "use strict";
    var cst = require_cst();
    function isEmpty(ch) {
      switch (ch) {
        case void 0:
        case " ":
        case "\n":
        case "\r":
        case "	":
          return true;
        default:
          return false;
      }
    }
    var hexDigits = new Set("0123456789ABCDEFabcdef");
    var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
    var flowIndicatorChars = new Set(",[]{}");
    var invalidAnchorChars = new Set(" ,[]{}\n\r	");
    var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
    var Lexer = class {
      constructor() {
        this.atEnd = false;
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        this.buffer = "";
        this.flowKey = false;
        this.flowLevel = 0;
        this.indentNext = 0;
        this.indentValue = 0;
        this.lineEndPos = null;
        this.next = null;
        this.pos = 0;
      }
      /**
       * Generate YAML tokens from the `source` string. If `incomplete`,
       * a part of the last line may be left as a buffer for the next call.
       *
       * @returns A generator of lexical tokens
       */
      *lex(source, incomplete = false) {
        if (source) {
          if (typeof source !== "string")
            throw TypeError("source is not a string");
          this.buffer = this.buffer ? this.buffer + source : source;
          this.lineEndPos = null;
        }
        this.atEnd = !incomplete;
        let next = this.next ?? "stream";
        while (next && (incomplete || this.hasChars(1)))
          next = yield* this.parseNext(next);
      }
      atLineEnd() {
        let i = this.pos;
        let ch = this.buffer[i];
        while (ch === " " || ch === "	")
          ch = this.buffer[++i];
        if (!ch || ch === "#" || ch === "\n")
          return true;
        if (ch === "\r")
          return this.buffer[i + 1] === "\n";
        return false;
      }
      charAt(n) {
        return this.buffer[this.pos + n];
      }
      continueScalar(offset) {
        let ch = this.buffer[offset];
        if (this.indentNext > 0) {
          let indent = 0;
          while (ch === " ")
            ch = this.buffer[++indent + offset];
          if (ch === "\r") {
            const next = this.buffer[indent + offset + 1];
            if (next === "\n" || !next && !this.atEnd)
              return offset + indent + 1;
          }
          return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
        }
        if (ch === "-" || ch === ".") {
          const dt = this.buffer.substr(offset, 3);
          if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
            return -1;
        }
        return offset;
      }
      getLine() {
        let end = this.lineEndPos;
        if (typeof end !== "number" || end !== -1 && end < this.pos) {
          end = this.buffer.indexOf("\n", this.pos);
          this.lineEndPos = end;
        }
        if (end === -1)
          return this.atEnd ? this.buffer.substring(this.pos) : null;
        if (this.buffer[end - 1] === "\r")
          end -= 1;
        return this.buffer.substring(this.pos, end);
      }
      hasChars(n) {
        return this.pos + n <= this.buffer.length;
      }
      setNext(state) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state;
        return null;
      }
      peek(n) {
        return this.buffer.substr(this.pos, n);
      }
      *parseNext(next) {
        switch (next) {
          case "stream":
            return yield* this.parseStream();
          case "line-start":
            return yield* this.parseLineStart();
          case "block-start":
            return yield* this.parseBlockStart();
          case "doc":
            return yield* this.parseDocument();
          case "flow":
            return yield* this.parseFlowCollection();
          case "quoted-scalar":
            return yield* this.parseQuotedScalar();
          case "block-scalar":
            return yield* this.parseBlockScalar();
          case "plain-scalar":
            return yield* this.parsePlainScalar();
        }
      }
      *parseStream() {
        let line = this.getLine();
        if (line === null)
          return this.setNext("stream");
        if (line[0] === cst.BOM) {
          yield* this.pushCount(1);
          line = line.substring(1);
        }
        if (line[0] === "%") {
          let dirEnd = line.length;
          let cs = line.indexOf("#");
          while (cs !== -1) {
            const ch = line[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line.length - n);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line.length - sp);
          yield* this.pushNewline();
          return "stream";
        }
        yield cst.DOCUMENT;
        return yield* this.parseLineStart();
      }
      *parseLineStart() {
        const ch = this.charAt(0);
        if (!ch && !this.atEnd)
          return this.setNext("line-start");
        if (ch === "-" || ch === ".") {
          if (!this.atEnd && !this.hasChars(4))
            return this.setNext("line-start");
          const s = this.peek(3);
          if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
            yield* this.pushCount(3);
            this.indentValue = 0;
            this.indentNext = 0;
            return s === "---" ? "doc" : "stream";
          }
        }
        this.indentValue = yield* this.pushSpaces(false);
        if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
          this.indentNext = this.indentValue;
        return yield* this.parseBlockStart();
      }
      *parseBlockStart() {
        const [ch0, ch1] = this.peek(2);
        if (!ch1 && !this.atEnd)
          return this.setNext("block-start");
        if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
          const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
          this.indentNext = this.indentValue + 1;
          this.indentValue += n;
          return "block-start";
        }
        return "doc";
      }
      *parseDocument() {
        yield* this.pushSpaces(true);
        const line = this.getLine();
        if (line === null)
          return this.setNext("doc");
        let n = yield* this.pushIndicators();
        switch (line[n]) {
          case "#":
            yield* this.pushCount(line.length - n);
          // fallthrough
          case void 0:
            yield* this.pushNewline();
            return yield* this.parseLineStart();
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel = 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            return "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "doc";
          case '"':
          case "'":
            return yield* this.parseQuotedScalar();
          case "|":
          case ">":
            n += yield* this.parseBlockScalarHeader();
            n += yield* this.pushSpaces(true);
            yield* this.pushCount(line.length - n);
            yield* this.pushNewline();
            return yield* this.parseBlockScalar();
          default:
            return yield* this.parsePlainScalar();
        }
      }
      *parseFlowCollection() {
        let nl, sp;
        let indent = -1;
        do {
          nl = yield* this.pushNewline();
          if (nl > 0) {
            sp = yield* this.pushSpaces(false);
            this.indentValue = indent = sp;
          } else {
            sp = 0;
          }
          sp += yield* this.pushSpaces(true);
        } while (nl + sp > 0);
        const line = this.getLine();
        if (line === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n = 0;
        while (line[n] === ",") {
          n += yield* this.pushCount(1);
          n += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n += yield* this.pushIndicators();
        switch (line[n]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line.length - n);
            return "flow";
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel += 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            this.flowKey = true;
            this.flowLevel -= 1;
            return this.flowLevel ? "flow" : "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "flow";
          case '"':
          case "'":
            this.flowKey = true;
            return yield* this.parseQuotedScalar();
          case ":": {
            const next = this.charAt(1);
            if (this.flowKey || isEmpty(next) || next === ",") {
              this.flowKey = false;
              yield* this.pushCount(1);
              yield* this.pushSpaces(true);
              return "flow";
            }
          }
          // fallthrough
          default:
            this.flowKey = false;
            return yield* this.parsePlainScalar();
        }
      }
      *parseQuotedScalar() {
        const quote = this.charAt(0);
        let end = this.buffer.indexOf(quote, this.pos + 1);
        if (quote === "'") {
          while (end !== -1 && this.buffer[end + 1] === "'")
            end = this.buffer.indexOf("'", end + 2);
        } else {
          while (end !== -1) {
            let n = 0;
            while (this.buffer[end - 1 - n] === "\\")
              n += 1;
            if (n % 2 === 0)
              break;
            end = this.buffer.indexOf('"', end + 1);
          }
        }
        const qb = this.buffer.substring(0, end);
        let nl = qb.indexOf("\n", this.pos);
        if (nl !== -1) {
          while (nl !== -1) {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = qb.indexOf("\n", cs);
          }
          if (nl !== -1) {
            end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
          }
        }
        if (end === -1) {
          if (!this.atEnd)
            return this.setNext("quoted-scalar");
          end = this.buffer.length;
        }
        yield* this.pushToIndex(end + 1, false);
        return this.flowLevel ? "flow" : "doc";
      }
      *parseBlockScalarHeader() {
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        let i = this.pos;
        while (true) {
          const ch = this.buffer[++i];
          if (ch === "+")
            this.blockScalarKeep = true;
          else if (ch > "0" && ch <= "9")
            this.blockScalarIndent = Number(ch) - 1;
          else if (ch !== "-")
            break;
        }
        return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
      }
      *parseBlockScalar() {
        let nl = this.pos - 1;
        let indent = 0;
        let ch;
        loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case "\n":
              nl = i2;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i2 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === "\n")
                break;
            }
            // fallthrough
            default:
              break loop;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("block-scalar");
        if (indent >= this.indentNext) {
          if (this.blockScalarIndent === -1)
            this.indentNext = indent;
          else {
            this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
          }
          do {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = this.buffer.indexOf("\n", cs);
          } while (nl !== -1);
          if (nl === -1) {
            if (!this.atEnd)
              return this.setNext("block-scalar");
            nl = this.buffer.length;
          }
        }
        let i = nl + 1;
        ch = this.buffer[i];
        while (ch === " ")
          ch = this.buffer[++i];
        if (ch === "	") {
          while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
            ch = this.buffer[++i];
          nl = i - 1;
        } else if (!this.blockScalarKeep) {
          do {
            let i2 = nl - 1;
            let ch2 = this.buffer[i2];
            if (ch2 === "\r")
              ch2 = this.buffer[--i2];
            const lastChar = i2;
            while (ch2 === " ")
              ch2 = this.buffer[--i2];
            if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
              nl = i2;
            else
              break;
          } while (true);
        }
        yield cst.SCALAR;
        yield* this.pushToIndex(nl + 1, true);
        return yield* this.parseLineStart();
      }
      *parsePlainScalar() {
        const inFlow = this.flowLevel > 0;
        let end = this.pos - 1;
        let i = this.pos - 1;
        let ch;
        while (ch = this.buffer[++i]) {
          if (ch === ":") {
            const next = this.buffer[i + 1];
            if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
              break;
            end = i;
          } else if (isEmpty(ch)) {
            let next = this.buffer[i + 1];
            if (ch === "\r") {
              if (next === "\n") {
                i += 1;
                ch = "\n";
                next = this.buffer[i + 1];
              } else
                end = i;
            }
            if (next === "#" || inFlow && flowIndicatorChars.has(next))
              break;
            if (ch === "\n") {
              const cs = this.continueScalar(i + 1);
              if (cs === -1)
                break;
              i = Math.max(i, cs - 2);
            }
          } else {
            if (inFlow && flowIndicatorChars.has(ch))
              break;
            end = i;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("plain-scalar");
        yield cst.SCALAR;
        yield* this.pushToIndex(end + 1, true);
        return inFlow ? "flow" : "doc";
      }
      *pushCount(n) {
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos += n;
          return n;
        }
        return 0;
      }
      *pushToIndex(i, allowEmpty) {
        const s = this.buffer.slice(this.pos, i);
        if (s) {
          yield s;
          this.pos += s.length;
          return s.length;
        } else if (allowEmpty)
          yield "";
        return 0;
      }
      *pushIndicators() {
        let n = 0;
        loop: while (true) {
          switch (this.charAt(0)) {
            case "!":
              n += yield* this.pushTag();
              n += yield* this.pushSpaces(true);
              continue loop;
            case "&":
              n += yield* this.pushUntil(isNotAnchorChar);
              n += yield* this.pushSpaces(true);
              continue loop;
            case "-":
            // this is an error
            case "?":
            // this is an error outside flow collections
            case ":": {
              const inFlow = this.flowLevel > 0;
              const ch1 = this.charAt(1);
              if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
                if (!inFlow)
                  this.indentNext = this.indentValue + 1;
                else if (this.flowKey)
                  this.flowKey = false;
                n += yield* this.pushCount(1);
                n += yield* this.pushSpaces(true);
                continue loop;
              }
            }
          }
          break loop;
        }
        return n;
      }
      *pushTag() {
        if (this.charAt(1) === "<") {
          let i = this.pos + 2;
          let ch = this.buffer[i];
          while (!isEmpty(ch) && ch !== ">")
            ch = this.buffer[++i];
          return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
        } else {
          let i = this.pos + 1;
          let ch = this.buffer[i];
          while (ch) {
            if (tagChars.has(ch))
              ch = this.buffer[++i];
            else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
              ch = this.buffer[i += 3];
            } else
              break;
          }
          return yield* this.pushToIndex(i, false);
        }
      }
      *pushNewline() {
        const ch = this.buffer[this.pos];
        if (ch === "\n")
          return yield* this.pushCount(1);
        else if (ch === "\r" && this.charAt(1) === "\n")
          return yield* this.pushCount(2);
        else
          return 0;
      }
      *pushSpaces(allowTabs) {
        let i = this.pos - 1;
        let ch;
        do {
          ch = this.buffer[++i];
        } while (ch === " " || allowTabs && ch === "	");
        const n = i - this.pos;
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos = i;
        }
        return n;
      }
      *pushUntil(test) {
        let i = this.pos;
        let ch = this.buffer[i];
        while (!test(ch))
          ch = this.buffer[++i];
        return yield* this.pushToIndex(i, false);
      }
    };
    exports.Lexer = Lexer;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/line-counter.js"(exports) {
    "use strict";
    var LineCounter = class {
      constructor() {
        this.lineStarts = [];
        this.addNewLine = (offset) => this.lineStarts.push(offset);
        this.linePos = (offset) => {
          let low = 0;
          let high = this.lineStarts.length;
          while (low < high) {
            const mid = low + high >> 1;
            if (this.lineStarts[mid] < offset)
              low = mid + 1;
            else
              high = mid;
          }
          if (this.lineStarts[low] === offset)
            return { line: low + 1, col: 1 };
          if (low === 0)
            return { line: 0, col: offset };
          const start = this.lineStarts[low - 1];
          return { line: low, col: offset - start + 1 };
        };
      }
    };
    exports.LineCounter = LineCounter;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/parser.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var cst = require_cst();
    var lexer = require_lexer();
    function includesToken(list, type) {
      for (let i = 0; i < list.length; ++i)
        if (list[i].type === type)
          return true;
      return false;
    }
    function findNonEmptyIndex(list) {
      for (let i = 0; i < list.length; ++i) {
        switch (list[i].type) {
          case "space":
          case "comment":
          case "newline":
            break;
          default:
            return i;
        }
      }
      return -1;
    }
    function isFlowToken(token) {
      switch (token?.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "flow-collection":
          return true;
        default:
          return false;
      }
    }
    function getPrevProps(parent) {
      switch (parent.type) {
        case "document":
          return parent.start;
        case "block-map": {
          const it = parent.items[parent.items.length - 1];
          return it.sep ?? it.start;
        }
        case "block-seq":
          return parent.items[parent.items.length - 1].start;
        /* istanbul ignore next should not happen */
        default:
          return [];
      }
    }
    function getFirstKeyStartProps(prev) {
      if (prev.length === 0)
        return [];
      let i = prev.length;
      loop: while (--i >= 0) {
        switch (prev[i].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
      while (prev[++i]?.type === "space") {
      }
      return prev.splice(i, prev.length);
    }
    function arrayPushArray(target, source) {
      if (source.length < 1e5)
        Array.prototype.push.apply(target, source);
      else
        for (let i = 0; i < source.length; ++i)
          target.push(source[i]);
    }
    function fixFlowSeqItems(fc) {
      if (fc.start.type === "flow-seq-start") {
        for (const it of fc.items) {
          if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
            if (it.key)
              it.value = it.key;
            delete it.key;
            if (isFlowToken(it.value)) {
              if (it.value.end)
                arrayPushArray(it.value.end, it.sep);
              else
                it.value.end = it.sep;
            } else
              arrayPushArray(it.start, it.sep);
            delete it.sep;
          }
        }
      }
    }
    var Parser = class {
      /**
       * @param onNewLine - If defined, called separately with the start position of
       *   each new line (in `parse()`, including the start of input).
       */
      constructor(onNewLine) {
        this.atNewLine = true;
        this.atScalar = false;
        this.indent = 0;
        this.offset = 0;
        this.onKeyLine = false;
        this.stack = [];
        this.source = "";
        this.type = "";
        this.lexer = new lexer.Lexer();
        this.onNewLine = onNewLine;
      }
      /**
       * Parse `source` as a YAML stream.
       * If `incomplete`, a part of the last line may be left as a buffer for the next call.
       *
       * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
       *
       * @returns A generator of tokens representing each directive, document, and other structure.
       */
      *parse(source, incomplete = false) {
        if (this.onNewLine && this.offset === 0)
          this.onNewLine(0);
        for (const lexeme of this.lexer.lex(source, incomplete))
          yield* this.next(lexeme);
        if (!incomplete)
          yield* this.end();
      }
      /**
       * Advance the parser by the `source` of one lexical token.
       */
      *next(source) {
        this.source = source;
        if (node_process.env.LOG_TOKENS)
          console.log("|", cst.prettyToken(source));
        if (this.atScalar) {
          this.atScalar = false;
          yield* this.step();
          this.offset += source.length;
          return;
        }
        const type = cst.tokenType(source);
        if (!type) {
          const message = `Not a YAML token: ${source}`;
          yield* this.pop({ type: "error", offset: this.offset, message, source });
          this.offset += source.length;
        } else if (type === "scalar") {
          this.atNewLine = false;
          this.atScalar = true;
          this.type = "scalar";
        } else {
          this.type = type;
          yield* this.step();
          switch (type) {
            case "newline":
              this.atNewLine = true;
              this.indent = 0;
              if (this.onNewLine)
                this.onNewLine(this.offset + source.length);
              break;
            case "space":
              if (this.atNewLine && source[0] === " ")
                this.indent += source.length;
              break;
            case "explicit-key-ind":
            case "map-value-ind":
            case "seq-item-ind":
              if (this.atNewLine)
                this.indent += source.length;
              break;
            case "doc-mode":
            case "flow-error-end":
              return;
            default:
              this.atNewLine = false;
          }
          this.offset += source.length;
        }
      }
      /** Call at end of input to push out any remaining constructions */
      *end() {
        while (this.stack.length > 0)
          yield* this.pop();
      }
      get sourceToken() {
        const st = {
          type: this.type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
        return st;
      }
      *step() {
        const top = this.peek(1);
        if (this.type === "doc-end" && top?.type !== "doc-end") {
          while (this.stack.length > 0)
            yield* this.pop();
          this.stack.push({
            type: "doc-end",
            offset: this.offset,
            source: this.source
          });
          return;
        }
        if (!top)
          return yield* this.stream();
        switch (top.type) {
          case "document":
            return yield* this.document(top);
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return yield* this.scalar(top);
          case "block-scalar":
            return yield* this.blockScalar(top);
          case "block-map":
            return yield* this.blockMap(top);
          case "block-seq":
            return yield* this.blockSequence(top);
          case "flow-collection":
            return yield* this.flowCollection(top);
          case "doc-end":
            return yield* this.documentEnd(top);
        }
        yield* this.pop();
      }
      peek(n) {
        return this.stack[this.stack.length - n];
      }
      *pop(error) {
        const token = error ?? this.stack.pop();
        if (!token) {
          const message = "Tried to pop an empty stack";
          yield { type: "error", offset: this.offset, source: "", message };
        } else if (this.stack.length === 0) {
          yield token;
        } else {
          const top = this.peek(1);
          if (token.type === "block-scalar") {
            token.indent = "indent" in top ? top.indent : 0;
          } else if (token.type === "flow-collection" && top.type === "document") {
            token.indent = 0;
          }
          if (token.type === "flow-collection")
            fixFlowSeqItems(token);
          switch (top.type) {
            case "document":
              top.value = token;
              break;
            case "block-scalar":
              top.props.push(token);
              break;
            case "block-map": {
              const it = top.items[top.items.length - 1];
              if (it.value) {
                top.items.push({ start: [], key: token, sep: [] });
                this.onKeyLine = true;
                return;
              } else if (it.sep) {
                it.value = token;
              } else {
                Object.assign(it, { key: token, sep: [] });
                this.onKeyLine = !it.explicitKey;
                return;
              }
              break;
            }
            case "block-seq": {
              const it = top.items[top.items.length - 1];
              if (it.value)
                top.items.push({ start: [], value: token });
              else
                it.value = token;
              break;
            }
            case "flow-collection": {
              const it = top.items[top.items.length - 1];
              if (!it || it.value)
                top.items.push({ start: [], key: token, sep: [] });
              else if (it.sep)
                it.value = token;
              else
                Object.assign(it, { key: token, sep: [] });
              return;
            }
            /* istanbul ignore next should not happen */
            default:
              yield* this.pop();
              yield* this.pop(token);
          }
          if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
            const last = token.items[token.items.length - 1];
            if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
              if (top.type === "document")
                top.end = last.start;
              else
                top.items.push({ start: last.start });
              token.items.splice(-1, 1);
            }
          }
        }
      }
      *stream() {
        switch (this.type) {
          case "directive-line":
            yield { type: "directive", offset: this.offset, source: this.source };
            return;
          case "byte-order-mark":
          case "space":
          case "comment":
          case "newline":
            yield this.sourceToken;
            return;
          case "doc-mode":
          case "doc-start": {
            const doc = {
              type: "document",
              offset: this.offset,
              start: []
            };
            if (this.type === "doc-start")
              doc.start.push(this.sourceToken);
            this.stack.push(doc);
            return;
          }
        }
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML stream`,
          source: this.source
        };
      }
      *document(doc) {
        if (doc.value)
          return yield* this.lineEnd(doc);
        switch (this.type) {
          case "doc-start": {
            if (findNonEmptyIndex(doc.start) !== -1) {
              yield* this.pop();
              yield* this.step();
            } else
              doc.start.push(this.sourceToken);
            return;
          }
          case "anchor":
          case "tag":
          case "space":
          case "comment":
          case "newline":
            doc.start.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(doc);
        if (bv)
          this.stack.push(bv);
        else {
          yield {
            type: "error",
            offset: this.offset,
            message: `Unexpected ${this.type} token in YAML document`,
            source: this.source
          };
        }
      }
      *scalar(scalar) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start = getFirstKeyStartProps(prev);
          let sep2;
          if (scalar.end) {
            sep2 = scalar.end;
            sep2.push(this.sourceToken);
            delete scalar.end;
          } else
            sep2 = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar.offset,
            indent: scalar.indent,
            items: [{ start, key: scalar, sep: sep2 }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar);
      }
      *blockScalar(scalar) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar.source = this.source;
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine) {
              let nl = this.source.indexOf("\n") + 1;
              while (nl !== 0) {
                this.onNewLine(this.offset + nl);
                nl = this.source.indexOf("\n", nl) + 1;
              }
            }
            yield* this.pop();
            break;
          /* istanbul ignore next should not happen */
          default:
            yield* this.pop();
            yield* this.step();
        }
      }
      *blockMap(map) {
        const it = map.items[map.items.length - 1];
        switch (this.type) {
          case "newline":
            this.onKeyLine = false;
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "space":
          case "comment":
            if (it.value) {
              map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              if (this.atIndentedComment(it.start, map.indent)) {
                const prev = map.items[map.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  map.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
        }
        if (this.indent >= map.indent) {
          const atMapIndent = !this.onKeyLine && this.indent === map.indent;
          const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
          let start = [];
          if (atNextItem && it.sep && !it.value) {
            const nl = [];
            for (let i = 0; i < it.sep.length; ++i) {
              const st = it.sep[i];
              switch (st.type) {
                case "newline":
                  nl.push(i);
                  break;
                case "space":
                  break;
                case "comment":
                  if (st.indent > map.indent)
                    nl.length = 0;
                  break;
                default:
                  nl.length = 0;
              }
            }
            if (nl.length >= 2)
              start = it.sep.splice(nl[1]);
          }
          switch (this.type) {
            case "anchor":
            case "tag":
              if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start });
                this.onKeyLine = true;
              } else if (it.sep) {
                it.sep.push(this.sourceToken);
              } else {
                it.start.push(this.sourceToken);
              }
              return;
            case "explicit-key-ind":
              if (!it.sep && !it.explicitKey) {
                it.start.push(this.sourceToken);
                it.explicitKey = true;
              } else if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start, explicitKey: true });
              } else {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [this.sourceToken], explicitKey: true }]
                });
              }
              this.onKeyLine = true;
              return;
            case "map-value-ind":
              if (it.explicitKey) {
                if (!it.sep) {
                  if (includesToken(it.start, "newline")) {
                    Object.assign(it, { key: null, sep: [this.sourceToken] });
                  } else {
                    const start2 = getFirstKeyStartProps(it.start);
                    this.stack.push({
                      type: "block-map",
                      offset: this.offset,
                      indent: this.indent,
                      items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                    });
                  }
                } else if (it.value) {
                  map.items.push({ start: [], key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start, key: null, sep: [this.sourceToken] }]
                  });
                } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                  const start2 = getFirstKeyStartProps(it.start);
                  const key = it.key;
                  const sep2 = it.sep;
                  sep2.push(this.sourceToken);
                  delete it.key;
                  delete it.sep;
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key, sep: sep2 }]
                  });
                } else if (start.length > 0) {
                  it.sep = it.sep.concat(start, this.sourceToken);
                } else {
                  it.sep.push(this.sourceToken);
                }
              } else {
                if (!it.sep) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else if (it.value || atNextItem) {
                  map.items.push({ start, key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: [], key: null, sep: [this.sourceToken] }]
                  });
                } else {
                  it.sep.push(this.sourceToken);
                }
              }
              this.onKeyLine = true;
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (atNextItem || it.value) {
                map.items.push({ start, key: fs, sep: [] });
                this.onKeyLine = true;
              } else if (it.sep) {
                this.stack.push(fs);
              } else {
                Object.assign(it, { key: fs, sep: [] });
                this.onKeyLine = true;
              }
              return;
            }
            default: {
              const bv = this.startBlockValue(map);
              if (bv) {
                if (bv.type === "block-seq") {
                  if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                    yield* this.pop({
                      type: "error",
                      offset: this.offset,
                      message: "Unexpected block-seq-ind on same line with key",
                      source: this.source
                    });
                    return;
                  }
                } else if (atMapIndent) {
                  map.items.push({ start });
                }
                this.stack.push(bv);
                return;
              }
            }
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *blockSequence(seq) {
        const it = seq.items[seq.items.length - 1];
        switch (this.type) {
          case "newline":
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                seq.items.push({ start: [this.sourceToken] });
            } else
              it.start.push(this.sourceToken);
            return;
          case "space":
          case "comment":
            if (it.value)
              seq.items.push({ start: [this.sourceToken] });
            else {
              if (this.atIndentedComment(it.start, seq.indent)) {
                const prev = seq.items[seq.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  seq.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
          case "anchor":
          case "tag":
            if (it.value || this.indent <= seq.indent)
              break;
            it.start.push(this.sourceToken);
            return;
          case "seq-item-ind":
            if (this.indent !== seq.indent)
              break;
            if (it.value || includesToken(it.start, "seq-item-ind"))
              seq.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
        }
        if (this.indent > seq.indent) {
          const bv = this.startBlockValue(seq);
          if (bv) {
            this.stack.push(bv);
            return;
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *flowCollection(fc) {
        const it = fc.items[fc.items.length - 1];
        if (this.type === "flow-error-end") {
          let top;
          do {
            yield* this.pop();
            top = this.peek(1);
          } while (top?.type === "flow-collection");
        } else if (fc.end.length === 0) {
          switch (this.type) {
            case "comma":
            case "explicit-key-ind":
              if (!it || it.sep)
                fc.items.push({ start: [this.sourceToken] });
              else
                it.start.push(this.sourceToken);
              return;
            case "map-value-ind":
              if (!it || it.value)
                fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              return;
            case "space":
            case "comment":
            case "newline":
            case "anchor":
            case "tag":
              if (!it || it.value)
                fc.items.push({ start: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                it.start.push(this.sourceToken);
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (!it || it.value)
                fc.items.push({ start: [], key: fs, sep: [] });
              else if (it.sep)
                this.stack.push(fs);
              else
                Object.assign(it, { key: fs, sep: [] });
              return;
            }
            case "flow-map-end":
            case "flow-seq-end":
              fc.end.push(this.sourceToken);
              return;
          }
          const bv = this.startBlockValue(fc);
          if (bv)
            this.stack.push(bv);
          else {
            yield* this.pop();
            yield* this.step();
          }
        } else {
          const parent = this.peek(2);
          if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
            yield* this.pop();
            yield* this.step();
          } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            fixFlowSeqItems(fc);
            const sep2 = fc.end.splice(1, fc.end.length);
            sep2.push(this.sourceToken);
            const map = {
              type: "block-map",
              offset: fc.offset,
              indent: fc.indent,
              items: [{ start, key: fc, sep: sep2 }]
            };
            this.onKeyLine = true;
            this.stack[this.stack.length - 1] = map;
          } else {
            yield* this.lineEnd(fc);
          }
        }
      }
      flowScalar(type) {
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        return {
          type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
      }
      startBlockValue(parent) {
        switch (this.type) {
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return this.flowScalar(this.type);
          case "block-scalar-header":
            return {
              type: "block-scalar",
              offset: this.offset,
              indent: this.indent,
              props: [this.sourceToken],
              source: ""
            };
          case "flow-map-start":
          case "flow-seq-start":
            return {
              type: "flow-collection",
              offset: this.offset,
              indent: this.indent,
              start: this.sourceToken,
              items: [],
              end: []
            };
          case "seq-item-ind":
            return {
              type: "block-seq",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken] }]
            };
          case "explicit-key-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            start.push(this.sourceToken);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, explicitKey: true }]
            };
          }
          case "map-value-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, key: null, sep: [this.sourceToken] }]
            };
          }
        }
        return null;
      }
      atIndentedComment(start, indent) {
        if (this.type !== "comment")
          return false;
        if (this.indent <= indent)
          return false;
        return start.every((st) => st.type === "newline" || st.type === "space");
      }
      *documentEnd(docEnd) {
        if (this.type !== "doc-mode") {
          if (docEnd.end)
            docEnd.end.push(this.sourceToken);
          else
            docEnd.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
        }
      }
      *lineEnd(token) {
        switch (this.type) {
          case "comma":
          case "doc-start":
          case "doc-end":
          case "flow-seq-end":
          case "flow-map-end":
          case "map-value-ind":
            yield* this.pop();
            yield* this.step();
            break;
          case "newline":
            this.onKeyLine = false;
          // fallthrough
          case "space":
          case "comment":
          default:
            if (token.end)
              token.end.push(this.sourceToken);
            else
              token.end = [this.sourceToken];
            if (this.type === "newline")
              yield* this.pop();
        }
      }
    };
    exports.Parser = Parser;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/public-api.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var errors = require_errors();
    var log = require_log();
    var identity = require_identity();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    function parseOptions(options) {
      const prettyErrors = options.prettyErrors !== false;
      const lineCounter$1 = options.lineCounter || prettyErrors && new lineCounter.LineCounter() || null;
      return { lineCounter: lineCounter$1, prettyErrors };
    }
    function parseAllDocuments(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      const docs = Array.from(composer$1.compose(parser$1.parse(source)));
      if (prettyErrors && lineCounter2)
        for (const doc of docs) {
          doc.errors.forEach(errors.prettifyError(source, lineCounter2));
          doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
        }
      if (docs.length > 0)
        return docs;
      return Object.assign([], { empty: true }, composer$1.streamInfo());
    }
    function parseDocument2(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      let doc = null;
      for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) {
        if (!doc)
          doc = _doc;
        else if (doc.options.logLevel !== "silent") {
          doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
          break;
        }
      }
      if (prettyErrors && lineCounter2) {
        doc.errors.forEach(errors.prettifyError(source, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
      }
      return doc;
    }
    function parse(src, reviver, options) {
      let _reviver = void 0;
      if (typeof reviver === "function") {
        _reviver = reviver;
      } else if (options === void 0 && reviver && typeof reviver === "object") {
        options = reviver;
      }
      const doc = parseDocument2(src, options);
      if (!doc)
        return null;
      doc.warnings.forEach((warning) => log.warn(doc.options.logLevel, warning));
      if (doc.errors.length > 0) {
        if (doc.options.logLevel !== "silent")
          throw doc.errors[0];
        else
          doc.errors = [];
      }
      return doc.toJS(Object.assign({ reviver: _reviver }, options));
    }
    function stringify(value, replacer, options) {
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options === void 0 && replacer) {
        options = replacer;
      }
      if (typeof options === "string")
        options = options.length;
      if (typeof options === "number") {
        const indent = Math.round(options);
        options = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
      }
      if (value === void 0) {
        const { keepUndefined } = options ?? replacer ?? {};
        if (!keepUndefined)
          return void 0;
      }
      if (identity.isDocument(value) && !_replacer)
        return value.toString(options);
      return new Document.Document(value, _replacer, options).toString(options);
    }
    exports.parse = parse;
    exports.parseAllDocuments = parseAllDocuments;
    exports.parseDocument = parseDocument2;
    exports.stringify = stringify;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/index.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors();
    var Alias = require_Alias();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit = require_visit();
    exports.Composer = composer.Composer;
    exports.Document = Document.Document;
    exports.Schema = Schema.Schema;
    exports.YAMLError = errors.YAMLError;
    exports.YAMLParseError = errors.YAMLParseError;
    exports.YAMLWarning = errors.YAMLWarning;
    exports.Alias = Alias.Alias;
    exports.isAlias = identity.isAlias;
    exports.isCollection = identity.isCollection;
    exports.isDocument = identity.isDocument;
    exports.isMap = identity.isMap;
    exports.isNode = identity.isNode;
    exports.isPair = identity.isPair;
    exports.isScalar = identity.isScalar;
    exports.isSeq = identity.isSeq;
    exports.Pair = Pair.Pair;
    exports.Scalar = Scalar.Scalar;
    exports.YAMLMap = YAMLMap.YAMLMap;
    exports.YAMLSeq = YAMLSeq.YAMLSeq;
    exports.CST = cst;
    exports.Lexer = lexer.Lexer;
    exports.LineCounter = lineCounter.LineCounter;
    exports.Parser = parser.Parser;
    exports.parse = publicApi.parse;
    exports.parseAllDocuments = publicApi.parseAllDocuments;
    exports.parseDocument = publicApi.parseDocument;
    exports.stringify = publicApi.stringify;
    exports.visit = visit.visit;
    exports.visitAsync = visit.visitAsync;
  }
});

// src/index.ts
import { homedir, hostname } from "node:os";
import { readFile as readFile7, readdir as readdir4 } from "node:fs/promises";
import { join as join10 } from "node:path";

// packages/core/src/version.ts
var ENGINE_VERSION = "1.0.2";
var MANIFEST_SCHEMA_VERSION = 1;

// packages/core/src/policy.ts
var file = (group, rootId, relativePath) => ({ group, rootId, relativePath, kind: "file", optional: true });
var dir = (group, rootId, relativePath) => ({ group, rootId, relativePath, kind: "directory", optional: true });
var DEFAULT_CONFIG_SOURCES = [
  file("profile", "profileRoot", "package.json"),
  file("profile", "profileRoot", "pnpm-lock.yaml"),
  file("profile", "profileRoot", "cordis.yml"),
  file("profile", "profileRoot", "cordis.patch.yml"),
  file("profile", "profileRoot", "pnpm-workspace.yaml"),
  file("prompt", "dshHome", "AGENTS.md"),
  file("prompt", "dshHome", "prompt-inject.md"),
  file("prompt", "agentsHome", "AGENTS.md"),
  dir("skills", "dshHome", "skills"),
  dir("skills", "agentsHome", "skills"),
  dir("presets", "dshHome", ".agent-presets"),
  dir("memory", "dshHome", "soul-md"),
  file("plugin-settings", "profileRoot", ".dsh-market/state.json"),
  file("plugin-settings", "dshHome", "storages/mcp_connector.json"),
  file("plugin-settings", "dshHome", "dsh-windows-mcp.versions.json"),
  file("plugin-settings", "dshHome", "dsh-startup.json")
];
var DEFAULT_DENY_PATH_SEGMENTS = [
  ".git",
  "node_modules",
  "sessions",
  "attachments",
  "local-plugins",
  "workspaces",
  "cache",
  "logs",
  "electron",
  "browser-profile",
  "browser-profiles",
  ".ssh",
  ".aws",
  ".gnupg",
  ".kube",
  ".docker",
  ".azure",
  ".config",
  "secrets",
  "credentials"
];
var DEFAULT_DENY_FILE_PATTERNS = [
  /^\.env(\..*)?$/i,
  /^\.credentials\.ya?ml$/i,
  /^\.(?:npmrc|pypirc|netrc)$/i,
  /.*credentials.*\.json$/i,
  /.*(?:token|secret|password|passwd)s?(?:[._-].*)?\.(?:json|jsonc|ya?ml|toml|ini|conf)$/i,
  /^relay.*\.json$/i,
  /^workspace(-registry)?\.json$/i,
  /^id_(?:rsa|ed25519|ecdsa)(?:\.pub)?$/i,
  /.*\.(db|sqlite|sqlite3|pem|key|pfx|p12)$/i
];
var DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS = [
  "profiles",
  "skills",
  "sessions",
  "attachments",
  "backups",
  "dsh-runtimes",
  "electron",
  "logs",
  "ssh-ops-logs",
  "state",
  "storages",
  ".agent-presets",
  "soul-md",
  "local-plugin-sources",
  "dsh-market",
  "cloudflare-run",
  "cloudflared",
  "node_modules",
  "cache"
];
var PLUGIN_DATA_CONFIG_EXTENSIONS = [
  ".json",
  ".jsonc",
  ".yaml",
  ".yml",
  ".toml",
  ".ini",
  ".conf",
  ".cfg",
  ".xml",
  ".properties"
];
var PLUGIN_DATA_SUFFIXES = new Set(PLUGIN_DATA_CONFIG_EXTENSIONS);
function isPluginDataConfigFile(name) {
  const dot = name.lastIndexOf(".");
  return !name.startsWith(".") && !name.includes("\\") && dot >= 0 && PLUGIN_DATA_SUFFIXES.has(name.slice(dot).toLowerCase());
}
var DEFAULT_SYNC_POLICY = {
  mode: "config-and-plugins",
  enabledGroups: ["profile", "prompt", "skills", "presets", "memory", "plugin-settings", "plugin-data", "local-plugins"],
  sources: DEFAULT_CONFIG_SOURCES,
  denyPathSegments: DEFAULT_DENY_PATH_SEGMENTS,
  denyFilePatterns: DEFAULT_DENY_FILE_PATTERNS,
  scanContentForSecrets: false,
  captureLinkedPlugins: true,
  capturePluginData: true
};

// packages/core/src/hash.ts
import { createHash, randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { lstat, mkdir, open, rename, rm } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
function sha256(data) {
  return createHash("sha256").update(data).digest("hex");
}
function errorCode(error) {
  if (typeof error !== "object" || error === null) return void 0;
  const code = error.code;
  return typeof code === "string" ? code : void 0;
}
function isErrno(error, code) {
  return errorCode(error) === code;
}
async function pathExists(path) {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if (isErrno(error, "ENOENT")) return false;
    throw error;
  }
}
async function atomicWriteFile(filePath, data, mode = 384, durable = true) {
  const bytes = typeof data === "string" ? Buffer.from(data, "utf8") : data;
  const dir2 = dirname(filePath);
  await mkdir(dir2, { recursive: true });
  const temp = join(dir2, `.${basename(filePath)}.${process.pid}.${randomUUID()}.tmp`);
  let handle;
  try {
    handle = await open(temp, "wx", mode);
    await handle.writeFile(bytes);
    if (durable) await handle.sync();
    await handle.close();
    handle = void 0;
    await rename(temp, filePath);
  } catch (error) {
    if (handle !== void 0) await handle.close().catch(() => void 0);
    await rm(temp, { force: true }).catch(() => void 0);
    throw error;
  }
}
var NOFOLLOW = typeof constants.O_NOFOLLOW === "number" ? constants.O_NOFOLLOW : 0;
async function readRegularFile(path) {
  if (NOFOLLOW === 0) {
    let info;
    try {
      info = await lstat(path);
    } catch (error) {
      if (isErrno(error, "ENOENT")) return void 0;
      throw error;
    }
    if (info.isSymbolicLink()) throw new Error(`Symlink is not allowed: ${path}`);
    if (!info.isFile()) throw new Error(`Not a regular file: ${path}`);
  }
  let handle;
  try {
    handle = await open(path, constants.O_RDONLY | NOFOLLOW);
  } catch (error) {
    if (isErrno(error, "ENOENT")) return void 0;
    if (NOFOLLOW !== 0 && isErrno(error, "ELOOP")) throw new Error(`Symlink is not allowed: ${path}`);
    throw error;
  }
  try {
    const info = await handle.stat();
    if (!info.isFile()) throw new Error(`Not a regular file: ${path}`);
    const bytes = await handle.readFile();
    return { bytes, hash: sha256(bytes) };
  } finally {
    await handle.close();
  }
}
async function hashRegularFile(path) {
  return (await readRegularFile(path))?.hash;
}
function createFsProbe() {
  return { hashOf: (input) => hashRegularFile(input.absolutePath) };
}

// packages/core/src/scan.ts
import { lstat as lstat2, readdir, readFile } from "node:fs/promises";
import { dirname as dirname3, join as join2, resolve as resolve3 } from "node:path";

// packages/core/src/async.ts
import { availableParallelism } from "node:os";
var IO_CONCURRENCY = Math.max(8, Math.min(32, availableParallelism() * 2));
async function mapLimit(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  let failure;
  let failed = false;
  const worker = async () => {
    while (!failed && next < items.length) {
      const index = next++;
      try {
        results[index] = await task(items[index], index);
      } catch (error) {
        if (!failed) {
          failed = true;
          failure = error;
        }
        return;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(Math.max(1, limit), items.length) }, worker));
  if (failed) throw failure;
  return results;
}

// packages/core/src/fs-safety.ts
import { realpath, stat } from "node:fs/promises";
import { dirname as dirname2, isAbsolute, relative, resolve, sep } from "node:path";
function isPathWithin(rootPath, targetPath) {
  const rel = relative(resolve(rootPath), resolve(targetPath));
  return rel === "" || rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
}
function errnoMessage(code, path) {
  return new Error(`${code}: ${path}`);
}
var PathSafety = class {
  #rootReals = /* @__PURE__ */ new Map();
  #dirReals = /* @__PURE__ */ new Map();
  #existingDirs = /* @__PURE__ */ new Set();
  #cache(map, key, load) {
    const existing = map.get(key);
    if (existing !== void 0) return existing;
    const value = load().catch((error) => {
      if (map.get(key) === value) map.delete(key);
      throw error;
    });
    map.set(key, value);
    return value;
  }
  rootReal(rootPath) {
    const rootAbs = resolve(rootPath);
    return this.#cache(this.#rootReals, rootAbs, async () => {
      try {
        const info = await stat(rootAbs);
        if (!info.isDirectory()) throw errnoMessage("ROOT_NOT_A_DIRECTORY", rootAbs);
        const real = await realpath(rootAbs);
        this.#dirReals.set(rootAbs, Promise.resolve(real));
        this.#existingDirs.add(rootAbs);
        return real;
      } catch (error) {
        if (isErrno(error, "ENOENT")) throw errnoMessage("ROOT_NOT_FOUND", rootAbs);
        throw error;
      }
    });
  }
  #directoryReal(dir2) {
    return this.#cache(this.#dirReals, dir2, async () => {
      let cursor = dir2;
      for (let depth = 0; depth < 256; depth += 1) {
        try {
          const info = await stat(cursor);
          if (!info.isDirectory()) throw errnoMessage("NOT_A_DIRECTORY", cursor);
          if (cursor === dir2) this.#existingDirs.add(dir2);
          return await realpath(cursor);
        } catch (error) {
          if (!isErrno(error, "ENOENT")) throw error;
          const parent = dirname2(cursor);
          if (parent === cursor) throw errnoMessage("ROOT_NOT_FOUND", cursor);
          cursor = parent;
        }
      }
      throw errnoMessage("PATH_TOO_DEEP", dir2);
    });
  }
  async assertParent(rootPath, targetPath) {
    const rootAbs = resolve(rootPath);
    const targetAbs = resolve(targetPath);
    if (targetAbs === rootAbs || !isPathWithin(rootAbs, targetAbs)) {
      throw new Error(`SYMLINK_ESCAPE: ${targetPath} is outside root ${rootPath}`);
    }
    const [rootReal, parentReal] = await Promise.all([
      this.rootReal(rootAbs),
      this.#directoryReal(dirname2(targetAbs))
    ]);
    if (!isPathWithin(rootReal, parentReal)) {
      throw new Error(`SYMLINK_ESCAPE: ${targetPath} resolves outside ${rootAbs}`);
    }
  }
  remember(dir2, realPath) {
    const normalized = resolve(dir2);
    this.#dirReals.set(normalized, Promise.resolve(realPath));
    this.#existingDirs.add(normalized);
  }
  knowsDirectory(dir2) {
    return this.#existingDirs.has(resolve(dir2));
  }
};
async function assertParentWithinRoot(rootPath, targetPath) {
  await new PathSafety().assertParent(rootPath, targetPath);
}

// packages/core/src/path-mapper.ts
import { resolve as resolve2 } from "node:path";

// packages/core/src/ids.ts
var PORTABLE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/;
function isValidPortableId(value) {
  return PORTABLE_ID_PATTERN.test(value);
}
function targetKey(rootId, relativePath) {
  return `${rootId}|${relativePath}`;
}
function fileEntryId(group, rootId, relativePath) {
  return `${group}|${rootId}|${relativePath}`;
}

// packages/core/src/path-mapper.ts
var WINDOWS_DRIVE = /^[A-Za-z]:/;
var INVALID_SEGMENT_CHAR = /[<>:"|?*\u0000-\u001f]/;
var WINDOWS_RESERVED_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
function invalid(message) {
  return { ok: false, code: "INVALID_RELATIVE_PATH", message };
}
function canonicalizeRelativePath(input) {
  if (typeof input !== "string" || input.length === 0) return invalid("path must be a non-empty string");
  const slashed = input.includes("\\") ? input.replaceAll("\\", "/") : input;
  if (slashed.startsWith("/")) return invalid("absolute paths are not allowed");
  if (WINDOWS_DRIVE.test(slashed)) return invalid("drive-qualified paths are not allowed");
  const segments = slashed.split("/");
  for (const segment of segments) {
    if (segment.length === 0) return invalid("empty path segments are not allowed");
    if (segment === "." || segment === "..") return invalid('relative segments "." and ".." are not allowed');
    if (INVALID_SEGMENT_CHAR.test(segment)) return invalid("path contains characters unsupported across platforms");
    if (segment.endsWith(".") || segment.endsWith(" ")) return invalid("path segments must not end with a dot or a space");
    if (WINDOWS_RESERVED_NAME.test(segment)) return invalid("path contains a Windows reserved device name");
  }
  return { ok: true, path: segments.join("/") };
}
var RootResolver = class {
  #roots = /* @__PURE__ */ new Map();
  #rootList = [];
  #rootAbs = /* @__PURE__ */ new Map();
  constructor(mappings) {
    for (const mapping of mappings) {
      if (!isValidPortableId(mapping.id)) throw new Error(`Invalid root id: ${mapping.id}`);
      if (this.#roots.has(mapping.id)) throw new Error(`Duplicate root id: ${mapping.id}`);
      this.#roots.set(mapping.id, mapping);
      this.#rootList.push(mapping);
      this.#rootAbs.set(mapping.id, resolve2(mapping.path));
    }
  }
  resolve(rootId, relativePath) {
    const rel = canonicalizeRelativePath(relativePath);
    if (!rel.ok) return { ok: false, code: rel.code, message: rel.message, rootId, relativePath };
    const root = this.#roots.get(rootId);
    if (root === void 0 || root.path.trim().length === 0) {
      return { ok: false, code: "ROOT_UNMAPPED", message: `Root "${rootId}" is not mapped on this machine.`, rootId, relativePath: rel.path };
    }
    if (!root.confirmed) {
      return { ok: false, code: "ROOT_UNCONFIRMED", message: `Root "${rootId}" is mapped but has not been confirmed.`, rootId, relativePath: rel.path };
    }
    return {
      ok: true,
      root,
      relativePath: rel.path,
      absolutePath: resolve2(this.#rootAbs.get(rootId), ...rel.path.split("/"))
    };
  }
  getRoots() {
    return this.#rootList;
  }
  getRoot(rootId) {
    return this.#roots.get(rootId);
  }
};

// packages/core/src/manifest.ts
var SHA256_PATTERN = /^[0-9a-f]{64}$/;
var SYNC_MODES = ["config-only", "config-and-plugins", "full-migration"];
var compareStrings = (a, b) => a < b ? -1 : a > b ? 1 : 0;
var isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var isNonEmptyString = (value) => typeof value === "string" && value.length > 0;
var isSyncMode = (value) => typeof value === "string" && SYNC_MODES.includes(value);
function createFileEntry(input) {
  const rel = canonicalizeRelativePath(input.relativePath);
  if (!rel.ok) throw new Error(`Invalid relative path: ${rel.message}`);
  if (!isValidPortableId(input.group)) throw new Error(`Invalid group id: ${input.group}`);
  if (!isValidPortableId(input.rootId)) throw new Error(`Invalid root id: ${input.rootId}`);
  if (!SHA256_PATTERN.test(input.hash)) throw new Error("File hash must be 64 lowercase hex characters");
  if (!Number.isSafeInteger(input.size) || input.size < 0) throw new Error("File size must be a non-negative safe integer");
  return Object.freeze({
    id: fileEntryId(input.group, input.rootId, rel.path),
    group: input.group,
    rootId: input.rootId,
    relativePath: rel.path,
    hash: input.hash,
    size: input.size
  });
}
function collectManifestFiles(manifest) {
  return Object.values(manifest.groups).flatMap((group) => group.files).map((file2) => ({ file: file2, key: targetKey(file2.rootId, file2.relativePath) })).sort((a, b) => compareStrings(a.key, b.key)).map((item) => item.file);
}
function createManifest(input) {
  if (!isNonEmptyString(input.engineVersion)) throw new Error("engineVersion is required");
  if (!isNonEmptyString(input.sourceMachineId)) throw new Error("sourceMachineId is required");
  if (!isNonEmptyString(input.snapshotId)) throw new Error("snapshotId is required");
  if (!isNonEmptyString(input.createdAt)) throw new Error("createdAt is required");
  if (!isSyncMode(input.mode)) throw new Error(`Unsupported sync mode: ${String(input.mode)}`);
  if (input.generation !== void 0 && !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(input.generation)) throw new Error("Invalid snapshot generation");
  for (const warning of input.warnings ?? []) {
    if (!isNonEmptyString(warning.code) || typeof warning.target !== "string" || typeof warning.message !== "string") {
      throw new Error("warnings must contain { code, target, message } entries");
    }
  }
  const seenTargets = /* @__PURE__ */ new Set();
  const usedRoots = /* @__PURE__ */ new Set();
  const groups = {};
  for (const groupName of Object.keys(input.groups).sort(compareStrings)) {
    if (!isValidPortableId(groupName)) throw new Error(`Invalid group id: ${groupName}`);
    const sourceGroup = input.groups[groupName];
    if (sourceGroup === void 0) continue;
    const decorated = sourceGroup.files.map((file2) => {
      if (file2.group !== groupName) throw new Error(`File ${file2.id} belongs to ${file2.group}, not ${groupName}`);
      const normalized = createFileEntry(file2);
      if (normalized.id !== file2.id) throw new Error(`File id does not match its identity: ${file2.id}`);
      const key = targetKey(normalized.rootId, normalized.relativePath);
      if (seenTargets.has(key)) throw new Error(`Duplicate target path: ${key}`);
      seenTargets.add(key);
      usedRoots.add(normalized.rootId);
      return { file: normalized, key };
    });
    decorated.sort((a, b) => compareStrings(a.key, b.key));
    groups[groupName] = Object.freeze({ enabled: sourceGroup.enabled, files: Object.freeze(decorated.map((item) => item.file)) });
  }
  const rootsUsed = [.../* @__PURE__ */ new Set([...input.rootsUsed ?? [], ...usedRoots])].sort(compareStrings);
  if (rootsUsed.some((rootId) => !isValidPortableId(rootId))) throw new Error("rootsUsed contains an invalid root id");
  return Object.freeze({
    schemaVersion: MANIFEST_SCHEMA_VERSION,
    engineVersion: input.engineVersion,
    sourceMachineId: input.sourceMachineId,
    snapshotId: input.snapshotId,
    createdAt: input.createdAt,
    mode: input.mode,
    ...input.generation === void 0 ? {} : { generation: input.generation },
    rootsUsed,
    groups: Object.freeze(groups),
    ...input.workspaces === void 0 ? {} : { workspaces: [...input.workspaces] },
    ...input.warnings === void 0 ? {} : { warnings: [...input.warnings] }
  });
}
function readFileEntry(value, groupName, where, errors) {
  if (!isRecord(value)) {
    errors.push(`${where} must be an object`);
    return void 0;
  }
  const { id, group, rootId, relativePath, hash, size } = value;
  let valid = true;
  if (!isNonEmptyString(id)) {
    errors.push(`${where}.id must be a non-empty string`);
    valid = false;
  }
  if (!isNonEmptyString(group) || !isValidPortableId(group)) {
    errors.push(`${where}.group must be a valid portable id`);
    valid = false;
  } else if (group !== groupName) {
    errors.push(`${where}.group must match its containing group "${groupName}"`);
    valid = false;
  }
  if (!isNonEmptyString(rootId) || !isValidPortableId(rootId)) {
    errors.push(`${where}.rootId must be a valid portable id`);
    valid = false;
  }
  if (!isNonEmptyString(relativePath)) {
    errors.push(`${where}.relativePath must be a non-empty string`);
    valid = false;
  } else {
    const rel = canonicalizeRelativePath(relativePath);
    if (!rel.ok) {
      errors.push(`${where}.relativePath: ${rel.message}`);
      valid = false;
    } else if (rel.path !== relativePath) {
      errors.push(`${where}.relativePath must already be canonical`);
      valid = false;
    }
  }
  if (!isNonEmptyString(hash) || !SHA256_PATTERN.test(hash)) {
    errors.push(`${where}.hash must be 64 lowercase hex characters`);
    valid = false;
  }
  if (!Number.isSafeInteger(size) || size < 0) {
    errors.push(`${where}.size must be a non-negative safe integer`);
    valid = false;
  }
  if (!valid) return void 0;
  if (id !== fileEntryId(group, rootId, relativePath)) {
    errors.push(`${where}.id does not match group/root/relativePath`);
    return void 0;
  }
  return value;
}
function validateManifest(value) {
  const errors = [];
  if (!isRecord(value)) return { ok: false, errors: ["manifest must be an object"] };
  if (value.schemaVersion !== MANIFEST_SCHEMA_VERSION) errors.push(`schemaVersion must be ${MANIFEST_SCHEMA_VERSION}`);
  for (const field of ["engineVersion", "sourceMachineId", "snapshotId", "createdAt"]) {
    if (!isNonEmptyString(value[field])) errors.push(`${field} must be a non-empty string`);
  }
  if (!isSyncMode(value.mode)) errors.push(`mode must be one of: ${SYNC_MODES.join(", ")}`);
  if (value.generation !== void 0 && (typeof value.generation !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value.generation))) {
    errors.push("generation must be a valid identifier when present");
  }
  if (!Array.isArray(value.rootsUsed) || value.rootsUsed.some((rootId) => !isNonEmptyString(rootId) || !isValidPortableId(rootId))) {
    errors.push("rootsUsed must be an array of valid root ids");
  }
  const seenTargets = /* @__PURE__ */ new Set();
  const seenRoots = /* @__PURE__ */ new Set();
  if (!isRecord(value.groups)) errors.push("groups must be an object");
  else {
    for (const [groupName, groupValue] of Object.entries(value.groups)) {
      if (!isValidPortableId(groupName)) errors.push(`groups.${groupName}: invalid group id`);
      if (!isRecord(groupValue)) {
        errors.push(`groups.${groupName} must be an object`);
        continue;
      }
      if (typeof groupValue.enabled !== "boolean") errors.push(`groups.${groupName}.enabled must be a boolean`);
      if (!Array.isArray(groupValue.files)) {
        errors.push(`groups.${groupName}.files must be an array`);
        continue;
      }
      groupValue.files.forEach((file2, index) => {
        const checked = readFileEntry(file2, groupName, `groups.${groupName}.files[${index}]`, errors);
        if (checked === void 0) return;
        const key = targetKey(checked.rootId, checked.relativePath);
        if (seenTargets.has(key)) errors.push(`groups.${groupName}.files[${index}]: duplicate target path ${key}`);
        seenTargets.add(key);
        seenRoots.add(checked.rootId);
      });
    }
  }
  if (Array.isArray(value.rootsUsed)) {
    const declaredRoots = new Set(value.rootsUsed.filter(isNonEmptyString));
    for (const usedRoot of seenRoots) if (!declaredRoots.has(usedRoot)) errors.push(`rootsUsed is missing ${usedRoot}`);
  }
  if (value.workspaces !== void 0 && !Array.isArray(value.workspaces)) errors.push("workspaces must be an array when present");
  if (value.warnings !== void 0) {
    if (!Array.isArray(value.warnings)) errors.push("warnings must be an array when present");
    else value.warnings.forEach((warning, index) => {
      const where = `warnings[${index}]`;
      if (!isRecord(warning)) {
        errors.push(`${where} must be an object`);
        return;
      }
      if (!isNonEmptyString(warning.code)) errors.push(`${where}.code must be a non-empty string`);
      if (typeof warning.target !== "string") errors.push(`${where}.target must be a string`);
      if (typeof warning.message !== "string") errors.push(`${where}.message must be a string`);
    });
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, manifest: value };
}
function parseManifest(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch (error) {
    return { ok: false, errors: [`invalid JSON: ${error instanceof Error ? error.message : String(error)}`] };
  }
  return validateManifest(value);
}
function serializeManifest(manifest) {
  const validation = validateManifest(manifest);
  if (!validation.ok) throw new Error(`Cannot serialize invalid manifest: ${validation.errors.join("; ")}`);
  return `${JSON.stringify(manifest, null, 2)}
`;
}

// packages/core/src/secret.ts
import { extname } from "node:path";
var STRUCTURED_EXTENSIONS = /* @__PURE__ */ new Set([".json", ".jsonc", ".yml", ".yaml", ".toml", ".ini", ".conf", ".cfg", ".xml", ".properties"]);
var SECRET_LINE = /["']?(?:api[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|session[_-]?token|client[_-]?secret|token|secret|password|passwd|private[_-]?key|authorization)["']?\s*[:=]\s*["']?(?:Bearer\s+)?[A-Za-z0-9_\-./+=]{8,}/i;
function isStructuredConfigPath(relativePath) {
  return STRUCTURED_EXTENSIONS.has(extname(relativePath).toLowerCase());
}
function looksLikeSecretConfig(relativePath, bytes) {
  if (!isStructuredConfigPath(relativePath)) return false;
  const text = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("utf8");
  return SECRET_LINE.test(text);
}

// packages/core/src/scan.ts
var compareStrings2 = (a, b) => a < b ? -1 : a > b ? 1 : 0;
var issue = (code, target, message) => ({ code, target, message });
function createDenyChecker(policy) {
  const segments = new Set((policy.denyPathSegments ?? DEFAULT_DENY_PATH_SEGMENTS).map((item) => item.toLowerCase()));
  const patterns = policy.denyFilePatterns ?? DEFAULT_DENY_FILE_PATTERNS;
  return (relativePath) => {
    const parts = relativePath.split("/");
    for (const segment of parts) if (segments.has(segment.toLowerCase())) return `segment "${segment}" is on the denylist`;
    const fileName = parts[parts.length - 1] ?? "";
    for (const pattern of patterns) if (pattern.test(fileName)) return `file "${fileName}" is on the denylist`;
    return void 0;
  };
}
async function scanConfig(options) {
  const { policy } = options;
  const resolver = new RootResolver(options.roots);
  const safety = new PathSafety();
  const deny = createDenyChecker(policy);
  const warnings = [];
  const candidates = [];
  const directoryTasks = [];
  const enabledGroups = [...new Set(policy.enabledGroups)];
  const filesByGroup = new Map(enabledGroups.map((group) => [group, []]));
  const maxFileBytes = policy.maxFileBytes;
  if (policy.mode !== "config-only" && policy.mode !== "config-and-plugins") {
    warnings.push(issue("UNSUPPORTED_MODE", "manifest", `Mode "${policy.mode}" is scanned for inspection, but only config-only and config-and-plugins manifests can be applied.`));
  }
  const warn = (source, relativePath, code, message) => {
    warnings.push(issue(code, `${source.group}|${source.rootId}|${relativePath}`, message));
  };
  const contentOverrides = /* @__PURE__ */ new Map();
  const linkedPlugins = [];
  const localPluginsEnabled = policy.captureLinkedPlugins !== false && enabledGroups.includes("local-plugins");
  if (localPluginsEnabled || policy.includePlugins !== void 0 || policy.includeLocalPlugins !== void 0) {
    const resolved = resolver.resolve("profileRoot", "package.json");
    if (resolved.ok) {
      try {
        const packageJson = JSON.parse(await readFile(resolved.absolutePath, "utf8"));
        const dependencies = packageJson.dependencies;
        if (dependencies !== null && typeof dependencies === "object" && !Array.isArray(dependencies)) {
          const originalNames = new Set(Object.keys(dependencies));
          const includePlugins = policy.includePlugins === void 0 ? void 0 : new Set(policy.includePlugins);
          const includeLocal = policy.includeLocalPlugins === void 0 ? void 0 : new Set(policy.includeLocalPlugins);
          let changed = false;
          const inspected = await mapLimit(Object.entries(dependencies), IO_CONCURRENCY, async ([name, spec]) => {
            const invalid2 = (message) => ({
              name,
              remove: false,
              changed: false,
              warning: issue("LINKED_PLUGIN_INVALID", `local-plugins|dshHome|local-plugin-sources/${name}`, message)
            });
            if (includePlugins !== void 0 && !includePlugins.has(name)) return { name, remove: true, changed: true };
            if (typeof spec !== "string" || !spec.startsWith("link:")) return { name, remove: false, changed: false };
            if (!localPluginsEnabled || includeLocal !== void 0 && !includeLocal.has(name)) return { name, remove: true, changed: true };
            const target = spec.slice("link:".length).trim();
            if (target.length === 0) return { name, remove: false, changed: false };
            const pluginPath = resolve3(dirname3(resolved.absolutePath), target);
            let info;
            try {
              info = await lstat2(pluginPath);
            } catch (error) {
              if (!isErrno(error, "ENOENT")) throw error;
              return {
                name,
                remove: false,
                changed: false,
                warning: issue("LINKED_PLUGIN_MISSING", `local-plugins|dshHome|local-plugin-sources/${name}`, `Linked plugin source does not exist: ${pluginPath}`)
              };
            }
            if (info.isSymbolicLink() || !info.isDirectory()) return invalid2(`Linked plugin source is not a regular directory: ${pluginPath}`);
            try {
              const pluginPackage = JSON.parse(await readFile(join2(pluginPath, "package.json"), "utf8"));
              if (pluginPackage.name !== name) return invalid2(`Linked plugin package name does not match dependency "${name}": ${pluginPath}`);
            } catch (error) {
              if (error instanceof SyntaxError || isErrno(error, "ENOENT")) return invalid2(`Linked plugin source has no valid package.json: ${pluginPath}`);
              throw error;
            }
            const portable = `link:../../local-plugin-sources/${name}`;
            return { name, remove: false, changed: spec !== portable, linkedPath: pluginPath, portable };
          });
          for (const item of inspected) {
            if (item.remove) {
              delete dependencies[item.name];
              changed = true;
            } else if (item.linkedPath !== void 0) {
              dependencies[item.name] = item.portable;
              linkedPlugins.push({ name: item.name, path: item.linkedPath });
            }
            if (item.changed) changed = true;
            if (item.warning !== void 0) warnings.push(item.warning);
          }
          const profile = packageJson.dsh?.profile;
          if (profile !== void 0 && Array.isArray(profile.bundles)) {
            const finalNames = new Set(Object.keys(dependencies));
            const filtered = profile.bundles.filter((bundle) => typeof bundle !== "string" || !originalNames.has(bundle) || finalNames.has(bundle));
            if (filtered.length !== profile.bundles.length) {
              profile.bundles = filtered;
              changed = true;
            }
          }
          if (changed) contentOverrides.set(resolved.absolutePath, Buffer.from(`${JSON.stringify(packageJson, null, 2)}
`, "utf8"));
        }
      } catch (error) {
        if (!isErrno(error, "ENOENT")) {
          warnings.push(issue("PACKAGE_JSON_INVALID", "local-plugins|dshHome|local-plugin-sources", `Cannot inspect profile package.json for linked plugins: ${error instanceof Error ? error.message : String(error)}`));
        }
      }
    }
  }
  const walkDirectories = async (initial) => {
    let frontier = [...initial];
    while (frontier.length > 0) {
      const next = [];
      await mapLimit(frontier, IO_CONCURRENCY, async (task) => {
        let entries;
        try {
          entries = await readdir(task.absolutePath, { withFileTypes: true });
        } catch (error) {
          if (isErrno(error, "ENOENT")) {
            if (!task.source.optional) warn(task.source, task.prefix, "SOURCE_MISSING", "Directory does not exist.");
            return;
          }
          throw error;
        }
        entries.sort((a, b) => compareStrings2(a.name, b.name));
        for (const entry of entries) {
          if (entry.name.includes("\\")) {
            warn(task.source, `${task.prefix}/${entry.name}`, "INVALID_PATH", "Backslashes are not allowed in scanned file names.");
            continue;
          }
          const relativePath = `${task.prefix}/${entry.name}`;
          const denied = deny(relativePath);
          if (denied !== void 0) {
            warn(task.source, relativePath, "DENIED_PATH", denied);
            continue;
          }
          const absolutePath = join2(task.absolutePath, entry.name);
          if (entry.isSymbolicLink()) {
            warn(task.source, relativePath, "SYMLINK_SKIPPED", "Symbolic links are not followed.");
            continue;
          }
          if (entry.isDirectory()) next.push({ source: task.source, absolutePath, prefix: relativePath });
          else if (entry.isFile()) candidates.push({ source: task.source, relativePath, absolutePath });
        }
      });
      frontier = next;
    }
  };
  for (const source of policy.sources) {
    if (!enabledGroups.includes(source.group)) continue;
    const resolved = resolver.resolve(source.rootId, source.relativePath);
    if (!resolved.ok) {
      warnings.push(issue(resolved.code, `${source.group}|${source.rootId}|${resolved.relativePath}`, resolved.message));
      continue;
    }
    let info;
    try {
      info = await lstat2(resolved.absolutePath);
    } catch (error) {
      if (!isErrno(error, "ENOENT")) throw error;
      if (!source.optional) warnings.push(issue("SOURCE_MISSING", `${source.group}|${source.rootId}|${resolved.relativePath}`, "Configured source does not exist."));
      continue;
    }
    const root = resolver.getRoot(source.rootId);
    if (root !== void 0) {
      try {
        await safety.assertParent(root.path, resolved.absolutePath);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        warnings.push(issue(message.startsWith("SYMLINK_ESCAPE:") ? "SYMLINK_ESCAPE" : "PATH_ESCAPE", `${source.group}|${source.rootId}|${resolved.relativePath}`, message));
        continue;
      }
    }
    if (source.kind === "file") {
      candidates.push({ source, relativePath: resolved.relativePath, absolutePath: resolved.absolutePath });
      continue;
    }
    if (info.isSymbolicLink()) {
      warnings.push(issue("SYMLINK_SKIPPED", `${source.group}|${source.rootId}|${resolved.relativePath}`, "Directory source is a symbolic link and is not followed."));
      continue;
    }
    if (!info.isDirectory()) {
      warnings.push(issue("NOT_A_DIRECTORY", `${source.group}|${source.rootId}|${resolved.relativePath}`, "Directory source is not a directory."));
      continue;
    }
    directoryTasks.push({ source, absolutePath: resolved.absolutePath, prefix: resolved.relativePath });
  }
  if (enabledGroups.includes("local-plugins")) {
    for (const plugin of linkedPlugins) {
      directoryTasks.push({
        source: { group: "local-plugins", rootId: "dshHome", relativePath: `local-plugin-sources/${plugin.name}`, kind: "directory", optional: true },
        absolutePath: plugin.path,
        prefix: `local-plugin-sources/${plugin.name}`
      });
    }
  }
  if (policy.capturePluginData !== false && enabledGroups.includes("plugin-data")) {
    const homeRoot = resolver.getRoot("dshHome");
    if (homeRoot !== void 0 && homeRoot.confirmed && homeRoot.path.trim().length > 0) {
      const homeAbs = resolve3(homeRoot.path);
      try {
        const include = policy.includePluginData === void 0 ? void 0 : new Set(policy.includePluginData);
        const [homeEntries, storageEntries] = await Promise.all([
          readdir(homeAbs, { withFileTypes: true }),
          readdir(join2(homeAbs, "storages"), { withFileTypes: true }).catch((error) => {
            if (isErrno(error, "ENOENT")) return [];
            throw error;
          })
        ]);
        for (const [baseAbs, prefix, entries] of [[homeAbs, "", homeEntries], [join2(homeAbs, "storages"), "storages/", storageEntries]]) {
          for (const entry of [...entries].sort((a, b) => compareStrings2(a.name, b.name))) {
            if (entry.name.startsWith(".") || entry.isSymbolicLink()) continue;
            const isDirectory2 = entry.isDirectory();
            const isLooseConfig = entry.isFile() && isPluginDataConfigFile(entry.name);
            if (!isDirectory2 && !isLooseConfig) continue;
            const relativePath = `${prefix}${entry.name}`;
            if (isDirectory2 && prefix === "" && DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS.includes(entry.name)) continue;
            if (policy.denyPathSegments?.some((segment) => relativePath.split("/").includes(segment)) === true) continue;
            if (include !== void 0 && !include.has(relativePath)) continue;
            const targetAbs = join2(baseAbs, entry.name);
            try {
              await safety.assertParent(homeAbs, targetAbs);
            } catch (error) {
              warnings.push(issue("SYMLINK_ESCAPE", `plugin-data|dshHome|${relativePath}`, error instanceof Error ? error.message : String(error)));
              continue;
            }
            const source = { group: "plugin-data", rootId: "dshHome", relativePath, kind: isLooseConfig ? "file" : "directory", optional: true };
            if (isLooseConfig) candidates.push({ source, relativePath, absolutePath: targetAbs });
            else directoryTasks.push({ source, absolutePath: targetAbs, prefix: relativePath });
          }
        }
      } catch (error) {
        if (!isErrno(error, "ENOENT")) {
          warnings.push(issue("PLUGIN_DATA_SCAN_FAILED", "plugin-data|dshHome|", `Cannot enumerate DSH home plugin data: ${error instanceof Error ? error.message : String(error)}`));
        }
      }
    }
  }
  await walkDirectories(directoryTasks);
  const seenTargets = /* @__PURE__ */ new Set();
  const uniqueCandidates = candidates.map((candidate) => {
    const key = targetKey(candidate.source.rootId, candidate.relativePath);
    if (seenTargets.has(key)) {
      warn(candidate.source, candidate.relativePath, "DUPLICATE_SOURCE", "Another source already produced this target path.");
      return null;
    }
    seenTargets.add(key);
    return candidate;
  });
  const addFile = async (candidate) => {
    const issues = [];
    const localWarn = (code, message) => {
      issues.push(issue(code, `${candidate.source.group}|${candidate.source.rootId}|${candidate.relativePath}`, message));
    };
    const denied = deny(candidate.relativePath);
    if (denied !== void 0) {
      localWarn("DENIED_PATH", denied);
      return { issues };
    }
    let info;
    try {
      info = await lstat2(candidate.absolutePath);
    } catch (error) {
      if (isErrno(error, "ENOENT")) {
        if (!candidate.source.optional) localWarn("SOURCE_MISSING", "Source disappeared during scan.");
        return { issues };
      }
      throw error;
    }
    if (info.isSymbolicLink()) {
      localWarn("SYMLINK_SKIPPED", "Symbolic links are not followed.");
      return { issues };
    }
    if (!info.isFile()) {
      localWarn("NOT_A_FILE", "Source is not a regular file.");
      return { issues };
    }
    if (maxFileBytes !== void 0 && info.size > maxFileBytes) {
      localWarn("FILE_TOO_LARGE", `File size ${info.size} exceeds limit ${maxFileBytes}.`);
      return { issues };
    }
    const bytes = contentOverrides.get(candidate.absolutePath) ?? await readFile(candidate.absolutePath);
    if (policy.scanContentForSecrets !== false && looksLikeSecretConfig(candidate.relativePath, bytes)) {
      localWarn("POSSIBLE_SECRET", "Structured config appears to contain a literal credential; skipped.");
      return { issues };
    }
    if (maxFileBytes !== void 0 && bytes.byteLength > maxFileBytes) {
      localWarn("FILE_TOO_LARGE", `File size ${bytes.byteLength} exceeds limit ${maxFileBytes}.`);
      return { issues };
    }
    if (!filesByGroup.has(candidate.source.group)) {
      localWarn("GROUP_DISABLED", `Group "${candidate.source.group}" is not enabled.`);
      return { issues };
    }
    try {
      const entry = createFileEntry({
        group: candidate.source.group,
        rootId: candidate.source.rootId,
        relativePath: candidate.relativePath,
        hash: sha256(bytes),
        size: bytes.byteLength
      });
      return { entry, bytes, issues };
    } catch (error) {
      localWarn("INVALID_PATH", error instanceof Error ? error.message : String(error));
      return { issues };
    }
  };
  const blobs = /* @__PURE__ */ new Map();
  const results = await mapLimit(uniqueCandidates, IO_CONCURRENCY, (candidate) => candidate === null ? Promise.resolve(void 0) : addFile(candidate));
  for (const result of results) {
    if (result === void 0) continue;
    warnings.push(...result.issues);
    if (result.entry !== void 0 && result.bytes !== void 0) {
      filesByGroup.get(result.entry.group).push(result.entry);
      blobs.set(result.entry.hash, result.bytes);
    }
  }
  warnings.sort((a, b) => compareStrings2(a.target, b.target) || compareStrings2(a.code, b.code) || compareStrings2(a.message, b.message));
  const groups = {};
  for (const group of enabledGroups) groups[group] = { enabled: true, files: filesByGroup.get(group) ?? [] };
  const manifest = createManifest({
    engineVersion: options.engineVersion,
    sourceMachineId: options.sourceMachineId,
    snapshotId: options.snapshotId,
    createdAt: options.createdAt ?? (/* @__PURE__ */ new Date()).toISOString(),
    mode: policy.mode,
    groups,
    warnings
  });
  return { manifest, blobs, warnings };
}

// packages/core/src/planner.ts
import { randomUUID as randomUUID2 } from "node:crypto";
var PLAN_ACTIONS = /* @__PURE__ */ new Set(["create", "update", "unchanged", "delete", "conflict", "blocked"]);
var SYNC_MODES2 = ["config-only", "config-and-plugins", "full-migration"];
var SHA256_PATTERN2 = /^[0-9a-f]{64}$/;
var SUMMARY_KEYS = ["create", "update", "unchanged", "delete", "conflict", "blocked"];
var isRecord2 = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var nonEmpty = (value) => typeof value === "string" && value.length > 0;
var isSha = (value) => typeof value === "string" && SHA256_PATTERN2.test(value);
function validateIssue(value, where, errors) {
  if (!isRecord2(value)) {
    errors.push(`${where} must be an object`);
    return;
  }
  if (!nonEmpty(value.code)) errors.push(`${where}.code must be a non-empty string`);
  if (typeof value.target !== "string") errors.push(`${where}.target must be a string`);
  if (typeof value.message !== "string") errors.push(`${where}.message must be a string`);
}
function validateEntry(raw, index, errors) {
  const where = `entries[${index}]`;
  if (!isRecord2(raw)) {
    errors.push(`${where} must be an object`);
    return void 0;
  }
  let valid = true;
  for (const field of ["id", "group", "rootId", "relativePath"]) {
    if (!nonEmpty(raw[field])) {
      errors.push(`${where}.${field} must be a non-empty string`);
      valid = false;
    }
  }
  if (nonEmpty(raw.relativePath)) {
    const rel = canonicalizeRelativePath(raw.relativePath);
    if (!rel.ok || rel.path !== raw.relativePath) {
      errors.push(`${where}.relativePath must be a canonical relative path`);
      valid = false;
    }
  }
  if (typeof raw.action !== "string" || !PLAN_ACTIONS.has(raw.action)) {
    errors.push(`${where}.action is not a valid plan action`);
    valid = false;
  } else if ((raw.action === "create" || raw.action === "update" || raw.action === "unchanged") && !isSha(raw.remoteHash)) {
    errors.push(`${where}.remoteHash must be a SHA-256 for ${raw.action} entries`);
    valid = false;
  }
  for (const field of ["localHash", "remoteHash"]) {
    if (raw[field] !== void 0 && !isSha(raw[field])) {
      errors.push(`${where}.${field} must be a SHA-256 when present`);
      valid = false;
    }
  }
  if (raw.size !== void 0 && (!Number.isSafeInteger(raw.size) || raw.size < 0)) {
    errors.push(`${where}.size must be a non-negative safe integer when present`);
    valid = false;
  }
  for (const field of ["targetPath", "reason"]) {
    if (raw[field] !== void 0 && typeof raw[field] !== "string") {
      errors.push(`${where}.${field} must be a string when present`);
      valid = false;
    }
  }
  return valid ? raw : void 0;
}
function validateSyncPlan(value, expectedPlanId) {
  const errors = [];
  if (!isRecord2(value)) return { ok: false, errors: ["plan must be an object"] };
  if (value.schemaVersion !== 1) errors.push("schemaVersion must be 1");
  if (!nonEmpty(value.planId)) errors.push("planId must be a non-empty string");
  else if (expectedPlanId !== void 0 && value.planId !== expectedPlanId) errors.push(`planId ${value.planId} does not match expected ${expectedPlanId}`);
  if (!nonEmpty(value.manifestSnapshotId)) errors.push("manifestSnapshotId must be a non-empty string");
  if (!nonEmpty(value.createdAt)) errors.push("createdAt must be a non-empty string");
  if (value.direction !== "apply") errors.push('direction must be "apply"');
  if (typeof value.mode !== "string" || !SYNC_MODES2.includes(value.mode)) errors.push(`mode must be one of: ${SYNC_MODES2.join(", ")}`);
  let entries;
  if (!Array.isArray(value.entries)) errors.push("entries must be an array");
  else {
    const checked = value.entries.map((raw, index) => validateEntry(raw, index, errors));
    if (errors.length === 0) {
      entries = [];
      const seen = /* @__PURE__ */ new Set();
      for (const entry of checked) {
        if (entry === void 0) continue;
        const key = targetKey(entry.rootId, entry.relativePath);
        if (seen.has(key)) errors.push(`duplicate plan target: ${key}`);
        seen.add(key);
        entries.push(entry);
      }
    }
  }
  if (!isRecord2(value.summary)) errors.push("summary must be an object");
  else {
    for (const key of SUMMARY_KEYS) {
      if (!Number.isSafeInteger(value.summary[key]) || value.summary[key] < 0) errors.push(`summary.${key} must be a non-negative safe integer`);
    }
    if (entries !== void 0 && errors.length === 0) {
      const recomputed = summarizePlan(entries);
      for (const key of SUMMARY_KEYS) if (value.summary[key] !== recomputed[key]) errors.push(`summary.${key} does not match entries`);
    }
  }
  for (const field of ["warnings", "blockers"]) {
    if (!Array.isArray(value[field])) {
      errors.push(`${field} must be an array`);
      continue;
    }
    value[field].forEach((item, index) => validateIssue(item, `${field}[${index}]`, errors));
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, plan: value };
}
function summarizePlan(entries) {
  const summary = { create: 0, update: 0, unchanged: 0, delete: 0, conflict: 0, blocked: 0 };
  for (const entry of entries) summary[entry.action] += 1;
  return summary;
}
function selectPlan(plan, manifest, selectedIds) {
  const selected = new Set(selectedIds);
  const entries = plan.entries.filter((entry) => selected.has(entry.id));
  const selectedTargets = new Set(entries.map((entry) => targetKey(entry.rootId, entry.relativePath)));
  const groups = {};
  for (const [groupName, group] of Object.entries(manifest.groups)) {
    groups[groupName] = { enabled: group.enabled, files: group.files.filter((file2) => selected.has(file2.id)) };
  }
  const subsetManifest = createManifest({
    engineVersion: manifest.engineVersion,
    sourceMachineId: manifest.sourceMachineId,
    snapshotId: manifest.snapshotId,
    createdAt: manifest.createdAt,
    mode: manifest.mode,
    groups,
    ...manifest.workspaces === void 0 ? {} : { workspaces: manifest.workspaces },
    ...manifest.warnings === void 0 ? {} : { warnings: manifest.warnings }
  });
  const related = (item) => item.target === "manifest" || selectedTargets.has(item.target);
  return {
    manifest: subsetManifest,
    plan: { ...plan, entries, summary: summarizePlan(entries), blockers: plan.blockers.filter(related), warnings: plan.warnings.filter(related) }
  };
}
async function planApply(options) {
  const resolver = new RootResolver(options.roots);
  const warnings = [];
  const blockers = [];
  if (options.manifest.mode !== "config-only" && options.manifest.mode !== "config-and-plugins") {
    blockers.push({ code: "UNSUPPORTED_MODE", target: "manifest", message: "Only config-only and config-and-plugins snapshots can be applied." });
  }
  const files = collectManifestFiles(options.manifest);
  const desiredTargets = new Set(files.map((file2) => targetKey(file2.rootId, file2.relativePath)));
  const results = await mapLimit(files, IO_CONCURRENCY, async (file2) => {
    const key = targetKey(file2.rootId, file2.relativePath);
    const base = { id: file2.id, group: file2.group, rootId: file2.rootId, relativePath: file2.relativePath };
    const resolved = resolver.resolve(file2.rootId, file2.relativePath);
    if (!resolved.ok) {
      return {
        entry: { ...base, action: "blocked", remoteHash: file2.hash, size: file2.size, reason: resolved.code },
        blocker: { code: resolved.code, target: key, message: resolved.message }
      };
    }
    let localHash;
    try {
      localHash = await options.probe.hashOf({ rootId: file2.rootId, relativePath: file2.relativePath, absolutePath: resolved.absolutePath });
    } catch (error) {
      return {
        entry: { ...base, targetPath: resolved.absolutePath, action: "blocked", remoteHash: file2.hash, size: file2.size, reason: "LOCAL_PROBE_FAILED" },
        blocker: { code: "LOCAL_PROBE_FAILED", target: key, message: error instanceof Error ? error.message : String(error) }
      };
    }
    const baselineHash = options.state?.files[key]?.hash;
    const managedUpdate = baselineHash !== void 0 && baselineHash === localHash;
    const overwrite = options.overwrite === true && localHash !== file2.hash && localHash !== void 0;
    const action = localHash === file2.hash ? "unchanged" : localHash === void 0 ? "create" : managedUpdate || overwrite ? "update" : "conflict";
    const reason = action === "update" && overwrite && !managedUpdate ? baselineHash === void 0 ? "OVERWRITE_UNMANAGED" : "OVERWRITE_MODIFIED" : action === "conflict" ? baselineHash === void 0 ? "LOCAL_FILE_EXISTS_UNMANAGED" : "LOCAL_FILE_MODIFIED" : void 0;
    return {
      entry: {
        ...base,
        targetPath: resolved.absolutePath,
        action,
        ...localHash === void 0 ? {} : { localHash },
        remoteHash: file2.hash,
        size: file2.size,
        ...reason === void 0 ? {} : { reason }
      }
    };
  });
  const entries = [];
  for (const result of results) {
    entries.push(result.entry);
    if (result.blocker !== void 0) blockers.push(result.blocker);
  }
  if (options.state !== void 0) {
    for (const key of Object.keys(options.state.files)) {
      if (!desiredTargets.has(key)) {
        warnings.push({ code: "ORPHANED_MANAGED_FILE", target: key, message: "Managed locally but absent from the snapshot; deletion planning is disabled." });
      }
    }
  }
  return {
    schemaVersion: 1,
    planId: options.planId ?? `plan-${randomUUID2()}`,
    manifestSnapshotId: options.manifest.snapshotId,
    direction: "apply",
    createdAt: options.now ?? (/* @__PURE__ */ new Date()).toISOString(),
    mode: options.manifest.mode,
    entries,
    summary: summarizePlan(entries),
    warnings,
    blockers
  };
}

// packages/core/src/apply.ts
import { randomUUID as randomUUID4 } from "node:crypto";
import { constants as constants2 } from "node:fs";
import { copyFile, lstat as lstat3, mkdir as mkdir3, open as open2, realpath as realpath2, rename as rename3, rm as rm5, rmdir as rmdir2, stat as stat4 } from "node:fs/promises";
import { basename as basename2, dirname as dirname4, join as join6, resolve as resolve5 } from "node:path";

// packages/core/src/lock.ts
import { hostname as currentHostname } from "node:os";
import { randomUUID as randomUUID3 } from "node:crypto";
import { mkdir as mkdir2, readFile as readFile2, rename as rename2, rm as rm2, stat as stat2, writeFile } from "node:fs/promises";
import { join as join3 } from "node:path";
var LockError = class extends Error {
  code = "LOCKED";
  constructor(message) {
    super(message);
    this.name = "LockError";
  }
};
function processAlive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return errorCode(error) !== "ESRCH";
  }
}
var lockDirPath = (stateDir) => join3(stateDir, "sync.lock");
async function readOwnerFrom(lockDir) {
  try {
    const value = JSON.parse(await readFile2(join3(lockDir, "owner.json"), "utf8"));
    if (typeof value.pid !== "number" || typeof value.token !== "string" || typeof value.hostname !== "string") return void 0;
    return {
      pid: value.pid,
      hostname: value.hostname,
      token: value.token,
      planId: typeof value.planId === "string" ? value.planId : "",
      startedAt: typeof value.startedAt === "string" ? value.startedAt : ""
    };
  } catch {
    return void 0;
  }
}
async function isStale(stateDir, owner, staleAfterMs, now) {
  let ageMs = 0;
  try {
    ageMs = Math.max(0, now() - (await stat2(lockDirPath(stateDir))).mtimeMs);
  } catch (error) {
    if (isErrno(error, "ENOENT")) return false;
    throw error;
  }
  if (owner !== void 0 && owner.hostname === currentHostname()) return !processAlive(owner.pid);
  return owner === void 0 && ageMs > staleAfterMs;
}
async function acquireLock(stateDir, options = {}) {
  const staleAfterMs = options.staleAfterMs ?? 30 * 60 * 1e3;
  const now = options.now ?? (() => Date.now());
  await mkdir2(stateDir, { recursive: true });
  const dir2 = lockDirPath(stateDir);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await mkdir2(dir2);
      const owner = {
        pid: process.pid,
        hostname: currentHostname(),
        token: randomUUID3(),
        planId: options.planId ?? "",
        startedAt: new Date(now()).toISOString()
      };
      try {
        await writeFile(join3(dir2, "owner.json"), `${JSON.stringify(owner, null, 2)}
`, "utf8");
      } catch (error) {
        await rm2(dir2, { recursive: true, force: true }).catch(() => void 0);
        throw error;
      }
      return {
        owner,
        async release() {
          const quarantine = `${dir2}.release-${randomUUID3()}`;
          try {
            await rename2(dir2, quarantine);
          } catch (error) {
            if (isErrno(error, "ENOENT")) return;
            throw error;
          }
          if ((await readOwnerFrom(quarantine))?.token === owner.token) {
            await rm2(quarantine, { recursive: true, force: true }).catch(() => void 0);
            return;
          }
          await rename2(quarantine, dir2).catch(() => rm2(quarantine, { recursive: true, force: true }).catch(() => void 0));
        }
      };
    } catch (error) {
      if (!isErrno(error, "EEXIST")) throw error;
      const owner = await readOwnerFrom(dir2);
      if (attempt >= 2 || !await isStale(stateDir, owner, staleAfterMs, now)) throw new LockError(`Another sync operation holds the lock at ${dir2}`);
      const quarantine = `${dir2}.stale-${randomUUID3()}`;
      try {
        await rename2(dir2, quarantine);
      } catch (moveError) {
        if (isErrno(moveError, "ENOENT")) continue;
        throw new LockError(`Another sync operation holds the lock at ${dir2}`);
      }
      if (((await readOwnerFrom(quarantine))?.token ?? null) !== (owner?.token ?? null)) {
        await rename2(quarantine, dir2).catch(() => void 0);
        throw new LockError(`Another sync operation holds the lock at ${dir2}`);
      }
      await rm2(quarantine, { recursive: true, force: true }).catch(() => void 0);
    }
  }
  throw new LockError(`Another sync operation holds the lock at ${dir2}`);
}

// packages/core/src/rollback.ts
import { readFile as readFile4, rmdir, rm as rm4, stat as stat3 } from "node:fs/promises";
import { join as join5, resolve as resolve4 } from "node:path";

// packages/core/src/state.ts
import { readdir as readdir2, readFile as readFile3, rm as rm3 } from "node:fs/promises";
import { join as join4 } from "node:path";
var SAFE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
var JOURNAL_STATES = /* @__PURE__ */ new Set(["prepared", "committing", "committed", "rolled-back"]);
var JOURNAL_ACTIONS = /* @__PURE__ */ new Set(["create", "update", "delete"]);
var TXN_NAME = /^txn-(\d+)-[A-Za-z0-9._-]+\.json$/;
var isRecord3 = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var isNullableString = (value) => value === null || typeof value === "string";
var emptyLocalState = () => ({ schemaVersion: 1, appliedSnapshotId: null, files: {} });
function stateFilePath(stateDir) {
  return join4(stateDir, "state.json");
}
function journalPath(stateDir, journalId) {
  if (!SAFE_ID_PATTERN.test(journalId)) throw new Error(`Invalid journal id: ${journalId}`);
  return join4(stateDir, "journals", `${journalId}.json`);
}
function storedPlanPath(stateDir, planId) {
  if (!SAFE_ID_PATTERN.test(planId)) throw new Error(`Invalid plan id: ${planId}`);
  return join4(stateDir, "plans", `${planId}.json`);
}
async function writeStoredPlan(stateDir, plan) {
  const validation = validateSyncPlan(plan, plan.planId);
  if (!validation.ok) throw new Error(`Invalid plan: ${validation.errors.join("; ")}`);
  const path = storedPlanPath(stateDir, plan.planId);
  await atomicWriteFile(path, `${JSON.stringify(plan, null, 2)}
`);
  return path;
}
async function readStoredPlan(stateDir, planId) {
  let value;
  try {
    value = JSON.parse(await readFile3(storedPlanPath(stateDir, planId), "utf8"));
  } catch {
    throw new Error(`Stored plan is missing or invalid: ${planId}`);
  }
  const validation = validateSyncPlan(value, planId);
  if (!validation.ok) throw new Error(`Stored plan is malformed: ${validation.errors.join("; ")}`);
  return validation.plan;
}
async function listJournalSummaries(stateDir, limit = 20) {
  let names;
  try {
    names = (await readdir2(join4(stateDir, "journals"))).filter((name) => name.endsWith(".json"));
  } catch (error) {
    if (isErrno(error, "ENOENT")) return [];
    throw error;
  }
  let selected = names;
  if (names.every((name) => TXN_NAME.test(name))) {
    selected = names.map((name) => ({ name, stamp: Number(TXN_NAME.exec(name)[1]) })).sort((a, b) => b.stamp - a.stamp || (a.name < b.name ? 1 : a.name > b.name ? -1 : 0)).slice(0, limit).map((item) => item.name);
  }
  const summaries = (await mapLimit(selected, IO_CONCURRENCY, async (name) => {
    try {
      const journal = await readJournal(stateDir, name.slice(0, -".json".length));
      return {
        journalId: journal.journalId,
        planId: journal.planId,
        snapshotId: journal.snapshotId,
        state: journal.state,
        startedAt: journal.startedAt,
        finishedAt: journal.finishedAt,
        records: journal.records.length,
        committed: journal.records.filter((record) => record.committed).length
      };
    } catch {
      return void 0;
    }
  })).filter((item) => item !== void 0);
  summaries.sort((a, b) => a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : 0);
  return summaries.slice(0, limit);
}
async function readLocalState(stateDir) {
  let text;
  try {
    text = await readFile3(stateFilePath(stateDir), "utf8");
  } catch (error) {
    if (isErrno(error, "ENOENT")) return emptyLocalState();
    throw error;
  }
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("Local sync state is not valid JSON");
  }
  if (!isRecord3(value)) throw new Error("Local sync state must be an object");
  if (value.schemaVersion !== 1) throw new Error("Local sync state schema is unsupported");
  if (!isRecord3(value.files)) throw new Error("Local sync state files must be an object");
  const files = {};
  for (const [key, entry] of Object.entries(value.files)) {
    if (!isRecord3(entry) || typeof entry.group !== "string" || typeof entry.rootId !== "string" || typeof entry.relativePath !== "string" || typeof entry.hash !== "string" || !/^[0-9a-f]{64}$/.test(entry.hash) || typeof entry.appliedAt !== "string") throw new Error(`Local sync state entry is malformed: ${key}`);
    files[key] = entry;
  }
  return { schemaVersion: 1, appliedSnapshotId: isNullableString(value.appliedSnapshotId) ? value.appliedSnapshotId : null, files };
}
async function writeLocalState(stateDir, state) {
  await atomicWriteFile(stateFilePath(stateDir), `${JSON.stringify(state, null, 2)}
`);
}
async function writeJournal(stateDir, journal) {
  await atomicWriteFile(journalPath(stateDir, journal.journalId), `${JSON.stringify(journal, null, 2)}
`);
}
function validJournalRecord(value) {
  return isRecord3(value) && typeof value.targetPath === "string" && typeof value.rootPath === "string" && typeof value.rootId === "string" && typeof value.relativePath === "string" && typeof value.group === "string" && typeof value.action === "string" && JOURNAL_ACTIONS.has(value.action) && isNullableString(value.beforeHash) && isNullableString(value.afterHash) && isNullableString(value.backupFile) && isNullableString(value.tempFile) && typeof value.committed === "boolean";
}
async function readJournal(stateDir, journalId) {
  const text = await readFile3(journalPath(stateDir, journalId), "utf8");
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error(`Journal is not valid JSON: ${journalId}`);
  }
  if (!isRecord3(value) || value.schemaVersion !== 1 || value.journalId !== journalId || typeof value.planId !== "string" || typeof value.snapshotId !== "string" || typeof value.startedAt !== "string" || !isNullableString(value.finishedAt) || typeof value.state !== "string" || !JOURNAL_STATES.has(value.state) || !Array.isArray(value.records) || !value.records.every(validJournalRecord) || !Array.isArray(value.createdDirs) || !value.createdDirs.every((dir2) => typeof dir2 === "string") || !isNullableString(value.previousStateFile) || typeof value.previousStateExisted !== "boolean") {
    throw new Error(`Journal is malformed: ${journalId}`);
  }
  return value;
}
async function pruneHistory(stateDir, keep = 50) {
  const journalsDir = join4(stateDir, "journals");
  let names;
  try {
    names = (await readdir2(journalsDir)).filter((name) => name.endsWith(".json"));
  } catch (error) {
    if (isErrno(error, "ENOENT")) return [];
    throw error;
  }
  const entries = await Promise.all(names.map(async (name) => {
    const id = name.slice(0, -".json".length);
    try {
      return { id, journal: await readJournal(stateDir, id) };
    } catch {
      return { id, journal: void 0 };
    }
  }));
  const parsed = entries.flatMap((entry) => entry.journal === void 0 ? [] : [{ id: entry.id, journal: entry.journal }]).sort((a, b) => a.journal.startedAt < b.journal.startedAt ? 1 : a.journal.startedAt > b.journal.startedAt ? -1 : a.id < b.id ? 1 : a.id > b.id ? -1 : 0);
  const limit = Math.max(0, Math.floor(keep));
  const keepIds = new Set(entries.filter((entry) => entry.journal === void 0).map((entry) => entry.id));
  const removeIds = [];
  let terminalKept = 0;
  for (const { id, journal } of parsed) {
    const terminal = journal.state === "committed" || journal.state === "rolled-back";
    if (terminal) {
      terminalKept += 1;
      if (terminalKept > limit) {
        removeIds.push(id);
        continue;
      }
    }
    keepIds.add(id);
  }
  await mapLimit(removeIds, IO_CONCURRENCY, async (id) => {
    await Promise.all([
      rm3(join4(journalsDir, `${id}.json`), { force: true }),
      rm3(join4(stateDir, "backups", id), { recursive: true, force: true })
    ]);
  });
  const backupsDir = join4(stateDir, "backups");
  const backups = await readdir2(backupsDir, { withFileTypes: true }).catch(() => []);
  await mapLimit(backups.filter((entry) => entry.isDirectory() && !keepIds.has(entry.name)), IO_CONCURRENCY, (entry) => rm3(join4(backupsDir, entry.name), { recursive: true, force: true }).catch(() => void 0));
  return removeIds;
}

// packages/core/src/rollback.ts
var failureMessage = (error) => error instanceof Error ? error.message : String(error);
function recordRootPath(record) {
  if (typeof record.rootPath !== "string" || record.rootPath.length === 0) throw new Error(`JOURNAL_MALFORMED: record is missing rootPath (${record.targetPath})`);
  return resolve4(record.rootPath);
}
async function readBackup(record) {
  if (record.backupFile === null) throw new Error(`MISSING_BACKUP: ${record.targetPath}`);
  const bytes = await readFile4(record.backupFile);
  if (record.beforeHash === null) throw new Error(`MISSING_BEFORE_HASH: ${record.targetPath}`);
  if (sha256(bytes) !== record.beforeHash) throw new Error(`BACKUP_HASH_MISMATCH: ${record.backupFile}`);
  return bytes;
}
async function classifyRecord(record, force) {
  const current = await hashRegularFile(record.targetPath);
  if (record.action === "delete") {
    if (record.committed) throw new Error(`DELETE_ROLLBACK_NOT_SUPPORTED: ${record.targetPath}`);
    return "skip";
  }
  let touchesTarget = record.committed;
  if (!touchesTarget && record.tempFile !== null) {
    const tempStillExists = await pathExists(record.tempFile);
    if (record.afterHash !== null && current === record.afterHash) touchesTarget = true;
    else if (!tempStillExists && current !== void 0) touchesTarget = true;
  }
  if (!touchesTarget) return "skip";
  if (record.action === "update") {
    if (current === record.beforeHash) return "skip";
    if (current === void 0 || current === record.afterHash || force) return "restore-update";
    throw new Error(`ROLLBACK_TARGET_MODIFIED: ${record.targetPath}`);
  }
  if (record.action === "create") {
    if (current === void 0) return "skip";
    if (current === record.afterHash || force) return "remove-create";
    throw new Error(`ROLLBACK_TARGET_MODIFIED: ${record.targetPath}`);
  }
  throw new Error(`UNSUPPORTED_ROLLBACK_ACTION: ${String(record.action)}`);
}
function validateJournalPaths(stateDir, journal, roots) {
  const backupRoot = resolve4(join5(stateDir, "backups", journal.journalId));
  const rootPaths = /* @__PURE__ */ new Map();
  const allowedRoots = /* @__PURE__ */ new Map();
  if (roots !== void 0) {
    for (const root of roots) if (root.confirmed) allowedRoots.set(root.id, resolve4(root.path));
  }
  for (const record of journal.records) {
    const rootPath = recordRootPath(record);
    const rel = canonicalizeRelativePath(record.relativePath);
    if (!rel.ok || rel.path !== record.relativePath) throw new Error(`JOURNAL_MALFORMED: invalid relativePath (${record.relativePath})`);
    const expectedTarget = resolve4(rootPath, ...rel.path.split("/"));
    if (resolve4(record.targetPath) !== expectedTarget || expectedTarget === rootPath) {
      throw new Error(`JOURNAL_MALFORMED: targetPath does not match rootId/relativePath (${record.targetPath})`);
    }
    if (roots !== void 0 && allowedRoots.get(record.rootId) !== rootPath) throw new Error(`JOURNAL_ROOT_MISMATCH: ${record.rootId}`);
    if (record.tempFile !== null) {
      const temp = resolve4(record.tempFile);
      if (temp === rootPath || !isPathWithin(rootPath, temp)) throw new Error(`JOURNAL_MALFORMED: tempFile is outside its root (${record.tempFile})`);
    }
    if (record.backupFile !== null) {
      const backup = resolve4(record.backupFile);
      if (backup === backupRoot || !isPathWithin(backupRoot, backup)) throw new Error(`JOURNAL_MALFORMED: backupFile is outside the journal backup directory (${record.backupFile})`);
    }
    rootPaths.set(record, rootPath);
  }
  const allowed = [...new Set(rootPaths.values())];
  for (const dir2 of journal.createdDirs) {
    const dirAbs = resolve4(dir2);
    if (!allowed.some((rootPath) => dirAbs !== rootPath && isPathWithin(rootPath, dirAbs))) {
      throw new Error(`JOURNAL_MALFORMED: created directory is outside its roots (${dir2})`);
    }
  }
  if (journal.previousStateFile !== null) {
    const stateBackup = resolve4(journal.previousStateFile);
    if (stateBackup === backupRoot || !isPathWithin(backupRoot, stateBackup)) {
      throw new Error("JOURNAL_MALFORMED: previousStateFile is outside the journal backup directory");
    }
  }
  return rootPaths;
}
async function rollbackJournalObject(stateDir, journal, options = {}) {
  const now = options.now ?? (() => /* @__PURE__ */ new Date());
  if (journal.state === "rolled-back") return { ok: true, journalId: journal.journalId, restored: [], removed: [] };
  const force = options.force === true;
  try {
    const rootPaths = validateJournalPaths(stateDir, journal, options.roots);
    const safety = new PathSafety();
    const work = await mapLimit([...journal.records].reverse(), IO_CONCURRENCY, async (record) => {
      const disposition = await classifyRecord(record, force);
      const rootPath = rootPaths.get(record);
      if (disposition !== "skip") await safety.assertParent(rootPath, record.targetPath);
      if (disposition !== "restore-update") return { record, disposition };
      if (record.backupFile === null) throw new Error(`MISSING_BACKUP: ${record.targetPath}`);
      const backupBytes = await readBackup(record);
      return { record, disposition, backupBytes, backupMode: (await stat3(record.backupFile)).mode & 511 };
    });
    const restored = [];
    const removed = [];
    for (const item of work) {
      const record = item.record;
      const rootPath = rootPaths.get(record);
      if (item.disposition === "restore-update") {
        if (await classifyRecord(record, force) === "restore-update") {
          await assertParentWithinRoot(rootPath, record.targetPath);
          await atomicWriteFile(record.targetPath, item.backupBytes, item.backupMode);
          if (await hashRegularFile(record.targetPath) !== record.beforeHash) throw new Error(`ROLLBACK_VERIFY_FAILED: ${record.targetPath}`);
          await assertParentWithinRoot(rootPath, record.targetPath);
          restored.push(record.targetPath);
        }
      } else if (item.disposition === "remove-create") {
        if (await classifyRecord(record, force) === "remove-create") {
          await assertParentWithinRoot(rootPath, record.targetPath);
          await rm4(record.targetPath, { force: true });
          if (await pathExists(record.targetPath)) throw new Error(`ROLLBACK_REMOVE_FAILED: ${record.targetPath}`);
          await assertParentWithinRoot(rootPath, record.targetPath);
          removed.push(record.targetPath);
        }
      }
      if (record.tempFile !== null) {
        await assertParentWithinRoot(rootPath, record.tempFile);
        await rm4(record.tempFile, { force: true }).catch(() => void 0);
        record.tempFile = null;
      }
    }
    for (const dir2 of [...journal.createdDirs].reverse()) {
      try {
        await rmdir(dir2);
      } catch (error) {
        if (!isErrno(error, "ENOENT") && !isErrno(error, "ENOTEMPTY") && !isErrno(error, "EEXIST")) throw error;
      }
    }
    if (journal.previousStateFile !== null) {
      if (journal.previousStateExisted) await atomicWriteFile(stateFilePath(stateDir), await readFile4(journal.previousStateFile));
      else await rm4(stateFilePath(stateDir), { force: true });
    }
    journal.state = "rolled-back";
    journal.finishedAt = now().toISOString();
    await writeJournal(stateDir, journal);
    await pruneHistory(stateDir).catch(() => void 0);
    return { ok: true, journalId: journal.journalId, restored, removed };
  } catch (error) {
    return { ok: false, journalId: journal.journalId, restored: [], removed: [], error: failureMessage(error) };
  }
}
async function rollbackJournal(stateDir, journalId, options = {}) {
  let lock;
  try {
    lock = await acquireLock(stateDir, { planId: `rollback:${journalId}` });
  } catch (error) {
    return {
      ok: false,
      journalId,
      restored: [],
      removed: [],
      error: failureMessage(error),
      errorCode: error instanceof LockError ? "LOCKED" : "LOCK_FAILED"
    };
  }
  try {
    return await rollbackJournalObject(stateDir, await readJournal(stateDir, journalId), options);
  } catch (error) {
    return { ok: false, journalId, restored: [], removed: [], error: failureMessage(error) };
  } finally {
    await lock.release().catch(() => void 0);
  }
}

// packages/core/src/verify.ts
var import_yaml = __toESM(require_dist(), 1);
import { extname as extname2 } from "node:path";
var check = (code, ok, target, message) => ({ code, ok, target, message });
function preflightPlan(plan) {
  const validation = validateSyncPlan(plan);
  if (!validation.ok) {
    const reasons2 = [`invalid-plan:${validation.errors[0] ?? "malformed"}`];
    const rawBlockers = plan?.blockers;
    if (Array.isArray(rawBlockers) && rawBlockers.length > 0) reasons2.push(`blockers:${rawBlockers.length}`);
    return { ok: false, reasons: reasons2 };
  }
  const normalized = validation.plan;
  const reasons = [];
  if (normalized.mode !== "config-only" && normalized.mode !== "config-and-plugins") reasons.push(`unsupported-mode:${normalized.mode}`);
  if (normalized.blockers.length > 0) reasons.push(`blockers:${normalized.blockers.length}`);
  if (normalized.summary.conflict > 0) reasons.push(`conflicts:${normalized.summary.conflict}`);
  if (normalized.summary.blocked > 0) reasons.push(`blocked:${normalized.summary.blocked}`);
  if (normalized.summary.delete > 0) reasons.push("deletes-disabled");
  return { ok: reasons.length === 0, reasons };
}
function safetyCode(error) {
  const message = error instanceof Error ? error.message : String(error);
  for (const code of ["ROOT_NOT_FOUND", "ROOT_NOT_A_DIRECTORY", "SYMLINK_ESCAPE", "NOT_A_DIRECTORY"]) {
    if (message.startsWith(`${code}:`)) return code;
  }
  return "PATH_ESCAPE";
}
function verifyTextSyntax(relativePath, text, target) {
  const ext = extname2(relativePath).toLowerCase();
  if (ext === ".json") {
    try {
      JSON.parse(text.replace(/^\uFEFF/, ""));
      return [check("SYNTAX_OK", true, target, "JSON parsed successfully.")];
    } catch (error) {
      return [check("SYNTAX_ERROR", false, target, `JSON parse failed: ${error instanceof Error ? error.message : String(error)}`)];
    }
  }
  if (ext !== ".yaml" && ext !== ".yml") return [];
  try {
    const document = (0, import_yaml.parseDocument)(text);
    if (document.errors.length === 0) return [check("SYNTAX_OK", true, target, "YAML parsed successfully.")];
    return [check("SYNTAX_ERROR", false, target, `YAML parse failed: ${document.errors.map((error) => error.message).join("; ")}`)];
  } catch (error) {
    return [check("SYNTAX_ERROR", false, target, `YAML parse failed: ${error instanceof Error ? error.message : String(error)}`)];
  }
}
async function verifyOne(resolver, safety, rootId, relativePath, targetPath, hash, missingCode = "MISSING_REMOTE_HASH") {
  const target = `${rootId}|${relativePath}`;
  const resolved = resolver.resolve(rootId, relativePath);
  if (!resolved.ok) return [check(resolved.code, false, target, resolved.message)];
  if (hash === void 0) {
    return [check(missingCode, false, target, missingCode === "HASH_MISMATCH" ? `Expected null, got file content.` : "Plan entry has no remote hash.")];
  }
  const root = resolver.getRoot(rootId);
  if (root === void 0) return [check("ROOT_UNMAPPED", false, target, `Root "${rootId}" is not mapped.`)];
  try {
    await safety.assertParent(root.path, targetPath ?? resolved.absolutePath);
  } catch (error) {
    return [check(safetyCode(error), false, target, error instanceof Error ? error.message : String(error))];
  }
  if (targetPath !== void 0 && targetPath !== resolved.absolutePath) {
    return [check("TARGET_PATH_CHANGED", false, target, "Journal target path no longer matches the root map.")];
  }
  try {
    const file2 = await readRegularFile(resolved.absolutePath);
    if (file2 === void 0) return [check("FILE_MISSING", false, target, "Target file does not exist.")];
    if (file2.hash !== hash) return [check("HASH_MISMATCH", false, target, `Expected ${hash}, got ${file2.hash}.`)];
    return [check("HASH_MATCH", true, target, "File hash matches the manifest."), ...verifyTextSyntax(relativePath, file2.bytes.toString("utf8"), target)];
  } catch (error) {
    if (isErrno(error, "ENOENT")) return [check("FILE_MISSING", false, target, "Target file does not exist.")];
    return [check("VERIFY_READ_FAILED", false, target, error instanceof Error ? error.message : String(error))];
  }
}
async function verifyPlanFiles(plan, roots) {
  const resolver = new RootResolver(roots);
  const safety = new PathSafety();
  const entries = plan.entries.filter((entry) => entry.action !== "blocked" && entry.action !== "conflict" && entry.action !== "delete");
  const groups = await mapLimit(entries, IO_CONCURRENCY, (entry) => verifyOne(resolver, safety, entry.rootId, entry.relativePath, void 0, entry.remoteHash));
  const checks = groups.flat();
  return { ok: checks.every((item) => item.ok), checks };
}
async function verifyJournalFiles(stateDir, journalId, roots) {
  const journal = await readJournal(stateDir, journalId);
  const resolver = new RootResolver(roots);
  const safety = new PathSafety();
  const checks = [journal.state === "committed" ? check("JOURNAL_STATE", true, journalId, "Journal is committed.") : check("JOURNAL_STATE", false, journalId, `Journal state is ${journal.state}, not committed.`)];
  const active = journal.records.filter((record) => {
    if (record.committed) return true;
    if (journal.state === "committed") {
      checks.push(check("RECORD_NOT_COMMITTED", false, `${record.rootId}|${record.relativePath}`, "Journal is committed but this record was not committed."));
    }
    return false;
  });
  const groups = await mapLimit(active, IO_CONCURRENCY, (record) => verifyOne(
    resolver,
    safety,
    record.rootId,
    record.relativePath,
    record.targetPath,
    record.afterHash ?? void 0,
    record.afterHash === null ? "HASH_MISMATCH" : "MISSING_REMOTE_HASH"
  ));
  for (const group of groups) checks.push(...group);
  return { ok: checks.every((item) => item.ok), checks };
}

// packages/core/src/apply.ts
async function ensureDirWithinRoot(rootPath, dirPath, createdDirs, safety) {
  const rootAbs = resolve5(rootPath);
  const dirAbs = resolve5(dirPath);
  if (safety.knowsDirectory(dirAbs)) return;
  if (dirAbs !== rootAbs && !isPathWithin(rootAbs, dirAbs)) throw new Error(`SYMLINK_ESCAPE: ${dirPath} resolves outside ${rootPath}`);
  const rootReal = await safety.rootReal(rootAbs);
  const missing = [];
  let cursor = dirAbs;
  for (let depth = 0; depth < 256; depth += 1) {
    if (safety.knowsDirectory(cursor)) break;
    try {
      const info = await stat4(cursor);
      if (!info.isDirectory()) throw new Error(`NOT_A_DIRECTORY: ${cursor}`);
      break;
    } catch (error) {
      if (!isErrno(error, "ENOENT")) throw error;
      missing.push(cursor);
      const parent = dirname4(cursor);
      if (parent === cursor) throw new Error(`ROOT_NOT_FOUND: ${rootAbs}`);
      cursor = parent;
    }
  }
  if (missing.length > 0) {
    const ancestorReal = await realpath2(cursor);
    if (!isPathWithin(rootReal, ancestorReal)) throw new Error(`SYMLINK_ESCAPE: ${dirPath} resolves outside ${rootAbs}`);
    missing.reverse();
    for (const dir2 of missing) {
      await mkdir3(dir2);
      createdDirs.push(dir2);
    }
  }
  const finalReal = await realpath2(dirAbs);
  if (!isPathWithin(rootReal, finalReal)) throw new Error(`SYMLINK_ESCAPE: ${dirPath} resolves outside ${rootAbs}`);
  safety.remember(dirAbs, finalReal);
}
var NOFOLLOW2 = typeof constants2.O_NOFOLLOW === "number" ? constants2.O_NOFOLLOW : 0;
async function writeTempFile(path, bytes, mode) {
  const handle = await open2(path, constants2.O_WRONLY | constants2.O_CREAT | constants2.O_EXCL | NOFOLLOW2, mode);
  try {
    await handle.writeFile(bytes);
    await handle.chmod(mode);
    await handle.sync();
    const info = await handle.stat();
    return { dev: info.dev, ino: info.ino };
  } finally {
    await handle.close();
  }
}
var failureMessage2 = (error) => error instanceof Error ? error.message : String(error);
async function assertLinkedLocalPluginsComplete(manifestFiles, manifestByTarget, blobByTarget, blobs) {
  const profilePackages = manifestFiles.filter((file2) => file2.rootId === "profileRoot" && file2.relativePath === "package.json");
  for (const profileFile of profilePackages) {
    const key = targetKey(profileFile.rootId, profileFile.relativePath);
    const bytes = blobByTarget.get(key) ?? await blobs.read(profileFile.hash);
    let parsed;
    try {
      parsed = JSON.parse(Buffer.from(bytes).toString("utf8"));
    } catch {
      continue;
    }
    const dependencies = parsed !== null && typeof parsed === "object" && !Array.isArray(parsed) ? parsed.dependencies : void 0;
    if (dependencies === null || typeof dependencies !== "object" || Array.isArray(dependencies)) continue;
    for (const [name, spec] of Object.entries(dependencies)) {
      if (typeof spec !== "string") continue;
      const match = /^link:\.\.\/\.\.\/local-plugin-sources\/(.+)$/.exec(spec.trim());
      if (match === null) continue;
      const pluginName = match[1];
      const packageRelative = `local-plugin-sources/${pluginName}/package.json`;
      const packageKey = targetKey("dshHome", packageRelative);
      const packageEntry = manifestByTarget.get(packageKey);
      if (packageEntry === void 0) {
        throw new Error(`LINKED_PLUGIN_INCOMPLETE: profile dependency "${name}" links to local-plugin-sources/${pluginName}, but ${packageRelative} is not included in this apply selection`);
      }
      const packageBytes = blobByTarget.get(packageKey) ?? await blobs.read(packageEntry.hash);
      let pluginPackage;
      try {
        pluginPackage = JSON.parse(Buffer.from(packageBytes).toString("utf8"));
      } catch {
        continue;
      }
      const exportsField = pluginPackage.exports;
      if (exportsField === null || typeof exportsField !== "object" || Array.isArray(exportsField)) continue;
      if (!Object.prototype.hasOwnProperty.call(exportsField, "./locale/*.json")) continue;
      const englishRelative = `local-plugin-sources/${pluginName}/locale/en.json`;
      if (!manifestByTarget.has(targetKey("dshHome", englishRelative))) {
        throw new Error(`LINKED_PLUGIN_INCOMPLETE: profile dependency "${name}" links to local-plugin-sources/${pluginName}, but ${englishRelative} is not included in this apply selection; include the complete local plugin source`);
      }
    }
  }
}
async function applyPlan(options) {
  const now = options.now ?? (() => /* @__PURE__ */ new Date());
  let lock;
  try {
    lock = await acquireLock(options.stateDir, {
      planId: options.plan.planId,
      ...options.lockStaleAfterMs === void 0 ? {} : { staleAfterMs: options.lockStaleAfterMs },
      now: () => now().getTime()
    });
  } catch (error) {
    return {
      ok: false,
      journalId: "",
      applied: [],
      rolledBack: false,
      error: failureMessage2(error),
      errorCode: error instanceof LockError ? "LOCKED" : "LOCK_FAILED"
    };
  }
  let journal;
  let journalWritten = false;
  let backupDir = "";
  try {
    const manifestValidation = validateManifest(options.manifest);
    if (!manifestValidation.ok) throw new Error(`MANIFEST_INVALID: ${manifestValidation.errors.join("; ")}`);
    const planValidation = validateSyncPlan(options.plan);
    if (!planValidation.ok) throw new Error(`PLAN_INVALID: ${planValidation.errors.join("; ")}`);
    const plan = planValidation.plan;
    if (plan.manifestSnapshotId !== options.manifest.snapshotId) throw new Error("STALE_PLAN: plan snapshot does not match manifest");
    if (plan.mode !== options.manifest.mode) throw new Error("STALE_PLAN: plan mode does not match manifest");
    const preflight = preflightPlan(plan);
    if (!preflight.ok) throw new Error(`PLAN_BLOCKED: ${preflight.reasons.join(", ")}`);
    const resolver = new RootResolver(options.roots);
    const safety = new PathSafety();
    const baselineState = await readLocalState(options.stateDir);
    const previousStateExisted = await pathExists(stateFilePath(options.stateDir));
    const manifestFiles = collectManifestFiles(options.manifest);
    const manifestByTarget = new Map(manifestFiles.map((file2) => [targetKey(file2.rootId, file2.relativePath), file2]));
    const planByTarget = new Map(plan.entries.map((entry) => [targetKey(entry.rootId, entry.relativePath), entry]));
    if (planByTarget.size !== manifestFiles.length || manifestByTarget.size !== manifestFiles.length) {
      throw new Error("STALE_PLAN: plan entries do not match manifest files");
    }
    for (const [key, file2] of manifestByTarget) {
      const entry = planByTarget.get(key);
      if (entry === void 0 || entry.remoteHash !== file2.hash || entry.group !== file2.group || entry.id !== file2.id || entry.size !== void 0 && entry.size !== file2.size) {
        throw new Error(`STALE_PLAN: plan entry mismatch for ${key}`);
      }
    }
    const rootsToCheck = new Set(plan.entries.filter((entry) => entry.action !== "blocked").map((entry) => entry.rootId));
    await Promise.all([...rootsToCheck].map(async (rootId) => {
      const root = resolver.getRoot(rootId);
      if (root === void 0) throw new Error(`ROOT_UNMAPPED: ${rootId}`);
      await safety.rootReal(root.path);
    }));
    const targetEntries = plan.entries.filter((entry) => entry.action === "create" || entry.action === "update" || entry.action === "unchanged");
    const blobByTarget = /* @__PURE__ */ new Map();
    const prechecked = await mapLimit(targetEntries, IO_CONCURRENCY, async (entry) => {
      const key = targetKey(entry.rootId, entry.relativePath);
      const resolved = resolver.resolve(entry.rootId, entry.relativePath);
      if (!resolved.ok) throw new Error(`${resolved.code}: ${resolved.message}`);
      if (entry.remoteHash === void 0) throw new Error(`MISSING_REMOTE_HASH: ${key}`);
      const root = resolver.getRoot(entry.rootId);
      if (root === void 0) throw new Error(`ROOT_UNMAPPED: ${entry.rootId}`);
      if (entry.targetPath !== void 0 && entry.targetPath !== resolved.absolutePath) throw new Error(`STALE_PLAN_TARGET: ${key}`);
      await safety.assertParent(root.path, resolved.absolutePath);
      const current = await hashRegularFile(resolved.absolutePath);
      if (entry.action === "create") {
        if (current !== void 0) throw new Error(`STALE_PLAN_TARGET: ${key} appeared after planning`);
      } else if (entry.action === "update") {
        const overwriteEntry = entry.reason === "OVERWRITE_UNMANAGED" || entry.reason === "OVERWRITE_MODIFIED";
        if (current === void 0 || entry.localHash === void 0 || current !== entry.localHash || !overwriteEntry && baselineState.files[key]?.hash !== entry.localHash) {
          throw new Error(`STALE_PLAN_TARGET: ${key} changed after planning`);
        }
      } else if (current !== entry.remoteHash) throw new Error(`STALE_PLAN_TARGET: ${key} changed after planning`);
      if (entry.action === "unchanged") return { key, bytes: void 0 };
      const bytes = await options.blobs.read(entry.remoteHash);
      const manifestFile = manifestByTarget.get(key);
      if (manifestFile === void 0) throw new Error(`STALE_PLAN: missing manifest file for ${key}`);
      if (bytes.byteLength !== manifestFile.size) throw new Error(`BLOB_SIZE_MISMATCH: ${entry.remoteHash}`);
      if (sha256(bytes) !== entry.remoteHash) throw new Error(`BLOB_HASH_MISMATCH: ${entry.remoteHash}`);
      return { key, bytes };
    });
    for (const item of prechecked) if (item.bytes !== void 0) blobByTarget.set(item.key, item.bytes);
    await assertLinkedLocalPluginsComplete(manifestFiles, manifestByTarget, blobByTarget, options.blobs);
    const startedAt = now().toISOString();
    const journalId = `txn-${now().getTime()}-${randomUUID4().slice(0, 8)}`;
    backupDir = join6(options.stateDir, "backups", journalId);
    await mkdir3(backupDir, { recursive: true });
    const previousStateFile = join6(backupDir, "state.before.json");
    await atomicWriteFile(previousStateFile, `${JSON.stringify(baselineState, null, 2)}
`);
    const records = [];
    let index = 0;
    for (const entry of plan.entries) {
      if (entry.action !== "create" && entry.action !== "update") continue;
      const resolved = resolver.resolve(entry.rootId, entry.relativePath);
      if (!resolved.ok) throw new Error(`${resolved.code}: ${resolved.message}`);
      const root = resolver.getRoot(entry.rootId);
      if (root === void 0) throw new Error(`ROOT_UNMAPPED: ${entry.rootId}`);
      const targetPath = entry.targetPath ?? resolved.absolutePath;
      records.push({
        targetPath,
        rootPath: resolve5(root.path),
        rootId: entry.rootId,
        relativePath: entry.relativePath,
        group: entry.group,
        action: entry.action,
        beforeHash: entry.action === "update" ? entry.localHash ?? null : null,
        afterHash: entry.remoteHash ?? null,
        backupFile: entry.action === "update" ? join6(backupDir, `${index}-${basename2(targetPath)}.bak`) : null,
        tempFile: join6(dirname4(targetPath), `.dsh-config-sync-${journalId}-${index}.tmp`),
        committed: false
      });
      index += 1;
    }
    journal = {
      schemaVersion: 1,
      journalId,
      planId: plan.planId,
      snapshotId: options.manifest.snapshotId,
      startedAt,
      finishedAt: null,
      state: "committing",
      records,
      createdDirs: [],
      previousStateFile,
      previousStateExisted
    };
    for (const record of records) {
      const root = resolver.getRoot(record.rootId);
      if (root === void 0) throw new Error(`ROOT_UNMAPPED: ${record.rootId}`);
      await ensureDirWithinRoot(root.path, dirname4(record.targetPath), journal.createdDirs, safety);
    }
    const tempIdentity = /* @__PURE__ */ new Map();
    await mapLimit(records, IO_CONCURRENCY, async (record) => {
      const key = targetKey(record.rootId, record.relativePath);
      const bytes = blobByTarget.get(key);
      if (bytes === void 0) throw new Error(`INTERNAL: missing blob for ${key}`);
      await assertParentWithinRoot(record.rootPath, record.targetPath);
      const current = await hashRegularFile(record.targetPath);
      if (record.action === "create") {
        if (current !== void 0) throw new Error(`STALE_PLAN_TARGET: ${key} appeared after planning`);
        await assertParentWithinRoot(record.rootPath, record.targetPath);
        tempIdentity.set(key, await writeTempFile(record.tempFile, bytes, 438));
        return;
      }
      if (current === void 0 || record.beforeHash === null || current !== record.beforeHash) {
        throw new Error(`STALE_PLAN_TARGET: ${key} changed after planning`);
      }
      const backupFile = record.backupFile;
      await copyFile(record.targetPath, backupFile);
      if (await hashRegularFile(backupFile) !== record.beforeHash) throw new Error(`BACKUP_VERIFY_FAILED: ${key}`);
      const mode = (await stat4(record.targetPath)).mode & 511;
      await assertParentWithinRoot(record.rootPath, record.targetPath);
      tempIdentity.set(key, await writeTempFile(record.tempFile, bytes, mode));
    });
    await writeJournal(options.stateDir, journal);
    journalWritten = true;
    for (const record of records) {
      const key = targetKey(record.rootId, record.relativePath);
      await assertParentWithinRoot(record.rootPath, record.targetPath);
      const current = await hashRegularFile(record.targetPath);
      if (record.action === "create") {
        if (current !== void 0) throw new Error(`STALE_PLAN_TARGET: ${key} appeared before rename`);
      } else if (current !== record.beforeHash) throw new Error(`STALE_PLAN_TARGET: ${key} changed before rename`);
      await rename3(record.tempFile, record.targetPath);
      const placed = await lstat3(record.targetPath);
      const expected = tempIdentity.get(key);
      if (!placed.isFile() || expected === void 0 || placed.dev !== expected.dev || placed.ino !== expected.ino) {
        throw new Error(`RENAME_PLACEMENT_MISMATCH: ${key}`);
      }
      await assertParentWithinRoot(record.rootPath, record.targetPath);
      record.tempFile = null;
      record.committed = true;
    }
    const verify = await verifyPlanFiles(plan, options.roots);
    if (!verify.ok) {
      const failed = verify.checks.filter((item) => !item.ok).map((item) => `${item.code}:${item.target ?? ""}`);
      throw new Error(`VERIFY_FAILED: ${failed.join(", ")}`);
    }
    const appliedAt = now().toISOString();
    const nextFiles = { ...baselineState.files };
    for (const file2 of manifestFiles) {
      nextFiles[targetKey(file2.rootId, file2.relativePath)] = {
        group: file2.group,
        rootId: file2.rootId,
        relativePath: file2.relativePath,
        hash: file2.hash,
        appliedAt
      };
    }
    await writeLocalState(options.stateDir, { schemaVersion: 1, appliedSnapshotId: options.manifest.snapshotId, files: nextFiles });
    journal.state = "committed";
    journal.finishedAt = now().toISOString();
    await writeJournal(options.stateDir, journal);
    await pruneHistory(options.stateDir).catch(() => void 0);
    return { ok: true, journalId, applied: journal.records.map((record) => record.targetPath), rolledBack: false, verify };
  } catch (error) {
    let rolledBack = false;
    let rollbackError = "";
    if (journalWritten && journal !== void 0) {
      try {
        const result = await rollbackJournalObject(options.stateDir, journal, { now });
        rolledBack = result.ok;
        if (!result.ok) rollbackError = result.error ?? "rollback failed";
      } catch (rollbackFailure) {
        rollbackError = failureMessage2(rollbackFailure);
      }
    } else if (journal !== void 0) {
      await Promise.all(journal.records.map((record) => record.tempFile === null ? Promise.resolve() : rm5(record.tempFile, { force: true }).catch(() => void 0)));
      for (const dir2 of [...journal.createdDirs].reverse()) await rmdir2(dir2).catch(() => void 0);
      if (backupDir !== "") await rm5(backupDir, { recursive: true, force: true }).catch(() => void 0);
    }
    const message = failureMessage2(error);
    return {
      ok: false,
      journalId: journal?.journalId ?? "",
      applied: [],
      rolledBack,
      error: rollbackError.length > 0 ? `${message}; rollback: ${rollbackError}` : message,
      ...rollbackError.length > 0 ? { errorCode: "ROLLBACK_FAILED" } : {}
    };
  } finally {
    if (lock !== void 0) await lock.release().catch(() => void 0);
  }
}

// packages/core/src/repo.ts
import { randomUUID as randomUUID5 } from "node:crypto";
import { mkdir as mkdir4, open as open3, readdir as readdir3, readFile as readFile5, rm as rm6 } from "node:fs/promises";
import { dirname as dirname5, join as join7 } from "node:path";
var GENERATION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
var HASH_PATTERN = /^[0-9a-f]{64}$/;
var repoManifestPath = (repoDir) => join7(repoDir, "manifest.json");
var generationRoot = (repoDir, generation) => join7(repoDir, "generations", generation);
function repoFilePath(repoDir, generation, rootId, relativePath) {
  return join7(generationRoot(repoDir, generation), encodeURIComponent(rootId), ...relativePath.split("/"));
}
function assertHash(hash) {
  if (!HASH_PATTERN.test(hash)) throw new Error(`Invalid blob hash: ${hash}`);
}
async function writeDurableFile(filePath, bytes) {
  const handle = await open3(filePath, "wx", 384);
  try {
    await handle.writeFile(bytes);
    await handle.sync();
  } finally {
    await handle.close();
  }
}
async function syncDirectory(path) {
  let handle;
  try {
    handle = await open3(path, "r");
    await handle.sync();
  } catch {
  } finally {
    await handle?.close().catch(() => void 0);
  }
}
function readBlobSource(repoDir, manifest, generation) {
  const candidates = /* @__PURE__ */ new Map();
  for (const file2 of collectManifestFiles(manifest)) {
    const label = `${file2.rootId}/${file2.relativePath}`;
    const entry = { path: repoFilePath(repoDir, generation, file2.rootId, file2.relativePath), label };
    const list = candidates.get(file2.hash);
    if (list === void 0) candidates.set(file2.hash, [entry]);
    else list.push(entry);
  }
  const cache = /* @__PURE__ */ new Map();
  return {
    async read(hash) {
      assertHash(hash);
      const cached = cache.get(hash);
      if (cached !== void 0) return cached;
      const list = candidates.get(hash);
      if (list === void 0) throw new Error(`Blob is not referenced by the manifest: ${hash}`);
      let mismatch;
      for (const candidate of list) {
        try {
          const bytes = await readFile5(candidate.path);
          if (sha256(bytes) === hash) {
            cache.set(hash, bytes);
            return bytes;
          }
          mismatch = candidate.label;
        } catch (error) {
          if (!isErrno(error, "ENOENT")) throw error;
        }
      }
      throw new Error(`\u5FEB\u7167\u6587\u4EF6\u6821\u9A8C\u5931\u8D25\uFF1A${mismatch ?? list[0].label}\uFF08\u53EF\u80FD\u88AB\u4FEE\u6539\u6216\u6362\u884C\u8F6C\u6362\uFF09`);
    }
  };
}
async function readRepoManifest(repoDir) {
  const parsed = parseManifest(await readFile5(repoManifestPath(repoDir), "utf8"));
  if (!parsed.ok) throw new Error(`Invalid manifest: ${parsed.errors.join("; ")}`);
  return parsed.manifest;
}
async function readSnapshot(repoDir) {
  const manifest = await readRepoManifest(repoDir);
  if (manifest.generation === void 0 || !GENERATION_PATTERN.test(manifest.generation)) {
    throw new Error("Snapshot repository layout is outdated; recapture the configuration to publish a versioned generation");
  }
  return { manifest, blobs: readBlobSource(repoDir, manifest, manifest.generation) };
}
async function writeSnapshot(repoDir, manifest, blobs) {
  const validation = validateManifest(manifest);
  if (!validation.ok) throw new Error(`Invalid manifest: ${validation.errors.join("; ")}`);
  let previous;
  try {
    previous = await readRepoManifest(repoDir);
  } catch (error) {
    if (!isErrno(error, "ENOENT")) throw error;
  }
  const files = collectManifestFiles(manifest);
  const verified = /* @__PURE__ */ new Set();
  for (const file2 of files) {
    const bytes = blobs.get(file2.hash);
    if (bytes === void 0) throw new Error(`Missing content for ${file2.rootId}|${file2.relativePath}`);
    assertHash(file2.hash);
    if (verified.has(file2.hash)) {
      if (bytes.byteLength !== file2.size) throw new Error(`Content does not match manifest: ${file2.rootId}|${file2.relativePath}`);
      continue;
    }
    if (sha256(bytes) !== file2.hash || bytes.byteLength !== file2.size) {
      throw new Error(`Content does not match manifest: ${file2.rootId}|${file2.relativePath}`);
    }
    verified.add(file2.hash);
  }
  const generation = `gen-${Date.now()}-${randomUUID5().slice(0, 12)}`;
  const published = { ...manifest, generation };
  const publishedValidation = validateManifest(published);
  if (!publishedValidation.ok) throw new Error(`Invalid generated manifest: ${publishedValidation.errors.join("; ")}`);
  const root = generationRoot(repoDir, generation);
  const dirs = [.../* @__PURE__ */ new Set([root, ...files.map((file2) => dirname5(repoFilePath(repoDir, generation, file2.rootId, file2.relativePath)))])];
  await mapLimit(dirs, IO_CONCURRENCY, (dir2) => mkdir4(dir2, { recursive: true }));
  await mapLimit(files, IO_CONCURRENCY, (file2) => writeDurableFile(
    repoFilePath(repoDir, generation, file2.rootId, file2.relativePath),
    blobs.get(file2.hash)
  ));
  for (const dir2 of [...dirs, join7(repoDir, "generations")].sort((a, b) => b.length - a.length)) {
    await syncDirectory(dir2);
  }
  await atomicWriteFile(repoManifestPath(repoDir), serializeManifest(published));
  await syncDirectory(repoDir);
  const obsoleteRoots = previous === void 0 ? [] : [...new Set(previous.rootsUsed)];
  if (previous !== void 0 && previous.generation === void 0) {
    await mapLimit(obsoleteRoots, IO_CONCURRENCY, (rootId) => rm6(join7(repoDir, encodeURIComponent(rootId)), { recursive: true, force: true }));
  }
  await Promise.all([
    rm6(join7(repoDir, "snapshots"), { recursive: true, force: true }).catch(() => void 0),
    rm6(join7(repoDir, "blobs"), { recursive: true, force: true }).catch(() => void 0)
  ]);
  const generationsDir = join7(repoDir, "generations");
  const entries = await readdir3(generationsDir, { withFileTypes: true }).catch(() => []);
  const keep = /* @__PURE__ */ new Set([generation, ...previous?.generation === void 0 ? [] : [previous.generation]]);
  await mapLimit(entries.filter((entry) => entry.isDirectory() && !keep.has(entry.name)), IO_CONCURRENCY, (entry) => rm6(join7(generationsDir, entry.name), { recursive: true, force: true }).catch(() => void 0));
}

// packages/core/src/git-sync.ts
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir as mkdir5, readFile as readFile6, realpath as realpath3, stat as stat5, writeFile as writeFile2 } from "node:fs/promises";
import { dirname as dirname6, join as join8, resolve as resolve6 } from "node:path";
import { promisify } from "node:util";
var execFileAsync = promisify(execFile);
var GIT_TIMEOUT_MS = 15 * 6e4;
var INVISIBLE_PATH_CHARS = /[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;
var GitConflictError = class extends Error {
  constructor(message = "remote contains commits not present locally") {
    super(message);
    this.name = "GitConflictError";
  }
};
var GitPullBlockedError = class extends Error {
  relation;
  localCommit;
  remoteCommit;
  localOnly;
  remoteOnly;
  constructor(relation, localCommit, remoteCommit, localOnly, remoteOnly) {
    super(`Pull cannot fast-forward: local and remote snapshot histories are ${relation}`);
    this.name = "GitPullBlockedError";
    this.relation = relation;
    this.localCommit = localCommit;
    this.remoteCommit = remoteCommit;
    this.localOnly = localOnly;
    this.remoteOnly = remoteOnly;
  }
};
function validateGitBranch(branch) {
  const segments = branch.split("/");
  if (branch.length === 0 || !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(branch) || branch.includes("..") || branch.includes("//") || branch.endsWith("/") || segments.some((s) => s.length === 0 || s.startsWith(".") || s.endsWith(".lock") || s.endsWith("."))) throw new Error(`Invalid branch name: ${branch}`);
  return branch;
}
function sanitizeSshKeyPath(input) {
  let value = input.replace(INVISIBLE_PATH_CHARS, "").trim();
  if (value.startsWith('"') && value.endsWith('"') || value.startsWith("'") && value.endsWith("'")) {
    value = value.slice(1, -1).trim();
  }
  return value.replace(INVISIBLE_PATH_CHARS, "");
}
function normalizeGitRemoteUrl(input) {
  const value = input.trim();
  const invalid2 = "Git remote must be owner/repo, https://, ssh://, file:// or git@host:path";
  if (value.length === 0) throw new Error("GitHub repository URL is required");
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value)) return `https://github.com/${value}.git`;
  if (/^https:\/\//i.test(value)) {
    let parsed;
    try {
      parsed = new URL(value);
    } catch {
      throw new Error(invalid2);
    }
    if (parsed.username.length > 0 || parsed.password.length > 0) throw new Error("Git remote URL must not contain embedded credentials");
    return value;
  }
  if (/^(ssh:\/\/|file:\/\/|git@[^:\s]+:)\S+$/i.test(value)) return value;
  throw new Error(invalid2);
}
async function isDirectory(path) {
  try {
    return (await stat5(path)).isDirectory();
  } catch {
    return false;
  }
}
async function isFile(path) {
  try {
    return (await stat5(path)).isFile();
  } catch {
    return false;
  }
}
async function samePath(a, b) {
  const normalize = async (path) => {
    const real = await realpath3(path).catch(() => resolve6(path));
    return process.platform === "win32" ? real.toLowerCase() : real;
  };
  return await normalize(a) === await normalize(b);
}
var shellQuote = (value) => `'${value.replace(/'/g, "'\\''")}'`;
function gitEnv(sshKeyPath) {
  const env = { ...process.env };
  for (const key2 of Object.keys(env)) if (key2.startsWith("GIT_")) delete env[key2];
  env.GIT_TERMINAL_PROMPT = "0";
  let sshCommand = "ssh";
  if (process.platform === "win32" && existsSync("C:/Windows/System32/OpenSSH/ssh.exe")) sshCommand = "C:/Windows/System32/OpenSSH/ssh.exe";
  const key = sanitizeSshKeyPath(sshKeyPath ?? "");
  if (key.length > 0) {
    if (/[\u0000-\u001f]/.test(key)) throw new Error("SSH key path contains unsupported characters");
    sshCommand += ` -i ${shellQuote(resolve6(key).replace(/\\/g, "/"))} -o IdentitiesOnly=yes`;
  }
  env.GIT_SSH_COMMAND = sshCommand;
  return env;
}
async function runGit(repoPath, args, sshKeyPath) {
  try {
    const result = await execFileAsync("git", ["-C", repoPath, "-c", "core.autocrlf=false", "-c", "core.safecrlf=false", ...args], {
      timeout: GIT_TIMEOUT_MS,
      windowsHide: true,
      maxBuffer: 8 * 1024 * 1024,
      env: gitEnv(sshKeyPath)
    });
    return { exitCode: 0, stdout: String(result.stdout ?? ""), stderr: String(result.stderr ?? "") };
  } catch (error) {
    const failure = error;
    return {
      exitCode: typeof failure.code === "number" ? failure.code : 1,
      stdout: String(failure.stdout ?? ""),
      stderr: failure.killed ? `Git command timed out after ${GIT_TIMEOUT_MS} ms` : String(failure.stderr ?? failure.message ?? error)
    };
  }
}
function gitFailure(action, result) {
  const detail = `${result.stderr}
${result.stdout}`.trim().split(/\r?\n/).slice(-8).join("\n");
  return new Error(`${action} failed${result.exitCode ? ` (exit ${result.exitCode})` : ""}${detail ? `: ${detail}` : ""}`);
}
async function checkedGit(repoPath, args, action, sshKeyPath) {
  const result = await runGit(repoPath, args, sshKeyPath);
  if (result.exitCode !== 0) throw gitFailure(action, result);
  return `${result.stdout}${result.stderr}`.trim();
}
async function isTopLevelRepository(repoPath) {
  const top = await runGit(repoPath, ["rev-parse", "--show-toplevel"]);
  return top.exitCode === 0 && top.stdout.trim().length > 0 && await samePath(top.stdout.trim(), repoPath);
}
async function ensureRepository(config) {
  if (config.repoPath.trim().length === 0) throw new Error("repoPath is not configured");
  const remoteUrl = normalizeGitRemoteUrl(config.remoteUrl);
  const branch = validateGitBranch(config.branch?.trim() || "main");
  const sshKeyPath = sanitizeSshKeyPath(config.sshKeyPath ?? "");
  if (sshKeyPath.length > 0 && !await isFile(resolve6(sshKeyPath))) throw new Error(`SSH key file not found: ${sshKeyPath}`);
  const repoPath = resolve6(config.repoPath);
  if (!await isDirectory(repoPath)) await mkdir5(repoPath, { recursive: true });
  const top = await runGit(repoPath, ["rev-parse", "--show-toplevel"]);
  if (top.exitCode === 0 && top.stdout.trim().length > 0) {
    if (!await samePath(top.stdout.trim(), repoPath)) throw new Error("repoPath is inside another Git repository; choose an independent directory");
  } else await checkedGit(repoPath, ["init"], "git init");
  const head = await runGit(repoPath, ["rev-parse", "--verify", "HEAD"]);
  if (head.exitCode !== 0) await checkedGit(repoPath, ["symbolic-ref", "HEAD", `refs/heads/${branch}`], "set branch");
  else {
    const current = (await runGit(repoPath, ["rev-parse", "--abbrev-ref", "HEAD"])).stdout.trim();
    if (current !== branch) throw new Error(`Current branch is "${current}", but configured branch is "${branch}"`);
  }
  const origin = await runGit(repoPath, ["remote", "get-url", "origin"]);
  if (origin.exitCode === 0) {
    if (origin.stdout.trim() !== remoteUrl) await checkedGit(repoPath, ["remote", "set-url", "origin", remoteUrl], "git remote set-url");
  } else await checkedGit(repoPath, ["remote", "add", "origin", remoteUrl], "git remote add");
  return { repoPath, remoteUrl, branch, envKey: sshKeyPath };
}
async function hasLocalCommit(repoPath, envKey) {
  return (await runGit(repoPath, ["rev-parse", "--verify", "HEAD"], envKey)).exitCode === 0;
}
async function inspectGitHistory(repoPath, remoteRef, envKey) {
  const local = await runGit(repoPath, ["rev-parse", "--verify", "HEAD"], envKey);
  const remote = await runGit(repoPath, ["rev-parse", "--verify", remoteRef], envKey);
  const localCommit = local.stdout.trim();
  const remoteCommit = remote.stdout.trim();
  if (local.exitCode !== 0 || remote.exitCode !== 0 || localCommit.length === 0 || remoteCommit.length === 0) {
    return { relation: "unavailable", localOnly: 0, remoteOnly: 0 };
  }
  const counts = await runGit(repoPath, ["rev-list", "--left-right", "--count", `HEAD...${remoteRef}`], envKey);
  const match = /^(\d+)\s+(\d+)$/.exec(counts.stdout.trim());
  if (counts.exitCode !== 0 || match === null) return { relation: "unavailable", localCommit, remoteCommit, localOnly: 0, remoteOnly: 0 };
  const localOnly = Number(match[1]);
  const remoteOnly = Number(match[2]);
  let relation;
  if (localOnly === 0 && remoteOnly === 0) relation = "up-to-date";
  else if (remoteOnly === 0) relation = "ahead";
  else if (localOnly === 0) relation = "behind";
  else {
    const base = await runGit(repoPath, ["merge-base", "HEAD", remoteRef], envKey);
    relation = base.exitCode === 0 && base.stdout.trim().length > 0 ? "diverged" : base.exitCode === 1 ? "unrelated" : "unavailable";
  }
  return { relation, localCommit, remoteCommit, localOnly, remoteOnly };
}
async function getGitSyncStatus(config) {
  const repoPath = config.repoPath.trim();
  const branch = validateGitBranch(config.branch?.trim() || "main");
  const empty = {
    ok: true,
    repoPath,
    hasGit: false,
    remoteUrl: config.remoteUrl.trim(),
    branch,
    currentBranch: null,
    dirty: false,
    ahead: 0,
    behind: 0,
    lastCommit: null,
    relation: "unavailable"
  };
  if (repoPath.length === 0) return empty;
  const absolute = resolve6(repoPath);
  if (!await isDirectory(absolute) || !await isTopLevelRepository(absolute)) return empty;
  const [origin, status, last] = await Promise.all([
    runGit(absolute, ["remote", "get-url", "origin"]),
    runGit(absolute, ["status", "--porcelain=v2", "--branch"]),
    runGit(absolute, ["log", "-1", "--format=%h %s"])
  ]);
  let currentBranch = null;
  let dirty = false;
  let ahead = 0;
  let behind = 0;
  for (const line of status.stdout.split(/\r?\n/)) {
    if (line.length === 0) continue;
    if (line.startsWith("# branch.head ")) {
      const value = line.slice("# branch.head ".length).trim();
      currentBranch = value === "(detached)" ? null : value;
    } else if (line.startsWith("# branch.ab ")) {
      const match = /\+(\d+)\s+-(\d+)/.exec(line);
      if (match !== null) {
        ahead = Number(match[1]);
        behind = Number(match[2]);
      }
    } else if (!line.startsWith("# ")) dirty = true;
  }
  const history = await inspectGitHistory(absolute, `refs/remotes/origin/${branch}`, "");
  if (history.relation !== "unavailable") {
    ahead = history.localOnly;
    behind = history.remoteOnly;
  }
  return {
    ok: true,
    repoPath,
    hasGit: true,
    remoteUrl: origin.exitCode === 0 ? origin.stdout.trim() : config.remoteUrl.trim(),
    branch,
    currentBranch,
    dirty,
    ahead,
    behind,
    lastCommit: last.stdout.trim() || null,
    relation: history.relation
  };
}
async function appendByteExactRule(filePath) {
  let current;
  try {
    current = await readFile6(filePath, "utf8");
  } catch {
    current = void 0;
  }
  if (current !== void 0 && /(^|\n)\s*\*\s+-text\s*(\n|$)/.test(current)) return;
  await mkdir5(dirname6(filePath), { recursive: true });
  await writeFile2(filePath, current === void 0 ? "* -text\n" : `${current.replace(/\s*$/, "")}
* -text
`, "utf8");
}
async function ensureByteExactAttributes(repoPath, envKey) {
  await appendByteExactRule(join8(repoPath, ".gitattributes"));
  const info = await runGit(repoPath, ["rev-parse", "--git-path", "info/attributes"], envKey);
  if (info.exitCode === 0 && info.stdout.trim().length > 0) await appendByteExactRule(resolve6(repoPath, info.stdout.trim()));
}
async function commitLocalSnapshot(repoPath, envKey) {
  await ensureByteExactAttributes(repoPath, envKey);
  await checkedGit(repoPath, ["add", "-A"], "git add", envKey);
  const snapshotPaths = ["manifest.json", ".gitattributes"];
  if (existsSync(join8(repoPath, "generations"))) snapshotPaths.push("generations");
  await checkedGit(repoPath, ["add", "-A", "-f", "--", ...snapshotPaths], "git add snapshot files", envKey);
  await checkedGit(repoPath, ["add", "--renormalize", "-u"], "git add --renormalize", envKey);
  if ((await runGit(repoPath, ["diff", "--cached", "--quiet"], envKey)).exitCode === 0) return false;
  await checkedGit(repoPath, [
    "-c",
    "user.name=dsh-config-sync",
    "-c",
    "user.email=dsh-config-sync@localhost",
    "commit",
    "-m",
    `Update config snapshot ${(/* @__PURE__ */ new Date()).toISOString()}`
  ], "git commit", envKey);
  return true;
}
function isPushRejected(result) {
  return /(non-fast-forward|fetch first|\[rejected\]|Updates were rejected|stale info)/i.test(`${result.stdout}
${result.stderr}`);
}
async function pushBranch(repoPath, branch, envKey, force) {
  const result = await runGit(repoPath, ["push", ...force ? ["--force"] : [], "-u", "origin", branch], envKey);
  if (result.exitCode !== 0) throw isPushRejected(result) ? new GitConflictError() : gitFailure("git push", result);
  return `${result.stdout}${result.stderr}`.trim();
}
async function prepareCommit(config) {
  const repo = await ensureRepository(config);
  return { repo, changed: await commitLocalSnapshot(repo.repoPath, repo.envKey) };
}
async function fetchAndMerge(repo, commitChanged) {
  const { repoPath, branch, envKey, remoteUrl } = repo;
  let changed = commitChanged;
  const fetched = await runGit(repoPath, ["fetch", "origin", branch], envKey);
  if (fetched.exitCode !== 0 && !/couldn't find remote ref|unknown revision/i.test(`${fetched.stdout}
${fetched.stderr}`)) {
    throw gitFailure("git fetch", fetched);
  }
  const remoteRef = `refs/remotes/origin/${branch}`;
  let mergeOutput = "";
  if (fetched.exitCode === 0 && (await runGit(repoPath, ["rev-parse", "--verify", remoteRef], envKey)).exitCode === 0) {
    const remoteOnly = await runGit(repoPath, ["rev-list", "--count", `HEAD..${remoteRef}`], envKey);
    if (remoteOnly.exitCode === 0 && Number.parseInt(remoteOnly.stdout.trim(), 10) > 0) {
      mergeOutput = await checkedGit(repoPath, [
        "-c",
        "user.name=dsh-config-sync",
        "-c",
        "user.email=dsh-config-sync@localhost",
        "merge",
        "-s",
        "ours",
        "--allow-unrelated-histories",
        "--no-edit",
        "-m",
        "Merge remote snapshot history into local snapshot",
        remoteRef
      ], "git merge", envKey);
      changed = true;
    }
  }
  return { ok: true, action: "pull-push", remoteUrl, branch, changed, output: mergeOutput.trim() };
}
async function pushSnapshotToGit(config) {
  const { repo, changed } = await prepareCommit(config);
  const output = await pushBranch(repo.repoPath, repo.branch, repo.envKey, false);
  return { ok: true, action: "push", remoteUrl: repo.remoteUrl, branch: repo.branch, changed, output };
}
async function preparePullThenPushSnapshot(config) {
  const { repo, changed } = await prepareCommit(config);
  return fetchAndMerge(repo, changed);
}
async function pullThenPushSnapshot(config) {
  const { repo, changed } = await prepareCommit(config);
  const prepared = await fetchAndMerge(repo, changed);
  const output = await pushBranch(repo.repoPath, repo.branch, repo.envKey, false);
  return { ...prepared, changed: prepared.changed || changed, output: `${prepared.output}
${output}`.trim() };
}
async function forcePushSnapshot(config) {
  const { repo, changed } = await prepareCommit(config);
  const output = await pushBranch(repo.repoPath, repo.branch, repo.envKey, true);
  return { ok: true, action: "force-push", remoteUrl: repo.remoteUrl, branch: repo.branch, changed, output };
}
async function ensureCleanForPull(repo) {
  const status = await runGit(repo.repoPath, ["status", "--porcelain"], repo.envKey);
  if (status.exitCode === 0 && status.stdout.trim().length > 0) {
    throw new Error("Local snapshot repository has uncommitted changes; push or clean it before pulling");
  }
}
async function fetchRemoteSnapshot(repo) {
  const fetchOutput = await checkedGit(repo.repoPath, ["fetch", "origin", repo.branch], "git fetch", repo.envKey);
  const remoteRef = `refs/remotes/origin/${repo.branch}`;
  if ((await runGit(repo.repoPath, ["rev-parse", "--verify", remoteRef], repo.envKey)).exitCode !== 0) {
    throw new Error(`Remote branch does not exist: ${repo.branch}`);
  }
  return { remoteRef, fetchOutput };
}
async function pullSnapshotFromGit(config) {
  const repo = await ensureRepository(config);
  await ensureCleanForPull(repo);
  const { remoteRef, fetchOutput } = await fetchRemoteSnapshot(repo);
  let mergeOutput;
  if (await hasLocalCommit(repo.repoPath, repo.envKey)) {
    const history = await inspectGitHistory(repo.repoPath, remoteRef, repo.envKey);
    if ((history.relation === "diverged" || history.relation === "unrelated") && history.localCommit !== void 0 && history.remoteCommit !== void 0) {
      throw new GitPullBlockedError(history.relation, history.localCommit, history.remoteCommit, history.localOnly, history.remoteOnly);
    }
    mergeOutput = await checkedGit(repo.repoPath, ["merge", "--ff-only", remoteRef], "git merge --ff-only", repo.envKey);
  } else {
    mergeOutput = await checkedGit(repo.repoPath, ["checkout", "-B", repo.branch, remoteRef], "git checkout", repo.envKey);
  }
  await checkedGit(repo.repoPath, ["checkout-index", "-a", "-f"], "git checkout-index", repo.envKey);
  const changed = mergeOutput.trim().length > 0 && !/Already up[- ]to[- ]date/i.test(mergeOutput);
  return {
    ok: true,
    action: "pull",
    remoteUrl: repo.remoteUrl,
    branch: repo.branch,
    changed,
    output: `${fetchOutput}
${mergeOutput}`.trim()
  };
}
async function replaceLocalSnapshotFromGit(config) {
  const repo = await ensureRepository(config);
  await ensureCleanForPull(repo);
  const { remoteRef, fetchOutput } = await fetchRemoteSnapshot(repo);
  if (!await hasLocalCommit(repo.repoPath, repo.envKey)) {
    const checkoutOutput = await checkedGit(repo.repoPath, ["checkout", "-B", repo.branch, remoteRef], "git checkout", repo.envKey);
    await checkedGit(repo.repoPath, ["checkout-index", "-a", "-f"], "git checkout-index", repo.envKey);
    return {
      ok: true,
      action: "pull",
      remoteUrl: repo.remoteUrl,
      branch: repo.branch,
      changed: true,
      output: `${fetchOutput}
${checkoutOutput}`.trim()
    };
  }
  const history = await inspectGitHistory(repo.repoPath, remoteRef, repo.envKey);
  if (history.localCommit === void 0 || history.remoteCommit === void 0 || history.relation === "unavailable") {
    throw new Error("Unable to compare local and remote snapshot histories");
  }
  if (history.relation === "up-to-date") {
    return {
      ok: true,
      action: "pull",
      remoteUrl: repo.remoteUrl,
      branch: repo.branch,
      changed: false,
      output: `${fetchOutput}
Already up to date.`.trim()
    };
  }
  const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[-:.]/g, "");
  const backupRef = `refs/dsh-config-sync/backup/${stamp}-${history.localCommit.slice(0, 12)}`;
  await checkedGit(repo.repoPath, ["update-ref", backupRef, history.localCommit], "git update-ref", repo.envKey);
  const resetOutput = await checkedGit(repo.repoPath, ["reset", "--hard", remoteRef], "git reset --hard", repo.envKey);
  await checkedGit(repo.repoPath, ["checkout-index", "-a", "-f"], "git checkout-index", repo.envKey);
  return {
    ok: true,
    action: "pull",
    remoteUrl: repo.remoteUrl,
    branch: repo.branch,
    changed: true,
    backupRef,
    output: `${fetchOutput}
${resetOutput}`.trim()
  };
}

// packages/core/src/install.ts
import { execFile as execFile2 } from "node:child_process";
import { access } from "node:fs/promises";
import { dirname as dirname7, join as join9 } from "node:path";
import { promisify as promisify2 } from "node:util";
var execFileAsync2 = promisify2(execFile2);
async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
function candidateRunners() {
  const candidates = [];
  const nodeName = process.platform === "win32" ? "node.exe" : "node";
  const resourcesPath = process.resourcesPath;
  if (typeof resourcesPath === "string" && resourcesPath.length > 0) {
    const deps = join9(resourcesPath, "runtime", "primary-runtime", "dependencies");
    candidates.push({ node: join9(deps, "node", "bin", nodeName), pnpmCjs: join9(deps, "pnpm", "bin", "pnpm.cjs") });
  }
  const execDir = dirname7(process.execPath);
  candidates.push({ node: process.execPath, pnpmCjs: join9(execDir, "..", "..", "pnpm", "bin", "pnpm.cjs") });
  return candidates;
}
async function resolvePnpmRunner(overrides = {}) {
  if (overrides.nodeExecutable !== void 0 && overrides.pnpmCjs !== void 0) {
    if (await exists(overrides.nodeExecutable) && await exists(overrides.pnpmCjs)) {
      return { node: overrides.nodeExecutable, pnpmCjs: overrides.pnpmCjs };
    }
  }
  for (const candidate of candidateRunners()) {
    if (await exists(candidate.node) && await exists(candidate.pnpmCjs)) return candidate;
  }
  return void 0;
}
function failureText(error) {
  return error instanceof Error ? error.message : String(error);
}
async function installProfileDependencies(options) {
  const runner = await resolvePnpmRunner(options);
  if (runner === void 0) {
    return {
      ok: false,
      error: "DSH bundled Node/pnpm runtime was not found; run pnpm install --no-frozen-lockfile in the profile directory manually"
    };
  }
  const command = `"${runner.node}" "${runner.pnpmCjs}" install --no-frozen-lockfile`;
  try {
    const result = await execFileAsync2(runner.node, [runner.pnpmCjs, "install", "--no-frozen-lockfile"], {
      cwd: options.profileRoot,
      timeout: options.timeoutMs ?? 3e5,
      windowsHide: true,
      maxBuffer: 8 * 1024 * 1024,
      env: { ...process.env, npm_config_yes: "true" }
    });
    return { ok: true, command, output: `${result.stdout ?? ""}${result.stderr ?? ""}`.trim().slice(-4e3) };
  } catch (error) {
    const failure = error;
    return {
      ok: false,
      command,
      error: failureText(error),
      output: `${failure.stdout ?? ""}${failure.stderr ?? ""}`.trim().slice(-4e3)
    };
  }
}

// src/index.ts
function nonEmpty2(value) {
  if (typeof value !== "string") return void 0;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : void 0;
}
function normalizeProfileName(value) {
  if (value.length === 0 || value === "." || value === ".." || value.includes("/") || value.includes("\\")) return void 0;
  if (/[<>:"|?*\u0000-\u001f]/.test(value) || value.endsWith(".") || value.endsWith(" ")) return void 0;
  return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(value) ? void 0 : value;
}
var failureMessage3 = (error) => error instanceof Error ? error.message : String(error);
function friendlyGitError(error, action) {
  const message = failureMessage3(error);
  if (error instanceof GitPullBlockedError) {
    return error.relation === "unrelated" ? "\u672C\u5730\u5FEB\u7167\u4E0E\u8FDC\u7AEF\u6CA1\u6709\u5171\u540C\u5386\u53F2\uFF0C\u65E0\u6CD5\u5FEB\u8FDB\u3002\u672A\u6539\u52A8\u672C\u5730\u4ED3\u5E93\uFF1B\u53EF\u9009\u62E9\u7528\u8FDC\u7AEF\u5FEB\u7167\u66FF\u6362\u672C\u5730\u3002" : "\u672C\u5730\u5FEB\u7167\u4E0E\u8FDC\u7AEF\u5386\u53F2\u5DF2\u5206\u53C9\uFF0C\u65E0\u6CD5\u5FEB\u8FDB\u3002\u672A\u6539\u52A8\u672C\u5730\u4ED3\u5E93\uFF1B\u53EF\u9009\u62E9\u7528\u8FDC\u7AEF\u5FEB\u7167\u66FF\u6362\u672C\u5730\u3002";
  }
  if (error instanceof GitConflictError || /(non-fast-forward|fetch first|\[rejected\]|Updates were rejected|stale info)/i.test(message)) {
    return "\u8FDC\u7AEF\u4ED3\u5E93\u6709\u65B0\u7684\u63D0\u4EA4\uFF0C\u548C\u672C\u5730\u5FEB\u7167\u5386\u53F2\u51B2\u7A81\u3002\u8BF7\u4F7F\u7528\u300C\u5148\u62C9\u53D6\u518D\u63A8\u9001\u300D\u6216\u300C\u5F3A\u5236\u63A8\u9001\u300D\u3002";
  }
  const known = [
    [/SSH key file not found/i, "\u627E\u4E0D\u5230 SSH \u79C1\u94A5\u6587\u4EF6\uFF0C\u8BF7\u68C0\u67E5\u8DEF\u5F84\u3002"],
    [/Host key verification failed/i, "SSH \u4E3B\u673A\u5BC6\u94A5\u6821\u9A8C\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5 ssh \u914D\u7F6E\u6216 known_hosts\u3002"],
    [/(Permission denied|Authentication failed|publickey)/i, "GitHub \u8BA4\u8BC1\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5 SSH \u5BC6\u94A5\u6216 HTTPS \u51ED\u636E\u3002"],
    [/Could not read from remote repository/i, "\u8FDE\u63A5 GitHub \u4ED3\u5E93\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5730\u5740\u3001\u7F51\u7EDC\u548C\u8BBF\u95EE\u6743\u9650\u3002"],
    [/Local snapshot repository has uncommitted changes/i, "\u672C\u5730\u5FEB\u7167\u4ED3\u5E93\u6709\u672A\u63D0\u4EA4\u7684\u6539\u52A8\uFF0C\u8BF7\u5148\u63A8\u9001\u6216\u6E05\u7406\u3002"],
    [/Remote branch does not exist/i, "\u8FDC\u7AEF\u5206\u652F\u4E0D\u5B58\u5728\uFF0C\u8BF7\u68C0\u67E5\u5206\u652F\u548C GitHub \u4ED3\u5E93\u3002"],
    [/(Not possible to fast-forward|divergent branches|have diverged)/i, "\u8FDC\u7AEF\u548C\u672C\u5730\u5FEB\u7167\u5386\u53F2\u5DF2\u5206\u53C9\uFF0C\u65E0\u6CD5\u5FEB\u8FDB\u3002\u672A\u6539\u52A8\u672C\u5730\u4ED3\u5E93\uFF1B\u8BF7\u4F7F\u7528\u300C\u7528\u8FDC\u7AEF\u5FEB\u7167\u66FF\u6362\u672C\u5730\u300D\u3002"],
    [/Current branch is .* but configured branch/i, "\u672C\u5730\u5F53\u524D\u5206\u652F\u548C\u8BBE\u7F6E\u91CC\u7684\u5206\u652F\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u68C0\u67E5\u5206\u652F\u8BBE\u7F6E\u3002"],
    [/inside another Git repository/i, "\u5FEB\u7167\u4ED3\u5E93\u76EE\u5F55\u4F4D\u4E8E\u53E6\u4E00\u4E2A Git \u4ED3\u5E93\u5185\u90E8\uFF0C\u8BF7\u6539\u9009\u72EC\u7ACB\u76EE\u5F55\u3002"],
    [/embedded credentials/i, "Git \u5730\u5740\u4E2D\u4E0D\u8981\u5185\u5D4C\u8D26\u53F7\u6216\u5BC6\u7801\uFF0C\u8BF7\u6539\u7528\u51ED\u636E\u7BA1\u7406\u5668\u6216 SSH\u3002"],
    [/repoPath is not configured/i, "\u8BF7\u5148\u5728\u8BBE\u7F6E\u91CC\u586B\u5199\u5FEB\u7167\u4ED3\u5E93\u76EE\u5F55\u3002"],
    [/(timed out|ETIMEDOUT|killed|SIGTERM)/i, "Git \u64CD\u4F5C\u8D85\u65F6\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u540E\u91CD\u8BD5\u3002"]
  ];
  for (const [pattern, text] of known) if (pattern.test(message)) return text;
  const fallback = {
    pull: "\u4ECE GitHub \u62C9\u53D6\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u3001\u4ED3\u5E93\u5730\u5740\u548C\u672C\u5730\u5FEB\u7167\u4ED3\u5E93\u3002",
    "pull-push": "\u5148\u62C9\u53D6\u518D\u63A8\u9001\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u3001\u4ED3\u5E93\u5730\u5740\u548C\u672C\u5730\u5FEB\u7167\u4ED3\u5E93\u3002",
    "force-push": "\u5F3A\u5236\u63A8\u9001\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u3001\u4ED3\u5E93\u5730\u5740\u548C\u672C\u5730\u5FEB\u7167\u4ED3\u5E93\u3002",
    push: "\u63A8\u9001\u5230 GitHub \u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u3001\u4ED3\u5E93\u5730\u5740\u548C\u672C\u5730\u5FEB\u7167\u4ED3\u5E93\u3002"
  };
  return fallback[action];
}
function resolveConfig(raw) {
  const home = homedir();
  const expand = (value) => {
    const expanded = nonEmpty2(value);
    if (expanded === void 0) return void 0;
    if (expanded === "~") return home;
    return expanded.startsWith("~/") || expanded.startsWith("~\\") ? join10(home, expanded.slice(2)) : expanded;
  };
  const dshHome = expand(raw.dshHome) ?? expand(process.env.DSH_HOME) ?? join10(home, ".dsh");
  const requested = nonEmpty2(raw.profileName) ?? nonEmpty2(process.env.DSH_PROFILE) ?? "desktop";
  const profileName = normalizeProfileName(requested);
  if (profileName === void 0) throw new Error(`Invalid profile name: ${requested}`);
  const profileRoot = join10(dshHome, "profiles", profileName);
  return {
    repoPath: expand(raw.repoPath) ?? "",
    profileName,
    dshHome,
    profileRoot,
    stateDir: expand(raw.stateDir) ?? join10(dshHome, "state", "dsh-config-sync"),
    autoOverwrite: raw.autoOverwrite === true,
    remoteUrl: nonEmpty2(raw.remoteUrl) ?? "",
    branch: nonEmpty2(raw.branch) ?? "main",
    sshKeyPath: sanitizeSshKeyPath(nonEmpty2(raw.sshKeyPath) ?? ""),
    roots: [
      { id: "dshHome", path: dshHome, confirmed: true },
      { id: "profileRoot", path: profileRoot, confirmed: true },
      { id: "agentsHome", path: expand(process.env.DSH_AGENTS_HOME) ?? join10(home, ".agents"), confirmed: true }
    ],
    machineId: nonEmpty2(process.env.DSH_MACHINE_ID) ?? hostname()
  };
}
var NORMAL_SKIP_WARNING_CODES = /* @__PURE__ */ new Set([
  "DENIED_PATH",
  "SYMLINK_SKIPPED",
  "NOT_A_FILE",
  "FILE_TOO_LARGE",
  "DUPLICATE_SOURCE",
  "POSSIBLE_SECRET",
  "GROUP_DISABLED"
]);
var reportableWarnings = (warnings) => (warnings ?? []).filter((warning) => !NORMAL_SKIP_WARNING_CODES.has(warning.code));
function summarizeManifest(manifest) {
  return {
    snapshotId: manifest.snapshotId,
    mode: manifest.mode,
    createdAt: manifest.createdAt,
    sourceMachineId: manifest.sourceMachineId,
    files: Object.values(manifest.groups).reduce((total, group) => total + group.files.length, 0),
    groups: Object.keys(manifest.groups),
    warnings: reportableWarnings(manifest.warnings)
  };
}
var ConfigSyncService = class {
  constructor(getConfig, installer = (profileRoot) => installProfileDependencies({ profileRoot })) {
    this.getConfig = getConfig;
    this.installer = installer;
  }
  resolve() {
    return resolveConfig(this.getConfig());
  }
  requireRepo(config) {
    if (config.repoPath.length === 0) {
      throw new HttpError(409, "repoPath is not configured; open Settings and save a snapshot repository directory first");
    }
    return config.repoPath;
  }
  async locked(config, label, task) {
    let lock;
    try {
      lock = await acquireLock(config.stateDir, { planId: label });
    } catch (error) {
      if (error instanceof LockError) throw new HttpError(409, error.message, "LOCKED");
      throw error;
    }
    try {
      return await task();
    } finally {
      await lock.release().catch(() => void 0);
    }
  }
  gitConfig(config) {
    return { repoPath: config.repoPath, remoteUrl: config.remoteUrl, branch: config.branch, sshKeyPath: config.sshKeyPath };
  }
  gitOperation(config, label, action, task) {
    return this.locked(config, label, async () => {
      try {
        return await task();
      } catch (error) {
        if (error instanceof GitPullBlockedError) {
          throw new HttpError(409, friendlyGitError(error, action), "GIT_PULL_BLOCKED", {
            relation: error.relation,
            localCommit: error.localCommit.slice(0, 12),
            remoteCommit: error.remoteCommit.slice(0, 12),
            localOnly: error.localOnly,
            remoteOnly: error.remoteOnly
          });
        }
        const code = action === "push" && error instanceof GitConflictError ? "GIT_CONFLICT" : void 0;
        throw new HttpError(409, friendlyGitError(error, action), code);
      }
    });
  }
  async status() {
    const config = this.resolve();
    const repoPromise = (async () => {
      if (config.repoPath.length === 0) return {};
      try {
        return { snapshot: summarizeManifest(await readRepoManifest(config.repoPath)) };
      } catch (error) {
        return isErrno(error, "ENOENT") ? {} : { repoProblem: failureMessage3(error) };
      }
    })();
    const [localState, lockHeld, journals, scope, repo] = await Promise.all([
      readLocalState(config.stateDir),
      pathExists(lockDirPath(config.stateDir)),
      listJournalSummaries(config.stateDir, 10),
      this.scopeDetails(config),
      repoPromise
    ]);
    return {
      ok: true,
      engineVersion: ENGINE_VERSION,
      repoPath: config.repoPath,
      profileName: config.profileName,
      dshHome: config.dshHome,
      stateDir: config.stateDir,
      roots: config.roots,
      localState: { appliedSnapshotId: localState.appliedSnapshotId, files: Object.keys(localState.files).length },
      snapshot: repo.snapshot ?? null,
      lockHeld,
      journals,
      scope,
      ...repo.repoProblem === void 0 ? {} : { repoProblem: repo.repoProblem }
    };
  }
  async scopeDetails(config) {
    const [packageJson, homeEntries, storageEntries] = await Promise.all([
      readFile7(join10(config.profileRoot, "package.json"), "utf8").then((text) => JSON.parse(text)).catch(() => void 0),
      readdir4(config.dshHome, { withFileTypes: true }).catch(() => []),
      readdir4(join10(config.dshHome, "storages"), { withFileTypes: true }).catch(() => [])
    ]);
    const dependencies = packageJson?.dependencies;
    const validDeps = dependencies !== null && typeof dependencies === "object" && !Array.isArray(dependencies) ? dependencies : {};
    const plugins = Object.keys(validDeps).sort();
    const localPlugins = Object.entries(validDeps).filter(([, value]) => typeof value === "string" && value.startsWith("link:")).map(([name]) => name).sort();
    const pluginData = [];
    for (const entry of homeEntries) {
      if (entry.isSymbolicLink() || entry.name.startsWith(".")) continue;
      const include = entry.isDirectory() ? !DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS.includes(entry.name) : entry.isFile() && isPluginDataConfigFile(entry.name);
      if (include) pluginData.push(entry.name);
    }
    for (const entry of storageEntries) {
      if (entry.isSymbolicLink() || entry.name.startsWith(".")) continue;
      if (entry.isDirectory() || entry.isFile() && isPluginDataConfigFile(entry.name)) pluginData.push(`storages/${entry.name}`);
    }
    pluginData.sort();
    const aliases = {
      "dsh-knowledge": ["knowledge"],
      "dsh-im": ["integrations"],
      "dsh-purge-community": ["dsh-purge", "dsh-purge-community"],
      "dsh-context": ["startup-templates"],
      "dsh-desktop-restart": ["desktop-restart"]
    };
    const relatedDataByPlugin = {};
    for (const plugin of plugins) {
      const shortName = plugin.slice(plugin.lastIndexOf("/") + 1);
      const normalized = shortName.replace(/^dsh-/, "");
      const related = new Set((aliases[shortName] ?? []).filter((alias) => pluginData.includes(alias)));
      for (const dataDir of pluginData) {
        const lastSegment = dataDir.slice(dataDir.lastIndexOf("/") + 1);
        const normalizedDir = lastSegment.replace(/^dsh-/, "");
        if (normalizedDir === normalized || dataDir === shortName || dataDir === normalized || normalizedDir === shortName) related.add(dataDir);
      }
      relatedDataByPlugin[plugin] = [...related].sort();
    }
    return { plugins, localPlugins, pluginData, relatedDataByPlugin };
  }
  async capture(snapshotId, selection = {}) {
    const config = this.resolve();
    const repoPath = this.requireRepo(config);
    const id = nonEmpty2(snapshotId) ?? `snap-${(/* @__PURE__ */ new Date()).toISOString().replace(/[-:.TZ]/g, "")}`;
    const allowed = new Set(DEFAULT_SYNC_POLICY.enabledGroups);
    const selectedGroups = selection.groups === void 0 ? DEFAULT_SYNC_POLICY.enabledGroups : [...new Set(selection.groups)];
    if (selectedGroups.length === 0) throw new HttpError(400, "select at least one sync group");
    const unknown = selectedGroups.find((group) => !allowed.has(group));
    if (unknown !== void 0) throw new HttpError(400, `unknown sync group: ${unknown}`);
    const policy = {
      ...DEFAULT_SYNC_POLICY,
      enabledGroups: selectedGroups,
      ...selection.plugins === void 0 ? {} : { includePlugins: selection.plugins },
      ...selection.localPlugins === void 0 ? {} : { includeLocalPlugins: selection.localPlugins },
      ...selection.pluginData === void 0 ? {} : { includePluginData: selection.pluginData }
    };
    return this.locked(config, "capture", async () => {
      const result = await scanConfig({ roots: config.roots, policy, engineVersion: ENGINE_VERSION, sourceMachineId: config.machineId, snapshotId: id });
      await writeSnapshot(repoPath, result.manifest, result.blobs);
      return {
        ok: true,
        repoPath,
        snapshotId: id,
        files: Object.values(result.manifest.groups).reduce((total, group) => total + group.files.length, 0),
        blobs: result.blobs.size,
        warnings: reportableWarnings(result.warnings)
      };
    });
  }
  async plan() {
    const config = this.resolve();
    const repoPath = this.requireRepo(config);
    let snapshot;
    try {
      snapshot = await readSnapshot(repoPath);
    } catch (error) {
      if (isErrno(error, "ENOENT") || /layout is outdated/.test(failureMessage3(error))) {
        throw new HttpError(409, "snapshot repository is missing or uses an outdated layout; capture the current configuration first");
      }
      throw error;
    }
    const plan = await planApply({
      manifest: snapshot.manifest,
      roots: config.roots,
      probe: createFsProbe(),
      state: await readLocalState(config.stateDir),
      overwrite: config.autoOverwrite
    });
    return { ok: preflightPlan(plan).ok, plan, planFile: await writeStoredPlan(config.stateDir, plan) };
  }
  async apply(planId, selectedIds) {
    const config = this.resolve();
    const repoPath = this.requireRepo(config);
    if (planId.length === 0) throw new Error("planId is required");
    let plan;
    try {
      plan = await readStoredPlan(config.stateDir, planId);
    } catch (error) {
      throw new HttpError(409, failureMessage3(error));
    }
    let snapshot;
    try {
      snapshot = await readSnapshot(repoPath);
    } catch (error) {
      if (isErrno(error, "ENOENT") || /layout is outdated/.test(failureMessage3(error))) {
        throw new HttpError(409, "snapshot repository is missing or uses an outdated layout; capture the current configuration first");
      }
      throw error;
    }
    let scopedPlan = plan;
    let scopedManifest = snapshot.manifest;
    if (selectedIds !== void 0) {
      if (selectedIds.length === 0) throw new HttpError(400, "select at least one plan entry");
      const selection = selectPlan(plan, snapshot.manifest, selectedIds);
      if (selection.plan.entries.length === 0) throw new HttpError(400, "selected plan entries were not found");
      scopedPlan = selection.plan;
      scopedManifest = selection.manifest;
    }
    const result = await applyPlan({
      plan: scopedPlan,
      manifest: scopedManifest,
      roots: config.roots,
      blobs: snapshot.blobs,
      stateDir: config.stateDir
    });
    if (!result.ok || snapshot.manifest.mode !== "config-and-plugins") return result;
    const pluginSelected = scopedPlan.entries.some((entry) => (entry.group === "profile" || entry.group === "local-plugins") && entry.action !== "blocked" && entry.action !== "conflict" && entry.action !== "delete");
    return pluginSelected ? { ...result, install: await this.installer(config.profileRoot) } : result;
  }
  async verify(journalId) {
    const config = this.resolve();
    return verifyJournalFiles(config.stateDir, journalId, config.roots);
  }
  async rollback(journalId, force = false) {
    const config = this.resolve();
    return rollbackJournal(config.stateDir, journalId, { force, roots: config.roots });
  }
  async journals() {
    return listJournalSummaries(this.resolve().stateDir, 30);
  }
  async gitStatus() {
    return getGitSyncStatus(this.gitConfig(this.resolve()));
  }
  async gitPush() {
    const config = this.resolve();
    return this.gitOperation(config, "git-push", "push", () => pushSnapshotToGit(this.gitConfig(config)));
  }
  async gitPull() {
    const config = this.resolve();
    return this.gitOperation(config, "git-pull", "pull", () => pullSnapshotFromGit(this.gitConfig(config)));
  }
  async gitReplaceLocal() {
    const config = this.resolve();
    return this.gitOperation(config, "git-replace-local", "pull", () => replaceLocalSnapshotFromGit(this.gitConfig(config)));
  }
  async gitPullThenPush() {
    const config = this.resolve();
    return this.gitOperation(config, "git-pull-push", "pull-push", () => pullThenPushSnapshot(this.gitConfig(config)));
  }
  async gitPullMerge() {
    const config = this.resolve();
    return this.gitOperation(config, "git-pull-merge", "pull-push", () => preparePullThenPushSnapshot(this.gitConfig(config)));
  }
  async gitForcePush() {
    const config = this.resolve();
    return this.gitOperation(config, "git-force-push", "force-push", () => forcePushSnapshot(this.gitConfig(config)));
  }
};
function originAllowed(req) {
  const host = String(req.headers.host ?? "").toLowerCase();
  const hostLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
  const site = String(req.headers["sec-fetch-site"] ?? "").toLowerCase();
  if (site === "cross-site" || site === "same-site") return false;
  const origin = req.headers.origin;
  if (origin === void 0 || origin === "") return true;
  if (origin === "null" || /^app:/i.test(String(origin))) return hostLocal;
  try {
    return new URL(String(origin)).host.toLowerCase() === host;
  } catch {
    return false;
  }
}
function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.setHeader("content-length", Buffer.byteLength(text));
  res.end(text);
}
var HttpError = class extends Error {
  constructor(status, message, code, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.name = "HttpError";
  }
};
async function readJsonBody(req, limit = 64 * 1024) {
  const declared = req.headers["content-length"];
  if (typeof declared === "string" && Number.isFinite(Number(declared)) && Number(declared) > limit) {
    req.resume();
    throw new HttpError(413, "request body too large");
  }
  const chunks = [];
  let total = 0;
  try {
    for await (const chunk of req) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buffer.byteLength;
      if (total > limit) {
        req.resume();
        throw new HttpError(413, "request body too large");
      }
      chunks.push(buffer);
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "request body ended early");
  }
  if (total === 0) return {};
  let value;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "request body is not valid JSON");
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new HttpError(400, "request body must be a JSON object");
  return value;
}
function requireString(body, key) {
  const value = body[key];
  if (typeof value !== "string" || value.length === 0) throw new HttpError(400, `${key} is required`);
  return value;
}
function optionalStringArray(body, key) {
  const value = body[key];
  if (value === void 0) return void 0;
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) throw new HttpError(400, `${key} must be an array of strings`);
  return value;
}
function requireIdentifier(body, key) {
  const value = requireString(body, key);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value)) throw new HttpError(400, `${key} is invalid`);
  return value;
}
function guardedHandler(handler) {
  return async (req, res, admittedPeer) => {
    if (!originAllowed(req)) {
      sendJson(res, 403, { ok: false, error: "cross-origin request rejected" });
      return;
    }
    if (admittedPeer?.principal?.kind !== "owner" || admittedPeer.signal?.aborted) {
      sendJson(res, 403, { ok: false, error: "owner authentication required" });
      return;
    }
    try {
      await handler(req, res);
    } catch (error) {
      if (res.headersSent || res.writableEnded) return;
      sendJson(res, error instanceof HttpError ? error.status : 500, {
        ok: false,
        error: failureMessage3(error),
        ...error instanceof HttpError && error.code !== void 0 ? { code: error.code } : {},
        ...error instanceof HttpError && error.details !== void 0 ? { details: error.details } : {}
      });
    }
  };
}
async function savePluginSettings(ctx, patch) {
  const entry = ctx.fiber?.entry;
  const editor = ctx.get?.("configEditor");
  if (entry === void 0 || editor?.edit === void 0) throw new Error("configEditor is unavailable in this profile");
  await editor.edit(entry, (current) => ({ ...current, ...patch }));
}
function createConfigSyncRoutes(ctx, service, configState) {
  const route = (path, methods) => ({
    kind: "exact",
    path,
    auth: "required",
    handler: guardedHandler(async (req, res) => {
      const method = req.method ?? "GET";
      const handler = Object.prototype.hasOwnProperty.call(methods, method) ? methods[method] : void 0;
      if (handler === void 0) {
        res.setHeader("allow", Object.keys(methods).join(", "));
        sendJson(res, 405, { ok: false, error: "method not allowed" });
        return;
      }
      await handler(req, res);
    })
  });
  const get = (path, handler) => route(path, { GET: async (_req, res) => sendJson(res, 200, await handler()) });
  const post = (path, handler) => route(path, { POST: async (_req, res) => sendJson(res, 200, await handler()) });
  return [
    get("/dsh-config-sync/status", () => service.status()),
    route("/dsh-config-sync/capture", {
      POST: async (req, res) => {
        const body = await readJsonBody(req);
        if (body.snapshotId !== void 0 && typeof body.snapshotId !== "string") throw new HttpError(400, "snapshotId must be a string");
        sendJson(res, 200, await service.capture(body.snapshotId, {
          groups: optionalStringArray(body, "groups"),
          plugins: optionalStringArray(body, "plugins"),
          localPlugins: optionalStringArray(body, "localPlugins"),
          pluginData: optionalStringArray(body, "pluginData")
        }));
      }
    }),
    post("/dsh-config-sync/plan", () => service.plan()),
    route("/dsh-config-sync/apply", {
      POST: async (req, res) => {
        const body = await readJsonBody(req, 1024 * 1024);
        let selectedIds;
        if (body.selectedIds !== void 0) {
          if (!Array.isArray(body.selectedIds) || body.selectedIds.some((id) => typeof id !== "string")) {
            throw new HttpError(400, "selectedIds must be an array of strings");
          }
          selectedIds = body.selectedIds;
        }
        sendJson(res, 200, await service.apply(requireIdentifier(body, "planId"), selectedIds));
      }
    }),
    route("/dsh-config-sync/verify", {
      POST: async (req, res) => {
        const body = await readJsonBody(req);
        sendJson(res, 200, await service.verify(requireIdentifier(body, "journalId")));
      }
    }),
    route("/dsh-config-sync/rollback", {
      POST: async (req, res) => {
        const body = await readJsonBody(req);
        sendJson(res, 200, await service.rollback(requireIdentifier(body, "journalId"), body.force === true));
      }
    }),
    get("/dsh-config-sync/journals", async () => ({ ok: true, journals: await service.journals() })),
    get("/dsh-config-sync/git/status", () => service.gitStatus()),
    post("/dsh-config-sync/git/push", () => service.gitPush()),
    post("/dsh-config-sync/git/pull", () => service.gitPull()),
    post("/dsh-config-sync/git/replace-local", () => service.gitReplaceLocal()),
    post("/dsh-config-sync/git/pull-push", () => service.gitPullThenPush()),
    post("/dsh-config-sync/git/pull-merge", () => service.gitPullMerge()),
    post("/dsh-config-sync/git/force-push", () => service.gitForcePush()),
    route("/dsh-config-sync/settings", {
      GET: async (_req, res) => {
        const config = service.resolve();
        sendJson(res, 200, {
          ok: true,
          settings: {
            repoPath: config.repoPath,
            profileName: config.profileName,
            dshHome: config.dshHome,
            stateDir: config.stateDir,
            autoOverwrite: config.autoOverwrite,
            remoteUrl: config.remoteUrl,
            branch: config.branch,
            sshKeyPath: config.sshKeyPath
          }
        });
      },
      POST: async (req, res) => {
        const body = await readJsonBody(req);
        const patch = {};
        for (const key of ["repoPath", "profileName", "dshHome", "stateDir", "remoteUrl", "branch", "sshKeyPath"]) {
          if (!(key in body)) continue;
          if (typeof body[key] !== "string") throw new HttpError(400, `${key} must be a string`);
          const value = body[key];
          if (key === "profileName" && nonEmpty2(value) !== void 0) {
            const normalized = normalizeProfileName(value);
            if (normalized === void 0) throw new HttpError(400, "profileName is invalid");
            patch[key] = normalized;
          } else if (key === "remoteUrl" && nonEmpty2(value) !== void 0) {
            try {
              patch[key] = normalizeGitRemoteUrl(value);
            } catch (error) {
              throw new HttpError(400, failureMessage3(error));
            }
          } else if (key === "branch" && nonEmpty2(value) !== void 0) {
            try {
              patch[key] = validateGitBranch(value.trim());
            } catch (error) {
              throw new HttpError(400, failureMessage3(error));
            }
          } else if (key === "sshKeyPath") {
            if (/[\r\n]/.test(value)) throw new HttpError(400, "sshKeyPath contains invalid characters");
            patch.sshKeyPath = sanitizeSshKeyPath(value);
          } else patch[key] = value;
        }
        if ("autoOverwrite" in body) {
          if (typeof body.autoOverwrite !== "boolean") throw new HttpError(400, "autoOverwrite must be a boolean");
          patch.autoOverwrite = body.autoOverwrite;
        }
        await savePluginSettings(ctx, patch);
        Object.assign(configState, patch);
        sendJson(res, 200, { ok: true, saved: true, settings: patch });
      }
    })
  ];
}
function apply(ctx, config = {}) {
  try {
    const configState = { ...config };
    const service = new ConfigSyncService(() => configState);
    ctx.inject(["webServer"], (scoped) => {
      try {
        for (const route of createConfigSyncRoutes(ctx, service, configState)) scoped.effect(() => scoped.webServer.register(route));
      } catch (error) {
        ctx.logger?.warn?.(`[dsh-config-sync] failed to register routes: ${failureMessage3(error)}`);
      }
    });
  } catch (error) {
    ctx.logger?.warn?.(`[dsh-config-sync] failed to activate: ${failureMessage3(error)}`);
  }
}
export {
  ConfigSyncService,
  apply,
  createConfigSyncRoutes
};
