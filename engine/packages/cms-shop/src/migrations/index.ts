import * as migration_20261118_065632_initial from './20261118_065632_initial'
import * as migration_20261119_073533_feedback_data from './20261119_073533_feedback_data'
import * as migration_20261123_082423_maps_url from './20261123_082423_maps_url'
import * as migration_20261124_030240_drop_unused_shop_settings from './20261124_030240_drop_unused_shop_settings'
import * as migration_20261207_024226_activity_log from './20261207_024226_activity_log'
import * as migration_20261207_034443_shop_link_sections from './20261207_034443_shop_link_sections'
import * as migration_20261208_015302_tracking_snippets from './20261208_015302_tracking_snippets'
import * as migration_20261208_022124_story_pictures from './20261208_022124_story_pictures'
import * as migration_20261208_031510_delivery_line_copy from './20261208_031510_delivery_line_copy'
import * as migration_20261208_074428_product_share_image from './20261208_074428_product_share_image'
import * as migration_20261208_075457_seo_focus_keyword from './20261208_075457_seo_focus_keyword'
import * as migration_20261208_082134_category_seo from './20261208_082134_category_seo'
import * as migration_20261208_082500_partnership_without_sign_in from './20261208_082500_partnership_without_sign_in'
import * as migration_20261209_062822_newsletter_mailchimp from './20261209_062822_newsletter_mailchimp'
import * as migration_20261210_010701_block_pictures from './20261210_010701_block_pictures'
import * as migration_20261210_022840_newsletter_brevo from './20261210_022840_newsletter_brevo'
import * as migration_20261210_061934_block_backgrounds from './20261210_061934_block_backgrounds'
import * as migration_20261210_064413_home_section_blocks from './20261210_064413_home_section_blocks'
import * as migration_20261210_070234_shell_colours from './20261210_070234_shell_colours'
import * as migration_20261210_073337_listing_blocks from './20261210_073337_listing_blocks'

export const migrations = [
  {
    up: migration_20261118_065632_initial.up,
    down: migration_20261118_065632_initial.down,
    name: '20261118_065632_initial',
  },
  {
    up: migration_20261119_073533_feedback_data.up,
    down: migration_20261119_073533_feedback_data.down,
    name: '20261119_073533_feedback_data',
  },
  {
    up: migration_20261123_082423_maps_url.up,
    down: migration_20261123_082423_maps_url.down,
    name: '20261123_082423_maps_url',
  },
  {
    up: migration_20261124_030240_drop_unused_shop_settings.up,
    down: migration_20261124_030240_drop_unused_shop_settings.down,
    name: '20261124_030240_drop_unused_shop_settings',
  },
  {
    up: migration_20261207_024226_activity_log.up,
    down: migration_20261207_024226_activity_log.down,
    name: '20261207_024226_activity_log',
  },
  {
    up: migration_20261207_034443_shop_link_sections.up,
    down: migration_20261207_034443_shop_link_sections.down,
    name: '20261207_034443_shop_link_sections',
  },
  {
    up: migration_20261208_015302_tracking_snippets.up,
    down: migration_20261208_015302_tracking_snippets.down,
    name: '20261208_015302_tracking_snippets',
  },
  {
    up: migration_20261208_022124_story_pictures.up,
    down: migration_20261208_022124_story_pictures.down,
    name: '20261208_022124_story_pictures',
  },
  {
    up: migration_20261208_031510_delivery_line_copy.up,
    down: migration_20261208_031510_delivery_line_copy.down,
    name: '20261208_031510_delivery_line_copy',
  },
  {
    up: migration_20261208_074428_product_share_image.up,
    down: migration_20261208_074428_product_share_image.down,
    name: '20261208_074428_product_share_image',
  },
  {
    up: migration_20261208_075457_seo_focus_keyword.up,
    down: migration_20261208_075457_seo_focus_keyword.down,
    name: '20261208_075457_seo_focus_keyword',
  },
  {
    up: migration_20261208_082134_category_seo.up,
    down: migration_20261208_082134_category_seo.down,
    name: '20261208_082134_category_seo',
  },
  {
    up: migration_20261208_082500_partnership_without_sign_in.up,
    down: migration_20261208_082500_partnership_without_sign_in.down,
    name: '20261208_082500_partnership_without_sign_in',
  },
  {
    up: migration_20261209_062822_newsletter_mailchimp.up,
    down: migration_20261209_062822_newsletter_mailchimp.down,
    name: '20261209_062822_newsletter_mailchimp',
  },
  {
    up: migration_20261210_010701_block_pictures.up,
    down: migration_20261210_010701_block_pictures.down,
    name: '20261210_010701_block_pictures',
  },
  {
    up: migration_20261210_022840_newsletter_brevo.up,
    down: migration_20261210_022840_newsletter_brevo.down,
    name: '20261210_022840_newsletter_brevo',
  },
  {
    up: migration_20261210_061934_block_backgrounds.up,
    down: migration_20261210_061934_block_backgrounds.down,
    name: '20261210_061934_block_backgrounds',
  },
  {
    up: migration_20261210_064413_home_section_blocks.up,
    down: migration_20261210_064413_home_section_blocks.down,
    name: '20261210_064413_home_section_blocks',
  },
  {
    up: migration_20261210_070234_shell_colours.up,
    down: migration_20261210_070234_shell_colours.down,
    name: '20261210_070234_shell_colours',
  },
  {
    up: migration_20261210_073337_listing_blocks.up,
    down: migration_20261210_073337_listing_blocks.down,
    name: '20261210_073337_listing_blocks',
  },
]
