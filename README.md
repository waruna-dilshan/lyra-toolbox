# Lyra Toolbox v2.0

<div align="center">

**A lightweight, zero-bloat, modular CLI toolbox built for Termux (Android)**

*Developed by **Lyra Intelligence***

[![Version](https://img.shields.io/badge/Version-2.0-2563EB?style=for-the-badge)](https://github.com/waruna-dilshan/lyra-toolbox/releases)
[![Platform](https://img.shields.io/badge/Platform-Termux%20%2F%20Android-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://termux.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Required-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Included Tools](#included-tools)
- [Installation (Termux)](#installation-termux)
- [Usage](#usage)
- [Optional Modules](#optional-modules)
- [Updating Safely](#updating-safely)
- [Important Warnings & Best Practices](#important-warnings--best-practices)
- [Adding Your Own Custom Tool](#adding-your-own-custom-tool)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Overview

**Lyra Toolbox** is a lightweight, zero-bloat, modular CLI toolbox built for **Termux (Android)** by **Lyra Intelligence**.

It is designed with a clean, mobile-responsive interface and an **auto-discovery plugin architecture** — no gimmicks, no heavy forced downloads, just practical security auditing, system diagnostics, and web utilities.

Everything runs locally on your Android device. Nothing is uploaded anywhere. Tools are small, focused, and can be extended by dropping a single `.js` file into the `tools/` folder.

---

## Features

- **Zero-Bloat Installation** — Installs in seconds using only `git` and `nodejs`. No forced heavy packages like Chromium.
- **Mobile-First CLI UI** — Automatically adapts to your Termux screen width so menus and progress bars stay clean without text wrapping.
- **Auto-Discovery Plugin System** — Drop any valid `.js` tool inside `tools/` and it automatically appears in the interactive menu and CLI commands.
- **Safe Built-In Updater** — Pulls the latest changes from GitHub and automatically restores execute permissions on `bin/lyra.js`.
- **Direct CLI Commands** — Every tool can be run directly (`lyra pass`, `lyra scan <url>`, etc.) without opening the menu.

---

## Included Tools

| Command | Tool Name | Category | Description |
| :--- | :--- | :--- | :--- |
| `lyra pass` | **PassLab v2.0** | `SEC` | Cryptographically secure unique password generator (no-repeats option, character exclusions) and strength/crack-time analyzer. |
| `lyra hash` | **HashAudit** | `SEC` | Offline MD5, SHA-1, SHA-256, and SHA-512 hash generator and file integrity verifier. |
| `lyra sys` | **DeviceAudit** | `SYS` | Deep read-only hardware, SoC, OS build, kernel, RAM, storage, and local network audit. |
| `lyra scan <url>` | **HeaderScan** | `WEB` | Real-time HTTP security headers auditor (HSTS, CSP, X-Frame-Options, and more). |
| `lyra snap <url>` | **LyraSnap** | `WEB` | Mobile full-page screenshot tool *(requires optional Chromium and `puppeteer-core`)*. |

---

## Installation (Termux)

If this is your first time using Termux, follow these exact steps one by one.

### 1. Update Termux & Install Git

```bash
pkg update -y && pkg upgrade -y
pkg install git -y
```

### 2. Clone the Repository

```bash
git clone https://github.com/waruna-dilshan/lyra-toolbox.git
cd lyra-toolbox
```

### 3. Run the Installer

```bash
bash install.sh
```

When prompted, tap **Allow** so Termux can access your storage. This is needed only for saving screenshots with **LyraSnap**.

### 4. Launch Lyra Toolbox

Type this anywhere in Termux:

```bash
lyra
```

---

## Usage

### Interactive Menu

Simply run:

```bash
lyra
```

Enter the number of the tool you want to launch, `U` to update, or `0` to exit.

### Direct CLI Commands

You can also run any module directly without opening the menu:

```bash
lyra pass
lyra hash
lyra sys
lyra scan https://example.com
lyra snap https://example.com
lyra update
```

---

## Optional Modules

These modules are **not installed by default** so the main installation stays fast and lightweight.

### Optional: Enable LyraSnap (Full-Page Screenshots)

To capture full-page mobile screenshots, run these commands once:

```bash
pkg install tur-repo -y && pkg install chromium -y
cd ~/lyra-toolbox
npm install puppeteer-core
```

Screenshots are saved to:

```text
/storage/emulated/0/Download/LyraToolbox/
```

### Optional: Enable Battery Health & Temperature in DeviceAudit

To display battery percentage, health, and temperature inside `lyra sys`:

1. Install the **Termux:API** app from **F-Droid**.
2. Run:

```bash
pkg install termux-api -y
```

---

## Updating Safely

To get the latest tools and fixes, open `lyra` and select **[U] Update**, or run:

```bash
lyra update
```

The updater pulls the latest changes from GitHub and restores execute permissions on `bin/lyra.js` automatically.

---

## Important Warnings & Best Practices

> **Read these before using Lyra Toolbox regularly.**

- **Do NOT manually change file permissions** inside `~/lyra-toolbox` (especially `bin/lyra.js` and `install.sh`). Modifying permissions manually can break the `lyra` command or cause `git pull` conflicts.
- **Avoid running `git pull` as root** or editing core files (`bin/lyra.js`, `lib/ui.js`) directly on your phone unless you know what you are doing — local edits can block automatic updates.
- **Ignore file mode conflicts in Termux.** If Git ever warns about local permission changes on `bin/lyra.js`, run:

  ```bash
  cd ~/lyra-toolbox
  git config core.fileMode false
  ```

- **Password Analyzer Safety:** Never enter your real bank or primary email password into any CLI test tool — use sample words to test strength.

---

## Adding Your Own Custom Tool

Thanks to the auto-discovery plugin engine, you do not need to edit `bin/lyra.js`. Just create a new `.js` file inside `tools/<category>/` (for example, `tools/sec/mytool.js`):

```javascript
module.exports = {
    meta: {
        name: 'MyTool',
        command: 'mytool',
        category: 'SEC',
        desc: 'Short description of your tool'
    },
    run: async (args, ask) => {
        console.log('Hello from MyTool!');
    }
};
```

Next time you run `lyra`, it will automatically appear in the menu and work as:

```bash
lyra mytool
```

---

## Troubleshooting

| Problem | Cause | Fix |
|---|---|---|
| `bash: .../lyra: Permission denied` | Execute permission was lost after a manual update or reset. | Run: `cd ~/lyra-toolbox && chmod +x bin/lyra.js` |
| An update gets stuck | Local edits or permission conflicts block `git pull`. | Run a hard reset: `cd ~/lyra-toolbox && git reset --hard origin/main && chmod +x bin/lyra.js` |
| Git warns about file mode changes | Termux filesystem does not preserve mode bits the same way. | Run: `cd ~/lyra-toolbox && git config core.fileMode false` |
| `lyra snap` fails | Chromium or `puppeteer-core` is not installed. | Follow the [Optional LyraSnap setup](#optional-enable-lyrasnap-full-page-screenshots). |
| Battery info missing in `lyra sys` | Termux:API is not installed. | Install Termux:API from F-Droid and run `pkg install termux-api -y`. |
| Screenshots not saved | Storage permission was not granted. | Re-run `bash install.sh` and tap **Allow** when prompted. |

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**Lyra Toolbox v2.0** — Lightweight, modular CLI toolbox for Termux.

Developed by **Lyra Intelligence**

Built and maintained by **waruna-dilshan**

⭐ If Lyra Toolbox helped you, consider giving the repo a star!

</div>

---
