# SOLAR Survey Helper

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-0f6b5f)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![License: MIT](https://img.shields.io/badge/License-MIT-f0b429.svg)](LICENSE)

![SOLAR Survey Helper banner](assets/readme-banner.png)

A small Chrome extension for quickly filling radio-button survey pages under `https://solar.feutech.edu.ph/survey/*`.

It is designed for manual review: the extension fills visible choices, but it never clicks `Submit`.

## Features

- Apply one selected rating to all rating questions.
- Choose `5` and optionally fall back to the highest available value when a survey only exposes `1` to `4`.
- Randomize rating answers within a selected numeric range.
- Fill visit-frequency questions separately from rating questions.
- Check the data privacy agreement separately.
- Scope access to SOLAR survey URLs only.
- Leave final submission fully manual.

## Screenshots

![Extension popup mockup](assets/popup-preview.png)

## Install locally

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Enable `Developer mode`.
4. Click `Load unpacked`.
5. Select the repository folder.
6. Open a SOLAR survey page and click the extension icon.

## Usage

1. Open a supported survey page.
2. Click the SOLAR Survey Helper extension icon.
3. Use `Ratings` to apply one value or randomize rating groups.
4. Use `Visit Frequency` for the separate A-to-E visit questions.
5. Use `Privacy` if you want the agreement radio selected.
6. Review the full page yourself, then submit manually if everything is correct.

## Safety notes

- The extension does not submit forms.
- The extension does not collect, store, send, or sync survey answers.
- The extension does not read cookies, local storage, passwords, or browser history.
- The extension only requests access to `https://solar.feutech.edu.ph/survey/*`.

See [PRIVACY.md](PRIVACY.md) for the short privacy statement.

## Development

The extension is plain Manifest V3 HTML, CSS, and JavaScript.

```bash
node --check content.js
node --check popup.js
```

## Project structure

```text
.
├── assets/
│   ├── icon-16.png
│   ├── icon-32.png
│   ├── icon-48.png
│   ├── icon-128.png
│   ├── popup-preview.png
│   └── readme-banner.png
├── content.js
├── manifest.json
├── popup.css
├── popup.html
└── popup.js
```

## License

MIT
