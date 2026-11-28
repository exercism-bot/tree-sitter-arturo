// Arturo's curly-brace strings can nest (`{a {b} c}`), which a regular
// expression can't match, so this scanner reads them. It follows
// parseCurlyString in Arturo's own parser (src/vm/parse.nim):
//
// - `{...}` is a string, and the braces inside it must balance.
// - `{:...:}` is a verbatim string, and ends at the first `:}`.
// - `{/.../}` is a regex. It ends at a `/` followed by optional `i`, `m` or
//   `s` flags and a `}`.
// - `{!lang ...}` names the language of the string, and can be followed by
//   any of the three forms.

#include "tree_sitter/parser.h"

enum TokenType {
  CURLY_STRING,
  VERBATIM_STRING,
  REGEX,
};

void *tree_sitter_arturo_external_scanner_create(void) { return NULL; }
void tree_sitter_arturo_external_scanner_destroy(void *payload) {}
unsigned tree_sitter_arturo_external_scanner_serialize(void *payload, char *buffer) { return 0; }
void tree_sitter_arturo_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {}

static bool is_letter(int32_t c) {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
}

static bool is_flag(int32_t c) {
  return c == 'i' || c == 'm' || c == 's';
}

bool tree_sitter_arturo_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  if (!valid_symbols[CURLY_STRING] && !valid_symbols[VERBATIM_STRING] && !valid_symbols[REGEX]) {
    return false;
  }

  while (lexer->lookahead == ' ' || lexer->lookahead == '\t' || lexer->lookahead == '\n' ||
         lexer->lookahead == '\r' || lexer->lookahead == ',') {
    lexer->advance(lexer, true);
  }

  if (lexer->lookahead != '{') return false;
  lexer->advance(lexer, false);

  if (lexer->lookahead == '!') {
    lexer->advance(lexer, false);
    while (is_letter(lexer->lookahead)) lexer->advance(lexer, false);
  }

  if (lexer->lookahead == ':') {
    lexer->advance(lexer, false);
    while (!lexer->eof(lexer)) {
      if (lexer->lookahead == ':') {
        lexer->advance(lexer, false);
        if (lexer->lookahead == '}') {
          lexer->advance(lexer, false);
          lexer->result_symbol = VERBATIM_STRING;
          return true;
        }
      } else {
        lexer->advance(lexer, false);
      }
    }
    return false;
  }

  if (lexer->lookahead == '/') {
    lexer->advance(lexer, false);
    while (!lexer->eof(lexer)) {
      if (lexer->lookahead == '\\') {
        lexer->advance(lexer, false);
        if (lexer->lookahead == '/') lexer->advance(lexer, false);
      } else if (lexer->lookahead == '/') {
        lexer->advance(lexer, false);
        // The `/` ends the regex only if the flags and a `}` follow it.
        // Otherwise it's part of the pattern, as in `{//items/}`.
        while (is_flag(lexer->lookahead)) lexer->advance(lexer, false);
        if (lexer->lookahead == '}') {
          lexer->advance(lexer, false);
          lexer->result_symbol = REGEX;
          return true;
        }
      } else {
        lexer->advance(lexer, false);
      }
    }
    return false;
  }

  int depth = 1;
  while (!lexer->eof(lexer)) {
    if (lexer->lookahead == '{') {
      depth++;
    } else if (lexer->lookahead == '}') {
      depth--;
      if (depth == 0) {
        lexer->advance(lexer, false);
        lexer->result_symbol = CURLY_STRING;
        return true;
      }
    }
    lexer->advance(lexer, false);
  }
  return false;
}
