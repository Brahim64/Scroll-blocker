# Chrome Web Store release checklist

## Listing draft

**Name:** Scroll Blocker

**Short description:** Hide YouTube Shorts and limit Reels on Facebook and
Instagram.

**Detailed description:**

> Scroll Blocker helps you reduce short-form video distractions on supported
> sites.
>
> - **YouTube:** Hide Shorts across YouTube or keep the Shorts player on the
>   one you opened.
> - **Facebook and Instagram:** Hide Reels or keep the Reels player on the one
>   you opened.
>
> Change these options at any time from the extension popup. Your preferences
> are stored locally in Chrome. Page elements are processed in your browser;
> the extension does not send page content or personal information to a
> server.

## Permission explanations

- **Storage:** Saves the user's feature choices and theme preference locally.
- **YouTube site access:** Runs the Shorts filter and lets the service worker
  detect YouTube Short navigation when the user enables that option.
- **Facebook and Instagram site access:** Runs the Reels filtering content
  scripts on those sites and modifies their pages as selected by the user.

The manifest does not request the broad `tabs` permission. The YouTube host
permission is sufficient for the service worker's YouTube URL checks.

## Before submitting

- Host [PRIVACY.md](./PRIVACY.md) at a stable, public HTTPS URL and enter that
  URL in the Store listing. Ensure the listing's privacy disclosures match
  the extension's local-only behavior.
- Add the developer contact/support information in the listing.
- Capture at least one genuine **1280 × 800** screenshot of the extension in
  use. The Chrome Web Store requires a screenshot; do not use mockups that
  misrepresent the product.
- Upload the extension ZIP with the manifest and runtime files at the ZIP
  root. The manifest includes the required 128 × 128 store icon.
- Confirm the listing text, screenshots, permissions, and privacy policy all
  describe the same behavior and features.

## References

- [Chrome Web Store listing guide](https://developer.chrome.com/docs/webstore/cws-dashboard-listing/)
- [Chrome Web Store program policies](https://developer.chrome.com/docs/webstore/program-policies/)
