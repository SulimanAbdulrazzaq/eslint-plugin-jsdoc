import {
  parseTypeIfValid,
} from '../jsdocUtils.js';
import {
  countWord,
  findWordIndex,
} from './getReportLocation.js';
import {
  traverse,
} from '@es-joy/jsdoccomment';

/**
 * @param {import('jsdoc-type-pratt-parser').RootResult} ast
 * @param {import('../iterateJsdoc.js').Integer} nodeIndex
 * @returns {string|undefined}
 */
const getNodeValue = (ast, nodeIndex) => {
  /** @type {string|undefined} */
  let value;
  let index = 0;
  traverse(ast, (node) => {
    if (index++ === nodeIndex) {
      ({
        value,
      } = /** @type {import('jsdoc-type-pratt-parser').NameResult} */ (node));
    }
  });

  return value;
};

/**
 * Finds which one of several equal names in a type a node stands for. The parser
 *   gives no reliable positions, so each of them is changed in turn, to see
 *   whether that changes the node.
 * @param {object} args
 * @param {import('../jsdocUtils.js').ParserMode} args.mode
 * @param {import('../iterateJsdoc.js').Integer} args.nodeIndex The index of the
 *   node when traversing the type
 * @param {import('./getReportLocation.js').ReportPart} [args.part] Where the
 *   type is
 * @param {string} [args.textBefore] The text of that part before the type
 * @param {string} args.type
 * @param {string} args.word
 * @returns {import('./getReportLocation.js').WordPosition}
 */
const getTypePosition = ({
  mode,
  nodeIndex,
  part = 'type',
  textBefore = '',
  type,
  word,
}) => {
  const count = countWord(type, word);
  let skip = 0;
  if (count > 1) {
    const ast = /** @type {import('jsdoc-type-pratt-parser').RootResult} */ (parseTypeIfValid(type, mode));
    const value = getNodeValue(ast, nodeIndex);
    skip = Array.from({
      length: count,
    }, (_, idx) => {
      return idx;
    }).findIndex((idx) => {
      const index = findWordIndex(type, word, idx);
      const changed = parseTypeIfValid(
        `${type.slice(0, index)}$${type.slice((/^[\p{L}$_]/v).test(word) ? index : index + word.length)}`, mode,
      );
      return changed && getNodeValue(changed, nodeIndex) !== value;
    });
  }

  return {
    part,
    skip: countWord(textBefore, word) + Math.max(skip, 0),
  };
};

export default getTypePosition;
