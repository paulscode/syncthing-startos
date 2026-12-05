# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS 0.4.

The packaging guide is at <https://docs.start9.com/packaging>. Keep `README.md` (technical reference) and `instructions.md` (end-user docs) in sync with your changes.

## This repo

- **The package id must stay `syncthing`.** It is the id of Start9's StartOS 0.3.5.1 package; it is what makes StartOS offer this one as that package's update.
- **`HOME` must stay `/mnt/filebrowser/syncthing`, and File Browser's `data` volume must stay mounted, whole and read-write, at `/mnt/filebrowser`.** Folders created by the 0.3.5.1 package are stored as `~/<name>` or as absolute paths under `/mnt/filebrowser`; moving either breaks every migrated folder.
- **`startos/versions/current.ts` carries the 0.3.5.1 migration.** Spin it off to `v2.1.7_0.ts` before the first version bump (see `UPDATING.md`); bumping it in place deletes the migration from the graph.
- **Don't rename the `main` volume or the `main` / `sync-listening` host ids.** The 0.3.5.1 migration reads `main`, and the host ids match the 0.3.5.1 interface ids.
- **Never let `prepare` create a new identity for an install with `fromLegacy` set.** A new device ID orphans every device and folder share the user has.
- The `prepare` script in `startos/main.ts` is a TypeScript template literal: backslashes in it are doubled, and `${...}` is TypeScript interpolation, not shell.

## Builds

- `make test-builds` — x86_64 only, fast. `make release-builds` — universal (x86_64 + aarch64).
- Output goes to `builds/<version>/syncthing-040.s9pk` with `SHA256SUMS`; `builds/` is gitignored. `SHA256SUMS.asc` is signed offline and copied in afterwards.
- The Makefile uses `start-cli-2.8.0` when it is on `PATH` (it matches StartOS 0.4.2); override with `START_CLI=`.
- `make install HOST=https://<server>.local` sideloads the current build. On a server you can SSH into, copying the `.s9pk` over and running `sudo start-cli package install -s <file>` there also works, without a login.
