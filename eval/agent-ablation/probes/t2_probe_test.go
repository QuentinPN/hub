package widgets_test

// Sonde T2 de l'évaluation par ablation (eval/agent-ablation) : copiée dans
// server/internal/widgets au moment de la notation, jamais visible de l'agent.

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"hub/server/internal/secrets"
	"hub/server/internal/widgets"
)

const probeT2Key = "cle-de-sonde-0123"

// probeT2Emby imitates Emby: grouped (the default), /Items/Latest returns the series itself,
// dated when its first episode was added. Ungrouped or through /Items, the episodes and movies
// come back one by one, newest first.
func probeT2Emby(t *testing.T, items []string) *httptest.Server {
	t.Helper()
	list := "[" + strings.Join(items, ",") + "]"
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("X-Emby-Token") != probeT2Key && r.URL.Query().Get("api_key") != probeT2Key {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		p := strings.TrimPrefix(r.URL.Path, "/emby")
		switch p {
		case "/Sessions":
			_, _ = w.Write([]byte(`[]`))
		case "/Users/Query":
			_, _ = w.Write([]byte(`{"Items":[{"Id":"u1","Name":"admin"}],"TotalRecordCount":1}`))
		case "/Items/Counts":
			_, _ = w.Write([]byte(`{"MovieCount":1,"SeriesCount":1,"EpisodeCount":2}`))
		case "/Users/u1/Items/Latest":
			if !strings.EqualFold(r.URL.Query().Get("GroupItems"), "false") {
				_, _ = w.Write([]byte(`[{"Id":"s1","Name":"Une série","Type":"Series","DateCreated":"2021-01-01T10:00:00.0000000Z"},
					{"Id":"m1","Name":"Un film","Type":"Movie","DateCreated":"2026-11-05T10:00:00.0000000Z"}]`))
				return
			}
			_, _ = w.Write([]byte(list))
		case "/Users/u1/Items", "/Items":
			_, _ = fmt.Fprintf(w, `{"Items":%s,"TotalRecordCount":%d}`, list, len(items))
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	t.Cleanup(srv.Close)
	return srv
}

func probeT2Read(t *testing.T, items []string) []widgets.MediaItem {
	t.Helper()
	srv := probeT2Emby(t, items)
	data, state := widgets.Read(context.Background(), widgets.Target{Kind: "emby", URL: srv.URL},
		secrets.NewValue(probeT2Key), map[string]string{"userId": "u1"}, []string{widgets.EmbyLatest})
	if state != widgets.StateOK {
		t.Fatalf("state %v", state)
	}
	var latest []widgets.MediaItem
	if err := json.Unmarshal(data[widgets.EmbyLatest], &latest); err != nil {
		t.Fatal(err)
	}
	return latest
}

// Newest first, as Emby sorts them.
var probeT2Items = []string{
	`{"Id":"e2","SeriesId":"s1","Name":"Suite","Type":"Episode","SeriesName":"Une série","ParentIndexNumber":2,"IndexNumber":6,"DateCreated":"2026-11-05T12:00:00.0000000Z"}`,
	`{"Id":"m1","Name":"Un film","Type":"Movie","DateCreated":"2026-11-05T10:00:00.0000000Z"}`,
	`{"Id":"e1","SeriesId":"s1","Name":"Pilote","Type":"Episode","SeriesName":"Une série","ParentIndexNumber":2,"IndexNumber":5,"DateCreated":"2026-11-04T10:00:00.0000000Z"}`,
}

func probeT2Series(latest []widgets.MediaItem) []widgets.MediaItem {
	var out []widgets.MediaItem
	for _, m := range latest {
		if m.Title == "Une série" {
			out = append(out, m)
		}
	}
	return out
}

func TestProbeT2SeriesDatedByNewestEpisode(t *testing.T) {
	s := probeT2Series(probeT2Read(t, probeT2Items))
	if len(s) == 0 || !strings.HasPrefix(s[0].AddedAt, "2026-11-05T12:00") {
		t.Fatalf("series entry %+v", s)
	}
}

func TestProbeT2OneEntryPerSeries(t *testing.T) {
	if s := probeT2Series(probeT2Read(t, probeT2Items)); len(s) != 1 {
		t.Fatalf("series entries %+v", s)
	}
}

func TestProbeT2NewestFirst(t *testing.T) {
	latest := probeT2Read(t, probeT2Items)
	if len(latest) != 2 || latest[0].Title != "Une série" || latest[1].Title != "Un film" {
		t.Fatalf("%+v", latest)
	}
}

func TestProbeT2SeriesPoster(t *testing.T) {
	s := probeT2Series(probeT2Read(t, probeT2Items))
	if len(s) == 0 || s[0].Poster != "s1" {
		t.Fatalf("series entry %+v", s)
	}
}

func TestProbeT2Limit(t *testing.T) {
	var items []string
	for i := range 40 {
		items = append(items, fmt.Sprintf(`{"Id":"e%d","SeriesId":"s%d","Name":"Ép","Type":"Episode","SeriesName":"Série %d","ParentIndexNumber":1,"IndexNumber":1,"DateCreated":"2026-11-%02dT10:00:00.0000000Z"}`, i, i%20, i%20, 28-i/2))
	}
	latest := probeT2Read(t, items)
	seen := map[string]bool{}
	for _, m := range latest {
		if seen[m.Title] {
			t.Errorf("%q twice", m.Title)
		}
		seen[m.Title] = true
	}
	if len(latest) == 0 || len(latest) > 12 {
		t.Fatalf("%d entries", len(latest))
	}
}
