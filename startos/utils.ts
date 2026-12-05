import { sdk } from './sdk'

export const uiPort = 8384
export const syncPort = 22000

/** The `filebrowser` package id. Both File Browser and FileBrowser Quantum use it. */
export const fileBrowserId = 'filebrowser'
/**
 * The File Browser volume holding the user's files, in both flavors. The
 * 0.3.5.1 package kept them in `main/data`; each flavor's 0.4 migration moves
 * them here.
 */
export const fileBrowserVolume = 'data'

// ── Paths inside the Syncthing subcontainer ────────────────────────────────
/** Syncthing's own volume. */
export const dataMount = '/data'
/** Syncthing's config, keys and database (its --home). */
export const syncthingHome = `${dataMount}/syncthing`
/** File Browser's `data` volume — the same mountpoint the 0.3.5.1 package used. */
export const fileBrowserMount = '/mnt/filebrowser'
/**
 * $HOME for Syncthing, which is also where `~` in a folder path points. The
 * 0.3.5.1 package used this exact path, and the folders it created are stored
 * as `~/<name>`, so it must not change.
 */
export const syncHome = `${fileBrowserMount}/syncthing`
/** Where the 0.3.5.1 package kept Syncthing's config, keys and database. */
export const legacyHome = `${syncHome}/.config/syncthing`

/** Syncthing's uid/gid in the upstream image (PUID/PGID). File Browser uses the same. */
export const syncthingUid = 1000

export const randomPassword = { charset: 'a-z,A-Z,0-9', len: 22 }
export const defaultUsername = 'admin'

export const mounts = sdk.Mounts.of()
  .mountVolume({
    volumeId: 'main',
    subpath: null,
    mountpoint: dataMount,
    readonly: false,
  })
  .mountDependency({
    dependencyId: fileBrowserId,
    volumeId: fileBrowserVolume,
    subpath: null,
    mountpoint: fileBrowserMount,
    readonly: false,
  })
