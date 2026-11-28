package tree_sitter_arturo_test

import (
	"testing"

	tree_sitter "github.com/tree-sitter/go-tree-sitter"
	tree_sitter_arturo "github.com/exercism/tree-sitter-arturo/bindings/go"
)

func TestCanLoadGrammar(t *testing.T) {
	language := tree_sitter.NewLanguage(tree_sitter_arturo.Language())
	if language == nil {
		t.Errorf("Error loading Arturo grammar")
	}
}
