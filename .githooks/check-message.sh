#!/bin/sh
# Checks a commit message against the rules in CONTRIBUTING.md ("Commit messages").
#
#   check-message.sh --title "feat(web): add filter"   a pull request title, as CI does
#   check-message.sh .git/COMMIT_EDITMSG               a message file, as the commit-msg hook does
#
# Types and scopes are defined here; keep the lists in CONTRIBUTING.md in step.
set -eu
LC_ALL=C
export LC_ALL

types='feat|fix|docs|refactor|test|perf|build|ci|chore'
scopes='backend|web|mobile|api|db|docs|infra'
max=100

second=''
if [ "${1:-}" = "--title" ]; then
  title=${2-}
else
  # What git will commit: without comments and without the diff shown by `git commit -v`.
  message=$(sed -e '/^# -* >8 -*$/,$d' -e '/^#/d' "$1" | sed -e '/./,$!d')
  title=$(printf '%s\n' "$message" | sed -n 1p)
  second=$(printf '%s\n' "$message" | sed -n 2p)
  # An empty message aborts the commit anyway; merges and fixups never reach main.
  case $title in '' | 'Merge '* | 'fixup! '* | 'squash! '* | 'amend! '*) exit 0 ;; esac
fi

# Written by `git revert` and by GitHub's revert button.
case $title in 'Revert "'*) exit 0 ;; esac

problems=''
problem() { problems="$problems
  - $1"; }
matches() { printf '%s\n' "$title" | grep -Eq -- "$1"; }

if ! matches '^[A-Za-z]+(\([^()]*\))?!?: [^ ]'; then
  problem 'use the form <type>(<scope>): <summary>, the scope is optional'
else
  matches "^($types)[(!:]" || problem "unknown type, use one of: $(echo "$types" | tr '|' ' ')"
  if matches '^[A-Za-z]+\('; then
    matches "^[A-Za-z]+\\(($scopes)\\)" || problem "unknown scope, use one of: $(echo "$scopes" | tr '|' ' ')"
  fi
  # "Add …" is rejected, names such as "OpenAPI" are not.
  ! matches '^[^:]*: [A-Z][a-z]*( |$)' || problem 'start the summary in lower case'
  ! matches '\.$' || problem 'remove the trailing period'
fi
[ "${#title}" -le "$max" ] || problem "shorten the first line to $max characters, it has ${#title}"
[ -z "$second" ] || problem 'leave the second line empty'

if [ -n "$problems" ]; then
  {
    printf 'Not a valid commit message: %s\n%s\n\n' "$title" "$problems"
    printf 'Example: feat(web): add category filter to transaction list\n'
    printf 'Rules:   CONTRIBUTING.md, section "Commit messages"\n'
  } >&2
  exit 1
fi
