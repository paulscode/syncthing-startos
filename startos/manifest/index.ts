import { setupManifest } from '@start9labs/start-sdk'
import { legacyUpdateAlert, long, short } from './i18n'

export const manifest = setupManifest({
  // Must stay `syncthing`: it is the id of the StartOS 0.3.5.1 package this one
  // replaces, and the id is what lets StartOS offer this package as its update.
  id: 'syncthing',
  title: 'Syncthing',
  license: 'MPL-2.0',
  packageRepo: 'https://github.com/paulscode/syncthing-startos',
  upstreamRepo: 'https://github.com/syncthing/syncthing',
  marketingUrl: 'https://syncthing.net/',
  donationUrl: 'https://syncthing.net/donations/',
  description: { short, long },
  preDownloadAlert: {
    message: legacyUpdateAlert,
    // Updates from the StartOS 0.3.5.1 package (1.x) only.
    when: { sourceVersion: '<2' },
  },
  // `main` is also the volume a Syncthing converted from StartOS 0.3.5.1 left its
  // credentials in, so the 0.3.5.1 migration reads it under the same name.
  volumes: ['main'],
  images: {
    syncthing: {
      source: { dockerTag: 'syncthing/syncthing:2.1.7' },
      arch: ['x86_64', 'aarch64'],
    },
  },
})
