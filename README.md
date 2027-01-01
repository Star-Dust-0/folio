This is a personal, modified copy of Folio.

The original app, the design and the idea behind it are by proclus381:
https://github.com/proclus381/folio

All credit for the original work is theirs. This copy adds a few changes for my own use. It is not affiliated with or endorsed by the original author.

## Read it in the browser

https://sun685.github.io/folio/ — nothing to install. It works offline once it has been opened, and everything (books, marks, notes, the reading figures) stays on the device.

## Install on Linux

Each release carries a `.deb` and an `.AppImage`. The commands below take whichever is the newest release, so they keep working when a new one is published.

**The .deb** (Debian, Ubuntu, Mint, Pop!_OS and their relatives):

```sh
url=$(curl -sL https://api.github.com/repos/Sun685/folio/releases/latest | grep -o 'https://[^"]*\.deb' | head -1)
curl -L -o folio.deb "$url"
sudo dpkg -i folio.deb
```

If `dpkg` stops on a missing dependency, finish the install with:

```sh
sudo apt-get install -f
```

**The AppImage** (any distribution, nothing installed):

```sh
url=$(curl -sL https://api.github.com/repos/Sun685/folio/releases/latest | grep -o 'https://[^"]*\.AppImage' | head -1)
curl -L -o Folio.AppImage "$url"
chmod +x Folio.AppImage
./Folio.AppImage
```

The AppImage needs FUSE (`libfuse2` on recent Ubuntu). If it says FUSE is missing, run it unpacked instead:

```sh
./Folio.AppImage --appimage-extract-and-run
```

The assets in the newest release are named `Folio-<version>-linux-amd64.deb`, `Folio-<version>-linux-x86_64.AppImage`, `Folio-<version>-windows-x64.exe` and `Folio-<version>-android.apk`.

## Install on Windows

`Folio-<version>-windows-x64.exe` is the installer. It is not code-signed, so Windows shows a SmartScreen warning the first time it runs: choose "More info", then "Run anyway".

## Install on Android

`Folio-<version>-android.apk` installs directly on Android 7.0+. Download it from the latest release and open the APK (allow installing unknown apps if Android prompts). Everything works offline and stays on the device, and you can open PDF, EPUB, and text files directly in Folio from your file manager.

## Credits

Arabic on the reading page is set in **Thmanyah Serif** by Thmanyah: https://font.thmanyah.com/

The three font files are in `fonts/`, byte for byte as published in the contributor's copy (https://github.com/SssiiiSssii1/folio at `d25edc44`). If the local copy is ever missing, the stylesheet falls back to the same files served from jsDelivr at that pinned commit, and then to the bundled Amiri, so the page never drops to a system serif.
