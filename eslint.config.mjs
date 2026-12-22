import { defineConfig, globalIgnores } from 'eslint/config';
import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  ...nextCoreWebVitals,
  ...nextTypescript,
  globalIgnores([
    '.claude/worktrees/**',
    '.next/**',
    'out/**',
    '.wrangler/**',
    'build/**',
    'next-env.d.ts',
    'script/**',
  ]),
]);

export default eslintConfig;
