const fs = require("node:fs");
const path = require("node:path");
// The supplied content package is canonical. Commit its byte-identical mobile
// artifact; tests reject drift. No Firebase data or environment is involved.
const source = path.resolve(
  __dirname,
  "../../../docs/content/dna-catalogue-v1/VibeCheck_DNA_Catalogue_v1.json",
);
const target = path.resolve(
  __dirname,
  "../src/features/dna/data/catalogue.v1.json",
);
JSON.parse(fs.readFileSync(source, "utf8"));
fs.copyFileSync(source, target);
console.log("Imported draft DNA catalogue into the Expo app.");
