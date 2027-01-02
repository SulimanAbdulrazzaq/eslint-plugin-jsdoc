import {
  rules,
} from '../src/index.js';
import {
  expect,
} from 'chai';
import {
  Linter,
} from 'eslint';
import {
  parser,
} from 'typescript-eslint';

/**
 * The rule with what ESLint 7 gives it: no `context.languageOptions`, no
 *   `context.sourceCode`, and `getScope` on the context instead of the
 *   `SourceCode`.
 * @param {import('eslint').Rule.RuleModule} rule
 * @returns {import('eslint').Rule.RuleModule}
 */
const asInEslint7 = (rule) => {
  return {
    create (context) {
      const {
        sourceCode,
      } = context;

      const oldSourceCode = Object.create(sourceCode, {
        getScope: {
          value: undefined,
        },
      });

      return rule.create(Object.create(context, {
        getScope: {
          value () {
            return sourceCode.scopeManager.globalScope;
          },
        },
        getSourceCode: {
          value () {
            return oldSourceCode;
          },
        },
        languageOptions: {
          value: undefined,
        },
        sourceCode: {
          value: undefined,
        },
      }));
    },
    meta: rule.meta,
  };
};

describe('ESLint 7', () => {
  const code = `
    /**
     * @param {Missing} a
     * @param {import('eslint').Linter} b
     */
    function quux (a, b) {}
  `;

  for (const [
    ruleName,
    testCase,
  ] of Object.entries({
      'no-undefined-types': {
        code,
        expected: 'The type \'Missing\' is undefined.',
        options: [
          {
            checkUsedTypedefs: true,
          },
        ],
      },
      'no-unnecessary-type-assertion': {
        code: `
          /** @type {string} */
          const a = 'x';
        `,
        expected: 'The @type tag declaring "string" is redundant as TypeScript infers it automatically.',
        languageOptions: {
          parser,
          parserOptions: {
            projectService: {
              allowDefaultProject: [
                '*.js',
              ],
            },
            tsconfigRootDir: import.meta.dirname,
          },
        },
        options: [],
      },
      'prefer-import-tag': {
        code,
        expected: 'Inline `import()` found; prefer `@import`',
        options: [],
      },
      'require-throws': {
        code: `
          /**
           * @throws {Error} Always
           */
          function fail () { throw new Error('x'); }

          /** Saves. */
          function save () { fail(); }
        `,
        expected: 'Missing JSDoc @throws declaration.',
        languageOptions: {
          sourceType: /** @type {const} */ ('script'),
        },
        options: [
          {
            checkLocalCalls: true,
          },
        ],
      },
    })) {
    it(`runs \`${ruleName}\``, () => {
      const messages = new Linter().verify(testCase.code, [
        {
          languageOptions: 'languageOptions' in testCase ? testCase.languageOptions : {},
          plugins: {
            jsdoc: {
              rules: {
                [ruleName]: asInEslint7(
                  /** @type {Record<string, import('eslint').Rule.RuleModule>} */ (
                    rules
                  )[ruleName],
                ),
              },
            },
          },
          rules: {
            [`jsdoc/${ruleName}`]: [
              'error', ...testCase.options,
            ],
          },
        },
      ], {
        filename: 'dummy.js',
      });

      expect(messages.map(({
        message,
      }) => {
        return message;
      })).to.deep.equal([
        testCase.expected,
      ]);
    });
  }
});

describe('defaults in the schemas', () => {
  // ESLint before 9.15 adds these to the options of the user
  it('are the same as in `defaultOptions`', () => {
    for (const [
      ruleName,
      {
        meta,
      },
    ] of Object.entries(rules ?? {})) {
      const schemas = /** @type {{properties?: {[key: string]: {default?: unknown}}}[]} */ (meta?.schema ?? []);
      const defaultOptions = /** @type {{[key: string]: unknown}[]} */ (meta?.defaultOptions ?? []);
      for (const [
        idx,
        options,
      ] of defaultOptions.entries()) {
        for (const [
          name,
          value,
        ] of Object.entries(options)) {
          const property = schemas[idx]?.properties?.[name];
          // ESLint fills in the objects in `defaultOptions` while it runs
          if (property && 'default' in property && typeof property.default !== 'object') {
            expect(property.default, `${ruleName}: ${name}`).to.deep.equal(value);
          }
        }
      }
    }
  });
});
