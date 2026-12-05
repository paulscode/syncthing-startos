import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

const shape = z.looseObject({
  // Web interface login. Applied to Syncthing's config.xml on every start, so a
  // change here (from the Set Web Interface Password action) takes effect on the
  // restart that the change triggers.
  guiUsername: z.string().optional().catch(undefined),
  guiPassword: z.string().optional().catch(undefined),
  // Set by the StartOS 0.3.5.1 migration. While true, a missing Syncthing
  // identity is an error to report rather than a reason to create a new one.
  fromLegacy: z.boolean().optional().catch(undefined),
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: 'store.json' },
  shape,
)
