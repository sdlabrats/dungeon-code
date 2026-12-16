// @ts-check

import realm01 from './realm-01-intro.js';
import realm02 from './realm-02-variables.js';
import realm03 from './realm-03-operators.js';
import realm04 from './realm-04-conditionals.js';
import realm05 from './realm-05-loops.js';
import realm06 from './realm-06-functions.js';

/** @type {import('../src/types.js').RealmDef[]} */
export const REALMS = [
  realm01,
  realm04,
  realm03,
  realm02,
  realm05,
  realm06,
];

/**
 * Resolve every level in every realm, attaching its Realm metadata and shared Unit scroll.
 * @type {import('../src/types.js').LevelDef[]}
 */
export const LEVELS = REALMS.flatMap((realm) =>
  realm.levels.map((lvl) => {
    const unit = lvl.unitId ? realm.units[lvl.unitId] : null;
    const baseLesson = unit
      ? unit.lesson
      : {
          heading: lvl.concept,
          summary: lvl.objectiveText,
          exampleCode: '',
        };

    return {
      ...lvl,
      realmId: realm.id,
      realmOrder: realm.order,
      unitTitle: unit ? unit.title : undefined,
      lesson: {
        ...baseLesson,
        tips: lvl.hints || baseLesson.tips || [],
      },
    };
  })
);
