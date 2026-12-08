import catalogue from './iluro-catalogue.json'

const productImages = new Map(catalogue.products.map(product => [product.id, product.image]))

export function getProductImage(productId: string): string {
  return productImages.get(productId) || '/iluro/favicon.png'
}

const locationImages: Record<string, string> = {
  'Plantíos y planta viva': '/iluro/plantios.webp',
  'Planta ornamental y frutales': '/iluro/cultivo.webp',
  'Semillas y formatos envasados': '/iluro/instalaciones.webp',
  'Stock en revisión': '/iluro/ampliacion.webp',
}

export function getLocationImage(locationName: string): string {
  return locationImages[locationName] ?? '/iluro/instalaciones.webp'
}
