# Android releases

Android APKs are published as GitHub Release assets. Do not commit APK binaries or signing keys to the source tree.

## One-time signing setup

Create these repository Actions secrets under Settings → Secrets and variables → Actions:

- `ANDROID_KEYSTORE_BASE64`: base64-encoded contents of the private OmniFreq keystore.
- `ANDROID_KEYSTORE_PASSWORD`: keystore password.
- `ANDROID_KEY_ALIAS`: `omnifreq`.
- `ANDROID_KEY_PASSWORD`: key password.

Keep the `.jks` file and its passwords backed up securely. Losing the keystore prevents future APKs from updating existing installs. Never commit the keystore or credentials.

## Publish a release

After the four Actions secrets are configured, push a version tag such as `v0.1.0` to the source branch. The `Android release` workflow builds a signed release APK and attaches it, along with a SHA-256 checksum, to a GitHub Release.

Existing installs signed by earlier ephemeral GitHub Actions debug keys cannot be updated in place. Uninstall those once, install the first persistently signed release, and subsequent releases will update normally.

## Build distinction

The regular Android build workflow remains a debug/test artifact. The signed release workflow is the supported install/update channel.

## First release

The initial signed release is built from the `work/independent-build-2026-12-22` branch and published as `v0.1.0`. Subsequent releases should be triggered by version tags after the bootstrap branch trigger is removed from the workflow.
