import { i18n } from './i18n'
import { sdk } from './sdk'
import { fileBrowserId } from './utils'

export const dependencies = sdk.Dependencies.of().addDependency(
  sdk.Dependency.required(fileBrowserId, {
    description: i18n(
      'Syncthing stores the folders it syncs in File Browser, so you can also reach them there',
    ),
    metadata: {
      title: 'File Browser',
      icon: 'https://raw.githubusercontent.com/Start9Labs/filebrowser-quantum-startos/e936a6c85a97b930b43cad5e9c0dd4898a2df567/icon.svg',
    },
    // The first File Browser release for StartOS 0.4, the one that moves files
    // from 0.3.5.1's `main` volume to `data`. FileBrowser Quantum (`#quantum`)
    // declares it satisfies the unflavored 2.63.23 releases, so either flavor
    // meets this.
    versionRange: '>=2.63.18:0',
    kind: 'exists',
  }),
)
