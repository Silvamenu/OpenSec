import tseslint from 'typescript-eslint';
import next from 'eslint-config-next';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'src/generated/**',
      'next-env.d.ts',
      'coverage/**',
      '*.config.mjs',
      '*.config.mts',
    ],
  },
  ...next,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
    },
  },
  // A regra com peso arquitetural: e ela que mantem verdadeira a afirmacao
  // "os analisadores sao independentes" daqui a um ano. Apenas src/net/ pode
  // abrir socket de saida.
  {
    files: ['src/analyzers/**/*.ts', 'src/knowledge/**/*.ts', 'src/scoring/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'node:dns', message: 'Use ctx.dns — analisadores nao abrem sockets.' },
            { name: 'node:dns/promises', message: 'Use ctx.dns.' },
            { name: 'node:tls', message: 'Use ctx.tls.' },
            { name: 'node:net', message: 'Use ctx.http.' },
            { name: 'node:http', message: 'Use ctx.http.' },
            { name: 'node:https', message: 'Use ctx.http.' },
            { name: 'undici', message: 'Use ctx.http.' },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Use ctx.http — o unico ponto de saida e SafeHttpClient.' },
      ],
    },
  },
  {
    files: ['**/*.test.ts', '**/*.test.tsx', 'tests/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
    },
  },
  prettier,
);
