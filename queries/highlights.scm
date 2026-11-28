(comment) @comment

[
  (string)
  (template_string)
] @string

(escape_sequence) @string.escape
(regex) @string.regexp
(char) @character

[
  (integer)
  (rational)
  (quantity)
  (version)
] @number

(floating) @number.float
(unit) @constant
(color) @constant

[
  (true)
  (false)
] @boolean

(null) @constant.builtin

(type) @type

[
  (attribute)
  (attribute_label)
] @attribute

[
  (literal)
  (path_literal)
  (symbol_literal)
] @string.special.symbol

(function_definition
  keyword: _ @keyword.function)

(parameter
  name: (identifier) @variable.parameter)

(label
  name: (identifier) @variable)

(path_label
  path: (path
    key: (identifier) @property))

(path
  key: (identifier) @property)

(symbol) @operator

(interpolation
  "|" @punctuation.special)

[
  "["
  "]"
  "("
  ")"
  "#["
] @punctuation.bracket

(identifier) @variable
