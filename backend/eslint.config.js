import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
export default tseslint.config(
  { ignores: ['dist/**', 'coverage/**', 'src/infrastructure/database/prisma/generated/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ['**/*.ts'], languageOptions: { globals: globals.node }, rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }] } },
  { files: ['src/domain/**/*.ts'], rules: { 'no-restricted-imports': ['error', { patterns: [{ group: ['@prisma/client', 'express', '**/infrastructure/**', '**/presentation/**', '**/application/**'], message: 'Domain must be framework independent.' }] }] } },
  { files: ['src/application/**/*.ts'], rules: { 'no-restricted-imports': ['error', { patterns: [{ group: ['@prisma/client', 'express', '**/infrastructure/**', '**/presentation/**'], message: 'Application depends only on domain and contracts.' }] }] } },
  { files: ['src/presentation/**/*.ts'], rules: { 'no-restricted-imports': ['error', { patterns: [{ group: ['@prisma/client', '**/infrastructure/**'], message: 'Controllers and routes may not use Prisma/infrastructure directly.' }] }] } },
);