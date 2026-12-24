import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

// The same hooks rules as the apps (react-hooks/set-state-in-effect among them), without Next's rules: this is a library.
export default defineConfig([
  globalIgnores(['node_modules/**']),
  ...tseslint.configs.recommended,
  reactHooks.configs.flat['recommended-latest'],
]);
