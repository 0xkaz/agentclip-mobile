# Privacy Policy — AgentClip Mobile

_Last updated: 2026-06-23._

AgentClip Mobile ("the app") is a client for the AgentClip service ("the
service"). This policy explains what data the app and service handle.

## Who we are

- **Service / data controller:** 0xkaz
- **Contact:** hi@0xkaz.com

## Data we collect

| Data                                                                         | Why                                                              | When                                                                 |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------- |
| Google account: email, name, and Google user id (`sub`)                      | To create and identify your account when you sign in with Google | On Google sign-in                                                    |
| API token                                                                    | To authenticate API requests                                     | When you sign in (issued by the service; stored encrypted on-device) |
| Clips: title, content, tags, optional source URL, encrypted flag, timestamps | The core feature — the notes you save                            | When you create or edit a clip                                       |

The app itself contains **no advertising or third-party analytics SDKs** and does
not collect device identifiers for tracking.

## How data is stored and used

- Clips and account data are stored by the AgentClip backend on **Cloudflare**
  (D1 database).
- Clips you mark **encrypted** are encrypted at the field level on the server and
  are never used for semantic search.
- Non-encrypted clips may be processed to generate **search embeddings**
  (Cloudflare Workers AI + Vectorize) so you can search by meaning.
- The on-device API token is stored using the platform secure store
  (iOS Keychain / Android Keystore via `expo-secure-store`).

## Third parties

- **Google** — sign-in (OAuth). See Google's Privacy Policy.
- **Cloudflare** — hosting, database, and AI/vector search for the backend.

We do not sell your data.

## Data retention and deletion

You can **permanently delete your account and all associated data** at any time
from **Settings → Delete account** in the app. This removes your user record,
clips, tags, API tokens, and search index entries from the server and cannot be
undone. You may also revoke individual API tokens from the AgentClip web
dashboard.

## Children

The service is not directed to children under 13 (or the minimum age in your
jurisdiction).

## Changes

We may update this policy; the "Last updated" date will change accordingly.

## Contact

Questions: hi@0xkaz.com.
