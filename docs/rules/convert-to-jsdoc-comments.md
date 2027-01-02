<a name="user-content-convert-to-jsdoc-comments"></a>
<a name="convert-to-jsdoc-comments"></a>
# <code>convert-to-jsdoc-comments</code>

Converts single line or non-JSDoc, multiline comments into JSDoc comments.

Note that this rule is experimental. As usual with fixers, please confirm
the results before committing.

TypeScript triple-slash directives (e.g., `/// <reference types="node" />`)
are left as they are, as they only work as `///` comments.

<a name="user-content-convert-to-jsdoc-comments-fixer"></a>
<a name="convert-to-jsdoc-comments-fixer"></a>
## Fixer

Converts comments into JSDoc comments.

<a name="user-content-convert-to-jsdoc-comments-options"></a>
<a name="convert-to-jsdoc-comments-options"></a>
## Options

A single options object has the following properties.

<a name="user-content-convert-to-jsdoc-comments-options-allowedprefixes"></a>
<a name="convert-to-jsdoc-comments-options-allowedprefixes"></a>
### <code>allowedPrefixes</code>

An array of prefixes to allow at the beginning of a comment.

Defaults to `['@ts-', '@license', '@license-end', 'istanbul ', 'c8 ', 'v8 ', 'eslint', 'prettier-', 'global ', 'globals ', 'exported ']`.

A prefix ending in a space also matches a tab, a line break or the end of
the comment (so `/* global` on its own line is allowed).

Supplying your own value overrides the defaults.

<a name="user-content-convert-to-jsdoc-comments-options-contexts"></a>
<a name="convert-to-jsdoc-comments-options-contexts"></a>
### <code>contexts</code>

The contexts array which will be checked for preceding content.

Can either be strings or an object with a `context` string and an optional, default `false` `inlineCommentBlock` boolean.

Defaults to `ArrowFunctionExpression`, `FunctionDeclaration`,
`FunctionExpression`, `TSDeclareFunction`.

<a name="user-content-convert-to-jsdoc-comments-options-contextsafter"></a>
<a name="convert-to-jsdoc-comments-options-contextsafter"></a>
### <code>contextsAfter</code>

The contexts array which will be checked for content on the same line after.

Can either be strings or an object with a `context` string and an optional, default `false` `inlineCommentBlock` boolean.

Defaults to an empty array.

<a name="user-content-convert-to-jsdoc-comments-options-contextsbeforeandafter"></a>
<a name="convert-to-jsdoc-comments-options-contextsbeforeandafter"></a>
### <code>contextsBeforeAndAfter</code>

The contexts array which will be checked for content before and on the same
line after.

Can either be strings or an object with a `context` string and an optional, default `false` `inlineCommentBlock` boolean.

Defaults to `VariableDeclarator`, `TSPropertySignature`, `PropertyDefinition`.

<a name="user-content-convert-to-jsdoc-comments-options-enablefixer"></a>
<a name="convert-to-jsdoc-comments-options-enablefixer"></a>
### <code>enableFixer</code>

Set to `false` to disable fixing.

<a name="user-content-convert-to-jsdoc-comments-options-enforcejsdoclinestyle"></a>
<a name="convert-to-jsdoc-comments-options-enforcejsdoclinestyle"></a>
### <code>enforceJsdocLineStyle</code>

What policy to enforce on the conversion of non-JSDoc comments without
line breaks. (Non-JSDoc (mulitline) comments with line breaks will always
be converted to `multi` style JSDoc comments.)

- `multi` - Convert to multi-line style
```js
/**
 * Some text
 */
```
- `single` - Convert to single-line style
```js
/** Some text */
```

Defaults to `multi`.

<a name="user-content-convert-to-jsdoc-comments-options-lineorblockstyle"></a>
<a name="convert-to-jsdoc-comments-options-lineorblockstyle"></a>
### <code>lineOrBlockStyle</code>

What style of comments to which to apply JSDoc conversion.

- `block` - Applies to block-style comments (`/* ... */`)
- `line` - Applies to line-style comments (`// ...`)
- `both` - Applies to both block and line-style comments

Defaults to `both`.

<a name="user-content-convert-to-jsdoc-comments-options-publiconly"></a>
<a name="convert-to-jsdoc-comments-options-publiconly"></a>
### <code>publicOnly</code>

This option will insist that only the comments of what is exported from
the module are converted, such as an exported variable or function, or a field
of an exported class, but not a variable within an exported function.
May be a boolean or object. If set to `true`, the defaults below will be
used. If unset, converting will not be limited to exports.

This object supports the following optional boolean keys (`false` unless
otherwise noted):

- `ancestorsOnly` - Optimization to only check node ancestors to check if node is exported
- `esm` - ESM exports are checked (Defaults to `true`)
- `cjs` - CommonJS exports are checked (Defaults to `true`)
- `window` - Window global exports are checked


|||
|---|---|
|Context|`ArrowFunctionExpression`, `FunctionDeclaration`, `FunctionExpression`|
|Tags|(N/A)|
|Recommended|false|
|Settings|`minLines`, `maxLines`|
|Options|`enableFixer`, `enforceJsdocLineStyle`, `lineOrBlockStyle`, `allowedPrefixes`, `contexts`, `contextsAfter`, `contextsBeforeAndAfter`, `publicOnly`|

<a name="user-content-convert-to-jsdoc-comments-failing-examples"></a>
<a name="convert-to-jsdoc-comments-failing-examples"></a>
## Failing examples

The following patterns are considered problems:

````ts
let x = 0,
  // y pos
  y = 0;
// Message: Line comments should be JSDoc-style.

// The default page size.
const PAGE_SIZE = 20;
// Message: Line comments should be JSDoc-style.

// The default page size.
export const PAGE_SIZE = 20;
// Message: Line comments should be JSDoc-style.

// Adds them.
const add = (a, b) => a + b;
// Message: Line comments should be JSDoc-style.

export const a = 1; // The a
// Message: Line comments should be JSDoc-style.

// Adds two numbers.
function add (a, b) {}
const x = 1; // The x.
// Message: Line comments should be JSDoc-style.

function quux () {
	const a = 1; // The a
}
// Message: Line comments should be JSDoc-style.

const a = 1; // The a\r
const b = 2;
// Message: Line comments should be JSDoc-style.

/*\r
 * Does it.\r
 */\r
function quux () {}
// Message: Block comments should be JSDoc-style.

// Does it\r
// in two lines\r
function quux () {}
// Message: Line comments should be JSDoc-style.

/// Section
function f () {}
// Message: Line comments should be JSDoc-style.

//////// SECTION ////////
function f () {}
// Message: Line comments should be JSDoc-style.

/*/ section */
function f () {}
// Message: Block comments should be JSDoc-style.

// Heading
/// Section
// Details
function f () {}
// Message: Line comments should be JSDoc-style.

function outer () {
  /// Section
  function f () {}
}
// Message: Line comments should be JSDoc-style.

const value = 1; /// Section
// Message: Line comments should be JSDoc-style.

/// Section
function f () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"single"}]
// Message: Line comments should be JSDoc-style.

/// Section
function f () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contexts":[{"context":"FunctionDeclaration","inlineCommentBlock":true}]}]
// Message: Line comments should be JSDoc-style.

// A single line comment
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"single"}]
// Message: Line comments should be JSDoc-style.

// A single line comment
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contexts":[{"context":"FunctionDeclaration","inlineCommentBlock":true}]}]
// Message: Line comments should be JSDoc-style.

// A single line comment
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enableFixer":false,"enforceJsdocLineStyle":"single"}]
// Message: Line comments should be JSDoc-style.

// A single line comment
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"single","lineOrBlockStyle":"line"}]
// Message: Line comments should be JSDoc-style.

/* A single line comment */
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"single"}]
// Message: Block comments should be JSDoc-style.

/* A single line comment */
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"single","lineOrBlockStyle":"block"}]
// Message: Block comments should be JSDoc-style.

/*
 * A starred comment
 * over two lines
 */
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"single"}]
// Message: Block comments should be JSDoc-style.

// A single line comment
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"multi"}]
// Message: Line comments should be JSDoc-style.

// A single line comment
function quux () {}
// Message: Line comments should be JSDoc-style.

/* A single line comment */
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"multi"}]
// Message: Block comments should be JSDoc-style.

// Single line comment
function quux() {

}
// Settings: {"jsdoc":{"structuredTags":{"see":{"name":false,"required":["name"]}}}}
// Message: Cannot add "name" to `require` with the tag's `name` set to `false`

/* Entity to represent a user in the system. */
@Entity('users', getVal())
export class User {
}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contexts":["ClassDeclaration"]}]
// Message: Block comments should be JSDoc-style.

/* A single line comment */ function quux () {}
// Settings: {"jsdoc":{"maxLines":0,"minLines":0}}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"single"}]
// Message: Block comments should be JSDoc-style.

var a = []; // Test comment
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contextsAfter":["VariableDeclarator"],"contextsBeforeAndAfter":[]}]
// Message: Line comments should be JSDoc-style.

var a = []; // Test comment
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contextsAfter":[{"context":"VariableDeclarator","inlineCommentBlock":true}],"contextsBeforeAndAfter":[]}]
// Message: Line comments should be JSDoc-style.

var a = []; // Test comment
// Settings: {"jsdoc":{"maxLines":0,"minLines":0}}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contextsAfter":[{"context":"VariableDeclarator","inlineCommentBlock":true}],"contextsBeforeAndAfter":[]}]
// Message: Line comments should be JSDoc-style.

// Test comment
var a = [];
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contextsBeforeAndAfter":["VariableDeclaration"]}]
// Message: Line comments should be JSDoc-style.

var a = []; // Test comment
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contextsBeforeAndAfter":["VariableDeclaration"]}]
// Message: Line comments should be JSDoc-style.

interface B {
  g: () => string; // Test comment
}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contextsBeforeAndAfter":["TSPropertySignature"]}]
// Message: Line comments should be JSDoc-style.

class TestClass {
  public Test: (id: number) => string; // Test comment
}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contextsBeforeAndAfter":["PropertyDefinition"]}]
// Message: Line comments should be JSDoc-style.

var a = []; // Test comment
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contextsBeforeAndAfter":["VariableDeclarator"]}]
// Message: Line comments should be JSDoc-style.

/*
 * Seniority levels that participate in distribution, in display
 * order. `custom` is never a real distribution key. Every test shown in this
 * modal can recruit each of these levels, so all three are always editable.
 */
const SENIORITY_ORDER = ['senior', 'middle', 'specialist'];
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contexts":["any"],"lineOrBlockStyle":"block"}]
// Message: Block comments should be JSDoc-style.

// one
// two
// three
type Foo = string;
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contexts":["TSTypeAliasDeclaration"]}]
// Message: Line comments should be JSDoc-style.

// one
// two
// three
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"single"}]
// Message: Line comments should be JSDoc-style.

// separate paragraph

// one
// two
function quux () {}
// Message: Line comments should be JSDoc-style.

// eslint-disable-next-line no-magic-numbers
// one
// two
function quux () {}
// Message: Line comments should be JSDoc-style.

// Matches every compiled file, e.g. dist/**/*.js
function quux () {}
// Message: Line comments should be JSDoc-style.

// see the pattern a*/b used by parsers
function quux () {}
// Message: Line comments should be JSDoc-style.

// first line
// closes */ here
function quux () {}
// Message: Line comments should be JSDoc-style.

/// <reference types="node" />
// Does it.
export function quux () {}
// Message: Line comments should be JSDoc-style.

/* the global state */
function quux () {}
// Message: Block comments should be JSDoc-style.

// Not exported
const a = 1;

// The size
export const size = 20;
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]
// Message: Line comments should be JSDoc-style.

// The size
const size = getSize();

export {size};
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]
// Message: Line comments should be JSDoc-style.

const size = getSize(); /* The size */

module.exports = {
  max: size,
};
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]
// Message: Block comments should be JSDoc-style.

class Quux {
  // The size
  size = 20;

  // Internal
  #a = 1;
}

export default Quux;
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]
// Message: Line comments should be JSDoc-style.

interface Quux {
  // The size
  size: number;
}

export type {Quux};
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]
// Message: Line comments should be JSDoc-style.

exports.Quux = class {
  // The size
  size = 20;
};
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]
// Message: Line comments should be JSDoc-style.

// The size
const size = getSize();

window.size = size;
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":{"window":true}}]
// Message: Line comments should be JSDoc-style.

// The size
var size = getSize();
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":{"window":true}}]
// Message: Line comments should be JSDoc-style.
````



<a name="user-content-convert-to-jsdoc-comments-passing-examples"></a>
<a name="convert-to-jsdoc-comments-passing-examples"></a>
## Passing examples

The following patterns are not considered problems:

````ts
function quux () {
  let x = 0, // x pos
    y = 0; // y pos
  return x + y;
}

const a = 1, // first
  b = 2, // second
  c = 3; // third

/* global $ */
function init () {
  return $('#app');
}

/* globals jQuery, $ */
function init () {}

/* exported init */
function init () {}

/* global
   $,
   jQuery
*/
function init () {
  return $(jQuery);
}

/*globals	$*/
function init () {}

/* exported
   init */
function init () {}

/*global*/
function init () {}

/* c8 ignore
   next */
function init () {}

/** A single line comment */
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"single"}]

/** A single line comment */
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"multi"}]

/** A single line comment */
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"lineOrBlockStyle":"line"}]

/** A single line comment */
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"lineOrBlockStyle":"block"}]

/* A single line comment */
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"single","lineOrBlockStyle":"line"}]

// A single line comment
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"enforceJsdocLineStyle":"single","lineOrBlockStyle":"block"}]

// @ts-expect-error
function quux () {}

// @custom-something
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"allowedPrefixes":["@custom-"]}]

// Test comment
var a = [];
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"contextsAfter":["VariableDeclarator"],"contextsBeforeAndAfter":[]}]

/// <reference types="node" />
export function quux () {}

/// <reference path="./globals.d.ts" />
declare function quux (): void;

///<amd-module name="quux" />
function quux () {}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"allowedPrefixes":[]}]

export function example() {
    /* Local implementation detail. */
    const value = 1;

    return value;
}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]

// Not exported
const a = 1;

export const b = a;
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]

// Exported as ESM only
const a = 1;

export {a};
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":{"esm":false}}]

// Exported as CommonJS only
const a = 1;

module.exports.a = a;
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":{"cjs":false}}]

// Exported later
const a = 1;

export {a};
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":{"ancestorsOnly":true}}]

foo.Quux = class {
  // Not exported
  a = 1;
};
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]

namespace Quux {
  // Not exported
  export const a = 1;
}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]

{
  // Not exported
  const a = 1;
}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]

// Not exported
var size = getSize();

window.size = size;
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]

export function quux () {
  class Quux {
    // Not exported
    a = 1;
  }

  // Not exported
  var b = 1;
}
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":{"window":true}}]

// Not exported
const size = getSize();

foo.size = size;
foo({size});
// "jsdoc/convert-to-jsdoc-comments": ["error"|"warn", {"publicOnly":true}]
````

