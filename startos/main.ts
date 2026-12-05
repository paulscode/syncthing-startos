import { T } from '@start9labs/start-sdk'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { uiInterfaceId } from './interfaces'
import { sdk } from './sdk'
import {
  defaultUsername,
  fileBrowserId,
  fileBrowserVolume,
  legacyHome,
  mounts,
  syncHome,
  syncthingHome,
  syncthingUid,
  uiPort,
} from './utils'

/**
 * Runs as root before Syncthing on every start:
 *
 * 1. Adopts the identity (keys, config, database) the StartOS 0.3.5.1 package
 *    kept on File Browser's volume, moving it to Syncthing's own volume, where
 *    it is backed up with Syncthing and no longer visible in File Browser.
 * 2. Refuses to create a new identity for an install that came from 0.3.5.1 but
 *    whose identity cannot be found — a new one would orphan every device and
 *    folder share the user has.
 * 3. Applies the web interface login from store.json. `syncthing generate`
 *    leaves existing keys and settings alone, and creates them on a new install.
 */
const prepareScript = `
set -eu
home='${syncthingHome}'
legacy='${legacyHome}'
uid=${syncthingUid}

mkdir -p '${syncHome}'
chown "$uid:$uid" '${syncHome}'

fresh=0
if [ ! -f "$home/config.xml" ]; then
  if [ -f "$legacy/config.xml" ]; then
    echo "Moving the Syncthing identity from File Browser's storage to Syncthing's own"
    rm -rf "$home" "$home.adopting"
    cp -a "$legacy" "$home.adopting"
    mv "$home.adopting" "$home"
    rm -rf "$legacy"
    rmdir "$(dirname "$legacy")" 2>/dev/null || true
  elif [ "$FROM_LEGACY" = 1 ]; then
    echo "The Syncthing identity from StartOS 0.3.5.1 was not found at $legacy in File Browser's storage." >&2
    echo "Restore File Browser from a backup that contains it, then start Syncthing again." >&2
    exit 1
  else
    fresh=1
  fi
fi

mkdir -p "$home"
chown -R "$uid:$uid" "$home"
printf '%s' "$GUI_PASSWORD" | su-exec "$uid:$uid" env HOME='${syncHome}' \\
  syncthing generate --home="$home" --no-port-probing --gui-user="$GUI_USER" --gui-password=-
rm -f "$home"/.syncthing.tmp.*

if [ "$fresh" = 1 ]; then
  # Decline usage reporting on new installs, as the StartOS 0.3.5.1 package did.
  sed -i 's#<urAccepted>0</urAccepted>#<urAccepted>-1</urAccepted>#' "$home/config.xml"
  # Name this device after the server rather than the container's random
  # hostname; it is the name other devices see when it asks to connect. A new
  # config holds exactly one device with a full 63-character ID: this one.
  sed -i 's#\\(<device id="[A-Z0-9-]\\{63\\}" name="\\)[^"]*"#\\1'"$DEVICE_NAME"'"#' "$home/config.xml"
fi
`

/** The server's `.local` name without the suffix, e.g. `adjective-noun`. */
async function serverName(effects: T.Effects): Promise<string> {
  const host = await sdk.host.getOwn(effects, uiInterfaceId).once()
  const mdns = host?.bindings[uiPort]?.addresses.available.find(
    (a) => a.metadata.kind === 'mdns',
  )?.hostname
  const name = mdns?.replace(/\.local$/, '').replace(/[^A-Za-z0-9.-]/g, '')
  return name || 'StartOS'
}

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Syncthing'))

  // Syncthing stores everything it syncs on File Browser's `data` volume. A File
  // Browser still in its StartOS 0.3.5.1 form has no such volume, and declaring
  // the dependency does not stop this service from starting, so check it here.
  // `.const()` restarts main once File Browser is installed or updated.
  const fileBrowserReady = await sdk
    .getServiceManifest(
      effects,
      fileBrowserId,
      (m) => !!m?.volumes.includes(fileBrowserVolume),
    )
    .const()

  if (!fileBrowserReady) {
    return sdk.Daemons.of(effects).addHealthCheck('file-browser', {
      ready: {
        display: i18n('File Browser'),
        gracePeriod: 0,
        trigger: async function* () {
          yield
        },
        fn: () => ({
          result: 'failure' as const,
          message: i18n(
            'Syncthing keeps its files in File Browser. Install File Browser or FileBrowser Quantum, or update it if it came from StartOS 0.3.5.1, and Syncthing will start.',
          ),
        }),
      },
      requires: [],
    })
  }

  const store = await storeJson.read().const(effects)
  const guiPassword = store?.guiPassword
  if (!guiPassword) {
    // Unreachable in practice: the critical task raised by init blocks starting.
    throw new Error(
      i18n('Run the Set Web Interface Password action before starting.'),
    )
  }

  const subcontainer = sdk.SubContainer.of(
    effects,
    { imageId: 'syncthing' },
    mounts,
    'syncthing-sub',
  )

  return sdk.Daemons.of(effects)
    .addOneshot('prepare', {
      subcontainer,
      exec: {
        command: ['sh', '-c', prepareScript],
        user: 'root',
        env: {
          GUI_USER: store?.guiUsername || defaultUsername,
          GUI_PASSWORD: guiPassword,
          FROM_LEGACY: store?.fromLegacy ? '1' : '0',
          DEVICE_NAME: await serverName(effects),
        },
      },
      requires: [],
    })
    .addDaemon('primary', {
      subcontainer,
      exec: {
        // The upstream entrypoint drops to uid 1000 before running Syncthing.
        command: [
          '/bin/entrypoint.sh',
          '/bin/syncthing',
          'serve',
          `--home=${syncthingHome}`,
          `--gui-address=http://0.0.0.0:${uiPort}`,
          '--no-browser',
          '--no-restart',
          '--no-upgrade',
        ],
        env: { HOME: syncHome },
      },
      ready: {
        display: i18n('Web Interface'),
        fn: () =>
          sdk.healthCheck.checkWebUrl(
            effects,
            `http://localhost:${uiPort}/rest/noauth/health`,
            {
              successMessage: i18n('The web interface is ready'),
              errorMessage: i18n('The web interface is not ready'),
            },
          ),
      },
      requires: ['prepare'],
    })
})
