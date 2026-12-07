# Candlebook Reader

Candlebook Reader is the phone and browser reader for Candlebook drives (offline libraries of Wikipedia,
how-to guides and more). It is a fork of [Kiwix JS PWA](https://github.com/kiwix/kiwix-js-pwa) by the
Kiwix project, licensed under GPL-3.0 (see LICENSE). Changes from upstream: Candlebook name, icons and
colors; plain-language first-run text; openZIM archives open without the trust prompt; several archives
can be opened from one multi-file pick (needed on iPhone and iPad).

The desktop apps (Windows, Mac and Linux, built with Electron, plus the NW.js build for older Windows) carry
the Candlebook Reader name and icons, and check for updates only in this repository's own releases.

Live at https://candlebook.app/reader/ . Netlify builds it from this repository (see netlify.toml). The site
is republished only when a change merged to main has [publish] in its pull request title or commit message
(see candlebook/publish-gate.cjs); other merges and all Deploy Previews cost no Netlify credits.
Candlebook drive content and the Candlebook home page, guides and launchers are separate works and are
not covered by this repository's license.
