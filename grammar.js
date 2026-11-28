/**
 * @file Tree-sitter grammar for Arturo, used by Exercism's representer
 * @author Exercism
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// Arturo has no syntax for calls or expressions. Its parser turns the source
// into a flat list of values (words, labels, literals, symbols and blocks),
// and the interpreter works out at run time how many arguments each word
// takes. This grammar follows the language's own parser (src/vm/parse.nim in
// arturo-lang/arturo), so a program is a sequence of values. The only extra
// structure is `function_definition`, so that parameters can be found.

const IDENTIFIER = /[A-Za-z_][A-Za-z0-9_]*\??/;

// The Arturo lexer always takes the longest symbol it can, and so does
// tree-sitter.
const SYMBOLS = [
  '~', '~>', '!', '!!', '?', '??', '@',
  '#', '##', '###', '####', '#####', '######',
  '%', '^', '&', '*', '**',
  '/', '//', '/%', '/\\',
  '+', '++',
  '-', '->', '->>', '-<', '-<<', '-:', '--', '-->',
  '=', '=~', '=>', '=>>', '=<', '==', '==>',
  '<', '<=', '<==', '<==>', '<=>', '<-', '<--', '<-->', '<->', '<~', '<~>',
  '<>', '<<', '<<<', '<<-', '<<->>', '<<=', '<<=>>', '<|', '<|>', '<:',
  '>', '>=', '>-', '>-<', '>>', '>>>', '>>-', '>>-<<', '>:',
  '\\\\', '\\/',
  ':', '::', ':=',
  '..', '...', './',
  '_',
  '¬', 'ø', '∅', '∈', '∉', '∏', '∑', '∞', '∧', '∨', '∩', '∪',
  '⊂', '⊃', '⊆', '⊇', '⊻', '⊼',
];

const PIPE_SYMBOLS = ['|', '||', '|-', '|=', '|>'];

module.exports = grammar({
  name: 'arturo',

  externals: $ => [
    $._curly_string,
    $._verbatim_string,
    $.regex,
  ],

  // Arturo's lexer skips commas, so they work as separators.
  extras: $ => [
    /[\s,]/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat($._value),

    _value: $ => choice(
      $._atom,
      $.symbol,
    ),

    // `function`, `method` and `$` can also stand alone, as in
    // `$ => [...]`, which makes a function out of a block. A `\\` on its
    // own is a symbol, and followed by a name it starts a path.
    _keyword_word: $ => choice(
      alias(choice('function', 'method', 'constructor'), $.identifier),
      alias(choice('$', '\\'), $.symbol),
    ),

    // The code inside a string's `|...|` uses these, because there a `|`
    // always ends the code.
    _atom: $ => choice(
      $.identifier,
      $.label,
      $.path,
      $.path_label,
      $.literal,
      $.path_literal,
      $.symbol_literal,
      $.type,
      $.attribute,
      $.attribute_label,
      $.function_definition,
      $._keyword_word,
      $.block,
      $.inline,
      $.dictionary,
      $.string,
      $.template_string,
      $.regex,
      $.char,
      $.integer,
      $.floating,
      $.rational,
      $.version,
      $.quantity,
      $.unit,
      $.color,
      $.true,
      $.false,
      $.null,
    ),

    comment: _ => token(choice(
      seq(';', /.*/),
      seq('#!', /.*/),
    )),

    identifier: _ => IDENTIFIER,

    true: _ => 'true',
    false: _ => 'false',
    null: _ => 'null',

    // `name: value` assigns a value to a name, and `"key": value` names a
    // key in a dictionary.
    label: $ => seq(
      field('name', choice($.identifier, $.string)),
      $._label_colon,
    ),

    _label_colon: _ => token.immediate(prec(1, ':')),

    // `items\0`, `this\hour`, `board\[row]` and `\hour` (short for
    // `this\hour`).
    path: $ => $._path_body,

    path_label: $ => seq(
      field('path', alias($._path_body, $.path)),
      $._label_colon,
    ),

    _path_body: $ => choice(
      seq(field('root', $.identifier), repeat1($._path_step)),
      seq('\\', $._path_key, repeat($._path_step)),
    ),

    _path_step: $ => seq($._path_backslash, $._path_key),

    _path_key: $ => field('key', choice(
      alias($._immediate_identifier, $.identifier),
      alias($._immediate_integer, $.integer),
      alias($._path_block, $.block),
    )),

    _path_backslash: _ => token.immediate(prec(1, '\\')),
    _immediate_identifier: _ => token.immediate(IDENTIFIER),
    _immediate_integer: _ => token.immediate(/\d+/),

    _path_block: $ => seq(
      token.immediate('['),
      repeat($._value),
      ']',
    ),

    // `'name` and `'this\hour` stand for the name itself, without looking
    // up its value.
    literal: $ => seq(
      "'",
      alias($._immediate_identifier, $.identifier),
    ),

    path_literal: $ => seq(
      "'",
      alias($._immediate_identifier, $.identifier),
      repeat1(seq(
        $._path_backslash,
        choice(
          alias($._immediate_identifier, $.identifier),
          alias($._immediate_integer, $.integer),
        ),
      )),
    ),

    symbol_literal: _ => token(seq("'", choice(...SYMBOLS, ...PIPE_SYMBOLS, '\\', '$'))),

    type: _ => token(seq(':', IDENTIFIER)),

    attribute: _ => token(seq('.', IDENTIFIER)),

    attribute_label: _ => token(seq('.', IDENTIFIER, ':')),

    // `function [x y][...]`, `method [x][...]`, `constructor [x]` and the
    // shorthand `$[x][...]`. The body can also follow as `-> ...`, which
    // stays as separate values.
    function_definition: $ => prec.right(1, seq(
      field('keyword', choice('function', 'method', 'constructor', '$')),
      field('parameters', $.parameters),
      optional(field('body', $.block)),
    )),

    parameters: $ => seq(
      '[',
      repeat(choice($.parameter, $.type, $.attribute, $.string)),
      ']',
    ),

    parameter: $ => prec.right(seq(
      field('name', choice($.identifier, $.literal)),
      repeat(field('type', $.type)),
    )),

    block: $ => seq('[', repeat($._value), ']'),

    inline: $ => seq('(', repeat($._value), ')'),

    dictionary: $ => seq('#[', repeat($._value), ']'),

    symbol: _ => token(choice(...SYMBOLS, ...PIPE_SYMBOLS)),

    _symbol_without_pipe: _ => token(choice(...SYMBOLS)),

    string: $ => choice(
      /"([^"\\\n]|\\.)*"/,
      $._curly_string,
      $._verbatim_string,
      /««([^»]|»[^»])*»»/,
      /«[^\n«][^\n]*/,
      /«\n/,
      /---+[\s\S]*/,
    ),

    // `~"..."` renders the code between each pair of `|`.
    template_string: $ => seq(
      '~"',
      repeat(choice(
        $.string_content,
        $.escape_sequence,
        $.interpolation,
      )),
      token.immediate('"'),
    ),

    string_content: _ => token.immediate(prec(1, /[^"|\\]+/)),

    escape_sequence: _ => token.immediate(/\\./),

    interpolation: $ => seq(
      token.immediate('|'),
      repeat(choice(
        $._atom,
        alias($._symbol_without_pipe, $.symbol),
      )),
      '|',
    ),

    char: _ => /'([^'\\\n]|\\[^\n][^'\n]*)'/,

    integer: _ => token(choice(
      /0x[0-9A-Fa-f]+/,
      /0b[01]+/,
      /0o[0-7]+/,
      /\d+/,
    )),

    floating: _ => token(choice(
      /\d+\.\d+([eE][+-]?\d+)?/,
      /\d+e[+-]?\d+/,
    )),

    rational: _ => /\d+:\d+/,

    version: _ => /\d+\.\d+\.\d+([+-][A-Za-z0-9+.-]*)?/,

    quantity: _ => /(\d+(\.\d+)?|\d+:\d+)`[A-Za-z0-9./]*/,

    unit: _ => /`[A-Za-z0-9./]*/,

    color: _ => /#[A-Za-z0-9]+/,
  },
});
