# Scroll Blocker

A Chrome extension that helps reduce short-form video distractions on YouTube, Facebook, and Instagram.

## Features

- Hide YouTube Shorts, or allow only the Short opened by the user.
- Hide Facebook and Instagram Reels, or allow only the Reel opened by the user.
- Choose options and a theme from the extension popup.
- Store preferences locally in Chrome.

## Install for development

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode**.
3. Select **Load unpacked** and choose this project folder.
4. Open the extension popup to configure the filters.

After changing extension files, use the reload button on the extension card.

## Project files

- `manifest.json` defines the extension, permissions, and content scripts.
- `background.js` handles extension setup and YouTube Shorts navigation.
- `contentScript.js`, `facebookContentScript.js`, and `instagramContentScript.js` apply the selected filters.
- `popup.html`, `popup.css`, and `popup.js` provide the settings interface.
- `PRIVACY.md` describes the extension's data handling.
- `PUBLISHING.md` contains the Chrome Web Store release checklist.

## Privacy

Settings are saved in Chrome's local extension storage. The extension does not send page content or personal information to a server. See [PRIVACY.md](PRIVACY.md) for details.
