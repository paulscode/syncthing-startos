import { i18n } from './i18n'
import { sdk } from './sdk'
import { syncPort, uiPort } from './utils'

// Host and interface ids match the StartOS 0.3.5.1 package's interface ids.
export const uiInterfaceId = 'main'
export const syncInterfaceId = 'sync-listening'

export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const uiOrigin = await sdk.MultiHost.of(effects, uiInterfaceId).bindPort(
    uiPort,
    { protocol: 'http' },
  )
  const ui = sdk.createInterface(effects, {
    name: i18n('Web Interface'),
    id: uiInterfaceId,
    description: i18n(
      'Add devices, share folders and manage Syncthing from your browser',
    ),
    type: 'ui',
    masked: false,
    schemeOverride: null,
    username: null,
    path: '',
    query: {},
  })
  const uiReceipt = await uiOrigin.export([ui])

  // Syncthing's own TLS protocol on TCP 22000: other devices connect here.
  const syncOrigin = await sdk.MultiHost.of(effects, syncInterfaceId).bindPort(
    syncPort,
    {
      protocol: null,
      preferredExternalPort: syncPort,
      addSsl: null,
      secure: { ssl: true },
    },
  )
  const sync = sdk.createInterface(effects, {
    name: i18n('Sync Protocol'),
    id: syncInterfaceId,
    description: i18n(
      'Where your other devices connect to sync. Add one of these addresses to this server in Syncthing on those devices.',
    ),
    type: 'p2p',
    masked: false,
    schemeOverride: { ssl: 'tcp', noSsl: 'tcp' },
    username: null,
    path: '',
    query: {},
  })
  const syncReceipt = await syncOrigin.export([sync])

  return [uiReceipt, syncReceipt]
})
