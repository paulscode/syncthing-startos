import { sdk } from './sdk'

// Syncthing's identity, settings and database. The synced files themselves are
// on File Browser's volume and are backed up with File Browser.
export const { createBackup, restoreInit } = sdk.setupBackups(
  async ({ effects }) => sdk.Backups.ofVolumes('main'),
)
