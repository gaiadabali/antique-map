/** The shop catalogue's reads (6.1). Pages import the cached wrappers and the VM types only. */
export { availabilityFor, withAvailability, type ProductAvailability } from './availability'
export {
  categories,
  categoryId,
  listing,
  product,
  productEditorial,
  search,
  type ListingOptions,
  type SearchListingVM,
} from './catalogue'
export type { ListingSort } from './queries'
export { getCategories, getCategoryId, getProduct, listProducts, productsByIds } from './queries'
export { getRelatedWork } from './related-work'
export { searchMatches, searchProductIds, type SearchMatch } from './search'
export { markParts, type SearchHitVM } from './search-hits'
export type {
  CatalogueImage,
  CategoryVM,
  ListingVM,
  ProductCardVM,
  ProductVM,
  RelatedWorkVM,
  VariantVM,
} from './view-models'
