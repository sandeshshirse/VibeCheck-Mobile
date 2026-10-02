# Inventory

- SCREENS.md / screens.json: 159 exported screen symbols, including aliases.
- navigation-actions.json: literal navigation targets with source locations; dynamic resets/maps require runtime inspection.
- ui-actions.json: 629 actual UI callback bindings from parsed source, including control labels and callback code; provider/API implementation must be reviewed at its source.
- source-relocations.json: old-to-new directory mapping.
- original-source-preservation.json: original file hashes and destinations.
- source-manifest.json: packaged source hashes for handoff integrity.

These inventories describe code, not live backend capabilities. Run node tools/generate-actions.cjs after mobile dependencies are installed to refresh event bindings.
