# QPM security boundary

- Package names are validated before path construction.
- Registry packages are resolved from a local directory selected by `QPM_REGISTRY`.
- No network requests or install-time scripts are executed.
- This milestone does not yet verify package signatures or artifact hashes. Treat local registry contents as trusted input.
- Do not use untrusted packages in production until integrity verification and permission controls are implemented.
