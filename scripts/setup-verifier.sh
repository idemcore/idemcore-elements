#!/bin/sh
# Installs the published open verifier for the parity tests.
set -e
python3 -m venv .venv-verify
.venv-verify/bin/pip install -q 'idemcore-verify==0.5.1' cryptography
.venv-verify/bin/python -m idemcore_verify --version
