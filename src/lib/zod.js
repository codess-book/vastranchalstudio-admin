import { z } from 'zod';

// Zod's speed-up builds code from text, which the site's security header (CSP)
// blocks. It works the same without it; this stops it from trying.
z.config({ jitless: true });

export { z };
