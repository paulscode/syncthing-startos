# Syncthing

Syncthing keeps folders in sync between this server and your other devices — phones, laptops, other servers — directly and privately. On StartOS, everything Syncthing syncs is stored in File Browser, so you can also browse, upload and download those files from File Browser or FileBrowser Quantum.

## Documentation

- [Getting Started](https://docs.syncthing.net/intro/getting-started.html) — the basics of devices and folders
- [Syncthing documentation](https://docs.syncthing.net/) — everything else
- [Syncthing forum](https://forum.syncthing.net/) — community help

## What you get on StartOS

- **Web Interface** — where you add devices, share folders and change settings.
- **Sync Protocol** — the address other devices connect to, on port 22000.
- **Storage in File Browser** — new folders go in the `syncthing` folder of File Browser by default.
- **Actions**
  - **Device ID & Addresses** — this server's device ID (with a QR code to scan from your phone) and its addresses.
  - **Set Web Interface Password** — create or replace the web interface password.

## Getting set up

1. Install **File Browser** or **FileBrowser Quantum** if you don't have one. Syncthing will not start without it.
2. Run the **Set Web Interface Password** task and save the username and password in a password manager.
3. Start Syncthing, open the **Web Interface**, and sign in.
4. Run **Device ID & Addresses**. On each of your other devices, open Syncthing, choose **Add Remote Device**, and enter (or scan) this device ID. Then accept the device in this server's web interface.
5. Share a folder from either side and accept it on the other. When this server accepts a folder, keep the suggested path, under `~`, so the files show up in File Browser's `syncthing` folder.

## Connecting from your local network

Other devices usually find this server through Syncthing's global discovery and relays, which works everywhere but can be slower. For direct, faster connections on your local network, edit this server's entry on the other device and, under **Advanced → Addresses**, enter one of the addresses from **Device ID & Addresses**, keeping `dynamic` alongside it, for example `tcp://192.168.1.10:22000, dynamic`. Some devices, including Android phones, cannot use `.local` names; use the IP address there.

## Backups

A StartOS backup of Syncthing saves its identity and settings. The synced files themselves are part of File Browser's backup, so back up both together.
