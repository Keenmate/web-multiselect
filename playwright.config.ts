import { definePlaywrightConfig } from '@keenmate/web-components-devkit/playwright';

/**
 * Playwright config for end-to-end tests.
 *
 * Specs live in e2e/ and target dedicated fixture pages under test/*.html. The
 * fixture pages are intentionally separate from the examples-*.html development
 * pages so they stay minimal and focused on the feature under test. baseURL and
 * the `npm run dev` web server come from package.json#kmwc.ports.dev (the devkit
 * preset), so the port can't drift from vite.config / the Makefile.
 *
 * Projects (the preset's): chromium, firefox and webkit at 1440×1024, plus touch-chromium
 * (Pixel 7) and touch-webkit (iPhone 14) for the touch-only `*.touch.spec.ts` — a desktop
 * context reports a fine pointer + hover, so the phone (fullscreen) branch never engages there.
 *
 * Commands:
 *   npm run test:e2e:install   # one-time: download chromium, firefox, webkit binaries
 *   npm run test:e2e           # headless run, chromium + touch-chromium (the publish gate)
 *   npm run test:e2e:all       # every project
 *   npm run test:e2e:ui        # Playwright Test UI (debugging)
 *   npm run test:e2e:headed    # watch the browser do its thing
 */
export default definePlaywrightConfig({ hasTouchProjects: true });
