export const ASSETS = {
  clipA:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261212_185835_f1253cbc-996a-490c-905d-677c6da14425.mp4',
  clipB:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261212_185836_305ff7ff-0eaa-40a9-8ebd-80013923a8f3.mp4',
  clipC:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261212_185838_789c527a-dfa7-4c0e-b4c7-0dfcd9f9d5cc.mp4',
  startStill:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261212_185633_233ef90f-8e7e-4053-b048-5912caa9ab42.png&w=1920&q=85',
  plate:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261212_185641_f515eecd-aa12-4321-bd19-745355e006db.png&w=1920&q=85',
} as const;

export type ClipKey = 'A' | 'B' | 'C';

export const FPS = 25;
export const BG_COLOR = '#110E09';

export const STORE_INFO = {
  brand: 'EL ANTOJAO',
  businessName: 'El Antojao Piqueteadero',
  address: 'Villamarlen 1 Manzana A casa 24 Frente al ISIMO',
  creator: 'Creado por César Augusto Díaz',
} as const;

export const WHATSAPP_NUMBER = '573165275176';
export const WHATSAPP_DISPLAY = '+57 316 527 5176';
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  '¡Hola EL ANTOJAO! Quiero hacer un pedido.'
)}`;

export const PAYMENT_ACCOUNTS = {
  nequi: {
    label: 'Nequi',
    number: '3014203319',
    holder: 'EL ANTOJAO',
  },
  bancolombia: {
    label: 'Bancolombia Ahorros',
    number: '71800000434',
    holder: 'EL ANTOJAO',
  },
} as const;

export type ProductCategory = 'hamburguesas' | 'acompanantes' | 'bebidas';

export interface MenuProduct {
  id: string;
  name: string;
  tag: string;
  category: ProductCategory;
  price: number;
  description: string;
}

export const MENU_PRODUCTS: MenuProduct[] = [
  {
    id: 'clasica-smash',
    name: 'La Clásica Smash',
    tag: 'CLÁSICA',
    category: 'hamburguesas',
    price: 22000,
    description:
      'Doble carne smash de res 160 g, doble queso cheddar americano, cebolla blanca, pepinillos y salsa de la casa en pan brioche tostado.',
  },
  {
    id: 'tocineta-crunch',
    name: 'Tocineta Crunch',
    tag: 'TOCINETA',
    category: 'hamburguesas',
    price: 26000,
    description:
      'Doble carne smash, queso cheddar fundido, tocineta ahumada bien crocante, cebolla caramelizada y salsa BBQ de la casa.',
  },
  {
    id: 'trufa-hongos',
    name: 'Trufa & Cheddar',
    tag: 'TRUFA',
    category: 'hamburguesas',
    price: 29000,
    description:
      'La estrella de la casa: doble smash sellada, champiñones salteados, mayo de trufa negra y baño generoso de queso cheddar tibio.',
  },
  {
    id: 'pollo-crispy',
    name: 'Pollo Crispy',
    tag: 'POLLO',
    category: 'hamburguesas',
    price: 24000,
    description:
      'Pechuga apanada extra crujiente, ensalada coleslaw fresca, pepinillos encurtidos y aderezo ligeramente picante en brioche.',
  },
  {
    id: 'fuego-jalapeno',
    name: 'Fuego Jalapeño',
    tag: 'FUEGO',
    category: 'hamburguesas',
    price: 25000,
    description:
      'Doble smash jugosa, queso pepper jack, jalapeños frescos y toreados, aros de cebolla crocantes y salsa chipotle brava.',
  },
  {
    id: 'huerta-veggie',
    name: 'Huerta Veggie',
    tag: 'VEGGIE',
    category: 'hamburguesas',
    price: 23000,
    description:
      'Medallón artesanal de portobello y garbanzo a la plancha, aguacate fresco, lechuga crespa, tomate y alioli de hierbas.',
  },
  {
    id: 'papas-antojao',
    name: 'Papas Antojao',
    tag: 'ACOMPAÑANTE',
    category: 'acompanantes',
    price: 14000,
    description:
      'Papas a la francesa crocantes bañadas en salsa de queso cheddar tibio y lluvia de tocineta ahumada.',
  },
  {
    id: 'aros-cebolla',
    name: 'Aros de Cebolla',
    tag: 'ACOMPAÑANTE',
    category: 'acompanantes',
    price: 11000,
    description:
      'Aros gruesos apanados dorados al instante, acompañados de salsa casera de la casa.',
  },
  {
    id: 'papas-rusticas',
    name: 'Papas Rústicas al Ajo',
    tag: 'ACOMPAÑANTE',
    category: 'acompanantes',
    price: 9000,
    description:
      'Cascos de papa dorados con sal marina, ajo confitado y perejil fresco.',
  },
  {
    id: 'limonada-coco',
    name: 'Limonada de Coco',
    tag: 'BEBIDA',
    category: 'bebidas',
    price: 8500,
    description:
      'Cremosa y bien fría, preparada al momento con crema de coco natural y limón fresco.',
  },
  {
    id: 'malteada-artesanal',
    name: 'Malteada de Vainilla o Chocolate',
    tag: 'BEBIDA',
    category: 'bebidas',
    price: 13000,
    description:
      'Helado artesanal batido a punto espeso con crema batida por encima.',
  },
  {
    id: 'gaseosa-fria',
    name: 'Gaseosa / Soda Saborizada',
    tag: 'BEBIDA',
    category: 'bebidas',
    price: 5500,
    description:
      'Presentación personal bien fría para acompañar tu combo smash.',
  },
];

export function formatCOP(amount: number): string {
  return '$' + amount.toLocaleString('es-CO');
}

export const SECTION2_LABELS = [
  { text: 'PAN BRIOCHE', dx: 874, dy: 239, mx: 0.612, my: 0.232 },
  { text: 'SALSA CASERA', dx: 866, dy: 335, mx: 0.595, my: 0.357 },
  { text: 'DOBLE SMASH', dx: 898, dy: 531, mx: 0.617, my: 0.598 },
  { text: 'PEPINILLOS', dx: 866, dy: 623, mx: 0.598, my: 0.710 },
] as const;

export const SECTION3_TAGS = [
  { text: 'CLÁSICA', x: 0.0993, y: 0.479, productId: 'clasica-smash' },
  { text: 'TOCINETA', x: 0.268, y: 0.421, productId: 'tocineta-crunch' },
  { text: 'TRUFA', x: 0.4174, y: 0.495, productId: 'trufa-hongos' },
  { text: 'POLLO', x: 0.568, y: 0.321, productId: 'pollo-crispy' },
  { text: 'FUEGO', x: 0.720, y: 0.509, productId: 'fuego-jalapeno' },
  { text: 'VEGGIE', x: 0.8917, y: 0.396, productId: 'huerta-veggie' },
] as const;

export function clamp(v: number, lo = 0, hi = 1): number {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function seg(v: number, a: number, b: number): number {
  return clamp((v - a) / (b - a), 0, 1);
}

export function smoothstep(t: number): number {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
}

export function easeOutCubic(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
