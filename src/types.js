// @ts-check

/**
 * Shared JSDoc type definitions for Dungeon Code.
 */

/**
 * @typedef {'right' | 'left' | 'up' | 'down' | 'ahead'} Direction
 */

/**
 * @typedef {'wall' | 'floor' | 'exit' | 'trap' | 'gate' | 'ogre' | 'coin' | 'empty'} TileKind
 */

/**
 * @typedef {Object} OgreSpec
 * @property {number} x
 * @property {number} y
 * @property {number} [hp]
 * @property {[number, number]} [randomHp]
 * @property {string} [name]
 * @property {string} [label]
 */

/**
 * @typedef {Object} GateSpec
 * @property {number} x
 * @property {number} y
 * @property {number} code
 * @property {string} [clue]
 * @property {string} [codeFromVar]
 * @property {'identity' | 'double_plus_one'} [codeFormula]
 * @property {string} [displayLabel]
 */

/**
 * @typedef {Object} CustomObjectiveSpec
 * @property {string} label
 * @property {
 *   | 'hasVar'
 *   | 'reassignedVar'
 *   | 'varInMove'
 *   | 'varInUnlock'
 *   | 'ifChecksMethod'
 *   | 'elifChecksMethod'
 *   | 'hasElse'
 *   | 'attackInIf'
 *   | 'sayMatches'
 *   | 'hasFor'
 *   | 'moveInFor'
 *   | 'whileChecksMethod'
 *   | 'hasFunctionDef'
 *   | 'usesArithmeticOp'
 *   | 'usesComparison'
 * } kind
 * @property {string} [varName]
 * @property {string} [methodName]
 * @property {string} [text]
 * @property {string} [fnName]
 * @property {string} [op]
 */

/**
 * @typedef {Object} RandomTileSpec
 * @property {number} x
 * @property {number} y
 * @property {Array<'ogre' | 'trap' | 'coin' | 'empty'>} options
 * @property {string} label
 * @property {string} [ogreName]
 * @property {number} [ogreHp]
 */

/**
 * @typedef {Object} PresetVarSpec
 * @property {string} name
 * @property {number} min
 * @property {number} max
 * @property {string} label
 */

/**
 * @typedef {Object} WinConditions
 * @property {boolean} [reachExit]
 * @property {number} [minCoins]
 * @property {boolean} [collectAllCoins]
 * @property {boolean} [defeatAllOgres]
 */

/**
 * @typedef {'Variable' | 'TypeAnnotation' | 'Operator' | 'Arithmetic' | 'Comparison' | 'If' | 'ElifOrElse' | 'For' | 'While' | 'FunctionDef' | 'Parameter' | 'Return'} ConstructKind
 */

/**
 * @typedef {Object} ConceptLesson
 * @property {string} heading
 * @property {string} summary
 * @property {{ title: string, items: string[] }} [cheatSheet]
 * @property {string} exampleCode
 * @property {string[]} [tips]
 */

/**
 * @typedef {Object} LevelDef
 * @property {string} id
 * @property {number} order
 * @property {number} [realmOrder]
 * @property {string} [realmId]
 * @property {string} [unitId]
 * @property {string} [unitTitle]
 * @property {boolean} [isUnitIntro]
 * @property {string} nodeLabel
 * @property {string} title
 * @property {string} concept
 * @property {string} objectiveText
 * @property {string[]} map
 * @property {OgreSpec[]} [ogres]
 * @property {GateSpec[]} [gates]
 * @property {RandomTileSpec[]} [randomTiles]
 * @property {PresetVarSpec[]} [presetVariables]
 * @property {ConceptLesson} lesson
 * @property {string[]} [hints]
 * @property {{ title: string, code: string, tip: string }} [snippetHelper]
 * @property {string} starterCode
 * @property {string} solutionCode
 * @property {WinConditions} winConditions
 * @property {ConstructKind[]} [requiredConstructs]
 * @property {CustomObjectiveSpec[]} [customObjectives]
 * @property {string[]} [availableCommands]
 */

/**
 * @typedef {Object} RealmDef
 * @property {string} id
 * @property {number} order
 * @property {string} title
 * @property {string} subtitle
 * @property {string} description
 * @property {string} accentColor
 * @property {string} accentSoft
 * @property {string} badgeIcon
 * @property {Record<string, { title: string, lesson: ConceptLesson }>} units
 * @property {LevelDef[]} levels
 */

/**
 * @typedef {Object} CodeDiagnostic
 * @property {number} line
 * @property {number} col
 * @property {'type' | 'syntax' | 'sandbox' | 'runtime'} kind
 * @property {string} message
 */

/**
 * @typedef {Object} ConstructSummary
 * @property {boolean} hasVariable
 * @property {boolean} hasTypeAnnotation
 * @property {boolean} hasOperator
 * @property {boolean} hasArithmetic
 * @property {boolean} hasComparison
 * @property {boolean} hasIf
 * @property {boolean} hasElifOrElse
 * @property {boolean} hasFor
 * @property {boolean} hasWhile
 * @property {boolean} hasFunctionDef
 * @property {boolean} hasParameter
 * @property {boolean} hasReturn
 * @property {number} lineCount
 * @property {string[]} [assignedVars]
 * @property {string[]} [reassignedVars]
 * @property {Array<{method: string, varNames: string[]}>} [heroCalls]
 * @property {string[]} [ifTestMethods]
 * @property {string[]} [elifTestMethods]
 * @property {boolean} [hasElseBlock]
 * @property {string[]} [ifBodyMethods]
 * @property {string[]} [whileTestMethods]
 * @property {string[]} [forBodyMethods]
 * @property {string[]} [sayTexts]
 * @property {string[]} [funcNames]
 * @property {string[]} [binaryOps]
 */

/**
 * @typedef {Object} HeroState
 * @property {number} x
 * @property {number} y
 * @property {'right' | 'left' | 'up' | 'down'} facing
 * @property {boolean} defeated
 * @property {number} coins
 */

/**
 * @typedef {Object} OgreState
 * @property {string} id
 * @property {string} name
 * @property {number} x
 * @property {number} y
 * @property {number} hp
 * @property {number} maxHp
 * @property {boolean} alive
 * @property {boolean} [isRandomHp]
 * @property {string} [randomLabel]
 */

/**
 * @typedef {Object} GateState
 * @property {number} x
 * @property {number} y
 * @property {number} code
 * @property {string} clue
 * @property {string} [displayLabel]
 * @property {boolean} unlocked
 */

/**
 * @typedef {Object} WorldSnapshot
 * @property {number} width
 * @property {number} height
 * @property {string[][]} tiles
 * @property {HeroState} hero
 * @property {OgreState[]} ogres
 * @property {GateState[]} gates
 * @property {Array<{x: number, y: number, collected: boolean}>} coins
 * @property {Array<{x: number, y: number, options: string[], label: string, resolved?: string}>} randomTiles
 * @property {{x: number, y: number}} exit
 * @property {number} totalCoinsAvailable
 */

/**
 * @typedef {Object} ActionFrame
 * @property {number} line
 * @property {'move' | 'bump' | 'attack' | 'miss' | 'coin' | 'trap' | 'unlock' | 'unlock_fail' | 'say' | 'start' | 'end'} type
 * @property {string} [message]
 * @property {string} [speech]
 * @property {{x: number, y: number, text: string, color: string}} [popup]
 * @property {{x: number, y: number}} [targetTile]
 * @property {WorldSnapshot} snapshot
 */

export {};
