# Deen Islam Android rewarded ads

## Local development

Run the existing Node API with MongoDB, then open the Android development build and go to **Profile → Rewarded Ads & AI Credits**. Expo Go does not contain the AdMob native module. Debug builds use the SDK's official test ad unit. A test ad exercises loading and display without earning AI credits. Use the isolated backend tests to check cryptographic verification and AI credit calculation.

From the repository root, run these checks:

```powershell
node --test server/src/coin-rewards.test.js
cd app
npm run lint
npx tsc --noEmit
npx expo config --type prebuild
```

## Production configuration

1. In AdMob, register the Android app with package ID `com.digitalnexgen.deenislam` and create a dedicated rewarded ad unit. Configure the privacy message for applicable regions.
2. Set `ADMOB_ANDROID_APP_ID` in the Android build environment. Set `EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_AD_UNIT_ID` to that app's rewarded unit. Set `ADMOB_ANDROID_REWARDED_AD_UNIT_ID` to the same unit on the API server.
3. Set the new unit's Server-Side Verification callback to `https://api.deenislam.app/api/ads/admob/ssv`. Deploy the verified API build before enabling the production unit. Keep any legacy unit on its existing callback.
4. Regenerate the Android native configuration through Expo under the intended build environment and verify the merged manifest contains the production AdMob App ID. Some build pipelines reuse an existing Android project. Check the manifest in the resulting artifact before release.
5. Use a MongoDB replica set or sharded cluster with transaction support. On API startup, the existing unique transaction ID index and the mobile daily count index are ensured automatically. Check endpoint authorization and perform a licensed test-device validation before rollout.

Optional server variables are `ADMOB_ADS_REQUIRED` (30), `ADMOB_COINS_PER_BATCH` (5), and `ADMOB_REWARD_TIME_ZONE` (Asia/Dhaka). Live progress has no expiry. Each credited batch starts a 2-minute cooldown. Today's count uses Google's signed completion timestamp in the configured time zone. The API accepts callbacks up to seven days late and five minutes ahead, allowing a verified reward to complete while the app is closed.

The authenticated `GET /api/rewards/summary` returns configuration, progress, and wallet balance. `GET /api/rewards/history` returns recent verified completions and callbacks received during cooldown. One MongoDB transaction updates the existing reward account and inserts the completion and coin credit in the existing event ledger. The legacy reward account and paid premium entitlement fields are retained.

Verified ad rewards are spendable AI credits. Each successful Deen AI answer outside a paid plan consumes one available credit. The existing reward wallet stores the balance, which carries over across days. Existing premium subscriptions continue to use their existing purchase flow.