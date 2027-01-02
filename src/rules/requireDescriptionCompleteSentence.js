import iterateJsdoc from '../iterateJsdoc.js';
import {
  countWord,
} from '../utils/getReportLocation.js';
import escapeStringRegexp from 'escape-string-regexp';

const otherDescriptiveTags = new Set([
  'classdesc', 'deprecated', 'exception', 'file', 'fileoverview', 'overview',
  // 'copyright' and 'see' might be good addition, but as the former may be
  //   sensitive text, and the latter may have just a link, they are not
  //   included by default
  'summary', 'throws', 'todo', 'yield', 'yields',
]);

/**
 * @param {string} text
 * @returns {string[]}
 */
const extractParagraphs = (text) => {
  return text.split(/(?<![;:])\n\n+/v);
};

// Stands for a removed inline tag or abbreviation
const placeholder = '\0';

/**
 * @param {string} text
 * @param {string|RegExp} abbreviationsRegex
 * @param {string|((removed: string) => string)} [replacement]
 * @returns {string[]}
 */
const extractSentences = (text, abbreviationsRegex, replacement = '') => {
  const noInlineTags = text
    // Remove all {} tags, except those starting a sentence (which may start
    //   with one)
    .replaceAll(/(?<!^|[.?!]\s+)\{[\s\S]*?\}\s*/gv, /** @type {string} */ (replacement));

  // Remove custom abbreviations
  const txt = abbreviationsRegex ?
    noInlineTags.replace(abbreviationsRegex, /** @type {string} */ (replacement)) :
    noInlineTags;

  const sentenceEndGrouping = /([.?!])(?:\s+|$)/gv;

  const puncts = [
    ...txt.matchAll(sentenceEndGrouping),
  ].map((sentEnd) => {
    return sentEnd[0];
  });

  return txt
    .split(/[.?!](?:\s+|$)/v)

    // Re-add the dot.
    .map((sentence, idx) => {
      return !puncts[idx] && /^\s*$/v.test(sentence) ? sentence : `${sentence}${puncts[idx] || ''}`;
    });
};

/**
 * @param {string} text
 * @returns {import('../iterateJsdoc.js').Integer} Where the line begins which has
 *   an uppercase character although the line before it does not end the sentence,
 *   or -1
 */
const getLineNotPrecededByAPeriod = (text) => {
  let lastLineEndsSentence = true;
  let index = 0;

  for (const line of text.split('\n')) {
    if (!lastLineEndsSentence && /^\0*[A-Z][a-z]/v.test(line)) {
      return index;
    }

    lastLineEndsSentence = /[.:?!\|]$/v.test(line);
    index += line.length + 1;
  }

  return -1;
};

/**
 * A URL at the start of a sentence keeps its lowercase scheme.
 * @param {string} str
 * @returns {boolean}
 */
const isCapitalized = (str) => {
  return str[0] === str[0].toUpperCase() || /^[a-z][a-z\d+.\-]*:\/\//v.test(str);
};

/**
 * @param {string} paragraph
 * @returns {boolean} Whether each line is only a URL, so there is no sentence
 */
const hasOnlyUrls = (paragraph) => {
  return paragraph.trim().split('\n').every((line) => {
    return /^\s*[a-z][a-z\d+.\-]*:\/\/\S+\s*$/v.test(line);
  });
};

/**
 * @param {string} str
 * @returns {boolean}
 */
const isTable = (str) => {
  return str.charAt(0) === '|';
};

/**
 * @param {string} str
 * @returns {string}
 */
const capitalize = (str) => {
  return str.charAt(0).toUpperCase() + str.slice(1);
};

/**
 * The inline tag of `@returns {@link SomeType} of it.` is parsed as a type, but
 *   it is the start of the description
 * @param {import('comment-parser').Spec} tag
 * @returns {boolean}
 */
const hasInlineTagAsType = ({
  type,
}) => {
  return type.trim().startsWith('@');
};

/**
 * Adds the inline tag which was parsed as a type back to the text after it. An
 *   inline tag alone (also as the first paragraph) is not a sentence, so it
 *   needs no period
 * @param {import('comment-parser').Spec} tag
 * @param {string} desc
 * @returns {string}
 */
const addInlineTag = (tag, desc) => {
  return desc && hasInlineTagAsType(tag) && !/^\s*\n\s*\n/v.test(desc) ?
    `{${tag.type}} ${desc}` :
    desc;
};

/**
 * Keeps the position of the text after it
 * @param {string} removed
 * @returns {string}
 */
const replaceWithPlaceholders = (removed) => {
  return placeholder.repeat(removed.length);
};

/**
 * @param {string[]} paragraphs
 * @param {import('comment-parser').Line[]} source
 * @returns {{
 *   line: import('../iterateJsdoc.js').Integer,
 *   textBefore: string
 * }[][]} Where the lines of each paragraph are in the source, as headings and
 *   code are not a part of them
 */
const getParagraphLines = (paragraphs, source) => {
  let inCode = false;
  const sourceTexts = source.map(({
    tokens: {
      description,
      name,
      postName,
      postType,
      type,
    },
  }) => {
    const text = `${type}${postType}${name}${postName}${description}`.trimEnd();
    const isSkipped = inCode || (/^\s*#/v).test(text);
    if ((/^\s*```/v).test(text)) {
      inCode = !inCode;
    }

    return isSkipped ? '' : text;
  });

  let line = -1;
  return paragraphs.map((paragraph) => {
    return paragraph.split('\n').map((paragraphLine) => {
      const text = paragraphLine.trim();
      const found = text ? sourceTexts.findIndex((sourceText, idx) => {
        return idx > line && sourceText.endsWith(text);
      }) : -1;
      line = found === -1 ? line : found;

      return {
        line: Math.max(line, 0),
        textBefore: found === -1 ? '' : sourceTexts[found].slice(0, -text.length),
      };
    });
  });
};

/**
 * @param {string} description
 * @param {import('../iterateJsdoc.js').Report} reportOrig
 * @param {import('eslint').Rule.Node} jsdocNode
 * @param {string|RegExp} abbreviationsRegex
 * @param {import('eslint').SourceCode} sourceCode
 * @param {import('comment-parser').Spec|{
 *   line: import('../iterateJsdoc.js').Integer
 * }} tag
 * @param {import('comment-parser').Line[]} source The lines of the tag, or else
 *   of the block
 * @param {boolean} newlineBeforeCapsAssumesBadSentenceEnd
 * @param {import('../iterateJsdoc.js').Integer} fromLine The line of the
 *   comment where the description starts
 * @param {string} [tagStart] Pattern of the tag's text before the description
 * @returns {boolean}
 */
const validateDescription = (
  description, reportOrig, jsdocNode, abbreviationsRegex,
  sourceCode, tag, source, newlineBeforeCapsAssumesBadSentenceEnd, fromLine, tagStart,
) => {
  if (!description || (/^\n+$/v).test(description)) {
    return false;
  }

  const descriptionNoHeadings = description.replaceAll(/^\s*#[^\n]*(\n|$)/gmv, '');

  // Blank lines after a removed heading are not a paragraph
  const paragraphs = extractParagraphs(descriptionNoHeadings).filter((paragraph) => {
    return paragraph.trim();
  });

  return paragraphs.some((paragraph, parIdx) => {
    if (hasOnlyUrls(paragraph)) {
      return false;
    }

    const sentences = extractSentences(paragraph, abbreviationsRegex);

    const fix = /** @type {import('eslint').Rule.ReportFixer} */ (fixer) => {
      // Only search from the line where this description starts, so that an
      //   earlier line with the same text (e.g., in an `@example` or another
      //   tag) is not changed
      const lines = sourceCode.getText(jsdocNode).split('\n');
      const before = lines.slice(0, fromLine).join('\n');
      let after = lines.slice(fromLine).join('\n');

      // A block description keeps the space before a `*/` on its line
      const trimmedParagraph = paragraph.trimEnd();
      if (!/[.:?!]$/v.test(trimmedParagraph)) {
        // Without an inline tag at the start, as the text after it may not be
        //   separated by exactly one space (see `addInlineTag`)
        const line = trimmedParagraph.split('\n').findLast(Boolean)
          ?.replace(/^\{\s*@[^\}]*\}\s+/v, '');

        // The line may also end with the closing `*/`. The replacement is a
        //   function, as `$$`, `$'`, etc. have a special meaning in a string
        after = after.replace(new RegExp(`${escapeStringRegexp(
          /** @type {string} */
          (line),
        )}(?=[ \\t]*(?:\\*\\/)?$)`, 'mv'), () => {
          return `${line}.`;
        });
      }

      const removed = [
        '\\{[^\\}]*\\}',
        ...abbreviationsRegex instanceof RegExp ? [
          abbreviationsRegex.source,
        ] : [],
      ].join('|');

      for (const sentence of extractSentences(
        paragraph, abbreviationsRegex, placeholder,
      ).map((text, idx) => {
        // Only the first sentence may start with a line break, and then it is
        //   not reported
        return text.replace(idx ? /^[\0\s]+/v : /^\0+/v, '');
      }).filter((sentence_) => {
        return !(/^\s*$/v).test(sentence_) && !isCapitalized(sentence_) &&
          !isTable(sentence_);
      })) {
        // The whole first line of the sentence, which is only found at the
        //   sentence (a single word may also be a tag's name or type, or
        //   start a wrapped line of another sentence), allowing for the
        //   inline tags and abbreviations which `extractSentences` removed
        const beginning = sentence.split('\n')[0].split(placeholder)
          .map((text) => {
            return escapeStringRegexp(text);
          }).join(`(?:${removed})[\\s*]*`);

        if ('tag' in tag && tag.tag) {
          const reg = new RegExp(`(${tagStart}.*)(${beginning})`, 'v');

          let found = false;
          after = after.replace(reg, (_$0, $1, $2) => {
            found = true;
            return $1 + capitalize($2);
          });

          // A sentence starting on a later line of the tag (a wrapped line or
          //   another paragraph), looked for in the lines of the tag only
          if (!found) {
            const afterLines = after.split('\n');
            const tagText = afterLines.slice(0, tag.source.length).join('\n').replace(
              new RegExp(`(${tagStart}[\\s\\S]*?(?:[.?!]|\\*)\\s*)(${beginning})`, 'v'),
              (_$0, $1, $2) => {
                return $1 + capitalize($2);
              },
            );
            after = [
              tagText,
              ...afterLines.slice(tag.source.length),
            ].join('\n');
          }
        } else {
          after = after.replace(new RegExp(`((?:[.?!]|\\*|\\})\\s*)(${beginning})`, 'v'), (_$0, $1, $2) => {
            return $1 + capitalize($2);
          });
        }
      }

      return fixer.replaceText(jsdocNode, (fromLine ? before + '\n' : '') + after);
    };

    /**
     * @param {string} msg
     * @param {import('eslint').Rule.ReportFixer | null | undefined} fixer
     * @param {import('../iterateJsdoc.js').Integer} index Where the text to mark
     *   begins in the paragraph
     * @param {import('../iterateJsdoc.js').Integer} [end]
     * @returns {void}
     */
    const report = (msg, fixer, index, end = paragraph.length) => {
      const linesBefore = paragraph.slice(0, index).split('\n');
      const [
        text,
      ] = paragraph.slice(index, end).trimEnd().split('\n');
      const {
        line,
        textBefore,
      } = getParagraphLines(paragraphs, source)[parIdx][linesBefore.length - 1];

      reportOrig(msg, fixer, tag, undefined, undefined, text, {
        line,
        skip: countWord(textBefore + linesBefore.at(-1)?.trimStart(), text),
      });
    };

    // With the same length as in the paragraph
    const sentencesInPlace = extractSentences(paragraph, abbreviationsRegex, replaceWithPlaceholders);

    /**
     * @param {string} msg
     * @param {import('eslint').Rule.ReportFixer | null} fixer
     * @param {(sentence: string) => boolean} isWrong
     * @returns {void}
     */
    const reportSentence = (msg, fixer, isWrong) => {
      const sentenceIndex = sentences.findIndex(isWrong);
      if (sentenceIndex === -1) {
        return;
      }

      const index = sentencesInPlace.slice(0, sentenceIndex).join('').length;
      const sentence = sentencesInPlace[sentenceIndex];
      report(msg, fixer, index + sentence.search(/[^\0\s]/v), index + sentence.length);
    };

    reportSentence('Sentences must be more than punctuation.', null, (sentence) => {
      return (/^[.?!]$/v).test(sentence);
    });

    reportSentence('Sentences should start with an uppercase character.', fix, (sentence) => {
      return !(/^\s*$/v).test(sentence) && !isCapitalized(sentence) && !isTable(sentence);
    });

    const paragraphNoAbbreviations = paragraph.replace(abbreviationsRegex, '');

    if (!/(?:[.?!\|]|```)\s*$/v.test(paragraphNoAbbreviations)) {
      const lastLine = /** @type {RegExpExecArray} */ ((/\S[^\n]*\s*$/v).exec(paragraph));
      report(
        'Sentences must end with a period.',
        // The fix adds no period after a colon (`Supported values:.` would not
        //   end the sentence either), nor after the period of an
        //   abbreviation (`etc.`), which is for the user to finish
        /[.:?!]\s*$/v.test(paragraph) ? null : fix,
        lastLine.index,
      );
      return true;
    }

    const unfinishedLineEnd = newlineBeforeCapsAssumesBadSentenceEnd ?
      getLineNotPrecededByAPeriod(paragraph.replace(abbreviationsRegex, replaceWithPlaceholders)) :
      -1;
    if (unfinishedLineEnd !== -1) {
      report(
        'A line of text is started with an uppercase character, but the preceding line does not end the sentence.',
        null,
        unfinishedLineEnd,
        paragraph.length,
      );

      return true;
    }

    return false;
  });
};

export default iterateJsdoc(({
  context,
  jsdoc,
  jsdocNode,
  report,
  sourceCode,
  utils,
}) => {
  const /** @type {{abbreviations: string[], newlineBeforeCapsAssumesBadSentenceEnd: boolean}} */ {
    abbreviations = [],
    newlineBeforeCapsAssumesBadSentenceEnd = false,
  } = context.options[0] || {};

  // `@inheritDoc` can be used as inline tag with TSDoc/typedoc: https://typedoc.org/documents/Tags.__inheritDoc_.html
  if (utils.getInlineTags().some(({
    tag,
  }) => {
    return [
      // Typdoc
      'include', 'includeCode',
      // TSDoc
      'inheritDoc', 'inheritdoc',
      'label',
    ].includes(tag);
  })) {
    return;
  }

  const abbreviationsRegex = abbreviations.length ?
    new RegExp('(?<![\\p{L}\\p{N}_])(?:' + abbreviations.map((abbreviation) => {
      return escapeStringRegexp(abbreviation.replaceAll(/\.$/gv, '') + '.');
    }).join('|') + ')(?:$|\\s|(?=[,:;]))', 'gv') :
    '';

  /**
   * @param {import('comment-parser').Spec} tag
   * @returns {import('../iterateJsdoc.js').Integer}
   */
  const getTagLine = (tag) => {
    return tag.source[0].number - jsdoc.source[0].number;
  };

  /**
   * The text of a tag before its description, which the fixer must not change
   * @param {import('comment-parser').Spec} tag
   * @param {boolean} [hasName] Whether that includes a name
   * @returns {string} The source of a regular expression
   */
  const getTagStart = (tag, hasName) => {
    const typed = !hasInlineTagAsType(tag);

    return tag.source.map(({
      tokens,
    }) => {
      return escapeStringRegexp(
        tokens.tag + tokens.postTag + (typed ? tokens.type + tokens.postType : '') +
          (hasName ? tokens.name : ''),
      );
    }).filter(Boolean).join('[\\s*]*');
  };

  /**
   * The description of a tag, without the `\r` that each of its lines keeps
   *   in a file with CRLF line endings (which would hide the end of a line
   *   and of a paragraph)
   * @param {import('comment-parser').Spec} tag
   * @returns {string}
   */
  const getTagDescription = (tag) => {
    return /** @type {string} */ (utils.getTagDescription(tag)).replaceAll('\r', '');
  };

  /**
   * The text of a tag without a name. Its first word is parsed as one, and
   *   `tag.name` lacks the quotes or brackets around it (`"foo"` or `[foo]`)
   * @param {import('comment-parser').Spec} tag
   * @returns {string}
   */
  const getTagText = (tag) => {
    const firstWord = tag.source.map(({
      tokens: {
        name,
      },
    }) => {
      return name;
    }).join('');

    return `${firstWord} ${getTagDescription(tag)}`.trim();
  };

  let {
    description,
  } = utils.getDescription();

  const indices = [
    ...description.matchAll(/```[\s\S]*```/gv),
  ].map((match) => {
    const {
      index,
    } = match;
    const [
      {
        length,
      },
    ] = match;
    return {
      index,
      length,
    };
  }).toReversed();

  // The code is not checked, but a marker of it is kept, so that a paragraph
  //   ending with fenced code (e.g., after `Example:`) ends as in a tag
  //   description
  for (const {
    index,
    length,
  } of indices) {
    description = description.slice(0, index) + '```' +
      description.slice(/** @type {import('../iterateJsdoc.js').Integer} */ (
        index
      ) + length);
  }

  if (validateDescription(description, report, jsdocNode, abbreviationsRegex, sourceCode, {
    line: jsdoc.source[0].number + 1,
  }, jsdoc.source, newlineBeforeCapsAssumesBadSentenceEnd, 0)) {
    return;
  }

  utils.forEachPreferredTag('description', (matchingJsdocTag) => {
    validateDescription(getTagText(matchingJsdocTag), report, jsdocNode, abbreviationsRegex, sourceCode, matchingJsdocTag, matchingJsdocTag.source, newlineBeforeCapsAssumesBadSentenceEnd, getTagLine(matchingJsdocTag), getTagStart(matchingJsdocTag));
  }, true);

  const {
    tagsWithNames,
  } = utils.getTagsByType(jsdoc.tags);
  const tagsWithoutNames = utils.filterTags(({
    tag: tagName,
  }) => {
    return otherDescriptiveTags.has(tagName) ||
      utils.hasOptionTag(tagName) && !tagsWithNames.some(({
        tag,
      }) => {
        // If user accidentally adds tags with names (or like `returns`
        //  get parsed as having names), do not add to this list
        return tag === tagName;
      });
  });

  tagsWithNames.some((tag) => {
    const desc = addInlineTag(tag, getTagDescription(tag).replace(/^- /v, '').trimEnd());

    return validateDescription(desc, report, jsdocNode, abbreviationsRegex, sourceCode, tag, tag.source, newlineBeforeCapsAssumesBadSentenceEnd, getTagLine(tag), getTagStart(tag, true));
  });

  tagsWithoutNames.some((tag) => {
    const desc = addInlineTag(tag, getTagText(tag));

    return validateDescription(desc, report, jsdocNode, abbreviationsRegex, sourceCode, tag, tag.source, newlineBeforeCapsAssumesBadSentenceEnd, getTagLine(tag), getTagStart(tag));
  });
}, {
  iterateAllJsdocs: true,
  meta: {
    docs: {
      description: 'Requires that block description, explicit `@description`, and `@param`/`@returns` tag descriptions are written in complete sentences.',
      url: 'https://github.com/gajus/eslint-plugin-jsdoc/blob/main/docs/rules/require-description-complete-sentence.md#repos-sticky-header',
    },
    fixable: 'code',
    schema: [
      {
        additionalProperties: false,
        properties: {
          abbreviations: {
            description: `You can provide an \`abbreviations\` options array to avoid such strings of text
being treated as sentence endings when followed by dots. The \`.\` is not
necessary at the end of the array items.`,
            items: {
              type: 'string',
            },
            type: 'array',
          },
          newlineBeforeCapsAssumesBadSentenceEnd: {
            description: `When \`false\` (the new default), we will not assume capital letters after
newlines are an incorrect way to end the sentence (they may be proper
nouns, for example).`,
            type: 'boolean',
          },
          tags: {
            description: `If you want additional tags to be checked for their descriptions, you may
add them within this option.

\`\`\`js
{
  'jsdoc/require-description-complete-sentence': ['error', {
    tags: ['see', 'copyright']
  }]
}
\`\`\`

The tags \`@param\`/\`@arg\`/\`@argument\` and \`@property\`/\`@prop\` will be properly
parsed to ensure that the checked "description" text includes only the text
after the name.

All other tags will treat the text following the tag name, a space, and
an optional curly-bracketed type expression (and another space) as part of
its "description" (e.g., for \`@returns {someType} some description\`, the
description is \`some description\` while for \`@some-tag xyz\`, the description
is \`xyz\`).`,
            items: {
              type: 'string',
            },
            type: 'array',
          },
        },
        type: 'object',
      },
    ],
    type: 'suggestion',
  },
  reportPart: 'description',
});
