# Working on this repository

candlebook.app publishes from `main`, and every publish costs Netlify credits shared with the owner's other sites.

- Never push straight to `main`. Work on a branch and open a draft pull request; its Deploy Preview is free.
- Batch related changes into one pull request rather than several small ones.
- The site goes live only when the owner says so. Only then does the pull request title get `[publish]`
  (see `candlebook/publish-gate.cjs`). A merge without `[publish]` changes `main` but not the live site.
