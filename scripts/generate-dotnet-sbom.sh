#!/bin/sh

# SPDX-FileCopyrightText: 2026 Ciolv
#
# SPDX-License-Identifier: EUPL-1.2

set -eu

usage() {
    printf 'Usage: %s --check|--update\n' "$0" >&2
    exit 2
}

[ "$#" -eq 1 ] || usage
mode=$1
case "$mode" in
    --check|--update) ;;
    *) usage ;;
esac

if ! command -v jq >/dev/null 2>&1; then
    printf 'jq is required to compare .NET SBOMs.\n' >&2
    exit 1
fi

project=src/SOCStash.Browser.Firefox/SOCStash.Browser.Firefox.csproj
output=artifacts/sbom
filename=socstash-dotnet.cdx.json
sbom=$output/$filename

if [ "$mode" = --update ]; then
    mkdir -p "$output"
    # Keep the candidate on the same filesystem so replacing the SBOM is atomic.
    temporary=$(mktemp -d "$output/.cyclonedx.XXXXXX")
else
    temporary=$(mktemp -d)
fi
trap 'rm -rf -- "$temporary"' EXIT
trap 'exit 1' HUP INT TERM

candidate=$temporary/$filename
dotnet restore "$project" -p:Configuration=Release
dotnet tool run dotnet-CycloneDX "$project" \
    --disable-package-restore --output "$temporary" \
    --output-format Json --filename "$filename"

normalize() {
    # CycloneDX gives each run a fresh serial number and timestamp.
    jq -e -s -S '
        if length == 1 and (.[0] | type) == "object" then
            .[0] | del(.serialNumber, .metadata.timestamp)
        else
            error("Expected one SBOM JSON object")
        end
    ' "$1"
}

normalize "$candidate" >"$temporary/candidate.normalized.json"
if [ -f "$sbom" ] && normalize "$sbom" >"$temporary/current.normalized.json"; then
    if cmp -s "$temporary/current.normalized.json" "$temporary/candidate.normalized.json"; then
        printf 'SBOM is up to date: %s\n' "$sbom"
        exit 0
    fi
fi

if [ "$mode" = --check ]; then
    printf 'SBOM is missing or out of date: %s\n' "$sbom" >&2
    printf 'Run `sh scripts/generate-dotnet-sbom.sh --update`, then stage the SBOM.\n' >&2
    exit 1
fi

# CycloneDX omits the final newline expected by pre-commit.
jq '.' "$candidate" >"$temporary/formatted.json"
mv -- "$temporary/formatted.json" "$sbom"
printf 'Updated SBOM: %s\n' "$sbom"
