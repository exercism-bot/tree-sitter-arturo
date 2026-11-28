; Each function has its own parameters.
(function_definition) @local.scope

(parameter
  name: (identifier) @local.definition)

(parameter
  name: (literal
    (identifier) @local.definition))

; `name: value` defines `name`.
(label
  name: (identifier) @local.definition)

(identifier) @local.reference
