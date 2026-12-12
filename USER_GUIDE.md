# ZNotebook User Guide

ZNotebook is a shared lab notebook for organizing experiments, meeting notes, protocols, and other project records. It is intentionally straightforward: the main view is a set of tables, and each table row opens into a rich notebook page.

## Open the App

Use the hosted app:

```text
https://bastenefg.github.io/ZNotebook/
```

Click `Connect Drive`, then sign in with the Google account your admin authorized for the notebook. If you see a message saying your account is not allowed, ask the notebook admin to add that exact email address.

While connecting, a progress message appears below the navigation on phones and computers. You can close the sign-in panel while the notebook loads. Wait for `Drive connected` before editing shared records.

The app reuses a saved Google sign-in while it is valid. If the connection is interrupted, click `Retry connection`; you do not need to choose your account again while that sign-in is valid. If you see `Sign-in expired`, sign in again. A slow or unavailable service shows an error instead of waiting indefinitely.

Connecting opens the existing Drive notebook and retries pending edits made to that notebook when its Drive versions still match. It does not upload unrelated local-only records or demo data. Export a local JSON backup before switching to Drive if you need to retain a separate local notebook.

## Main Notebook View

Choose a section from the row below Search, or use the section menu on smaller screens. `All sections` shows every visible table. Each count follows the active filters. Search and filters remain available in read-only tabs.

Open a record by selecting its title. On a phone, tap the arrow at the end of a row to check additional fields without leaving the list. The notebook follows your device's light or dark appearance.

## Projects and related records

Use the same Project name for related notes, surgeries and antibody references. Choose a project in the filter to narrow all three work areas. Select All projects to see everything again. Open a record and use Related records to find entries by name. The other record will show a link back. Existing entries have no assigned project until someone supplies it.

Open Dashboard for the selected project's activity, record counts, experiment status and sample overview. Use Print to print or save a PDF. Deleted records and sections are excluded. If a record refers to a missing section, open Unassigned to inspect its saved values and choose a destination.

If a settings conflict appears, Sync and use Review settings. Download both versions before returning to the shared configuration and reapplying any changes. No existing record is moved automatically.

Each row is one record. Depending on how the section was configured, columns can include:

- Title
- Start date
- Status
- Outcome
- Labels
- Summary
- Custom fields such as owner, project, batch, instrument, sample, or priority

Search by title, note text, or part of the record ID shown in the first column. Choose `All sections` to search across sections. Use `Sync` to pull the newest version from Drive, especially when several people are editing around the same time.

## Surgery Cards and Collected Samples

Open `Surgeries` from the top navigation. The page has two views:

- `Active surgeries` contains procedures that have not been terminated. Enter a desired endpoint in calendar days when adding or editing a surgery; the app calculates and displays its planned termination date in the active list.
- `Collected samples` contains procedures whose termination and tissue collection have been recorded. Each entry clearly shows the number of calendar days from surgery to collection.

Use `Sort by` in either view to order records by `Date performed` or `Termination date`, then use the adjacent arrow button to switch between latest and earliest dates first. In Active surgeries, termination sorting uses the calculated planned termination date and leaves unscheduled procedures at the end. In Collected samples, it uses the recorded termination date.

Choose `Endpoint range` to group records into `0–7`, `8–14`, `15–28`, and `>28` days. Active surgeries use the planned endpoint; Collected samples use the actual calendar days from surgery to collection. The arrow switches between shortest and longest endpoints first. Missing or invalid durations stay at the end in both directions.

For a new procedure, click `Take picture` on a phone. The app requests the rear camera so you can photograph the completed surgery card immediately. Confirm the photo, add a surgery name, review the surgery date (today is selected by default), enter the desired endpoint in days when known, and add any surgical notes. You can also choose existing photos or use `Add manually` when no card image is available.

Enter the animal's date of birth to see its age on the surgery date, displayed in days and weeks. Changing either date updates the age preview. The birth date must be on or before the surgery date. You can also record `Animal sex (M/F)` and `Surgeon name`; all three fields are optional, so older records can be completed later.

Open a surgery to edit its name, surgery date, animal metadata, surgeon, or notes and to attach more card photos. Active surgeries also allow editing the desired endpoint. Changing the surgery date or endpoint immediately updates the planned termination preview. Click a photo to inspect it at full size.

To remove a surgery created by mistake, open it and click `Delete surgery`. The procedure disappears from its normal list, but its details and photos are retained in Drive. Use `Show deleted` in the corresponding Active surgeries or Collected samples view, open the deleted surgery, and click `Restore surgery` to recover it.

When an active surgery reaches two calendar days before its planned termination date, a reminder appears below the top navigation throughout both Notebook and Surgeries. The reminder also identifies procedures due today or overdue. Click a surgery name to open it, or use the close button to dismiss the currently listed surgery/date reminders on that browser. Newly due surgeries and changed planned dates can still trigger a new reminder.

When the animal is euthanized and tissue is collected, open the active surgery and click `Terminate & collect`. Confirm the termination date (today is selected by default), add termination or collection notes, and attach any relevant photos. Saving moves the procedure to `Collected samples`. Collection details and additional photos can still be added later.

In the collection details, record the inflammation assessment as `Successful`, `Partially successful`, or `Non successful`, and add separate inflammation notes if needed. Leave it as `Not assessed` until an assessment is available. Use `Edit collection details` to update it later.

Open a collected sample to upload histology slides separately from its collection photos. Supported files are PNG, JPEG, WebP, GIF, TIFF, PDF, SVS, NDPI, and MRXS, with a limit of 25 MiB per file. Uploads preserve the original file. PNG, JPEG, WebP, and GIF display previews; use `Download` to retrieve any supported original, including TIFF, PDF, and whole-slide files. For a larger file, choose a smaller slide export.

Use `Export CSV` in either surgery view to download its current records, respecting the search and `Show deleted` setting. The CSV includes birth date, numeric age at surgery in days, sex, surgeon, planned and actual durations, endpoint range, inflammation assessment and notes, and histology slide names and Drive IDs. Empty fields remain empty. Attachment bytes are not included. Search also finds surgeon names, inflammation notes, and slide filenames.

In the hosted app, Drive must be connected before surgery records can be added or edited. This prevents important card photos from remaining only in temporary browser storage.

## IHC/IF Antibody Library

Open `IHC/IF` beside Notebook and Surgeries, then choose `Add antibody`. Enter the target/name, product code, manufacturer, host species, and reactive species. Optional details include a direct product/datasheet link, clone, lot, storage location, and notes.

Save a separate staining protocol for each application or tissue preparation. Each protocol records IHC or IF, the working dilution or concentration with its units, tissue/preparation, antigen retrieval, incubation, and notes. Use `Not yet validated`, `Optimizing`, or `Lab validated` to distinguish reference conditions from ones tested in your lab. The app does not look up or guess concentrations.

Search by product code, target, host, species, or notes. Dilution/concentration and retrieval appear directly in the results. Application and `Lab validated only` filters show only protocols matching both selections. `Copy protocol` copies the saved conditions and product details for pasting into an experiment; if clipboard access is unavailable, a selectable text panel opens.

Open an antibody and choose `Edit antibody` to update it or add another protocol. Choose `Save antibody` to commit the form. In the hosted app, connect Drive before starting an edit; submitted changes use the same local-save and Drive-sync protections as notebook records. Antibodies are included in JSON backups. Deleted antibodies can be recovered with `Show deleted` and `Restore antibody`.

## Create a Record

1. Find the section where the record belongs.
2. Click `New`.
3. Fill in the title and any available fields.
4. Save the record.

New records default to `In progress` and `Pending`, with a `Details` heading and an empty bullet ready for notes.

Click anywhere on a row to open the full detail page.

## Edit a Record Page

The record page works like a standard text editor. You can add formatted text, headings, lists, links, images, and videos.

Common things to add:

- Experimental aim and hypothesis
- Setup notes and protocol changes
- Reagent lots, sample IDs, instrument settings, and analysis links
- Results, images, videos, and interpretation
- Next steps or follow-up questions

The editor saves automatically. `Saving on this device…` means the local save is still in progress. `Saved on this device — waiting for Drive` or `offline` means the record is stored in this browser but has not been confirmed by Drive. `Saved to Drive` means the backend confirmed the record save. Submitted surgery changes use the same protection.

Pending drafts survive navigation and browser reloads. While the notebook is open and your sign-in remains valid, interrupted uploads retry automatically, including when your connection returns or you return to the tab. You can also use `Sync now`. Keep the notebook open until Drive confirms the save before relying on another device; a phone can suspend browser activity when locked or in the background. Keep the device and browser data until Drive confirms the save. If local storage fails, keep the tab open and use `Retry saving` or `Download recovery file`; navigation is paused to protect the edits still in memory.

If `Review drafts` appears, the Drive version changed or the app recovered an older browser copy with no trustworthy Drive revision. Your local draft is preserved. You can download it or save it as a separate recovered record, then compare it with the original. This does not overwrite the original Drive record. Recovery JSON includes existing media references; it is not a full attachment backup.

When two people save changes from the same record version, one save is accepted and the other is kept as a draft for review. The app does not automatically combine their text. Only one notebook tab per browser can edit; another tab shows `This tab is read-only`. After finishing saves in the first tab and closing it, choose `Enable editing` in the other tab to load the current saved copy. Keep browser data intact. An app update may ask you to reload older tabs after saving or downloading their pending work.

## Add Images and Videos

Use the image or video button in the editor toolbar. Uploaded files are stored in the notebook's Drive storage through the backend.

To resize an image, click it and drag the handle at its bottom-right corner. The floating image controls can restore its original size or fit it to the editor width. Image proportions are preserved, and the selected width is saved with the record and used in PDF exports.

For very large videos, upload may take time. If an upload fails, try a smaller file first. If small uploads also fail, tell the admin.

## Statuses, Outcomes, and Labels

Statuses and outcomes are editable lists. Use the plus button next to the status or outcome selector on a record page to add a new option.

Labels are free-form tags. Type a label and add it to the record. Labels are useful for projects, organisms, assays, owners, sample batches, instruments, or analysis stages.

Any authorized app user can currently update notebook structure, including adding sections, columns, statuses, outcomes, and labels.

## Add or Change Sections

Open the gear beside `Dashboard` for notebook options. Choose `Edit labels` to rename built-in labels or `Add section` to create another table. Common section names include

- Meeting notes
- Protocols
- Analysis runs
- Reagent logs
- Sample tracking

When creating a section, choose its starting columns and add any extra columns needed for that table.

Open the three-dot menu beside `New` for `Rename section` and `Delete section`. Deleting a section hides it and its records while retaining them in storage. To recover it, open the gear beside `Dashboard`, enable `Show deleted sections`, then choose `Restore section`.

In the same three-dot menu, choose `Add column` for a new field or `Fields` to rename, move, show or hide fields. You can also open field settings from a column heading. Showing a hidden field restores its original values. A new field has its own identity even if its name matches a previously retired column.

## Export a Record to PDF

Open the record, then click `Export`.

The app opens a simple report view and your browser print dialog. Choose `Save as PDF` as the destination to save the report as a PDF.

## Deleted Records

Deleting a notebook record or surgery hides it from normal lists, but the data is intentionally kept in Drive with a deletion timestamp. Surgery card and collection photos are also retained.

To recover a deleted record:

1. Open the gear beside `Dashboard` and enable `Show deleted records` for notebook records, or choose `Show deleted` in the relevant surgery view.
2. Open the deleted record.
3. Click `Restore` or `Restore surgery`.

Sections use the same recovery principle: deleting one adds a deletion timestamp to the shared configuration while leaving all of its record files untouched. This soft-delete behavior is there to protect the team from accidental deletions.

## Backups

Sync and wait for confirmation before exporting. Use **Backup → Full backup** to save an unencrypted .znb archive of the records on this device and their referenced original attachments. Store it privately outside shared source folders. A warning identifies any externally hosted media. These URLs remain links and may stop working. The archive excludes unreferenced files, server configuration and Drive version history.

**Restore full** checks the archive and replaces this browser’s local notebook after confirmation. Originals are available offline. The shared notebook stays unchanged. Download any new local work before reconnecting to Drive. Never clear browser storage to resolve a pending save.

**Export JSON** saves a smaller snapshot with references to Drive files. **Import JSON** restores the text and structure locally. It cannot supply missing original files. Both restore methods check for pending edits first.

## Collaboration Tips

- Click `Sync` before starting a long editing session.
- Avoid having two people edit the same record at the same time.
- Use labels consistently for projects, assays, organisms, and owners.
- Put final conclusions near the top of long records so they are easy to scan later.
- Do not manually edit the raw Drive files unless the admin asks you to.

## Troubleshooting

If you cannot sign in, make sure you are using the exact Google account the admin authorized.

If the app asks you to reconnect, click `Connect Drive` again.

If connecting shows a message that the notebook storage service cannot be reached, reload the notebook and retry once. If the error persists, ask the notebook admin for the backend health URL and open it in the same browser. A healthy service displays a short JSON response containing `"ok":true`. If that page does not open, temporarily disable a VPN or content blocker, or try another browser or network, then tell the notebook admin.

If a record or image seems missing, click `Sync` and refresh the page.

If an upload fails, try a smaller file. If that also fails, send the admin the error message.

If the app says the backend authorization expired or was revoked, the admin needs to refresh the storage-owner Drive token.
