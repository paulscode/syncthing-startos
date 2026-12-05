import { utils } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { defaultUsername, randomPassword } from '../utils'

export const setGuiPassword = sdk.Action.withoutInput(
  'set-gui-password',

  async ({ effects }) => ({
    name: i18n('Set Web Interface Password'),
    description: i18n(
      'Generate a new random password for the Syncthing web interface',
    ),
    warning: (await storeJson.read((s) => s.guiPassword).const(effects))
      ? i18n(
          'Replaces the current web interface password. Syncthing restarts to apply it.',
        )
      : null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  async ({ effects }) => {
    const password = utils.getDefaultString(randomPassword)
    const username =
      (await storeJson.read((s) => s.guiUsername).once()) || defaultUsername

    // main.ts reads the store with .const(), so this restarts Syncthing, which
    // applies the new password before the web interface comes back up.
    await storeJson.merge(effects, {
      guiUsername: username,
      guiPassword: password,
    })

    return {
      version: '1',
      title: i18n('Web Interface Login'),
      message: i18n(
        'Use these to sign in to the Syncthing web interface. Save the password in a password manager: it is shown only now.',
      ),
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Username'),
            description: null,
            value: username,
            masked: false,
            copyable: true,
            qr: false,
            launchable: false,
          },
          {
            type: 'single',
            name: i18n('Password'),
            description: null,
            value: password,
            masked: true,
            copyable: true,
            qr: false,
            launchable: false,
          },
        ],
      },
    }
  },
)
