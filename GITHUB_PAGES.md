# GitHub Pages Setup

This app is safe to host as a public static site because the site only serves the app shell. Notebook records, note contents, images, and videos are stored in Google Drive through the Cloud Run backend.

Public files include `config.js`, which contains the Google OAuth Client ID and Cloud Run backend URL. These values are public identifiers, not secrets. Drive access happens on the backend through private Cloud Run environment variables.

Record deletion is soft. The app hides deleted records by default, but the record JSON files remain in Google Drive with a `deletedAt` timestamp and can be restored from the app.

## 1. Create the repository

Create a repository named `ZNotebook` under your GitHub account. Replace `YOUR_GITHUB_USERNAME` in the examples with its owner.

```text
https://github.com/YOUR_GITHUB_USERNAME/ZNotebook
```

Choose the repository visibility supported by your GitHub Pages plan.

## 2. Push the local app

From this folder, add your GitHub repository as `origin`:

```powershell
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/ZNotebook.git
git push -u origin main
```

If `origin` already exists, replace it:

```powershell
git remote set-url origin https://github.com/YOUR_GITHUB_USERNAME/ZNotebook.git
git push -u origin main
```

## 3. Enable GitHub Pages

In GitHub:

1. Open the repository.
2. Go to `Settings` > `Pages`.
3. Under `Build and deployment`, choose `Deploy from a branch`.
4. Set branch to `main` and folder to `/ (root)`.
5. Save.

The app URL will usually be:

```text
https://YOUR_GITHUB_USERNAME.github.io/ZNotebook/
```

If you create a user site repository named `YOUR_GITHUB_USERNAME.github.io`, the URL will be:

```text
https://YOUR_GITHUB_USERNAME.github.io/
```

## 4. Update Google OAuth

In your Google OAuth Client, add the GitHub Pages origin under `Authorized JavaScript origins`.

For a project site, use only the origin:

```text
https://YOUR_GITHUB_USERNAME.github.io
```

Do not include the repository path in the authorized origin.

Use the hosted privacy page as the privacy policy URL if Google asks:

```text
https://YOUR_GITHUB_USERNAME.github.io/ZNotebook/privacy.html
```

## 5. Test

Open the GitHub Pages URL, click `Connect Drive`, and sign in with an allowed Google account.

Confirm:

- Records load after reconnecting Drive.
- A second approved user can see the same records.
- Images and videos load after refresh.
- `Sync` pulls changes from another browser.
