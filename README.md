# Jira Markdown Link Copier

A simple Chromium extension to copy Jira ticket numbers as embedded markdown links for use in commit descriptions and documentation.

**Available on [Google Chrome Web Store](https://chromewebstore.google.com/detail/ejdaeniffapecgfioodfpadglkgpfkdl?utm_source=item-share-cb)**

## Features

- 📋 **One-Click Copy**: Adds a button next to the Jira ticket number to copy it as a markdown link
- ⌨️ **Keyboard Shortcut**: Use `Ctrl+J` (or `Cmd+J` on Mac) to copy the main format. Both formats can have their own shortcut
- 🔗 **Markdown Format**: Copies in the format `[TICKET-123](https://your-jira.atlassian.net/browse/TICKET-123)`
- 💬 **Link With Ticket Name**: `Shift`+click the button to copy a clickable `TICKET-123: Ticket name` link for Teams, Outlook and other rich text apps
- ⚙️ **Settings**: Turn each format on or off, pick the main one, change the shortcuts and set the ticket name length
- ✅ **Visual Feedback**: Shows a notification when the link is copied successfully

## Installation

1. **Download the latest release**:
   - Go to the [Releases page](https://github.com/Victor-IX/md-jira-number/releases)
   - Download the latest `md-jira-number-vX.X.X.zip` file

2. **Extract the archive**:
   - Extract the ZIP file to a folder on your computer
   - Remember this location (you'll need to keep the files there)

3. **Load the extension in Chrome/Edge**:
   - Open `chrome://extensions/` (or `edge://extensions/`)
   - Enable "Developer mode" (toggle in the top-right corner)
   - Click "Load unpacked"
   - Select the extracted folder containing the extension files

4. **Start using it**:
   - Navigate to any Jira ticket page
   - Look for the 📋 button next to the ticket number
   - Click it or press `Ctrl+J` to copy the markdown link!

> **Note**: Keep the extracted folder on your computer. If you delete it, the extension will stop working and you'll need to reinstall it.

## Development

1. Clone this repository:
   ```bash
   git clone https://github.com/Victor-IX/md-jira-number.git
   cd md-jira-number
   ```

2. Install dependencies (requires Node.js 22.18 or later):
   ```bash
   npm install
   ```

3. Build the extension:
   ```bash
   npm run build
   ```

4. Load the extension in Chrome/Edge:
   - Open `chrome://extensions/` (or `edge://extensions/`)
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist` folder from this project

### Bump Version

Run `npm run bump-version` (requires PowerShell 7) to update the version in `manifest.json`, `package.json` and `package-lock.json`.

## Usage

### Using the Button

1. Navigate to any Jira ticket page (e.g., `https://your-company.atlassian.net/browse/PROJ-123`)
2. Look for the 📋 button next to the ticket number at the top
3. Click the button to copy the markdown link
4. Paste it anywhere you need (Git commits, documentation, etc.)

### Copying a Link for Teams

1. Hold `Shift` and click the 📋 button
2. Paste in Teams or any other app that supports rich text. The result is a clickable link: [TICKET-123: Ticket name](https://your-company.atlassian.net/browse/TICKET-123)

Ticket names longer than 120 characters (configurable) are shortened and end with `…`. Apps that only accept plain text get `TICKET-123: Ticket name - <url>`.

### Using the Keyboard Shortcut

1. While on a Jira ticket page, press `Ctrl+J` (Windows/Linux) or `Cmd+J` (Mac)
2. The main format is copied to your clipboard
3. A notification will confirm the action

### Settings

Click the extension icon in the toolbar, or open the extension's options.

- **Copy formats**: enable the Markdown link, the link with the ticket name, or both. The main one is copied by a click and by the main shortcut. `Shift`+click and the second shortcut copy the other one.
- **Keyboard shortcuts**: one for each format, with `Ctrl`, `Alt` or `Cmd`. The second one is empty by default. Shortcuts reserved by the browser, such as `Ctrl+T`, can't be used.
- **Ticket name**: the maximum length, from 10 to 500 characters.

## Compatibility

- Chromium based browsers (Manifest V3)


## Troubleshooting

### Button doesn't appear
- Make sure a Jira ticket is open, either on its own page or in a card on a board
- Refresh the page. This is needed for Jira tabs that were already open when the extension was installed or updated
- Check if the extension is enabled in `chrome://extensions/`

### Keyboard shortcut doesn't work
- Check the shortcut in the extension settings. A shortcut set earlier in `chrome://extensions/shortcuts` is no longer used
- Make sure the focus is in the Jira page, and refresh tabs that were open before the extension was updated
- Check that the browser or another extension doesn't use the same keys

### Copy fails
- Make sure the page has permission to access the clipboard
- Try clicking the button instead of using the shortcut

## Logo

- Blender 5.0+