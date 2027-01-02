import {
  jsdoc,
} from '../src/index.js';
import {
  expect,
} from 'chai';
import {
  Linter,
} from 'eslint';
import {
  parser as typescriptEslintParser,
} from 'typescript-eslint';

/**
 * In Oxlint, a member of a class without a modifier has `accessibility: null`.
 */
const parser = {
  /**
   * @param {string} code
   * @returns {import('eslint').Linter.ESLintParseResult}
   */
  parseForESLint (code) {
    const result = /** @type {import('eslint').Linter.ESLintParseResult} */ (
      typescriptEslintParser.parseForESLint(code)
    );
    const {
      declaration,
    } = /** @type {{declaration: {body: {body: {accessibility?: string|null}[]}}}} */ (
      /** @type {unknown} */ (result.ast.body[0])
    );
    for (const member of declaration.body.body) {
      member.accessibility ??= null;
    }

    return result;
  },
};

describe('Oxlint', () => {
  it('does not take a member of a class without a modifier for a private one', () => {
    const messages = new Linter().verify(`export class Quux {
  foo () {}
  public bar () {}
  private baz () {}
  #qux () {}
  quuz = 1;
  protected corge = 1;
}
`, [
      jsdoc({
        rules: {
          'jsdoc/require-jsdoc': [
            'error', {
              contexts: [
                'PropertyDefinition',
              ],
              publicOnly: true,
              require: {
                ClassDeclaration: true,
                MethodDefinition: true,
              },
            },
          ],
        },
      }),
      {
        languageOptions: {
          parser,
        },
      },
    ], {
      filename: 'a.js',
    });

    expect(messages.map(({
      line,
      message,
    }) => {
      return `${line} ${message}`;
    })).to.deep.equal([
      '1 Missing JSDoc comment.',
      '2 Missing JSDoc comment.',
      '3 Missing JSDoc comment.',
      '6 Missing JSDoc comment.',
    ]);
  });
});
