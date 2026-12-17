# Security & Privacy Policy

## Local-First Privacy Boundary

`low-friction-meals` is designed so your household fridge inventory, grocery receipts, and cooking notes stay **100% on your own machine or browser**:

- **Zero Telemetry & Zero External Network Calls**: The standalone dashboard (`docs/index.html`) bundles all CSS, TypeScript output, and built-in recipe metadata inline. It loads no external CDNs, fonts, analytics scripts, or remote APIs.
- **Browser Storage Only**: Blank Kitchen Mode, custom fridge items, personal tweak notes, favorites, and custom video URLs are stored strictly in your browser's `localStorage` (`lfm_*` keys) and can be exported/cleared anytime.
- **Gitignored Personal Directories**: `local_data/`, `data/`, `inbox/`, and `outputs/` are excluded in `.gitignore` so personal `home-ledger-harness` receipts are never accidentally committed.

---

## Secure Coding Expectations

- **HTML Escaping**: All user-editable strings (custom dish titles, creator names, tweak notes, fridge item names, receipt product names, and video URLs) must pass through `escapeHtml()` in [`web/src/components.ts`](./web/src/components.ts) before DOM insertion.
- **URL Validation**: Custom video links must remain `http://` or `https://` URLs with `rel="noopener noreferrer"` on external anchors.
- **Graceful Browser Capability Handling**: Features like `navigator.wakeLock?.request('screen')` and `navigator.clipboard` must degrade gracefully without throwing unhandled promise rejections or breaking core cooking views.

---

## Reporting a Vulnerability

If you discover a security issue (for example, an XSS vector in `web/src/` via imported receipt/shelf JSON or a path-handling issue in `src/low_friction_meals/`):

1. **Please do not open a public GitHub issue with exploit details** if the vulnerability could affect other users running `docs/index.html` locally or via GitHub Pages.
2. Instead, open a private security advisory on GitHub (`Security` → `Advisories` → `New draft security advisory` in `Liyuk/low-friction-meals`) or contact the maintainer directly via GitHub profile links.
3. Include minimal reproduction steps, affected file(s), and version (`v2.1.0` or commit SHA). We aim to acknowledge reports within 72 hours and ship a verified fix promptly.
