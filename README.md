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

### Set up once on a laptop

1. Open https://console.firebase.google.com/ and create a project on Spark. Leave Analytics off. Do not link billing or upgrade to Blaze.
2. In Authentication > Get started > Sign-in method, enable Google, choose your support email and save. Under Authentication > Settings > Authorized domains, add sivesh13.github.io without https or a path.
3. In Firestore Database, create the default Standard database in production mode. Choose a nearby region. Never use test mode.
4. In Firestore > Rules, replace the default rules with the following in this dedicated project. Change OWNER_EMAIL only in the console to your exact Google email. Publish the rules. Keep your email out of GitHub.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /lifeos/{uid} {
      function owner() {
        return request.auth != null
          && request.auth.uid == uid
          && request.auth.token.email_verified == true
          && request.auth.token.email == "OWNER_EMAIL";
      }
      allow get: if owner();
      allow create, update: if owner()
        && request.resource.data.keys().hasOnly(['payload'])
        && request.resource.data.payload is string
        && request.resource.data.payload.size() <= 900000;
    }
  }
}
```

5. From Project overview choose the web icon </> (or Project settings > Add app > Web). Register Life OS. Leave Hosting off. Copy the web firebaseConfig object including apiKey, appId and projectId. No code edits or npm installation are needed.

### Connect each device

1. Start on your most up-to-date device. In Life OS > Settings > Device sync, choose Connect Firebase and paste the web config from your own project. Choose Sign in with Google. Verify the displayed email and project before enabling sync. Wait for Synced.
2. Repeat with the same config and Google account on the other devices, one at a time. Do not use private browsing. Permit the Google sign-in popup if needed.
3. Distinct records combine on first connection. Different IDs can produce duplicates even if titles match. On conflicting edits choose Sync now, review both versions and enter 1 for local or 2 for cloud. Cancel leaves the conflict unresolved. The choice applies to the entire record (including a whole habit log or a whole health day). Keep your exports.
4. Local saves continue offline. When online the app checks after edits, when returning to the tab and approximately once a minute while visible. For immediate refresh choose Sync now. A reset or restore pauses sync on that browser. Re-enabling combines with cloud data again and can bring back missing records. Sign-out leaves data local and binds future sync on that browser to the original account.
5. A single versioned JSON snapshot per user is compared inside a Firestore transaction. Sync stops above 900,000 bytes or if quota, access or validation fails. Check Settings for status. Do not rely on sync as your only backup. No background sync while the app is closed.

## Quick checks

- Phone. Home > Minimum day > Just 2 minutes. Finish after the timer ends. Check the saved minutes and return to Full dashboard. Check More for overlap.
- Laptop. Settings > Sync now. Verify that session in Study. Add a temporary task for today.
- iPad. Settings > Sync now. Find the task, go offline, complete it and reopen the app. Reconnect and sync. Verify completion on the laptop and remove the test task.

## Maintenance

For a new release update the version in index.html and both daily1 references in sw.js together. Only the shell is cached. Firebase loads on demand. Test with disposable browser profiles and private test data. Never commit data exports.
