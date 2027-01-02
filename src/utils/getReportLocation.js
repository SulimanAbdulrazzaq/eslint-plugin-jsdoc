/**
 * @typedef {'tag'|'type'|'name'|'description'} ReportPart
 */

/**
 * @typedef {Pick<import('comment-parser').Line, 'tokens'>[]} TagSource The lines
 *   of a tag
 */

/**
 * @typedef {object} WordPosition Where a word is, as the same one may be in other
 *   places, too
 * @property {ReportPart} [part] The part of the tag, if it is not the one of the
 *   rule
 * @property {import('../iterateJsdoc.js').Integer} [line] The line of the tag, or
 *   else of the block
 * @property {import('../iterateJsdoc.js').Integer} [skip] How many equal words are
 *   before it, in that part or line
 */

/**
 * The tokens of a line after its indentation, in order
 */
const tokenNames = /** @type {const} */ ([
  'delimiter', 'postDelimiter', 'tag', 'postTag', 'type', 'postType', 'name', 'postName', 'description',
]);

/**
 * Finds a word which is not a part of a longer one.
 * @param {string} text
 * @param {string} word
 * @returns {number}
 */
const indexOfWord = (text, word) => {
  // The name of a tag may have a hyphen
  const nextCharacter = (/^\{?@/v).test(word) ? /^[\p{L}\p{N}$_\-]/v : /^[\p{L}\p{N}$_]/v;

  let index = text.indexOf(word);
  while (
    index !== -1 && (
      (/^[\p{L}\p{N}$_]/v).test(word) && (/[\p{L}\p{N}$_]$/v).test(text.slice(0, index)) ||
      (/[\p{L}\p{N}$_]$/v).test(word) && nextCharacter.test(text.slice(index + word.length))
    )
  ) {
    index = text.indexOf(word, index + 1);
  }

  return index;
};

/**
 * Finds a word after some equal ones.
 * @param {string} text
 * @param {string} word
 * @param {import('../iterateJsdoc.js').Integer} skip How many of them to skip
 * @returns {import('../iterateJsdoc.js').Integer}
 */
export const findWordIndex = (text, word, skip) => {
  let index = indexOfWord(text, word);
  for (let count = 0; count < skip && index !== -1; count++) {
    const end = index + word.length;
    const next = indexOfWord(text.slice(end), word);
    index = next === -1 ? -1 : end + next;
  }

  return index;
};

/**
 * @param {string} text
 * @param {string} word
 * @returns {import('../iterateJsdoc.js').Integer}
 */
export const countWord = (text, word) => {
  let count = 0;
  while (findWordIndex(text, word, count) !== -1) {
    count++;
  }

  return count;
};

/**
 * @param {import('@es-joy/jsdoccomment').JsdocInlineTagNoType & {
 *   start?: import('../iterateJsdoc.js').Integer
 * }} inlineTag `start` is where it begins in the description
 * @param {string} description The description with the inline tag
 * @param {string} [content] The text in the inline tag to mark instead of its name
 * @returns {WordPosition}
 */
export const getInlineTagPosition = ({
  start,
  tag,
}, description, content) => {
  const name = `{@${tag}`;
  const index = description.indexOf(name, start);

  return {
    part: 'description',
    skip: content ?
      countWord(description.slice(0, index + name.length), content) :
      countWord(description.slice(0, index), name),
  };
};

/**
 * Finds the columns of a token.
 * @param {string} text The line
 * @param {import('comment-parser').Tokens} tokens
 * @param {ReportPart} part
 * @param {number} commentColumn Where the comment begins in the line
 * @returns {[start: number, end: number]|null} `null` if the line has no such
 *   token, or no longer has it, as an earlier fix may have changed the tokens
 */
const getTokenColumns = (text, tokens, part, commentColumn) => {
  const token = tokens[part].trimEnd();
  let start = commentColumn || tokens.start.length;
  for (const tokenName of tokenNames.slice(0, tokenNames.indexOf(part))) {
    start += tokens[tokenName].length;
  }

  return token && text.startsWith(token, start) ? [
    start, start + token.length,
  ] : null;
};

/**
 * Finds the columns of the text of a line, without the asterisk and the spaces
 *   around it. A line without text has its asterisk marked.
 * @param {string} text The line
 * @param {number} from Where the comment begins in the line
 * @param {number} to Where the comment ends in the line
 * @returns {[start: number, end: number]}
 */
const getTextColumns = (text, from, to) => {
  const comment = text.slice(from, to);
  const [
    opening,
  ] = /** @type {RegExpExecArray} */ ((/^\s*(?:\/?\*+(?!\/))?\s*/v).exec(comment));
  const content = comment.slice(opening.length).replace(/\*\/$/v, '').trimEnd();
  const start = from + (content ? opening.length : comment.length - comment.trimStart().length);

  return [
    start, start + (content || comment.trim()).length,
  ];
};

/**
 * Finds where a type over several lines ends.
 * @param {string[]} lines
 * @param {number} line
 * @param {TagSource} source
 * @returns {{column: number, line: number}|null}
 */
const getEndOfType = (lines, line, source) => {
  // A type may have empty lines
  const last = source.findLastIndex(({
    tokens,
  }) => {
    return Boolean(tokens.type);
  });

  const columns = last > 0 && getTokenColumns(lines[line + last - 1], source[last].tokens, 'type', 0);

  return columns ? {
    column: columns[1],
    line: line + last,
  } : null;
};

/**
 * Finds what a report on a JSDoc block should mark.
 * @param {object} args
 * @param {import('eslint').AST.SourceLocation} args.commentLoc
 * @param {number} args.line The line in the file
 * @param {string[]} args.lines All lines of the file
 * @param {ReportPart} [args.part] The part of the tag which is wrong
 * @param {TagSource} [args.source] If the report is on a tag
 * @param {string} [args.word] The wrong text, which may be on a later line
 * @param {WordPosition} [args.wordPosition]
 * @returns {import('eslint').AST.SourceLocation}
 */
const getReportLocation = ({
  commentLoc,
  line: reportedLine,
  lines,
  part: partOfRule,
  source: tagSource,
  word,
  wordPosition: {
    line: wordLine,
    part = partOfRule,
    skip = 0,
  } = {},
}) => {
  // The rules expect a description on the line after `/**`, which a block of
  //   one line does not have
  const line = Math.min(reportedLine, commentLoc.end.line);
  const source = tagSource?.slice(0, commentLoc.end.line - line + 1);
  // A report on a tag on the first line of the block stays there, as a comment
  //   before the block may disable it
  const searchedSource = source?.slice(0, line === commentLoc.start.line ? 1 : source.length);

  /**
   * @param {number} lineNumber
   * @returns {[start: number, end: number]}
   */
  const getColumns = (lineNumber) => {
    const text = lines[lineNumber - 1];
    return getTextColumns(
      text,
      lineNumber === commentLoc.start.line ? commentLoc.start.column : 0,
      lineNumber === commentLoc.end.line ? commentLoc.end.column : text.length,
    );
  };

  /**
   * @param {ReportPart} tokenName
   * @param {number} [offset] The line of the tag
   * @returns {[start: number, end: number]|null}
   */
  const getPartColumns = (tokenName, offset = 0) => {
    return source ? getTokenColumns(
      lines[line + offset - 1], source[offset].tokens, tokenName, line + offset === commentLoc.start.line ? commentLoc.start.column : 0,
    ) : null;
  };

  /**
   * @param {[start: number, end: number]} columns
   * @param {number} [lineNumber]
   * @returns {import('eslint').AST.SourceLocation}
   */
  const getLocation = ([
    start,
    end,
  ], lineNumber = line) => {
    return {
      end: {
        column: end,
        line: lineNumber,
      },
      start: {
        column: start,
        line: lineNumber,
      },
    };
  };

  /**
   * @param {string} text
   * @param {number} firstLine
   * @param {([start: number, end: number]|null)[]} columnsOfLines
   * @returns {import('eslint').AST.SourceLocation|null}
   */
  const findWord = (text, firstLine, columnsOfLines) => {
    let remaining = skip;
    for (const [
      offset,
      columns,
    ] of columnsOfLines.entries()) {
      if (!columns) {
        continue;
      }

      const [
        start,
        end,
      ] = columns;
      const lineText = lines[firstLine + offset - 1].slice(start, end);
      const index = findWordIndex(lineText, text, remaining);
      if (index !== -1) {
        return getLocation([
          start + index, start + index + text.length,
        ], firstLine + offset);
      }

      remaining -= countWord(lineText, text);
    }

    return null;
  };

  const tagColumns = getPartColumns('tag');
  const partColumns = part && (getPartColumns(part) ?? tagColumns);

  /**
   * The tag and its name may look like the word, e.g., `@version version`.
   * @param {number} lineNumber
   * @returns {[start: number, end: number]}
   */
  const getColumnsAfterTag = (lineNumber) => {
    const [
      start,
      end,
    ] = getColumns(lineNumber);
    return [
      lineNumber === line && tagColumns && !word?.startsWith('@') ? tagColumns[1] : start, end,
    ];
  };

  if (word && wordLine !== undefined) {
    const lineNumber = Math.min((source ? line : commentLoc.start.line) + wordLine, commentLoc.end.line);
    const columns = getColumnsAfterTag(lineNumber);
    return findWord(word, lineNumber, [
      columns,
    ]) ?? getLocation(columns, lineNumber);
  }

  const location = word && (
    searchedSource && part && part !== 'tag' && findWord(word, line, searchedSource.map((_, offset) => {
      return getPartColumns(part, offset);
    })) ||
    findWord(word, source ? line : commentLoc.start.line, Array.from({
      length: searchedSource ? searchedSource.length : commentLoc.end.line - commentLoc.start.line + 1,
    }, (_, offset) => {
      return getColumnsAfterTag((source ? line : commentLoc.start.line) + offset);
    }))
  );
  if (location) {
    return location;
  }

  const endOfType = source && partColumns && part === 'type' && getEndOfType(lines, line, source);

  return {
    ...getLocation(partColumns || getColumns(line)),
    ...endOfType && {
      end: endOfType,
    },
  };
};

export default getReportLocation;
