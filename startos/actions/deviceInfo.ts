import { i18n } from '../i18n'
import { syncInterfaceId } from '../interfaces'
import { sdk } from '../sdk'
import { dataMount, syncPort, syncthingHome, syncthingUid } from '../utils'

export const deviceInfo = sdk.Action.withoutInput(
  'device-info',

  async ({ effects }) => ({
    name: i18n('Device ID & Addresses'),
    description: i18n(
      "This server's Syncthing device ID, and the addresses your other devices can use to reach it",
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  async ({ effects }) => {
    const deviceId = await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'syncthing' },
      sdk.Mounts.of().mountVolume({
        volumeId: 'main',
        subpath: null,
        mountpoint: dataMount,
        readonly: true,
      }),
      'device-id',
      async (sub) => {
        const res = await sub.exec(
          ['syncthing', 'device-id', `--home=${syncthingHome}`],
          { user: String(syncthingUid) },
        )
        return res.exitCode === 0 ? res.stdout.toString().trim() : null
      },
    )
    if (!deviceId) {
      throw new Error(
        i18n(
          'Syncthing has no device ID yet. Start Syncthing once, then run this action again.',
        ),
      )
    }

    const host = await sdk.host.getOwn(effects, syncInterfaceId).once()
    // `.local` names first, then IPv4, then IPv6: the order a user should try them.
    const rank = (a: string) =>
      a.includes('.local:') ? 0 : a.includes('[') ? 2 : 1
    const addresses: string[] = (
      host?.bindings[syncPort]?.interfaces[
        syncInterfaceId
      ]?.addressInfo.nonLocal.format('urlstring') ?? []
    ).sort((a, b) => rank(a) - rank(b))

    return {
      version: '1',
      title: i18n('Device ID & Addresses'),
      message: i18n(
        'In Syncthing on another device, choose Add Remote Device and enter this device ID. Syncthing usually finds this server on its own; if it does not, edit the device and put one of these addresses under Advanced, Addresses, keeping "dynamic".',
      ),
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Device ID'),
            description: null,
            value: deviceId,
            masked: false,
            copyable: true,
            qr: true,
            launchable: false,
          },
          ...addresses.map((address) => ({
            type: 'single' as const,
            name: i18n('Address'),
            description: null,
            value: address,
            masked: false,
            copyable: true,
            qr: false,
            launchable: false,
          })),
        ],
      },
    }
  },
)
