# Setup Checklist

Use this checklist for the hosted shared lab notebook when Shared drives are not available.

## 1. Storage-owner Drive folder

- Choose a Google account with Drive storage quota to own the notebook files.
- Prefer a dedicated account used only for ZNotebook storage.
- Create a normal Drive folder for ZNotebook, or share the existing folder with the storage-owner account as **Editor**.
- Copy the folder ID.

## 2. Google Cloud

- Select the Google Cloud project for your deployment.
- Enable Cloud Run, Cloud Build, Artifact Registry, Drive API, and IAM APIs.
- Use the Cloud Run runtime service account for this deployment.

```text
YOUR_BACKEND_SERVICE_ACCOUNT
```

## 3. User sign-in OAuth

- Use the public web OAuth client ID from your Google Cloud project.

```text
YOUR_PUBLIC_GOOGLE_CLIENT_ID
```

- Authorized JavaScript origins:

```text
https://YOUR_GITHUB_USERNAME.github.io
http://localhost:8000
http://localhost:5173
```

## 4. Storage-owner OAuth

- Create a separate OAuth client named `ZNotebook Drive Owner`.
- Type: **Web application**.
- Authorized redirect URI:

```text
http://localhost:8090/oauth2callback
```

- On the OAuth consent screen, set **Publishing status** to **In production** before generating the storage-owner refresh token. Tokens created while the app is in Testing can expire after 7 days.
- From the repository root:

```powershell
cd backend
npm install
$env:DRIVE_OWNER_CLIENT_ID="PASTE_DRIVE_OWNER_CLIENT_ID"
$env:DRIVE_OWNER_CLIENT_SECRET="PASTE_DRIVE_OWNER_CLIENT_SECRET"
npm run create-drive-refresh-token
```

- Sign in as the storage-owner Google account.
- Keep the printed refresh token private.

## 5. Backend deploy

Deploy `backend/` to Cloud Run. Supply your deployment values privately, including the current authorized email list.

```powershell
gcloud run deploy YOUR_SERVICE_NAME `
  --source ./backend `
  --project YOUR_PROJECT_ID `
  --region YOUR_REGION `
  --service-account YOUR_BACKEND_SERVICE_ACCOUNT `
  --allow-unauthenticated `
  --update-env-vars "^~^GOOGLE_CLIENT_ID=YOUR_PUBLIC_GOOGLE_CLIENT_ID~DRIVE_FOLDER_ID=YOUR_DRIVE_FOLDER_ID~ALLOWED_EMAILS=editor@example.org,reviewer@example.org~CORS_ORIGIN=https://YOUR_GITHUB_USERNAME.github.io~DRIVE_OWNER_CLIENT_ID=PASTE_DRIVE_OWNER_CLIENT_ID~DRIVE_OWNER_CLIENT_SECRET=PASTE_DRIVE_OWNER_CLIENT_SECRET~DRIVE_OWNER_REFRESH_TOKEN=PASTE_REFRESH_TOKEN"
```

## 6. Frontend config

`config.js` should contain:

```js
window.DEFINITELY_NOT_NOTION_CONFIG = {
  googleClientId: "YOUR_PUBLIC_GOOGLE_CLIENT_ID",
  backendUrl: "YOUR_CLOUD_RUN_BACKEND_URL",
};
```

## 7. Test before rollout

- Open the hosted app.
- Click `Connect Drive`.
- Sign in with an allowed account.
- Create a test record.
- Upload one image or video.
- Refresh and reconnect.
- Confirm `definitely-not-notion.config.json`, `records/`, and `assets/` exist in Drive.
- Test one non-allowed account and confirm it is rejected.

## 8. Roll out

- Share the hosted app URL.
- Manage app access through `ALLOWED_EMAILS` on Cloud Run.
- Manage raw Drive folder access through Google Drive sharing.
