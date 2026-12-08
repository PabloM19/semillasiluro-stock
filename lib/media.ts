import catalogue from './iluro-catalogue.json'

const productImages = new Map(catalogue.products.map(product => [product.id, product.image]))

export function getProductImage(productId: string): string {
  return productImages.get(productId) || '/iluro/favicon.png'
}

const locationImages: Record<string, string> = {
  'Invernadero': '/iluro/plantios.webp',
  'Zona de planta': '/iluro/cultivo.webp',
  'Almacén principal': '/iluro/instalaciones.webp',
  'Cuarentena fitosanitaria': '/iluro/ampliacion.webp',
}

export function getLocationImage(locationName: string): string {
  return locationImages[locationName] ?? '/iluro/instalaciones.webp'
}
