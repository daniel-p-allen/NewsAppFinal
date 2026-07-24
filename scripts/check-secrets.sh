#!/usr/bin/env bash
# Refuse to ship if anything resembling a real credential or real personal
# data is in the tree.
#
# The rules match what this repository can actually leak:
#
#   - Stripe keys (sk_live_/sk_test_/rk_live_) and webhook secrets (whsec_)
#   - SendGrid keys (SG.xxx.xxx)
#   - Mailchimp keys (32 hex chars ending in a -usNN datacenter suffix)
#   - a JWT signing secret written into source instead of the environment
#   - a Firebase key (AIzaSy...) finding its way back in — Firebase was
#     removed at M3, so any reappearance is a mistake by definition
#   - real personal data: the app handles names and email addresses, and the
#     seed and tests must only ever use reserved demo domains
#
# There is deliberately no database or cloud-host rule: this app is SQLite in
# a local file, and a check for things the project cannot contain is noise
# that trains you to ignore the output.
#
# The demo password ("password123") is committed on purpose — it signs into
# three fictional accounts in a throwaway local database. It is not a
# credential to anything real, and no rule here flags it.
#
# Usage: make check   (or ./scripts/check-secrets.sh)

set -uo pipefail
cd "$(dirname "$0")/.."

status=0

# This script contains the patterns it searches for, so it always excludes
# itself. -I on the greps skips binary files, so the screenshots in
# docs/screenshots/ are never scanned byte by byte.
tracked_files () {
    git ls-files -z | grep -zZv -e '^scripts/check-secrets.sh$'
}

# Files that legitimately hold real credentials at runtime. They must never be
# tracked. .env.example is a committed template and is fine.
echo "Checking for credential files that should not be tracked..."
creds=$(git ls-files \
    | grep -E '(^|/)(\.env(\..*)?|.*\.pem|.*\.key|.*\.p12|.*\.db|serviceAccount.*\.json|google-services\.json)$' \
    | grep -v '\.env\.example$')

if [ -n "$creds" ]; then
    echo "  FAIL  these are tracked by git and can hold real credentials:"
    echo "$creds" | sed 's/^/          /'
    status=1
fi

# Stripe: secret keys, restricted keys, webhook signing secrets. Publishable
# keys (pk_) are excluded — they are designed to ship in a client.
echo "Checking for Stripe secrets..."
stripe=$(tracked_files | xargs -0 grep -IhoE '\b(sk_live_|sk_test_|rk_live_|whsec_)[A-Za-z0-9]{16,}' 2>/dev/null | sort -u)

if [ -n "$stripe" ]; then
    echo "  FAIL  found what look like Stripe secrets:"
    echo "$stripe" | sed 's/^/          /' | cut -c1-30
    status=1
fi

# SendGrid keys are three dot-separated base64ish segments starting "SG.".
echo "Checking for SendGrid keys..."
sendgrid=$(tracked_files | xargs -0 grep -IhoE '\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}' 2>/dev/null | sort -u)

if [ -n "$sendgrid" ]; then
    echo "  FAIL  found what look like SendGrid keys:"
    echo "$sendgrid" | sed 's/^/          /' | cut -c1-30
    status=1
fi

# Mailchimp keys are 32 hex characters with a -usNN datacenter suffix.
echo "Checking for Mailchimp keys..."
mailchimp=$(tracked_files | xargs -0 grep -IhoE '\b[a-f0-9]{32}-us[0-9]{1,2}\b' 2>/dev/null | sort -u)

if [ -n "$mailchimp" ]; then
    echo "  FAIL  found what look like Mailchimp keys:"
    echo "$mailchimp" | sed 's/^/          /' | cut -c1-30
    status=1
fi

# A JWT secret assigned a literal value in source. The server reads
# JWT_SECRET from the environment or generates one per process; a hard-coded
# value would let anyone forge tokens.
echo "Checking for hard-coded JWT secrets..."
jwt=$(tracked_files \
    | xargs -0 grep -IhnE 'JWT_SECRET[[:space:]]*[:=][[:space:]]*["'"'"'][^"'"'"']{8,}' 2>/dev/null \
    | grep -v 'test-secret-not-used-anywhere-real' \
    | sort -u)

if [ -n "$jwt" ]; then
    echo "  FAIL  found a JWT secret written into source:"
    echo "$jwt" | sed 's/^/          /' | cut -c1-60
    status=1
fi

# Firebase browser keys. Firebase left this codebase at M3; a key reappearing
# means configuration is being pasted back in.
echo "Checking for Firebase API keys..."
firebase=$(tracked_files | xargs -0 grep -IhoE '\bAIzaSy[A-Za-z0-9_-]{30,}' 2>/dev/null | sort -u)

if [ -n "$firebase" ]; then
    echo "  FAIL  found what look like Firebase API keys:"
    echo "$firebase" | sed 's/^/          /' | cut -c1-30
    status=1
fi

# Private keys are unambiguous: the PEM header is the whole tell.
echo "Checking for private key material..."
pem=$(tracked_files | xargs -0 grep -Il 'BEGIN .*PRIVATE KEY' 2>/dev/null | sort -u)

if [ -n "$pem" ]; then
    echo "  FAIL  these files contain private key material:"
    echo "$pem" | sed 's/^/          /'
    status=1
fi

# Personal data. Every email address in the tree must use a reserved demo
# domain: example.com/.org/.net (RFC 2606), the app's own placeholder
# user@here.com, and admin@admin.com, which survives only in a comment
# describing the defect it used to be. A real address in the seed, a test or
# a doc is exactly the mistake this rule exists to catch. The lockfiles are
# machine-generated and excluded.
echo "Checking for real email addresses..."
emails=$(tracked_files | grep -zZv -e 'package-lock\.json$' \
    | xargs -0 grep -IhoE '\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b' 2>/dev/null \
    | grep -viE '@(example\.(com|org|net)|here\.com|admin\.com)$' \
    | sort -u)

if [ -n "$emails" ]; then
    echo "  FAIL  found email addresses outside the reserved demo domains:"
    echo "$emails" | sed 's/^/          /'
    status=1
fi

if [ "$status" -eq 0 ]; then
    echo
    echo "OK — nothing that looks like a real credential or real personal data."
else
    echo
    echo "Secret check FAILED. Do not commit."
fi

exit "$status"
