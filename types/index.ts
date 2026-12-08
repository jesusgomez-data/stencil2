export type GlassesModel = 'wayfarer' | 'round' | 'shield' | 'aviator' | 'cat-eye' | 'sport'

export interface ProductColor {
  label: string
  hex: string
}

export interface Product {
  id: string
  letter: string
  code: string
  name: string
  subtitle?: string
  price: number
  /** Precio anterior tachado. Si existe y es mayor que `price`, se muestra la promo. */
  compareAtPrice?: number
  gender: 'men' | 'women' | 'unisex'
  model: GlassesModel
  slug: string
  aliases?: string[]
  description: string
  composition: string
  isFeatured?: boolean
  /** Sin stock: la tarjeta muestra "Stock agotado" y la imagen difuminada. */
  soldOut?: boolean
  image: string
  gallery: string[]
  frameColor: string
  colors: ProductColor[]
  glassesColor?: string
  frameType?: string
  logo?: string
  material?: string
  lens?: string
  sizes?: {
    varillas: string
    puente: string
    frontal: string
    altura: string
  }
}

export interface CartItem {
  id: string
  code: string
  name: string
  slug: string
  price: number
  image: string
  model: string
  color: string
  colorLabel: string
  quantity: number
}

export interface Order {
  id: string
  date: string
  items: CartItem[]
  subtotal: number
  discount: number
  tax: number
  shipping: number
  total: number
  pointsEarned: number
  stripeId?: string
  shippingAddress: {
    name: string
    address: string
    city: string
    postalCode: string
    email: string
    phone: string
  }
}

export interface CartContextType {
  cartItems: CartItem[]
  promoCode: string | null
  discount: number
  tax: number
  taxableBase: number
  shippingCost: number
  subtotal: number
  total: number
  loyaltyPoints: number
  orders: Order[]
  addToCart: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void
  removeFromCart: (id: string, color: string) => void
  updateQuantity: (id: string, color: string, quantity: number) => void
  applyPromoCode: (code: string) => boolean
  removePromoCode: () => void
  clearCart: () => void
  completeCheckout: (
    shippingAddress: Order['shippingAddress'],
    metadata?: { orderId?: string; stripeId?: string }
  ) => Order
}
