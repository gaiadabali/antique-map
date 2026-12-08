import * as migration_20261130_033105_initial from './20261130_033105_initial'
import * as migration_20261208_075506_seo_focus_keyword from './20261208_075506_seo_focus_keyword'

export const migrations = [
  {
    up: migration_20261130_033105_initial.up,
    down: migration_20261130_033105_initial.down,
    name: '20261130_033105_initial',
  },
  {
    up: migration_20261208_075506_seo_focus_keyword.up,
    down: migration_20261208_075506_seo_focus_keyword.down,
    name: '20261208_075506_seo_focus_keyword',
  },
]
