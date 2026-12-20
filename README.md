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
├── _headers                file settings (Netlify / Cloudflare Pages format)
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

## 4. Put it online (GitHub → Pxxl → Namecheap cPanel)

The page is hosted on **Pxxl** from its own GitHub repository, like the API. Its address is a subdomain
of `richbakefoods.com`, which is managed in **Namecheap cPanel**. The examples below use
`download.richbakefoods.com`; swap in the name you chose.

The page can go live before the app file exists. Until `downloads/RichBake-Go.apk` is added, it
dims the download buttons and says "The download isn't ready yet".

### 4.1 Push to GitHub

1. On GitHub, create a new **empty** repository (no README, no .gitignore), for example `richbake-download-page`.
2. From inside `download-page`:

   ```bash
   git init
   git add .
   git commit -m "Download page for RichBake Go"
   git branch -M main
   git remote add origin https://github.com/<your-account>/richbake-download-page.git
   git push -u origin main
   ```

GitHub refuses any single file over 100 MB, and warns above 50 MB. If the app file grows past
100 MB, host it elsewhere (for example GitHub Releases) and point `apkUrl` in `config.js` at it.

### 4.2 Host it on Pxxl

1. In Pxxl, create a new project from the GitHub repository.
2. It is a plain static site: **no install or build command**, and the output folder is the
   repository root (`/` or `.`).
3. Deploy, then open the Pxxl address it gives you to check the page loads.
4. In the project's domain settings, add `download.richbakefoods.com`. Pxxl then shows **two
   records**: a **CNAME** target ending in `.dns.pxxl.app`, and a **TXT** value starting with `pxxl-verify=`.
   Every project and domain gets its own values: never reuse the `api` ones.

### 4.3 Connect the subdomain in Namecheap cPanel

1. Namecheap → **Hosting List** → **Go to cPanel** → **Zone Editor** → `richbakefoods.com` → **Manage**.
2. **+ Add Record → CNAME**
   - **Name:** `download`
   - **Record:** the `….dns.pxxl.app` target from Pxxl
3. **+ Add Record → TXT**
   - **Name:** `_pxxl-challenge.download`
   - **Record:** the `pxxl-verify=…` value from Pxxl
4. Back in Pxxl, click **Verify**. It can take a few minutes up to a few hours for the records to be
   seen. Once verified, Pxxl turns on https.

The finished zone looks like the existing `api` subdomain:

| Name | Type | Record |
|---|---|---|
| `api.richbakefoods.com.` | CNAME | `<api target>.dns.pxxl.app` |
| `_pxxl-challenge.api.richbakefoods.com.` | TXT | `pxxl-verify=<api value>` |
| `download.richbakefoods.com.` | CNAME | `<new target>.dns.pxxl.app` |
| `_pxxl-challenge.download.richbakefoods.com.` | TXT | `pxxl-verify=<new value>` |

> Create the subdomain **only in Zone Editor**. Don't use cPanel's **Subdomains** (or **Domains →
> Create a New Domain**) page: it adds an **A** record pointing at the Namecheap hosting, and a
> CNAME can't share a name with another record. If one was made there by mistake, delete the `A`
> record named `download` in Zone Editor before adding the CNAME.

### 4.4 Check the app file is sent correctly

After the app file is uploaded and deployed, run:

```bash
curl -I https://download.richbakefoods.com/downloads/RichBake-Go.apk
```

The `content-type` line should say `application/vnd.android.package-archive`. If it says something
else (for example `application/octet-stream` or `application/zip`), Pxxl isn't using the `_headers` file.
Look in the Pxxl project settings for custom headers or MIME types and set it for `.apk` files there.
Most Android phones still install from `application/octet-stream`, but test on a phone to be sure.

### Other hosts

The page works on any static host. The repository already includes the file settings for each:

| Host | Settings file |
|---|---|
| Netlify / Cloudflare Pages | `_headers` (Cloudflare Pages limits single files to 25 MB) |
| Vercel | `vercel.json` |
| cPanel / Apache | `.htaccess` |
| Nginx | add the snippet below |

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
4. Commit and push to GitHub. Pxxl redeploys from the push; if it doesn't, click **Redeploy** in the Pxxl project.
5. Tell reps to download from the same link and tap **Update**.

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
