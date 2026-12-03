// The suite's base test (rulebook testing.md): the devkit's — page-error guard, console capture,
// fixed-clock option — plus this repo's own fixtures. Specs import test / expect from here.
//
// The page-error guard is why this file exists: the compact/partial "no options" crash once
// surfaced only as an uncaught error in a page's init script and the suite stayed green. A test
// that provokes an error on purpose names it: expectPageErrors / expectConsoleErrors (C-TE-17).
import { test as base } from '@keenmate/web-components-devkit/playwright';

export * from '@keenmate/web-components-devkit/playwright';

export const test = base.extend<{}>({});
