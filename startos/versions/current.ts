import { IMPOSSIBLE, VersionInfo, YAML } from '@start9labs/start-sdk'
import * as fs from 'fs/promises'
import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'
import { defaultUsername } from '../utils'

const { main } = sdk.volumes

export const current = VersionInfo.of({
  version: '2.1.7:0',
  releaseNotes: {
    en_US: `Syncthing for StartOS 0.4, updated to Syncthing 2.1.7.

- Your device ID, folders, devices and web interface login carry over from the StartOS 0.3.5.1 package. Synced files stay where they were, in File Browser.
- Syncthing now requires File Browser or FileBrowser Quantum to be updated for StartOS 0.4. Until it is, Syncthing waits and its health check says what to do.
- Syncthing 2 converts its database on first start, which can take a while for large folders.
- New actions: Device ID & Addresses, and Set Web Interface Password.

Full upstream release notes: https://github.com/syncthing/syncthing/releases/tag/v2.1.7`,
    es_ES: `Syncthing para StartOS 0.4, actualizado a Syncthing 2.1.7.

- Tu ID de dispositivo, carpetas, dispositivos y el inicio de sesión de la interfaz web se conservan del paquete de StartOS 0.3.5.1. Los archivos sincronizados siguen donde estaban, en File Browser.
- Syncthing ahora requiere que File Browser o FileBrowser Quantum estén actualizados para StartOS 0.4. Hasta entonces, Syncthing espera y su comprobación de estado indica qué hacer.
- Syncthing 2 convierte su base de datos en el primer inicio, lo que puede tardar con carpetas grandes.
- Nuevas acciones: ID de dispositivo y direcciones, y Establecer contraseña de la interfaz web.

Notas completas de la versión: https://github.com/syncthing/syncthing/releases/tag/v2.1.7`,
    de_DE: `Syncthing für StartOS 0.4, aktualisiert auf Syncthing 2.1.7.

- Ihre Geräte-ID, Ordner, Geräte und die Anmeldung der Weboberfläche werden aus dem Paket für StartOS 0.3.5.1 übernommen. Synchronisierte Dateien bleiben, wo sie waren: in File Browser.
- Syncthing setzt jetzt voraus, dass File Browser oder FileBrowser Quantum für StartOS 0.4 aktualisiert ist. Bis dahin wartet Syncthing, und seine Zustandsprüfung sagt, was zu tun ist.
- Syncthing 2 konvertiert beim ersten Start seine Datenbank, was bei großen Ordnern eine Weile dauern kann.
- Neue Aktionen: Geräte-ID und Adressen sowie Passwort der Weboberfläche festlegen.

Vollständige Versionshinweise: https://github.com/syncthing/syncthing/releases/tag/v2.1.7`,
    pl_PL: `Syncthing dla StartOS 0.4, zaktualizowany do Syncthing 2.1.7.

- Twój identyfikator urządzenia, foldery, urządzenia i dane logowania do interfejsu webowego zostają przeniesione z pakietu dla StartOS 0.3.5.1. Zsynchronizowane pliki pozostają tam, gdzie były — w File Browser.
- Syncthing wymaga teraz, aby File Browser lub FileBrowser Quantum był zaktualizowany do StartOS 0.4. Do tego czasu Syncthing czeka, a jego test kondycji mówi, co zrobić.
- Syncthing 2 przy pierwszym uruchomieniu konwertuje swoją bazę danych, co przy dużych folderach może chwilę potrwać.
- Nowe akcje: Identyfikator urządzenia i adresy oraz Ustaw hasło interfejsu webowego.

Pełne informacje o wydaniu: https://github.com/syncthing/syncthing/releases/tag/v2.1.7`,
    fr_FR: `Syncthing pour StartOS 0.4, mis à jour vers Syncthing 2.1.7.

- Votre identifiant d’appareil, vos dossiers, vos appareils et la connexion à l’interface web sont repris du paquet pour StartOS 0.3.5.1. Les fichiers synchronisés restent où ils étaient, dans File Browser.
- Syncthing exige désormais que File Browser ou FileBrowser Quantum soit mis à jour pour StartOS 0.4. D’ici là, Syncthing attend et son contrôle de santé indique quoi faire.
- Syncthing 2 convertit sa base de données au premier démarrage, ce qui peut prendre un moment pour de gros dossiers.
- Nouvelles actions : Identifiant d’appareil et adresses, et Définir le mot de passe de l’interface web.

Notes de version complètes : https://github.com/syncthing/syncthing/releases/tag/v2.1.7`,
  },
  migrations: {
    // From the StartOS 0.3.5.1 package (1.27.6:0 and earlier). Its `main` volume
    // holds only the web interface login and status files; the Syncthing
    // identity itself lives on File Browser's volume and is adopted by main.ts
    // on the first start, once File Browser has been updated too.
    up: async ({ effects }) => {
      const legacy: { username?: unknown; password?: unknown } | undefined =
        await fs
          .readFile(main.subpath('start9/config.yaml'), 'utf-8')
          .then(YAML.parse, () => undefined)

      if (legacy) {
        await storeJson.merge(effects, {
          guiUsername:
            typeof legacy.username === 'string' && legacy.username
              ? legacy.username
              : defaultUsername,
          guiPassword:
            typeof legacy.password === 'string' && legacy.password
              ? legacy.password
              : undefined,
          fromLegacy: true,
        })
      }

      for (const leftover of ['start9', 'health-version', 'health-web']) {
        await fs.rm(main.subpath(leftover), { recursive: true, force: true })
      }
    },
    down: IMPOSSIBLE,
  },
})
