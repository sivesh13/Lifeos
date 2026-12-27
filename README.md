# Life OS | Daily release

A local-first personal dashboard on GitHub Pages. No build step. All files belong at the repository root.

## Install and recover

1. On every device with existing entries, open Settings (under More on phones). Export a backup. Keep the three JSON files separate and private. Do not upload backups to GitHub.
2. Extract the release ZIP. Upload the extracted files together to the Lifeos repository root. Keep all unchanged files. Commit once when ready to publish.
3. Open https://sivesh13.github.io/Lifeos/ online. Refresh once, then close and reopen the tab. Look for Minimum day. Opening the page online once on each device installs offline support in compatible browsers.
4. Existing data stays at lifeos:v1. No conversion is required. One extra recovery slot is saved before reset, import or incoming replacement. Clearing browser storage also clears that slot. For a mistaken restore, immediately choose Settings > Restore previous copy. For a lost device, use your separate downloaded JSON.
5. To undo the release, sign out of sync on each device and export first. Download the previous source at https://github.com/sivesh13/Lifeos/archive/46a8e903b69a6cfd262644f2e7ca02dd57936a0f.zip and upload its original root files over this release. Remove sw.js and sync.js from the repository. Reload online. If necessary unregister the Lifeos service worker without clearing site data. Restore the pre-update JSON only if needed. The old app ignores extra settings. Cloud records remain separate.

## Optional Google sync

Use a dedicated project and trusted devices. No project or keys are bundled. Sync sends the dashboard including health entries to your Firebase project. Signing out leaves local data in the browser. Never share passwords, tokens, service account files or backups.

### Connect each device

1. Export a backup first. Use your usual Chrome or Safari browser, starting on the device with your most up-to-date records. Use Settings > Device sync > Connect Firebase. This release uses the existing Life OS Web registration in Mumbai. Leave billing off.
2. Select Sign in with Google, choose the project owner's verified Google account, then tap Enable sync. Review the email and confirm. Wait for Synced. Repeat on each device separately. No Firebase config paste is needed.
3. Different IDs can produce duplicates. If edits conflict, tap Sync now and choose Keep device or Keep cloud for each record. Cancel leaves the conflict unresolved. One record may include a whole habit history or health day. Keep your exports.
4. Local saves continue offline. When online the app checks after edits, when returning to the tab and approximately once a minute while visible. For immediate refresh choose Sync now. A reset or restore pauses sync on that browser. Re-enabling combines with cloud data again and can bring back missing records. Sign-out leaves data local and binds future sync on that browser to the original account.
5. A single versioned JSON snapshot per user is compared inside a Firestore transaction. Sync stops above 900,000 bytes or if quota, access or validation fails. Check Settings for status. Do not rely on sync as your only backup. No background sync while the app is closed.

## Quick checks

- Phone. Home > Minimum day > Just 2 minutes. Finish after the timer ends. Check the saved minutes and return to Full dashboard. Check More for overlap.
- Laptop. Settings > Sync now. Verify that session in Study. Add a temporary task for today.
- iPad. Settings > Sync now. Find the task, go offline, complete it and reopen the app. Reconnect and sync. Verify completion on the laptop and remove the test task.

## Maintenance

For a new release update the version in index.html and both daily2 references in sw.js together. Only the shell is cached. Firebase loads on demand. Test with disposable browser profiles and private test data. Never commit data exports.

Firebase JavaScript SDK 11.10.0 is distributed unchanged from www.gstatic.com in firebase-app.js, firebase-auth.js and firebase-firestore-lite.js. See Firebase-LICENSE.txt. The import map keeps these modules on the same site. Use a current browser with import map support. Google sign-in and cloud sync still require internet.
