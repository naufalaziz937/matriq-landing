import vue from 'vue-eslint-parser'
import ts from '@typescript-eslint/parser'
const rules = {
  'no-dupe-keys':'error', 'no-dupe-args':'error', 'no-duplicate-case':'error',
  'no-async-promise-executor':'error', 'no-constant-binary-expression':'error',
  'no-unreachable':'error', 'no-func-assign':'error', 'no-self-assign':'error',
  'no-cond-assign':'error', 'no-unsafe-finally':'error', 'no-sparse-arrays':'error',
  'no-unexpected-multiline':'error', 'no-debugger':'error'
}
export default [
  { ignores:['**/node_modules/**','**/.*/**','dist/**','coverage/**'] },
  { files:['**/*.{js,ts,mjs,cjs}'],languageOptions:{parser:ts},rules },
  { files:['**/*.vue'],languageOptions:{parser:vue,parserOptions:{parser:ts,extraFileExtensions:['.vue']}},rules }
]
