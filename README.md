# RichBake Go download page

A one-page website that sales reps open from a shared link to download and install the
RichBake Go Android app without the Play Store.

It is plain HTML, CSS and JavaScript: no build step, and it can be hosted anywhere that serves files.

```
download-page/
├── index.html              the page
├── assets/
│   ├── js/config.js        ← the only file to change for a new release
│   ├── js/main.js          device check, download, QR code, file-size check
│   ├── js/qrcode.js        QR code library (qrcode-generator 1.4.4, MIT licence)
│   ├── css/styles.css      look and layout (brand guide colours only)
│   └── brand/              logo, icons and the WhatsApp link preview picture
├── downloads/              ← put RichBake-Go.apk here
├── tools/build_images.py   rebuilds icons + link preview from the brand files
├── _headers                file settings for Netlify / Cloudflare Pages
├── vercel.json             file settings for Vercel
└── .htaccess               file settings for Apache / cPanel hosting
```

## What the page does

- **Android phones:** a large **Download for Android** button that starts the download straight away,
  then a message pointing to the install steps.
- **iPhones:** hides the download and explains the app is for Android for now.
- **Computers:** shows a QR code to scan with a phone, plus a **Copy link** button.
- **Facebook / Instagram in-app browsers:** a tip to open the page in Chrome (they can block downloads).
- Reads the file size from the file itself, and shows "The download isn't ready yet" if the file is missing.
- Step-by-step install guide (including the Chrome and Play Protect warnings), updating, and common questions.
- A link preview picture, so the link looks right when shared on WhatsApp.

## 1. Build the Android install file

From `frontend/mobile`:

```bash
eas build -p android --profile apk
```

The `apk` profile is already in `eas.json`. When the build finishes, download the `.apk` from the
link EAS gives you and rename it to `RichBake-Go.apk`.

> Always build new versions from the same Expo account and project. EAS signs every build with the
> same key, which is what lets reps tap **Update** over the old app instead of uninstalling it.

## 2. Put the file in place

Copy `RichBake-Go.apk` into `download-page/downloads/`.

To host the file somewhere else instead (for example cloud storage), set `apkUrl` in
`assets/js/config.js` to its full `https://` link. The size will not be read automatically then, so fill in `size` too.

## 3. Update the settings

Edit `assets/js/config.js`: `version`, `updated`, and your support phone / WhatsApp number.

## 4. Put it online

Any of these work. Upload the whole `download-page` folder.

| Host | How | Notes |
|---|---|---|
| **Netlify** | Drag the folder onto app.netlify.com/drop | `_headers` is picked up automatically. |
| **Cloudflare Pages** | Upload the folder as a direct upload project | `_headers` works. Single files are limited to 25 MB, so host the APK elsewhere if it is larger. |
| **Vercel** | `npx vercel` inside the folder | `vercel.json` is picked up automatically. |
| **cPanel / Apache** | Upload into `public_html` or a subdomain folder | `.htaccess` is picked up automatically. |
| **Nginx** (same server as the API) | Serve the folder as a static site | Add the snippet below. |

A short address such as `https://get.richbakefoods.com` or `https://richbakefoods.com/app` is easiest for reps.

Nginx snippet:

```nginx
location ~* \.apk$ {
    types { application/vnd.android.package-archive apk; }
    add_header Content-Disposition "attachment";
    add_header Cache-Control "no-cache";
}
```

**Why the file settings matter:** if the server sends the APK with the wrong type, some phones
save it as a `.zip` or a text file and it won't install.

**Use https.** Chrome warns more, and the QR code and copy-link features are off, on plain `http`.

## Releasing a new version

1. Raise `version` in `frontend/mobile/app.json`, then build (step 1).
2. Replace `downloads/RichBake-Go.apk` with the new file (keep the same name so the link never changes).
3. Update `version` and `updated` in `assets/js/config.js`.
4. Upload again and tell reps to download from the same link and tap **Update**.

## Preview on your computer

```bash
cd download-page
python -m http.server 8080
```

Open http://localhost:8080. To see the phone view, open your browser's developer tools and
switch on device mode with an Android phone selected (the page checks the device when it loads,
so reload after switching).

## Changing the logo or icons

When the designer sends new brand files, run `python brand-assets/build_brand_assets.py`, copy
`Website/frontend-admin/public/brand/{app-icon,wordmark,wordmark-light}.png` into `assets/brand/`,
then run `python download-page/tools/build_images.py`.

## Privacy

The page has `noindex` set so search engines don't list it, but anyone with the link can download the
app. The app itself still needs a sign-in from the admin.
