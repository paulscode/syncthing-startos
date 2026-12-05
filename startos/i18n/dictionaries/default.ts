export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'Starting Syncthing': 0,
  'File Browser': 1,
  'Syncthing keeps its files in File Browser. Install File Browser or FileBrowser Quantum, or update it if it came from StartOS 0.3.5.1, and Syncthing will start.': 2,
  'Run the Set Web Interface Password action before starting.': 3,
  'Web Interface': 4,
  'The web interface is ready': 5,
  'The web interface is not ready': 6,

  // interfaces.ts
  'Add devices, share folders and manage Syncthing from your browser': 7,
  'Sync Protocol': 8,
  'Where your other devices connect to sync. Add one of these addresses to this server in Syncthing on those devices.': 9,

  // dependencies.ts
  'Syncthing stores the folders it syncs in File Browser, so you can also reach them there': 10,

  // actions/setGuiPassword.ts, init/watchCredentials.ts
  'Set Web Interface Password': 11,
  'Generate a new random password for the Syncthing web interface': 12,
  'Replaces the current web interface password. Syncthing restarts to apply it.': 13,
  'Web Interface Login': 14,
  'Use these to sign in to the Syncthing web interface. Save the password in a password manager: it is shown only now.': 15,
  Username: 16,
  Password: 17,
  'Create your Syncthing web interface password': 18,

  // actions/deviceInfo.ts
  'Device ID & Addresses': 19,
  "This server's Syncthing device ID, and the addresses your other devices can use to reach it": 20,
  'Syncthing has no device ID yet. Start Syncthing once, then run this action again.': 21,
  'In Syncthing on another device, choose Add Remote Device and enter this device ID. Syncthing usually finds this server on its own; if it does not, edit the device and put one of these addresses under Advanced, Addresses, keeping "dynamic".': 22,
  'Device ID': 23,
  Address: 24,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
