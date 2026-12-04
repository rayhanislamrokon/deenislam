# Google Play Billing setup

## App and products

The Android package is `com.digitalnexgen.deenislam`. In its Play Console, create the required subscription products and auto-renewing base plans. Activate each base plan and enable the intended regions. The application already has Essential (`essential`), Standard (`standard`) and Pro (`pro`). Use the exact internal plan IDs shown by the existing Premium Plans administration page if you have customized them.

Map every purchasable plan and duration. The existing screen can select 1 to 12 months, but it only opens checkout for durations with a matching, available Google Play base plan. For monthly and yearly, use `months: 1` and `months: 12`. There is no client-generated price or automatic multiplication for Android checkout. The screen reads the price from the matching single-phase Google Play offer. This integration does not sell introductory, installment or multi-phase offers.

The configured Google Play product is `deen_islam_premium` with auto-renewing base plan `monthly` and a one-day grace period configured in Play Console. This product maps to the app's Essential plan for one month. Standard and Pro use `deen_islam_standard` and `deen_islam_pro` respectively, each with the `monthly` base plan. Other durations require additional Play base plans.

## Backend environment

Set these variables in the deployed API process environment or the deployed backend's `server/.env`. Place the JSON credential from Google Cloud project `deen-islam-billing` in a protected directory outside the repository, such as `/opt/deen-islam-secrets/google-play-service-account.json`. Give the API service account read access and use its absolute path in `GOOGLE_APPLICATION_CREDENTIALS`. Keep the file and encryption secret out of app builds, EAS variables and source control.

```dotenv
PLAY_BILLING_PLAN_MAP=[{"planId":"essential","months":1,"productId":"deen_islam_premium","basePlanId":"monthly"},{"planId":"standard","months":1,"productId":"deen_islam_standard","basePlanId":"monthly"},{"planId":"pro","months":1,"productId":"deen_islam_pro","basePlanId":"monthly"}]
PLAY_BILLING_SECRET=REPLACE_WITH_A_STABLE_RANDOM_SECRET_OF_AT_LEAST_32_CHARACTERS
GOOGLE_APPLICATION_CREDENTIALS=/opt/deen-islam-secrets/google-play-service-account.json
PLAY_RTDN_AUDIENCE=https://api.deenislam.app/api/billing/google-play/rtdn
PLAY_RTDN_SERVICE_ACCOUNT=REPLACE_WITH_PUBSUB_PUSH_SERVICE_ACCOUNT_EMAIL
```

Use stable credentials. Workload Identity or another Application Default Credentials mechanism can replace the JSON file. The Play publisher service account needs access to the app in Play Console and permissions to view financial data and orders and to manage orders and subscriptions. Enable the Google Play Android Developer API in its Cloud project. Keep the existing `PLAY_BILLING_SECRET` stable across instances and restarts. Rotation needs migration of encrypted tokens and a plan for previously generated obfuscated account IDs.

MongoDB must support transactions. The API reuses `billing_transactions` and the current Premium account collection. The existing unique provider/transaction index protects purchase ownership and the transaction ID is the SHA-256 digest of the Play token. Stored tokens needed for restoration are encrypted. Verified Google Play subscriptions are projected into their own fields on the same reward account so an unrelated complimentary or paid entitlement is retained. A cancellation keeps entitlement until the Google-verified expiry when Google reports access is still valid.

## VPS deployment with PM2

Run PM2 commands as the OS account that owns the existing PM2 process. Check the process name and working directory with `pm2 describe deenislam-api`. The backend loads `.env` from its working directory. The expected working directory is `/var/www/deenislam/server`.

Transfer the JSON over SSH into a private staging directory (mode `0700`) in your VPS login account's home directory. Never place it under `/var/www`. On the VPS, identify the actual Node process user and primary group, then install the credential. Use the existing deployment service account and group.

```sh
api_pid="$(pm2 pid deenislam-api)"
api_user="$(ps -o user:32= -p "$api_pid" | xargs)"
test -n "$api_user" || exit 1
api_group="$(id -gn "$api_user")"
sudo install -d -o root -g "$api_group" -m 0750 /opt/deen-islam-secrets
sudo install -o "$api_user" -g "$api_group" -m 0600 \
  "$HOME/.deen-key-transfer/google-play-service-account.json" \
  /opt/deen-islam-secrets/google-play-service-account.json
sudo -u "$api_user" test -r /opt/deen-islam-secrets/google-play-service-account.json
```

Edit the deployed backend's `.env` with the values above and keep its permissions restricted to the API user (mode `0600`). The package name is fixed in the backend. The server reads the product and base plan from `PLAY_BILLING_PLAN_MAP`. After verifying the final file is readable, remove the staging copy and restart the existing PM2 process with `pm2 restart deenislam-api --update-env`. Complete credential and purchase verification with a licensed Internal Testing account.

## RTDN

1. Create a Cloud Pub/Sub topic and grant Google Play's notification publisher service account `google-play-developer-notifications@system.gserviceaccount.com` Pub/Sub Publisher on the topic.
2. In Play Console, set the RTDN topic for this app and enable the relevant subscription and voided purchase events.
3. Create an authenticated push subscription to `/api/billing/google-play/rtdn` on the deployed server. Use the configured push service account and exact audience. Grant the Pub/Sub service agent the ability to mint the push ID token as required by Google Cloud.
4. Send Play Console's test notification and verify a successful delivery. Actual purchase notifications are reconciled with Google Play before changing Premium access. Redeliveries are safe.
5. Leave RTDN enabled for timely revocation and renewal. Restore also checks purchases after sign-in, on app foreground, or when the user taps Restore Purchases.

## Internal testing

1. Build a signed Android App Bundle for the same Play app and upload it to an Internal Testing release. Use the correct existing Play upload key if this app already has a released track.
2. Add tester accounts to the track and to Play Console License Testing. Accept the opt-in link and install the testing build from Google Play on an Android device using the tester's Google account.
3. Sign in to Deen Islam, open Deen Premium, select a mapped duration, and confirm the localized price matches Google's checkout.
4. Test cancellation, pending payment, successful acknowledgement, relaunch during checkout, restoration, renewal, cancellation before expiry, account hold, revocation and trying to restore under a different Deen Islam account.
5. Manage plan changes in Google Play. The in-app checkout blocks creating a second known subscription while an existing one is owned. In-app plan replacement needs an explicit proration policy.

Use the Google Play order receipt for actual charged amounts. A subscription status response does not establish the charge for a given order, so the app leaves missing receipt amounts blank. The current endpoint stores one lifecycle row per purchase token, not one financial receipt per renewal.

## Checks

```sh
node --test server/src/play-billing.test.js server/src/coin-rewards.test.js
node --check server/src/index.js
cd app
npx tsc --noEmit
npx expo config --type prebuild
```

- [Google Play subscription lifecycle](https://developer.android.com/google/play/billing/lifecycle/subscriptions)
- [Google Play subscriptions V2 API](https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.subscriptionsv2/get)
- [Authenticated Pub/Sub push](https://cloud.google.com/pubsub/docs/authenticate-push-subscriptions)