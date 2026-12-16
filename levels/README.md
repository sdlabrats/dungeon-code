# Modular Realms, Units & Dungeon Levels

Levels are organized into **Realms** (`levels/realm-01-intro.js` .. `levels/realm-06-functions.js`) and registered in `levels/index.js`.

## Structure

Each Realm file defines:
- `id`, `order`, `title`, `subtitle`, `description`, `accentColor`, `accentSoft`, `badgeIcon`
- `units`: Shared concept scrolls keyed by `unitId`. Practice/apply levels inside the same unit automatically reuse that unit's scroll without duplicating text!
- `levels`: Sequential `LevelDef` entries referencing `unitId` (with `isUnitIntro: true` on the first level of the unit).

## Adding a Level or Realm

1. Add a level object to a Realm's `levels` array (or create a new `levels/realm-07-*.js` file and import it in `levels/index.js`).
2. Assign a unique `id`, sequential `order`, `unitId`, `map`, `hints`, `snippetHelper`, `starterCode`, `solutionCode`, and `winConditions`.
3. The Realms hub and each Realm's color-coded Dungeon Map lay out and link levels automatically.
