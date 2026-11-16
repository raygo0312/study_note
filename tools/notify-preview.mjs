import { writeFile } from 'node:fs/promises';

// Live Server watches this file instead of the intermediate build output.
await writeFile(new URL('../live-reload.trigger', import.meta.url), `${Date.now()}\n`);
