// Package deploycheck holds static checks on the Compose files in deploy/: the security baseline
// (SECURITY.md) and the agent's Docker proxy (AGENT-STUDY.md, option 1.b) fail CI instead of
// relying on a reviewer. scripts/check-agent-proxy.sh still probes the running proxy on a host.
package deploycheck

import (
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"go.yaml.in/yaml/v3"
)

type service struct {
	Image       string   `yaml:"image"`
	ReadOnly    bool     `yaml:"read_only"`
	CapDrop     []string `yaml:"cap_drop"`
	SecurityOpt []string `yaml:"security_opt"`
	MemLimit    string   `yaml:"mem_limit"`
	NetworkMode string   `yaml:"network_mode"`
	Ports       []string `yaml:"ports"`
	Command     []string `yaml:"command"`
	Volumes     []any    `yaml:"volumes"`
}

type composeFile struct {
	Services map[string]service `yaml:"services"`
	Networks map[string]struct {
		Internal bool `yaml:"internal"`
	} `yaml:"networks"`
}

// Production files only: deploy/dev is a throwaway database on the developer's machine.
var productionFiles = []string{"server/compose.yml", "agent/compose.yml"}

// Images built by the release workflow and pushed to the local Gitea registry.
const ownRegistry = "git.example.com/"

const (
	proxyService = "docker-proxy"
	dockerSocket = "/var/run/docker.sock"
	// The four reads the agent needs, nothing else (no inspect: it returns environment variables).
	proxyAllowGET  = "-allowGET=(/v1\\.[0-9]+)?/(_ping|version|containers/json|events)"
	proxyAllowHEAD = "-allowHEAD=(/v1\\.[0-9]+)?/_ping"
)

func load(t *testing.T, rel string) composeFile {
	t.Helper()
	raw, err := os.ReadFile(filepath.Join("..", "..", "..", "deploy", rel))
	if err != nil {
		t.Fatal(err)
	}
	var f composeFile
	if err := yaml.Unmarshal(raw, &f); err != nil {
		t.Fatalf("%s: %v", rel, err)
	}
	if len(f.Services) == 0 {
		t.Fatalf("%s: no services", rel)
	}
	return f
}

func volumeStrings(vs []any) []string {
	out := make([]string, 0, len(vs))
	for _, v := range vs {
		switch v := v.(type) {
		case string:
			out = append(out, v)
		case map[string]any:
			src, _ := v["source"].(string)
			tgt, _ := v["target"].(string)
			out = append(out, src+":"+tgt)
		}
	}
	return out
}

func TestEveryServiceIsHardened(t *testing.T) {
	for _, rel := range productionFiles {
		for name, s := range load(t, rel).Services {
			where := rel + " " + name
			if !s.ReadOnly {
				t.Errorf("%s: read_only must be true", where)
			}
			if !slices.Contains(s.CapDrop, "ALL") {
				t.Errorf("%s: cap_drop must contain ALL", where)
			}
			if !slices.Contains(s.SecurityOpt, "no-new-privileges:true") {
				t.Errorf("%s: security_opt must contain no-new-privileges:true", where)
			}
			if s.MemLimit == "" {
				t.Errorf("%s: mem_limit is required", where)
			}
		}
	}
}

func TestThirdPartyImagesArePinnedByDigest(t *testing.T) {
	for _, rel := range productionFiles {
		for name, s := range load(t, rel).Services {
			if strings.HasPrefix(s.Image, ownRegistry) {
				continue
			}
			if !strings.Contains(s.Image, "@sha256:") {
				t.Errorf("%s %s: image %q must be pinned with @sha256:", rel, name, s.Image)
			}
		}
	}
}

func TestOnlyTheProxyTouchesTheDockerSocket(t *testing.T) {
	for _, rel := range productionFiles {
		for name, s := range load(t, rel).Services {
			for _, v := range volumeStrings(s.Volumes) {
				if !strings.Contains(v, "docker.sock") || strings.HasPrefix(v, "proxy-socket:") {
					continue
				}
				if rel != "agent/compose.yml" || name != proxyService {
					t.Errorf("%s %s: mounts the Docker socket (%s); only %s may", rel, name, v, proxyService)
				} else if v != dockerSocket+":"+dockerSocket+":ro" {
					t.Errorf("%s %s: socket must be mounted read-only, got %s", rel, name, v)
				}
			}
		}
	}
}

func TestProxyAllowsOnlyTheAgentReads(t *testing.T) {
	p, ok := load(t, "agent/compose.yml").Services[proxyService]
	if !ok {
		t.Fatalf("agent/compose.yml: no %s service", proxyService)
	}
	if p.NetworkMode != "none" {
		t.Errorf("%s: network_mode must be none, got %q", proxyService, p.NetworkMode)
	}
	if len(p.Ports) > 0 {
		t.Errorf("%s: must publish no port, got %v", proxyService, p.Ports)
	}
	var allows []string
	for _, arg := range p.Command {
		if strings.HasPrefix(arg, "-allow") {
			allows = append(allows, arg)
		}
	}
	want := []string{proxyAllowGET, proxyAllowHEAD}
	if !slices.Equal(allows, want) {
		t.Errorf("%s: allow rules = %q, want exactly %q", proxyService, allows, want)
	}
}

func TestDatabaseNetworkIsInternal(t *testing.T) {
	f := load(t, "server/compose.yml")
	if !f.Networks["db"].Internal {
		t.Error("server/compose.yml: network db must be internal")
	}
	if len(f.Services["db"].Ports) > 0 {
		t.Errorf("server/compose.yml db: must publish no port, got %v", f.Services["db"].Ports)
	}
}
