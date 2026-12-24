import js from '@eslint/js'
import hooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import ts from 'typescript-eslint'

export default ts.config(
  { ignores: ['dist', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  { files: ['**/*.{ts,tsx}'], extends: [ts.configs.recommended, hooks.configs['recommended-latest']] },
  { files: ['backend/**/*.js', '*.js'], languageOptions: { globals: globals.node }, rules: { 'no-unused-vars': ['error', { ignoreRestSiblings: true }] } },
)
