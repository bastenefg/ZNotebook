# Setup Checklist

Use this as the practical rollout checklist for the hosted shared lab notebook.

## 1. Drive folder

- Create or reuse the shared ZNotebook Drive folder.
- Share it with lab members as needed.
- Share it with `notebook-runtime@YOUR_PROJECT_ID.iam.gserviceaccount.com` as **Editor**.
- Keep the folder private to the team.

## 2. Google Cloud

- Use project `YOUR_PROJECT_ID`.
- Enable Cloud Run, Cloud Build, Artifact Registry, Drive API, and IAM APIs.
- Create the `znotebook-backend` service account if needed.
- Do not download a service-account key.

## 3. OAuth

- Use the web OAuth Client ID:

```text
YOUR_GOOGLE_WEB_CLIENT_ID
```

- Add authorized JavaScript origins:

```text
https://bastenefg.github.io
http://localhost:8000
http://localhost:5173
```

## 4. Backend deploy

Deploy `backend/` to Cloud Run with:

```powershell
gcloud run deploy znotebook-api `
  --source ./backend `
  --project YOUR_PROJECT_ID `
  --region us-central1 `
  --service-account notebook-runtime@YOUR_PROJECT_ID.iam.gserviceaccount.com `
  --allow-unauthenticated `
  --set-env-vars "^~^GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID~DRIVE_FOLDER_ID=YOUR_DRIVE_FOLDER_ID~ALLOWED_EMAILS=notebook-user-2@example.org,notebook-user-1@example.org,notebook-user-4@example.org,notebook-user-3@example.org~CORS_ORIGIN=https://bastenefg.github.io"
```

## 5. Frontend config

Update `config.js` after Cloud Run returns a URL:

```js
window.DEFINITELY_NOT_NOTION_CONFIG = {
  googleClientId: "YOUR_GOOGLE_WEB_CLIENT_ID",
  backendUrl: "https://YOUR_CLOUD_RUN_URL",
};
```

## 6. Test before rollout

- Open the hosted app.
- Click `Connect Drive`.
- Sign in with an allowed account.
- Create a test record.
- Upload one image or video.
- Refresh and reconnect.
- Confirm `definitely-not-notion.config.json`, `records/`, and `assets/` exist in Drive.
- Test one non-allowed account and confirm it is rejected.

## 7. Roll out

- Share the hosted app URL.
- Manage app access through `ALLOWED_EMAILS` on Cloud Run.
- Manage raw Drive folder access through Google Drive sharing.
