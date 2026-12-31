# In-App Purchase — setup & testing guide

End-to-end guide for getting the **whoIsLying** store working with real Google
Play Billing, from a fresh checkout through actual sandbox purchases. Written
to be picked up days later — every step has the *why*, not just the *what*.

---

## Reference: the moving parts

| Concept | Value | Where it lives |
|---|---|---|
| Android package name | `com.brenin.whoislying` | `app.json` → `android.package` |
| IAP library | `expo-iap` v4.2.x | `package.json`, `app.json` plugins array |
| Paid SKU — Halloween | `com.brenin.whoislying.halloween_pack` | `data/packs.ts` |
| Paid SKU — Countries | `com.brenin.whoislying.geography_pack` | `data/packs.ts` |
| Paid SKU — Professions | `com.brenin.whoislying.professions_pack` | `data/packs.ts` |
| Free pack ID | `base` | `data/packs.ts` (`isFree: true`) |
| Local cache key | `@purchased_packs` | `context/PurchaseContext.tsx` |
| Required Android permission | `com.android.vending.BILLING` | `AndroidManifest.xml` + `app.json` `android.permissions` |
| EAS project ID | `c2f03e77-0056-4132-af99-493b5c654b96` | `app.json` `extra.eas.projectId` |

**Important**: the SKU IDs in `data/packs.ts` must match **exactly** (case-sensitive) the
product IDs you register in Play Console. A mismatch silently breaks the buy
flow — `fetchProducts` will return fewer items than expected and no error will
fire.

---

## Status overview

| Step | Description | Status |
|---|---|---|
| 1a | Unit tests — happy path (6 tests) | ✅ done |
| 1b | Unit tests — error & edge cases (7 tests) | ✅ done |
| 2 | Dev build verifies native bridge end-to-end | ✅ done |
| 3 | Google Play Console product registration | ✅ done |
| 4 | Sandbox purchase flow on emulator/device | ✅ done |
| 5 | Restore + reinstall scenarios | 🔄 passes on the same account, second account left |
| 6 | Network failures, refunds, retries | 🔄 slow, declined, offline and refund cases pass; interrupted purchase, slow network and cleared Play Store data left |

### Where we stopped (2026-12-31)

Build 26 (0.11.0) is live on the **internal test**, whose only testers are the
developer's own accounts. The closed beta still has build 25, whose store shows real
prices but has none of the fixes in build 26. Its testers are not license testers,
so assume they would pay real money.

Tested on the Pixel 9 emulator (Android 16), with the game installed from the
Play Store and a license tester account. All three packs were bought with
test cards. Halloween was then refunded and locked again, so it can be bought again
for the next test. Results per test case are in `test_plans.md`, Test Plan 15.

**Next, in this order:**

1. The open boxes in Steps 5 and 6. The interrupted purchase can use the refunded
   Halloween pack.
2. The design round. The review is done (`docs/design/review.md`, 20 findings) and the
   new game mode cards are built. Next: the three serious bugs (recording over 50
   seconds locks the round, the store's Buy button is cut off on small phones, the vote
   button covers the last player), then the logo choice
   (`docs/design/icons/icon-options-5.png`), then the other findings and
   `docs/design-fixes.md`, with a QA pass.
3. Small fix for the next build: when the payment window closes, the app reloads
   Google's purchase list, which can lag and miss a payment that just became
   pending. If that reload is applied last, "Payment pending" goes back to "Buy
   now!" until the next refresh. Not seen on screen, and the pack stays locked
   either way. Keep a new pending pack for a few seconds in `applyPurchases`.
4. Merge the older bug fixes (players with the same name, missing translations),
   which are on their own branch, then build again and update the closed beta.

---

## Architecture summary

The IAP integration has three layers. Knowing where each lives saves time
when something breaks.

```
┌──────────────────────────────────────────┐
│ app/store.tsx                            │  React UI (PackCard, Restore)
│  └─ usePurchase() reads context          │
└──────────────────────────────────────────┘
                  │
                  ▼
┌──────────────────────────────────────────┐
│ context/PurchaseContext.tsx              │  State machine + persistence
│  ├─ IAP_AVAILABLE gate (modern + legacy) │
│  ├─ PurchaseContextProviderInner         │   ← only runs in native builds
│  │  ├─ useIAP({ onPurchaseSuccess, ... })│
│  │  ├─ AsyncStorage write on purchase    │
│  │  └─ availablePurchases → owned set    │
│  └─ defaultContextValue                  │   ← used in Expo Go
└──────────────────────────────────────────┘
                  │
                  ▼
┌──────────────────────────────────────────┐
│ expo-iap (native)                        │  Bridge to platform store
└──────────────────────────────────────────┘
                  │
                  ▼
        Google Play Billing  /  StoreKit
```

### Key invariants encoded in the code

1. **Free packs are always owned.** `FREE_PACK_IDS` (derived from `data/packs.ts`)
   is hydrated into the owned set on every mount, no I/O needed.
2. **Paid packs persist via `AsyncStorage`** under the key `@purchased_packs`.
   This is the *only* source of truth between launches — there is no backend.
3. **`finishTransaction` MUST be called** for every successful purchase, even
   for SKUs we no longer ship. Skipping it leaves Android stuck retrying the
   pending purchase on every app launch.
4. **`UserCancelled` is silent end-to-end.** Both `purchasePack` (rejected
   promise) and `onPurchaseError` (callback path) swallow cancels without
   alerts or logs — they're normal user behavior, not failures.
5. **Only `purchaseState: 'purchased'` unlocks a pack.** Delayed payments arrive
   as `'pending'` first. Those stay locked, show "Payment pending", and are not
   finished until the store reports them as paid.
6. **Unacknowledged purchases are finished on launch and on restore.** This
   covers the app closing between payment and `finishTransaction`. Without it
   Google refunds the user after 3 days.
7. **An empty purchase list never relocks a pack by itself.** On Android,
   expo-iap returns `[]` both when the user owns nothing and when the query
   failed. A pack is only relocked when two launches at least an hour apart both
   miss it while the store returns our products. The first miss is saved under
   `@packs_missing_since`; finding the pack again clears it. Restore only adds.
8. **The detection of `IAP_AVAILABLE` tries modern API first**
   (`requireOptionalNativeModule`) and falls back to legacy
   (`NativeModulesProxy`). This keeps the gate working across Expo SDKs.

---

## Step 3 — Play Console setup (done)

You'll need a Google Play Developer account ($25 one-time fee, identity
verification can take 1–2 days). Assuming that's done, work through the
checklist below. They are roughly in dependency order — Play Console enforces
some of these in surprising ways.

### Prerequisites Play Console blocks you on

Some prerequisites need filling out before Play will accept any AAB upload
or unlock the in-app products UI (already met, since the game is live
in closed testing; kept as a reference):

- [ ] App entry exists with package `com.brenin.whoislying`
- [ ] Store listing: short + full description, icon, feature graphic, ≥2 screenshots
- [ ] Content rating questionnaire completed
- [ ] Privacy policy URL (any URL works — a GitHub Pages page saying "we don't
      collect personal data" is fine)
- [ ] Target audience & content (age range, presence of ads, etc.)
- [ ] Data safety form

**Privacy policy** is the most common stumbling block. If you don't have a
real one, put one on GitHub Pages — the URL just needs to exist and resolve.

### Upload the first AAB

The `BILLING` permission is now in `AndroidManifest.xml` and pinned in
`app.json` under `android.permissions`. Build a signed AAB:

```bash
eas build --platform android --profile production
```

EAS will compile and sign the AAB. ~10–15 min for the first build.

When done, download the `.aab` file from the EAS build page, then:

1. **Play Console → Test and release → Testing → Internal testing**
2. **Create new release** → drag the AAB in
3. Fill release notes ("Initial test build" is fine)
4. **Save** (you don't need to roll out — a draft is enough for Play to scan
   the AAB and recognize the BILLING permission)

Wait ~5 min. Play has to scan and index the AAB.

### Create the three in-app products

Navigate to **Monetize → Products → In-app products** (it should now be
unlocked because the uploaded AAB has the BILLING permission).

For **each** of these three SKU IDs:

| SKU ID | Suggested name |
|---|---|
| `com.brenin.whoislying.halloween_pack` | Halloween pack |
| `com.brenin.whoislying.geography_pack` | Countries pack |
| `com.brenin.whoislying.professions_pack` | Professions pack |

For each: set name, description, default language, price (USD 2.99 is the
placeholder in code), then click **Activate**.

**Activate is the critical click.** Inactive products are still hidden from
`fetchProducts`, so the store screen would show no products even though
they "exist" in the console.

### Add license testers

This is a setting of the **developer account**, not of the game:
**Gerenciar conta → Configurações de apps do Google Play → Teste de licença**
(Manage account → License testing). Tick the email list that contains the Google
account signed in on the emulator/device, then **Save**.

License testers can complete the purchase flow against sandbox endpoints
without being charged real money. Skip this step and confirming a purchase
charges a real card.

**Being on a test track does not make purchases free.** Internal and closed
testers pay real money unless they are also license testers. To install the
build, the account must also be on the internal test's tester list and accept
its invitation link. A new release took about 20 minutes to reach the emulator.

---

## Step 4 — sandbox purchase on the emulator

Once Step 3 is fully done, reload the dev build (`r` in Metro). Open the
**Store** screen in the app. If the store can see all your products, pack cards should show the real localized price (e.g. `R$ 14,90`
in BRL, `$2.99` in USD) instead of the placeholder.

### Test checklist for the buy flow

Run through these on the emulator, eyes on the Metro logs:

- [x] **Happy path**: tap a pack → tap **Buy now!** → Google Play sheet appears
      → confirm with the license tester account → sheet closes → pack flips
      to **Owned** (green check) → restart the app → it stays Owned (verifies
      AsyncStorage cache hydration on next launch)
- [x] **Cancel**: tap **Buy now!** → tap **Cancel** in the Play sheet → no
      alert appears → no log line, no warning, pack stays locked
      *(this regression-tests the `UserCancelled` swallow path)*
- [x] **Restore on reinstall**: uninstall the app from the emulator
      (Settings → Apps → uninstall) → reinstall from the Play Store
      → open the Store screen → the pack you bought is already Owned → tap
      header **Restore purchases** → confirm via the modal → "Purchases
      restored" appears
- [x] **Owned pack tap**: tap an Owned pack → no buy sheet appears → the
      "Owned" indicator with checkmark shows on the back face
- [x] **License-test indicator**: the Play sheet should show a test notice and
      test cards — confirms you're not about to charge a real card.
      Afterwards, Order management lists the order as "Test: ..."

---

## Step 5 — restore & reinstall edge cases

Once Step 4's happy path works, exercise the restore-specific paths:

- [x] **Fresh install on a different device** (tested by reinstalling on the
      same emulator):
      account signs in → on app launch, `availablePurchases` should populate
      → ownership restored automatically without the user tapping Restore
- [x] **Restore with no purchases**: a fresh license tester with no prior
      purchases taps Restore → "No purchases found" alert appears → nothing
      changes in ownership (no false positives)
- [ ] **Account-bound, not device-bound**: sign out of the Google account
      and sign in with a different one → launch twice, at least an hour
      apart → previously-owned packs should flip back to locked (entitlements belong to the account, not the device)

---

## Step 6 — network and error edges

- [x] **Pending payment**: buy with "Slow test card, approves after a few
      minutes" → pack stays locked and shows "Payment pending" → unlocks once
      approved. Repeat with the card that declines → pack never unlocks
- [ ] **Interrupted purchase**: confirm a purchase and force-close the app right
      away → reopen → pack is unlocked, and Order management still shows the
      order as not refunded later (test purchases are refunded after ~3 minutes
      if not acknowledged)
- [ ] **Play Store data cleared**: own a pack → clear the Google Play Store
      app's data → relaunch online → pack is still Owned
- [x] **Pending payment in the background**: as above, but leave the app until
      the payment is approved, then return → pack unlocks without a restart
- [x] **Offline launch**: own a pack → airplane mode → force-close and reopen →
      pack is still Owned

These are harder to script — many require deliberate friction:

- [ ] **Airplane mode mid-purchase**: tap Buy → toggle airplane mode while
      the Play sheet is up → confirm → expect an alert ("Purchase failed —
      please try again"). Pack stays locked. No AsyncStorage write happens.
- [x] **Refund**: in Play Console → Order management, issue a refund for
      a sandbox purchase → launch the app twice, at least an hour apart →
      the refunded pack is locked after the second launch.
      *Note: this can take up to 24h to propagate even in sandbox.*
- [ ] **Slow network**: enable a network throttle in the emulator settings
      → exercise buy and restore → confirm `isLoading` stays true during
      the slow request and the UI doesn't double-tap

---

## Tests

```bash
npm test -- __tests__/PurchaseContext.test.tsx
```

Cover both happy and error paths with a mocked
`expo-iap`. See the file header in `__tests__/PurchaseContext.test.tsx`
for the testing philosophy and the rules of thumb.

If you change anything in `PurchaseContext.tsx`, run these first — they'll
catch most regressions before you wait for an EAS build.

---

## Common pitfalls (FAQ)

**Q: `IAP_AVAILABLE: false` in a dev build with expo-iap installed.**
Your `expo-modules-core` is on a newer SDK where `NativeModulesProxy` was
removed. The detection in `PurchaseContext.tsx` already tries
`requireOptionalNativeModule` first. If it still returns false, the
expo-iap plugin probably didn't run during prebuild — either re-run
`expo prebuild` or check that `"expo-iap"` is in `app.json` plugins.

**Q: Products UI in Play Console says "your app needs BILLING permission".**
The AAB you uploaded didn't have `com.android.vending.BILLING` in its
manifest. Verify with `unzip -p path/to/build.aab BundleConfig.pb` or
re-check `android/app/src/main/AndroidManifest.xml`. The permission is
also pinned in `app.json` → `android.permissions` so future prebuilds
keep it.

**Q: The Store shows the placeholder `$2.99` instead of real prices.**
`fetchProducts` returned nothing.
Either (a) the products in Play Console aren't **Active**, (b) the SKU
IDs don't match (case-sensitive) what's in `data/packs.ts`, (c) you
just uploaded the products and Play hasn't propagated them yet — can
take 5–30 min.

**Q: Buy sheet shows "This item isn't available".**
The license tester account doesn't have access to the SKU. Most common
cause: the account isn't a license tester (see "Add license testers") in
Play Console, OR the AAB on the testing track is older than the
products you're trying to buy (rare).

**Q: Owned pack stays locked after reinstall.**
`availablePurchases` returned empty. Usually means the Google account
on the new device isn't the one that bought the pack. Check the active
Google account on the emulator (Settings → Accounts).

**Q: I want to wipe the local owned-packs cache for testing.**
```js
await AsyncStorage.removeItem('@purchased_packs');
```
Or wipe app data via the emulator: Settings → Apps → whoIsLying →
Storage & cache → Clear storage.

---

## Decisions worth knowing

- **`finishTransaction` is called even for unknown SKUs.** Belt-and-suspenders
  protection against Android getting stuck on a pending purchase if a product
  is renamed or removed from the app. Pinned by a test in
  `PurchaseContext.test.tsx`.
- **Owned packs are stored as `pack.id`, not `productId`.** That layer of
  indirection means SKU IDs can change without breaking AsyncStorage
  hydration on existing installs.
- **No backend.** The platform store is the only record of what a user bought.
  After a reinstall, packs come back by themselves on the first launch, and the
  Restore button is the fallback, so it must be discoverable. That's why it lives
  in the header pill on the store screen (and is reinforced by the
  explanatory modal).
