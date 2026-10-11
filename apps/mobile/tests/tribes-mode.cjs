const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const screens = read("src/features/tribes/screens/TribeScreens.tsx");
const connected = read("src/features/tribes/screens/ConnectedTribesScreens.tsx");
const service = read("src/services/firebase/tribesService.ts");
const settings = read("src/features/settings/screens/SettingsScreens.tsx");

assert.match(screens, /if \(auth\.mode !== "preview"\) return <ConnectedTribesScreen/, "all non-preview Tribe browsing uses the connected surface");
assert.match(screens, /if \(auth\.mode !== "preview"\) return <Frame[^]*?CONVERSATIONS AREN.?T CONNECTED/, "non-preview Tribe rooms never render local sample conversations");
assert.match(screens, /if \(auth\.mode !== "preview"\) return <Frame[^]*?PLANS AREN.?T CONNECTED/, "non-preview Tribe plans never render local sample plans");
assert.match(service, /services\.mode !== "emulator"/, "trusted Tribe callables cannot fall back to a cloud or preview service");
assert.match(connected, /trusted Tribe service is not deployed[^]*?not substituted/i, "development mode explains unavailable service without sample substitution");
assert.match(settings, /if \(auth\.mode !== "preview"\) return/, "Settings Tribe entry does not use preview preferences in connected modes");

console.log("Tribe preview/emulator/development isolation checks passed.");
