# @dsh-config-sync/dsh-plugin

DSH bundle for `dsh-config-sync`. It serves authenticated `/dsh-config-sync/*` routes and ships a browser client with the sidebar page.

Build the core first, then this package:

```sh
tsc -p packages/core/tsconfig.json
node packages/dsh-plugin/build.mjs
node packages/ui/build.mjs
```

`build.mjs` emits the Host ESM bundle to `dist/index.js`; `packages/ui/build.mjs` writes the browser client to `dist/client.js`. From this package directory, `pnpm build` runs both after the core is ready. `pnpm typecheck` and `pnpm test` check the Host entry, routes, configuration saving and bundle metadata.

## Runtime contract

- The Host entry registers exact `/dsh-config-sync/*` routes with `auth: 'required'` and checks that the admitted peer is an owner before handling a request.
- Plugin settings are saved through `configEditor`; the plugin does not edit the profile's `cordis.patch.yml` directly.
- The package targets DSH `^0.3.0-rc.2` and declares `dsh.bundle.patch` and `dsh.client.platform: "web"`.
