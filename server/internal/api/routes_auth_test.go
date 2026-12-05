package api

import (
	"go/ast"
	"go/parser"
	"go/token"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"testing"
)

// wantPublic is every /api/ route reachable without a session. Adding one is a security
// decision: it must change here, on purpose, with publicAPI.
var wantPublic = []string{
	"GET /api/v1/auth/state",
	"POST /api/v1/auth/login",
	"POST /api/v1/auth/passkey/login/begin",
	"POST /api/v1/auth/passkey/login/finish",
	"POST /api/v1/auth/setup",
	"POST /api/v1/hooks/{slug}",
}

var routePattern = regexp.MustCompile(`^(GET|HEAD|POST|PUT|PATCH|DELETE) (/api/\S*)$`)

// declaredRoutes reads every "METHOD /api/…" pattern in the package's source: a route added
// tomorrow is checked without anyone listing it here.
func declaredRoutes(t *testing.T) []string {
	t.Helper()
	files, err := filepath.Glob("*.go")
	if err != nil {
		t.Fatal(err)
	}
	fset := token.NewFileSet()
	var parsed []*ast.File
	for _, name := range files {
		if strings.HasSuffix(name, "_test.go") {
			continue
		}
		f, err := parser.ParseFile(fset, name, nil, 0)
		if err != nil {
			t.Fatal(err)
		}
		parsed = append(parsed, f)
	}
	// String constants, so that "POST "+hookPrefix+"{slug}" reads as the route it builds.
	consts := map[string]string{}
	for _, f := range parsed {
		for _, d := range f.Decls {
			g, ok := d.(*ast.GenDecl)
			if !ok || g.Tok != token.CONST {
				continue
			}
			for _, spec := range g.Specs {
				vs := spec.(*ast.ValueSpec)
				for i, id := range vs.Names {
					if i < len(vs.Values) {
						if s, ok := fold(vs.Values[i], nil); ok {
							consts[id.Name] = s
						}
					}
				}
			}
		}
	}
	seen := map[string]bool{}
	for _, f := range parsed {
		ast.Inspect(f, func(n ast.Node) bool {
			e, ok := n.(ast.Expr)
			if !ok {
				return true
			}
			if s, ok := fold(e, consts); ok && routePattern.MatchString(s) {
				seen[s] = true
			}
			return true
		})
	}
	routes := make([]string, 0, len(seen))
	for r := range seen {
		routes = append(routes, r)
	}
	sort.Strings(routes)
	return routes
}

// fold evaluates a string literal, a known constant, or their concatenation.
func fold(e ast.Expr, consts map[string]string) (string, bool) {
	switch e := e.(type) {
	case *ast.BasicLit:
		if e.Kind != token.STRING {
			return "", false
		}
		s, err := strconv.Unquote(e.Value)
		return s, err == nil
	case *ast.Ident:
		s, ok := consts[e.Name]
		return s, ok
	case *ast.ParenExpr:
		return fold(e.X, consts)
	case *ast.BinaryExpr:
		if e.Op != token.ADD {
			return "", false
		}
		l, ok := fold(e.X, consts)
		if !ok {
			return "", false
		}
		r, ok := fold(e.Y, consts)
		return l + r, ok
	}
	return "", false
}

var wildcard = regexp.MustCompile(`\{[^}]+\}`)

func TestOnlyListedRoutesArePublic(t *testing.T) {
	routes := declaredRoutes(t)
	if len(routes) < 50 {
		t.Fatalf("found only %d routes: the source scan is broken", len(routes))
	}
	declared := map[string]bool{}
	for _, r := range routes {
		declared[r] = true
	}
	public := map[string]bool{}
	for _, r := range wantPublic {
		public[r] = true
		if !declared[r] {
			t.Errorf("wantPublic lists %q, which no handler declares", r)
		}
	}

	// No cookie: the auth service is never consulted, the decision is the allowlist alone.
	h := requireSession(nil, http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusTeapot)
	}))
	for _, route := range routes {
		method, path, _ := strings.Cut(route, " ")
		path = wildcard.ReplaceAllString(path, "x")
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest(method, path, nil))
		reached := rec.Code == http.StatusTeapot
		switch {
		case public[route] && !reached:
			t.Errorf("%s: public route refused without session (%d)", route, rec.Code)
		case !public[route] && reached:
			t.Errorf("%s: reachable without session; protect it or add it to wantPublic", route)
		case !public[route] && rec.Code != http.StatusUnauthorized:
			t.Errorf("%s: status %d without session, want 401", route, rec.Code)
		}
	}
}
