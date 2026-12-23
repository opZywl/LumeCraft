[![EN](https://img.shields.io/badge/lang-EN-blue)](SECURITY.md) [![PT-BR](https://img.shields.io/badge/lang-PT--BR-green)](docs/pt-BR/SECURITY.md)

# Security policy

## Supported versions

Only the [latest release](https://github.com/opZywl/LumeCraft/releases/latest) and the `main` branch receive security fixes.

## Reporting a vulnerability

Do not open a public issue. Use one of these private channels:

- the **Report a vulnerability** button in the repository's [Security](https://github.com/opZywl/LumeCraft/security/advisories/new) tab;
- or the email contato@lucas-lima.dev.

Include what happens, how to reproduce it and what the impact is. Reports are reviewed as soon as possible, and you will hear back about the fix.

Do not send QR codes or links from a session that is still open: they carry its key.

## What stays open while the panel is running

| Address | Who can reach it | What it is for |
|---|---|---|
| `127.0.0.1:18440` | Only your PC | Panel |
| Your local IP, port `18443` | Devices on your network | Phone page, over HTTPS |
| `127.0.0.1:18441` (UDP) | Only your PC | Connection with the mod |

- **Key:** every session creates a random key, delivered only through the panel. Without it, a device on your network can open the phone page but cannot control the light. The key stops working when you close the panel's minimized window or, if you started it with npm, when you stop the command with Ctrl+C. Closing the Chrome tab or the game does not end the session. If someone else scanned the QR code, end the session this way and open the panel again to get a new key.
- **Limits:** the phone can only send the values of the light, and the server keeps each one within a fixed range. It does not run commands and only serves the files of its own pages.
- **Panel:** answers only your PC. Another website open in your browser cannot read it or send commands to it.
- **Camera:** the image is analyzed on the phone. Only the position of the aim goes to the PC.
- **Data:** LumeCraft collects nothing. It only uses the internet to download what it needs: dependencies, Gradle, Java 8 and the game.

## Use it on a network you trust

Your own PC creates the HTTPS certificate each time the panel starts, so the browser warns you in every new session. On a network with people you don't trust, someone could answer in place of your PC, and you would see the same warning. That person would get the key and, if you allowed the camera, would see its image.

Exposing port `18443` to the internet, through port forwarding or a tunnel, is not a supported use.

## Out of scope

- The browser warning about the certificate, which is expected.
- Attacks that need a malicious program already running on your PC.
- Flaws in Minecraft, Forge or other mods.
