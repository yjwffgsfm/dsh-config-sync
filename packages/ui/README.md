# @dsh-config-sync/ui

Browser client for `@dsh-config-sync/dsh-plugin`. It renders the config-sync page in keyed `main` and registers the matching `sidebar.panellist` row.

The module is wrapped in `window.__ModuleLoader__.load({ id, factory })`; the package name and `exports["./client"]` path come from the root `package.json`. `build.mjs` emits the browser bundle to `dist/client.js`.

The page calls the Host's authenticated `/dsh-config-sync/*` routes for status, settings, git status, capture, plan, apply and git actions, follows the host locale snapshot's `active` field, and uses host theme tokens and locale-aware labels. It never imports `@deepseek-ai/dsh-client-*` modules.

```sh
node packages/ui/build.mjs
node --test packages/ui/test/logic.test.ts packages/ui/test/client.test.ts
```
