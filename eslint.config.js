// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

// CLAUDE.md's mechanical rules as lint errors (LR1, docs/decisions.md "Lint").
// Each selector group is exempted only where its rule doesn't apply.

// Times: wall-clock strings, parsed and formatted only in lib/dateTime.
const DATE_SELECTORS = [
  {
    selector: "NewExpression[callee.name='Date'][arguments.length>0]",
    message: 'Parse and format times in lib/dateTime only (CLAUDE.md "Times").',
  },
  {
    selector: "MemberExpression[property.name='toISOString']",
    message: 'No toISOString: times stay wall-clock (CLAUDE.md "Times").',
  },
  {
    selector: "CallExpression[callee.object.name='Date'][callee.property.name='parse']",
    message: 'Parse times in lib/dateTime only (CLAUDE.md "Times").',
  },
];

// Colors are tokens in theme.ts.
const COLOR_SELECTORS = [
  {
    selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]',
    message: 'No hex color: use a ColorPath token from theme.ts.',
  },
];

// Spacing, type and radius values are tokens; 0 is allowed.
const STYLE_KEYS =
  '/^(padding|margin)(Top|Bottom|Left|Right|Horizontal|Vertical|Start|End)?$|^(gap|rowGap|columnGap|fontSize|lineHeight|letterSpacing|borderRadius)$/';
const STYLE_SELECTORS = [
  {
    selector: `Property[key.name=${STYLE_KEYS}] > Literal[value>0]`,
    message: 'No spacing, type or radius literal: use a token from theme.ts.',
  },
];

// Every touchable says what it is and what it does (CLAUDE.md "UI rules").
const A11Y_SELECTORS = [
  {
    selector:
      "JSXOpeningElement[name.name='Pressable']:not(:has(JSXAttribute[name.name='accessibilityRole']))",
    message: 'A Pressable needs accessibilityRole.',
  },
  {
    selector:
      "JSXOpeningElement[name.name='Pressable']:not(:has(JSXAttribute[name.name='accessibilityLabel']))",
    message: 'A Pressable needs accessibilityLabel.',
  },
];

const restrictedSyntax = (...groups) => ['error', ...groups.flat()];

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*"],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
    },
    rules: {
      // No swallowed promise: await it, or `void` a store action that never
      // rejects (CLAUDE.md "Server and state").
      '@typescript-eslint/no-floating-promises': 'error',
      // attributes off: store actions called from the UI never reject, so an
      // onPress returning their promise is safe (docs/decisions.md "Lint").
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { attributes: false } },
      ],
      // A new server status fails every switch that misses it; a default
      // branch doesn't count as covering it.
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: false },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Call the server through lib/apiClient only.' },
      ],
      'no-restricted-syntax': restrictedSyntax(
        DATE_SELECTORS,
        COLOR_SELECTORS,
        STYLE_SELECTORS,
        A11Y_SELECTORS,
      ),
    },
  },
  {
    files: ['src/lib/apiClient.ts'],
    rules: { 'no-restricted-globals': 'off' },
  },
  {
    // expo-audio re-exports its native module as AudioModule; the import
    // plugin reads it as a namespace and misses AudioRecorder. tsc checks the
    // member instead (docs/decisions.md "Lint").
    files: ['src/lib/audio.ts'],
    rules: { 'import/namespace': 'off' },
  },
  {
    // The one place times are parsed, and tests that build fixed instants.
    files: ['src/lib/dateTime.ts', 'src/**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': restrictedSyntax(COLOR_SELECTORS, STYLE_SELECTORS, A11Y_SELECTORS),
    },
  },
  {
    // Where the tokens are defined.
    files: ['src/theme/**/*.ts'],
    rules: {
      'no-restricted-syntax': restrictedSyntax(DATE_SELECTORS, A11Y_SELECTORS),
    },
  },
  {
    // Screens build UI from ui/ only (CLAUDE.md "UI rules").
    files: ['src/screens/**/*.{ts,tsx}', 'src/app/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: [
                'Text',
                'TextInput',
                'Button',
                'TouchableOpacity',
                'TouchableHighlight',
                'ActivityIndicator',
                'RefreshControl',
                'KeyboardAvoidingView',
                'Keyboard',
              ],
              message: 'Use the ui/ primitive; keyboard handling lives in ui/FormScrollView.',
              allowTypeImports: true,
            },
          ],
          patterns: [
            {
              group: ['**/ThemedText', '**/ThemedView', '**/constants/Colors', '**/collapsible'],
              message: 'No Expo template scaffolding: use ui/ and theme.ts.',
            },
          ],
        },
      ],
    },
  },
]);
