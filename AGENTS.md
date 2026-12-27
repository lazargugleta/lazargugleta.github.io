# Project Guidelines & Agent Instructions

## Design Guidelines
- **Typography-First & Refined Elegance**: Let typography, structural rhythm, and clever whitespace do the heavy lifting (inspired by Frank Chimero, Linus Rogge, Low-Tech Magazine, and Digital Gardens). It should feel like reading a beautifully crafted book.
- **No Flashy Bloat or Heavy Decorations**: Avoid flashy Webflow-style templates, heavy industrial shadows, or unnecessary animation bloat. Prioritize speed, legibility, snappy performance, and clean vanilla CSS.
- **Maintain High Craft**: Sleek, clean, modern, and professional (dark/light theme with subtle gradients, intentional grid layouts, and high-quality image previews).

## Deployment & CI/CD Guidelines
- **GitHub Pages Workflow**: Use explicit GitHub Actions workflows (`.github/workflows/pages.yml`) for deployment to prevent `deployment_queued` timeouts.
- **Two hosts**: `node scripts/stage-site.js` builds `_site`. GitHub Pages and the Netlify mirror (`netlify.toml`) both publish it. Netlify functions are in `netlify/`. The GitHub Pages custom domain is `www.lazargugleta.com`, so `lazargugleta.github.io` redirects to Netlify, which serves all visitors.
- **Delivery**: Push completed changes to a PR branch and merge the tested revision into `main` when checks pass. No extra confirmation is needed. The PR runs the build. The merge triggers deployment.

## Browser Test Runner

- Scroll a target card into view before deriving coordinates for CDP hover tests. New article groups can move existing publisher cards below the viewport; offscreen mouse coordinates do not exercise hover styles.
- When testing hover states on paginated article grids, filter to a category containing the target publisher or navigate to their active page; off-page cards have display: none and report (0, 0) bounding boxes.
- Chrome remote debugging requires a non-default `--user-data-dir`. Use a fresh temporary profile for each browser test run; default profiles can cause CDP startup timeouts in GitHub Actions.

- `package.json` only holds the Netlify function dependency and has no scripts. Before a push, run all four steps from `pages.yml` at the project root in order. Stop on the first failure.

```powershell
node scripts/verify-site.js
node scripts/newsletter-check.js
node --experimental-websocket scripts/browser-check.js
node scripts/stage-site.js
```

- Staging replaces `_site`. Edit the source files and verify that the changed public files appear in `_site`.
- PowerShell does not expand filename globs for `rg`; use `rg -g '*blog*.html'` instead of a positional `blogs*` path.
- Windows Computer Use may report `coordinate input geometry is unavailable` after text-only inspection. Capture a fresh screenshot with accessibility text before retrying the click.
- If `python` opens the Windows Store alias, use the interpreter under `%LOCALAPPDATA%\Programs\Python\` or Node.js for small file-editing scripts.
- CDP keyboard tests must include `text: '\r'` in Enter `keyDown` events to activate native buttons; key codes alone do not produce the default click.
- On Windows, the `apply_patch.bat` wrapper can mangle multiline patches. Pass the patch as a single argument to `codex.exe --codex-run-as-apply-patch` using `ProcessStartInfo.ArgumentList`.
