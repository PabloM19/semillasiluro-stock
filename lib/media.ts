import catalogue from './iluro-catalogue.json'

const productImages = new Map(catalogue.products.map(product => [product.id, product.image]))

export function getProductImage(productId: string): string {
  return productImages.get(productId) || '/iluro/favicon.png'
}
