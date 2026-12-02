// Load speed 2: the mini-lessons load in their own chunk in the app (src/content/miniStore.ts); every test file sees
// them loaded, as every screen does.
import { loadMini } from '../src/content/miniStore';

await loadMini();
