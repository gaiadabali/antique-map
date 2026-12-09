/**
 * `@engine/cms-core/collections/activity-log` — who did what in the admin, and when: the
 * collection (`./collection`), what a row says (`./record`) and the plugin that writes the rows
 * (`./plugin`), added to each CMS's plugins.
 */
export { ActivityLog, ACTIVITY_LOG_ACCESS } from './collection'
export { activityLogPlugin, ACTIVITY_LOG_SLUG } from './plugin'
export {
  ACTIVITY_ACTION_LABELS,
  ACTIVITY_ACTIONS,
  actionOf,
  changedFields,
  titleOf,
  type ActivityAction,
} from './record'
