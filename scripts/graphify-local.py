"""Check the local corpus and refresh Graphify's deterministic index."""

import argparse
import os
from pathlib import Path
import subprocess

from graphify.detect import detect, ignored_predicate

ROOT = Path(__file__).resolve().parents[1]
CLI = ROOT / ".graphify-tools/bin/graphify"
ROOT_FILES = {
    ".prettierrc.json", "AGENTS.md", "README.md", "package.json", "pnpm-workspace.yaml",
    "eslint.config.mjs", "tsconfig.base.json", "tsconfig.json", "vitest.config.ts",
}
SOURCE_PREFIXES = ("apps/mobile/", "apps/web/", "packages/", "supabase/", "docs/", "scripts/", ".github/")
TEXT_SUFFIXES = {".ts", ".tsx", ".js", ".cjs", ".mjs", ".css", ".json", ".toml", ".sql", ".md", ".yml", ".yaml", ".py"}
EXCLUSION_PROBES = (
    "apps/mobile/.env.local", "apps/web/.env.local", "apps/mobile/.env.example",
    "apps/web/private.pem", "apps/mobile/credentials/service-account.json",
    ".git/config", "apps/web/node_modules/lib/index.js", "apps/web/.next/server.js",
    "apps/mobile/.expo/generated.ts", "apps/mobile/assets/workday/deck.jpg",
    "packages/design-tokens/fonts/Inter-400.ttf", "coverage/summary.json",
    "tmp/notes.md", "supabase/.temp/project-ref", "graphify-out/graph.json",
    ".graphify-tools/tools/graphifyy/bin/graphify",
)


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--check", action="store_true", help="Verify exclusions without building the graph")
    args.add_argument("--force", action="store_true", help="Permit a smaller rebuild after removals")
    options = args.parse_args()

    # Prevent opt-in integrations inherited from a local shell.
    os.environ["GRAPHIFY_GOOGLE_WORKSPACE"] = "0"
    os.environ["GRAPHIFY_OUT"] = "graphify-out"
    excluded = ignored_predicate(ROOT, gitignore=False)
    if not all(excluded(ROOT / path) for path in EXCLUSION_PROBES):
        raise SystemExit("Graphify exclusion preflight failed. Review .graphifyignore.")

    detected = detect(ROOT, follow_symlinks=False, google_workspace=False)
    paths = {Path(path).relative_to(ROOT) for entries in detected["files"].values() for path in entries}
    outside_scope = [
        path for path in paths
        if excluded(ROOT / path) or (
            path.as_posix() not in ROOT_FILES
            and not (path.as_posix().startswith(SOURCE_PREFIXES) and path.suffix in TEXT_SUFFIXES)
        )
    ]
    if outside_scope or detected["walk_errors"]:
        raise SystemExit(
            f"Graphify blocked: {len(outside_scope)} out-of-scope inputs, "
            f"{len(detected['walk_errors'])} scan errors. Review .graphifyignore before retrying."
        )
    print(f"Graphify scope verified: {len(paths)} text inputs and {len(EXCLUSION_PROBES)} exclusion checks.", flush=True)
    if not options.check:
        command = [str(CLI), "update", "."]
        if options.force:
            command.append("--force")
        subprocess.run(command, cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
