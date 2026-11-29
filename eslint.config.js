import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'scaffolding', 'android/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
  {
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react',
              message: 'The domain layer must remain framework-free.',
            },
            {
              name: 'react-dom',
              message: 'The domain layer must remain framework-free.',
            },
          ],
          patterns: [
            {
              group: [
                '../app/**',
                '../../app/**',
                '../../src/app/**',
                'src/app/**',
                '@/app/**',
                '../components/**',
                '../../components/**',
                '../../src/components/**',
                'src/components/**',
                '@/components/**',
                '../features/**',
                '../../features/**',
                '../../src/features/**',
                'src/features/**',
                '@/features/**',
                '../services/**',
                '../../services/**',
                '../../src/services/**',
                'src/services/**',
                '@/services/**',
                '../store/**',
                '../../store/**',
                '../../src/store/**',
                'src/store/**',
                '@/store/**',
              ],
              message:
                'Domain code cannot depend on UI, services, or store modules.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        'window',
        'document',
        'localStorage',
        'indexedDB',
        'navigator',
        'Notification',
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Date',
          property: 'now',
          message: 'Pass time in through a now parameter.',
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: 'Pass time in through a now parameter.',
        },
      ],
    },
  },
)
