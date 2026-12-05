<p align="center">
  <img src="icon.svg" alt="Syncthing Logo" width="21%">
</p>

# Syncthing on StartOS

> Everything not listed in this document should behave the same as upstream
> Syncthing. If a feature, setting, or behavior is not mentioned here, the
> upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

[Syncthing](https://github.com/syncthing/syncthing) is a continuous, peer-to-peer file synchronization program. On StartOS the folders it syncs live in File Browser's storage, so they are also reachable from File Browser or FileBrowser Quantum, while Syncthing's identity, settings and database live on its own volume.

This package is the StartOS 0.4 successor to the `syncthing` package Start9 published for StartOS 0.3.5.1 (last version `1.27.6:0`), which was not carried forward to 0.4. It keeps the same package id so that a server upgraded from 0.3.5.1 is offered it as an update, and it adopts that package's data in place.

- **Upstream repo:** <https://github.com/syncthing/syncthing>
- **Wrapper repo:** <https://github.com/paulscode/syncthing-startos>

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Updating from StartOS 0.3.5.1](#updating-from-startos-0351)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

The upstream image is used unmodified. One subcontainer runs the service.

| Property      | Value                                                                       |
| ------------- | --------------------------------------------------------------------------- |
| Image         | `syncthing/syncthing` (tag pinned in `startos/manifest/index.ts`)           |
| Architectures | x86_64, aarch64                                                             |
| Entrypoint    | Upstream `/bin/entrypoint.sh`, which drops to uid/gid 1000 before Syncthing |
| Subcontainer  | `syncthing-sub` — the `prepare` oneshot and the `primary` daemon            |

Syncthing runs as `serve --home=/data/syncthing --gui-address=http://0.0.0.0:8384 --no-browser --no-restart --no-upgrade`, with `HOME=/mnt/filebrowser/syncthing`. `--no-restart` hands restarts (including the web interface's Restart button) to StartOS, which restarts the daemon when it exits.

A `prepare` oneshot runs as root before Syncthing on every start. It adopts a StartOS 0.3.5.1 identity if one is waiting (see [Updating from StartOS 0.3.5.1](#updating-from-startos-0351)), hands Syncthing's home to uid 1000, and applies the web interface login with upstream's own `syncthing generate --gui-user --gui-password=-` (password on stdin), which leaves existing keys and settings untouched and creates them on a new install.

## Volume and Data Layout

| Volume                             | Mount Point        | Purpose                                                                    |
| ---------------------------------- | ------------------ | -------------------------------------------------------------------------- |
| `main` (this package)              | `/data`            | `syncthing/` — keys, `config.xml`, the database; `store.json`              |
| `data` (dependency: `filebrowser`) | `/mnt/filebrowser` | File Browser's whole file tree, read-write. Synced folders live under here |

`HOME` is `/mnt/filebrowser/syncthing`, so `~` in a folder path — and the web interface's default folder location — is the `syncthing` folder at the top of File Browser. A folder path that is absolute and elsewhere under `/mnt/filebrowser` also works; anything outside `/mnt/filebrowser` or `/data` is lost on restart.

Mounting File Browser's whole volume, not only its `syncthing` folder, matches what the 0.3.5.1 package did, so folders a user created anywhere in File Browser keep working.

All three images involved — Syncthing, File Browser and FileBrowser Quantum — run as uid/gid 1000, so files either side creates are usable by the other.

## File Models

| File                   | Format | Modelled                | Written by                                                       |
| ---------------------- | ------ | ----------------------- | ---------------------------------------------------------------- |
| `store.json` on `main` | JSON   | Yes — `FileHelper.json` | The 0.3.5.1 migration, and the Set Web Interface Password action |

`store.json` holds the web interface login (`guiUsername`, `guiPassword`) and `fromLegacy`, set by the 0.3.5.1 migration. The password is kept in plain text because it is re-applied to Syncthing on every start; it is on Syncthing's own volume, which only this package mounts. `main.ts` reads the file with `.const()`, so writing it restarts Syncthing, and the new password is applied before the web interface returns.

Syncthing's own `config.xml` is not modelled. Everything in it is Syncthing's to manage through its web interface, except the GUI user and password, which the `prepare` oneshot rewrites each start. On a new install only, `prepare` also declines usage reporting (`urAccepted` `-1`, as the 0.3.5.1 package did) and names the device after the server's `.local` hostname instead of the container's random hostname.

## Dependencies

| Dependency    | Kind     | Version range | Why                                     |
| ------------- | -------- | ------------- | --------------------------------------- |
| `filebrowser` | `exists` | `>=2.63.18:0` | Its `data` volume holds the synced data |

`filebrowser` is one package id with two flavors: File Browser (unflavored, marked unsupported upstream) and FileBrowser Quantum (`#quantum`). Quantum declares that it `satisfies` the unflavored 2.63.23 releases, so either flavor meets the range, and switching between them does not affect Syncthing: both keep the user's files in the `data` volume. `2.63.18:0` is the File Browser release whose migration moves files from 0.3.5.1's `main/data` into `data`.

A declared dependency does not prevent a service from starting, so `main.ts` checks for itself: it reads File Browser's manifest with `.const()` and, until that manifest declares a `data` volume, runs no daemon and reports only the failing `file-browser` health check. This covers File Browser not being installed and File Browser still in its 0.3.5.1 form after an OS upgrade. When File Browser is installed or updated, `main` restarts and Syncthing starts.

## Network Access and Interfaces

| Interface      | Id               | Type | Port      | Description                                     |
| -------------- | ---------------- | ---- | --------- | ----------------------------------------------- |
| Web Interface  | `main`           | ui   | 8384      | Syncthing's web interface, HTTP proxied by OS   |
| Sync Protocol  | `sync-listening` | p2p  | 22000/tcp | Syncthing's TLS sync protocol, passed through   |

Host and interface ids are the ones the 0.3.5.1 package used. The sync port asks for external port 22000, so LAN peers can reach the server at `tcp://<server>.local:22000` or its LAN IP. Syncthing's QUIC (22000/udp) and local discovery (21027/udp) are not exposed, so LAN peers do not discover the server on their own; they reach it through global discovery and relays, or directly once given an address (the Device ID & Addresses action lists them). The web interface listens on `0.0.0.0`, which also disables Syncthing's Host-header check, so it works under every address StartOS publishes.

## Installation and First-Run Flow

1. Install File Browser or FileBrowser Quantum first; Syncthing waits for it otherwise.
2. A `critical` Set Web Interface Password task is raised. It blocks starting, because Syncthing's web interface is open to anyone without a password.
3. On the first start, `prepare` generates the device's keys and config with no default folder.

## Updating from StartOS 0.3.5.1

The 0.3.5.1 package kept everything in File Browser's volume: `HOME=/mnt/filebrowser/syncthing`, config and keys in `$HOME/.config/syncthing`, LevelDB database alongside. Its own `main` volume held only `start9/config.yaml` (web interface login), `start9/stats.yaml` and health files. After an OS upgrade to 0.4 it runs as a converted legacy package until updated.

1. **Migration** (`startos/versions/current.ts`, `up` from any version below `2.1.7:0`): reads `start9/config.yaml` into `store.json` (`guiUsername`, `guiPassword`, `fromLegacy: true`) and deletes the 0.3.5.1 leftovers from `main`. Nothing on File Browser's volume is touched here, because an update cannot mount another package's volume.
2. **File Browser** must also be on 0.4, either flavor. Its own migration moves `main/data/*` — including `syncthing/` — into its `data` volume. Until then, Syncthing reports the `file-browser` health check and does not start. The two updates may happen in either order.
3. **First start** (`prepare`): with no `config.xml` on `main` and one at `/mnt/filebrowser/syncthing/.config/syncthing`, the whole directory is copied to `/data/syncthing`, then removed from File Browser's storage, so the private key is no longer browsable there. If `fromLegacy` is set and no identity is found in either place, `prepare` exits with an error rather than create a new device ID that every peer would treat as a stranger.
4. **Syncthing 2** converts the LevelDB database to SQLite on its first start and keeps the old one as `index-v0.14.0.db-migrated`.

Device ID, device name, folders (stored as `~/<name>`, which resolves the same way), devices and the web interface login all carry over. The 0.3.5.1 package re-applied some settings on every start — `autoAcceptFolders` on its own device entry and `introducer` on the default device template; their last values stay in `config.xml`, and the user can now change them.

The same adoption applies to a fresh install over a File Browser that still holds a 0.3.5.1 identity (for example after uninstalling the old Syncthing): the old identity is reused.

## Actions

### Device ID & Addresses

Shows this server's Syncthing device ID (with a QR code) and the `tcp://` addresses of the Sync Protocol interface, `.local` first. Reads the ID from the keys on `main` with `syncthing device-id`; available in any status once Syncthing has started once. Read-only.

### Set Web Interface Password

Generates a new random 22-character password, stores it in `store.json`, and returns the username and password, password masked, shown once. The username is kept (`admin` on new installs; whatever the 0.3.5.1 package had otherwise). Any status. Writing the store restarts Syncthing, which applies the password. Asks for confirmation once a password exists.

## Tasks

| Task                       | Severity   | Raised when                         | Cleared when    |
| -------------------------- | ---------- | ----------------------------------- | --------------- |
| Set Web Interface Password | `critical` | `store.json` has no `guiPassword`   | The action runs |

An install updated from 0.3.5.1 already has a password and never sees the task.

## Health Checks

| Check                        | Method                                            | Notes                                                    |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------------- |
| `primary` "Web Interface"    | HTTP `GET /rest/noauth/health` on port 8384       | Normal operation                                         |
| `file-browser` "File Browser" | Always `failure`, reported once                   | Only while File Browser is missing or still on 0.3.5.1   |

## Backups and Restore

Backs up the `main` volume: keys, `config.xml`, the database and `store.json`. The synced files are on File Browser's volume and are backed up with File Browser; back up both. Restoring Syncthing alone brings back its identity and settings, and Syncthing rescans the folders it finds.

## Limitations and Differences

- File Browser (either flavor) is required; the synced data has nowhere else to live.
- No QUIC or LAN discovery (UDP), as above; TCP and relays work.
- Syncthing's built-in upgrader is off (`--no-upgrade`); updates come through StartOS.
- `.local` addresses need mDNS on the peer. Some clients (Android, and Syncthing in Docker) cannot resolve them; give those the server's LAN IP instead.
- The usage reporting and device name defaults above apply to new installs only.

---

## Quick Reference for AI Consumers

```yaml
package_id: syncthing
image: syncthing/syncthing (dockerTag)
architectures: [x86_64, aarch64]
subcontainers: [syncthing-sub]
volumes:
  main: /data # syncthing/ (home: keys, config.xml, index-v2 db), store.json
dependency_mounts:
  filebrowser.data: /mnt/filebrowser # read-write; HOME=/mnt/filebrowser/syncthing
file_models: [store.json]
startos_managed_env_vars: [HOME]
dependencies:
  - filebrowser: { kind: exists, versionRange: '>=2.63.18:0', flavors: [unflavored, '#quantum'] }
interfaces:
  main: { type: ui, port: 8384 }
  sync-listening: { type: p2p, port: 22000, protocol: tcp }
actions: [device-info, set-gui-password]
tasks: [set-gui-password (critical, until a password is set)]
health_checks: [primary, file-browser (only when File Browser is missing or 0.3.5.1)]
legacy:
  replaces: syncthing 1.27.6:0 (StartOS 0.3.5.1)
  identity_source: filebrowser.data:/syncthing/.config/syncthing (moved to main:/syncthing on first start)
  credentials_source: main:/start9/config.yaml (read by the up migration)
```
