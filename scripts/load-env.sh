#!/usr/bin/env bash
# Loads KEY=VALUE pairs from .env into the environment WITHOUT executing them.
# `source .env` breaks on values with shell characters, such as the Convex admin key
# (it contains a "|"). Handles comments, blank lines, 'single' or "double" quotes,
# a trailing " # comment", and Windows line endings.
load_env() {
  local file="${1:-.env}" line key value
  local kv='^[[:space:]]*([A-Za-z_][A-Za-z0-9_]*)=(.*)$'
  local dq='^"(.*)"[[:space:]]*(#.*)?$'
  local sq="^'(.*)'[[:space:]]*(#.*)?\$"
  [ -f "$file" ] || { echo "Missing $file. Run: cp .env.example .env" >&2; return 1; }
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%$'\r'}"
    [[ "$line" =~ ^[[:space:]]*# ]] && continue
    [[ "$line" =~ $kv ]] || continue
    key="${BASH_REMATCH[1]}"
    value="${BASH_REMATCH[2]}"
    if [[ "$value" =~ $dq ]]; then
      value="${BASH_REMATCH[1]}"
    elif [[ "$value" =~ $sq ]]; then
      value="${BASH_REMATCH[1]}"
    else
      value="${value%%[[:space:]]#*}"
      value="${value%"${value##*[![:space:]]}"}"
    fi
    export "$key=$value"
  done < "$file"
}
