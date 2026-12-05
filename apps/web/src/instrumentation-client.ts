import { z } from 'zod';

// Runs before any app code in the browser. Zod probes `new Function` on first parse to decide
// whether to compile fast parsers; the production CSP forbids eval, so the probe would be reported
// as a CSP violation on every page. Jitless mode skips the probe and parses without eval.
z.config({ jitless: true });
