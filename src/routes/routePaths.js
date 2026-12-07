export const ROUTES = {
  HOME: '/',
  CATALOG: '/catalogo',
  CART: '/carrito',
  COMPARISON: '/comparar',
  PROMOTIONS: '/promociones',
  TRACKING: '/rastrear-pedido',
  PRODUCT: (id) => `/productos/${encodeURIComponent(id)}`,
};
