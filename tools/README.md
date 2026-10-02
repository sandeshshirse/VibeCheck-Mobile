# Packaging integrity
verify_package.py checks all tracked source paths exist and reports changes since packaging. It does not stop legitimate code edits. Regenerate the manifest when deliberately renaming/removing paths. The delivered ZIP has an archive checksum and validation report, but that is not a security certification.
