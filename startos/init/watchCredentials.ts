import { setGuiPassword } from '../actions/setGuiPassword'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

// A new install has no web interface password, and Syncthing's web interface
// is open without one, so a critical task holds the service until it is set.
// An install updated from StartOS 0.3.5.1 keeps its password and never sees it.
export const watchCredentials = sdk.setupOnInit(async (effects) => {
  const password = await storeJson.read((s) => s.guiPassword).const(effects)

  if (!password) {
    await sdk.action.createOwnTask(effects, setGuiPassword, 'critical', {
      reason: i18n('Create your Syncthing web interface password'),
    })
  }
})
