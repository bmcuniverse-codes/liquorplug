# Liquor Plug NG update

## Deploy on your existing Vercel project

1. Back up the current database. Extract this ZIP and replace the project files in the Git repository connected to Vercel. Keep the same Vercel project, Supabase database, production domain, environment variables and Paystack webhook.
2. In **Vercel → Project → Settings → Environment Variables → Production**, confirm that `PUBLIC_URL` is `https://liquorplug.ng` and `OWNER_EMAIL` is **your existing admin login email**. The update uses that email to move the existing owner account into the Developer workspace; your current password stays the same. Production credentials do not need to be present locally.
3. Push to the production branch. The application applies the upgrade on first start. It preserves current users, saved content, custom images, orders and stock. The sales reset does not run automatically. Do not run the local seed command against your live database for this update.
4. Sign in at `https://liquorplug.ng/account` and open `/developer`. Under **Team access**, create a separate **Owner** for the store. Under **Developer controls**, choose which modules the Owner can use. Store team members use `/admin`.
5. Check a delivery area, a coupon and a Paystack payment in the correct Paystack mode before announcing launch. Keep the existing Paystack webhook URL. The browser normally opens Paystack in a new tab; if it blocks the tab, the saved order shows a direct Paystack button.
6. If you are clearing test sales, review the order count under **Developer controls → Reset sales figures**, then type **RESET SALES**. The reset removes all current orders from the sales totals, operational lists and customer order histories. It retains historical order and payment records, does not issue refunds, and does not alter products or inventory. Use it before taking real orders.

## Where to change things

- **Website editor → Branding:** logo, accent and background colours.
- **Website editor → Motion & offers:** choose Signature, Christmas or New Year, select snow/balloons/confetti, edit both tickers and their speeds, and enable the offer popup. Create the actual coupon under **Coupons** first. The popup only displays while the code is active.
- **Website editor → Social media:** paste full profile URLs and choose top and bottom placement. The WhatsApp button uses **Website editor → Business**. Its number is not printed as storefront text.
- **Coupons:** enter the public coupon code, discount type and amount, and optionally a unit minimum or category. The optional spend minimum supports offers such as ₦2,000 off ₦25,000.
- **Account:** earlier guest orders from the same browser link after matching the checkout email and private order key. For a different device, customers can request an email link.
- **iPhone/iPad:** in Safari, tap Share → Add to Home Screen. For an existing installation, use **Refresh store** or **Apply update** when shown. Older installed copies may need to be opened online in Safari once to pick up this release. Install prompts are browser-dependent.

## Use cPanel email

Yes. Go to **cPanel → Email Accounts → Connect Devices** and copy the secure outgoing mail settings into **Vercel → Environment Variables → Production**:

| Variable | Where to get the value |
| --- | --- |
| `SMTP_HOST` | The secure outgoing server hostname |
| `SMTP_PORT` | The secure SMTP port shown by cPanel (usually 465; use 587 only when your host specifies STARTTLS) |
| `SMTP_USER` | The complete mailbox address |
| `SMTP_PASS` | The mailbox password |
| `SMTP_FROM` | That same mailbox, or an approved sender alias |

Redeploy and test with a password reset or email to recover guest orders. Automatic order emails also need the maintenance scheduler described in `docs/DEPLOYMENT.md`. If the connection times out, check that your hosting provider permits SMTP connections from outside its network.

## Catalogue photo coverage

The catalogue audit found 612 visible live listings. This release bundles 262 branded product photos (261 matched to a live listing), plus collection artwork for 25 categories and 34 brands. The remaining 351 live listings are documented in `docs/PHOTO-COVERAGE.csv`; the update leaves unresolved photos and merchant uploads alone. Manufacturer and retailer photos are illustrative: confirm the shipping packaging and permission to use the photos commercially. Product uploads in the admin can add the Liquor Plug crest and remove a plain background; use a clean packshot for the best result.
