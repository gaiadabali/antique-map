import * as migration_20261130_033105_initial from './20261130_033105_initial'

export const migrations = [
  {
    up: migration_20261130_033105_initial.up,
    down: migration_20261130_033105_initial.down,
    name: '20261130_033105_initial',
  },
]
