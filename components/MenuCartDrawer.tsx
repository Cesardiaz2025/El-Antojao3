'use client';

import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Receipt,
  Search,
  Share2,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  MENU_PRODUCTS,
  MenuProduct,
  PAYMENT_ACCOUNTS,
  ProductCategory,
  STORE_INFO,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
  formatCOP,
} from '@/lib/constants';
import {
  TicketData,
  buildTicketTextMessage,
  createTicketCode,
  renderTicketPngBlob,
} from '@/lib/ticket';

export interface CartItem {
  product: MenuProduct;
  quantity: number;
}

interface MenuCartDrawerProps {
  isOpen: boolean;
  initialTab: 'menu' | 'cart';
  initialCategory: ProductCategory | 'todas';
  initialSearch?: string;
  cart: CartItem[];
  onClose: () => void;
  onAddToCart: (product: MenuProduct) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
}

type PaymentMethod = 'nequi' | 'bancolombia';

export default function MenuCartDrawer({
  isOpen,
  initialTab,
  initialCategory,
  initialSearch = '',
  cart,
  onClose,
  onAddToCart,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: MenuCartDrawerProps) {
  const [tab, setTab] = useState<'menu' | 'cart'>(initialTab);
  const [category, setCategory] = useState<ProductCategory | 'todas'>(initialCategory);
  const [search, setSearch] = useState(initialSearch);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('nequi');
  const [customerName, setCustomerName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [copiedField, setCopiedField] = useState<PaymentMethod | null>(null);
  const [generatedTicket, setGeneratedTicket] = useState<TicketData | null>(null);
  const [ticketFeedback, setTicketFeedback] = useState('');
  const [formError, setFormError] = useState('');

  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setTab(initialTab);
      setCategory(initialCategory);
      setSearch(initialSearch);
      setFormError('');
      setTicketFeedback('');
    }
  }

  if (!isOpen) return null;

  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
    0
  );

  const filteredProducts = MENU_PRODUCTS.filter((p) => {
    const matchCat = category === 'todas' || p.category === category;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.tag.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  const handleCopy = async (method: PaymentMethod, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(method);
      window.setTimeout(() => {
        setCopiedField((cur) => (cur === method ? null : cur));
      }, 2000);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const selectedAccount = PAYMENT_ACCOUNTS[paymentMethod];

  const handleClearOrder = () => {
    onClearCart();
    setGeneratedTicket(null);
    setFormError('');
    setTicketFeedback('');
  };

  const handleGenerateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      setFormError('Agrega al menos un producto al carrito.');
      return;
    }
    if (!customerName.trim()) {
      setFormError('Escribe tu nombre para generar el ticket de compra.');
      return;
    }
    setFormError('');
    setTicketFeedback('');

    const code = createTicketCode();
    const nowFormatted = new Date().toLocaleString('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    setGeneratedTicket({
      orderCode: code,
      createdAt: nowFormatted,
      customerName: customerName.trim(),
      customerAddress: customerAddress.trim(),
      customerNotes: customerNotes.trim(),
      paymentLabel: selectedAccount.label,
      paymentNumber: selectedAccount.number,
      items: cart.map((c) => ({
        name: c.product.name,
        quantity: c.quantity,
        price: c.product.price,
      })),
      total: subtotal,
    });
  };

  const handleDownloadTicket = async () => {
    if (!generatedTicket) return;
    try {
      const blob = await renderTicketPngBlob(generatedTicket);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ticket-el-antojao-${generatedTicket.orderCode}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setTicketFeedback('Ticket descargado en tu dispositivo.');
    } catch {
      setTicketFeedback('No se pudo descargar el ticket.');
    }
  };

  const handleShareTicket = async () => {
    if (!generatedTicket) return;
    const text = buildTicketTextMessage(generatedTicket);
    try {
      const blob = await renderTicketPngBlob(generatedTicket);
      const file = new File(
        [blob],
        `ticket-el-antojao-${generatedTicket.orderCode}.png`,
        { type: 'image/png' }
      );
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        await navigator.share({
          title: `Ticket #${generatedTicket.orderCode} — ${STORE_INFO.brand}`,
          text,
          files: [file],
        });
        setTicketFeedback('Ticket compartido correctamente.');
        return;
      }
      await navigator.clipboard.writeText(text);
      setTicketFeedback('Texto del ticket copiado para pegar en WhatsApp.');
    } catch {
      // User cancelled share or share unavailable
    }
  };

  const buildWhatsAppTicketUrl = () => {
    if (generatedTicket) {
      return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
        buildTicketTextMessage(generatedTicket)
      )}`;
    }
    const previewTicket: TicketData = {
      orderCode: 'PEDIDO',
      createdAt: '',
      customerName: customerName.trim() || 'Cliente',
      customerAddress: customerAddress.trim(),
      customerNotes: customerNotes.trim(),
      paymentLabel: selectedAccount.label,
      paymentNumber: selectedAccount.number,
      items: cart.map((c) => ({
        name: c.product.name,
        quantity: c.quantity,
        price: c.product.price,
      })),
      total: subtotal,
    };
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      buildTicketTextMessage(previewTicket)
    )}`;
  };

  const categoryLabels: { key: ProductCategory | 'todas'; label: string }[] = [
    { key: 'todas', label: 'Todo' },
    { key: 'hamburguesas', label: 'Hamburguesas' },
    { key: 'acompanantes', label: 'Acompañantes' },
    { key: 'bebidas', label: 'Bebidas' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Menú y carrito de compras EL ANTOJAO"
    >
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <aside className="relative flex h-full w-full max-w-xl flex-col border-l border-[#F6EEDC]/15 bg-[#110E09] text-[#F6EEDC] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F6EEDC]/15 px-6 py-5">
          <div>
            <p className="font-['Jost',sans-serif] text-[11px] font-semibold tracking-[0.18em] text-[#E3B23C] uppercase">
              {STORE_INFO.brand} · {STORE_INFO.businessName}
            </p>
            <h2 className="mt-1 font-['Castoro',Georgia,serif] text-2xl tracking-wide text-[#F6EEDC]">
              {tab === 'menu'
                ? 'Menú de la Casa'
                : generatedTicket
                  ? `Ticket #${generatedTicket.orderCode}`
                  : 'Tu Pedido & Pagos'}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 font-['Jost',sans-serif] text-xs text-[#F6EEDC]/70">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E3B23C]" />
              <span>{STORE_INFO.address}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#F6EEDC]/20 text-[#F6EEDC] transition-colors hover:border-[#E3B23C] hover:text-[#E3B23C]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="grid grid-cols-2 gap-2 border-b border-[#F6EEDC]/15 bg-[#17130D] px-6 py-3">
          <button
            type="button"
            onClick={() => setTab('menu')}
            className={`h-10 rounded-full font-['Jost',sans-serif] text-xs font-semibold tracking-[0.14em] uppercase transition-colors ${
              tab === 'menu'
                ? 'bg-[#E3B23C] text-[#17130F]'
                : 'border border-[#F6EEDC]/20 text-[#F6EEDC]/80 hover:border-[#E3B23C]'
            }`}
          >
            Carta &amp; Precios
          </button>
          <button
            type="button"
            onClick={() => setTab('cart')}
            className={`flex h-10 items-center justify-center gap-2 rounded-full font-['Jost',sans-serif] text-xs font-semibold tracking-[0.14em] uppercase transition-colors ${
              tab === 'cart'
                ? 'bg-[#E3B23C] text-[#17130F]'
                : 'border border-[#F6EEDC]/20 text-[#F6EEDC]/80 hover:border-[#E3B23C]'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Carrito ({totalItems})</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'menu' ? (
            <div className="space-y-5">
              {/* Search & Category filter */}
              <div className="space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F6EEDC]/50" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar burguer, papas, bebida..."
                    className="h-11 w-full rounded-lg border border-[#F6EEDC]/20 bg-[#1B160F] pl-10 pr-4 font-['Jost',sans-serif] text-sm text-[#F6EEDC] placeholder:text-[#F6EEDC]/45 focus:border-[#E3B23C] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {categoryLabels.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setCategory(cat.key)}
                      className={`h-9 rounded-md px-3.5 font-['Jost',sans-serif] text-xs font-semibold tracking-[0.1em] uppercase transition-colors ${
                        category === cat.key
                          ? 'bg-[#E3B23C] text-[#17130F]'
                          : 'bg-[#1B160F] text-[#F6EEDC]/75 hover:text-[#F6EEDC]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Product List */}
              {filteredProducts.length === 0 ? (
                <p className="py-12 text-center font-['Castoro',Georgia,serif] text-lg text-[#F6EEDC]/65">
                  No encontramos productos para &ldquo;{search}&rdquo;.
                </p>
              ) : (
                <div className="divide-y divide-[#F6EEDC]/12">
                  {filteredProducts.map((product) => {
                    const inCart = cart.find((c) => c.product.id === product.id);
                    return (
                      <div
                        key={product.id}
                        className="flex items-start justify-between gap-4 py-4"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-['Jost',sans-serif] text-[11px] font-semibold tracking-[0.14em] text-[#E3B23C] uppercase">
                            {product.tag}
                          </div>
                          <h3 className="mt-1 font-['Castoro',Georgia,serif] text-xl text-[#F6EEDC]">
                            {product.name}
                          </h3>
                          <p className="mt-1 font-['Castoro',Georgia,serif] text-sm leading-relaxed text-[#F6EEDC]/72">
                            {product.description}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-2">
                          <span className="font-['Jost',sans-serif] text-base font-semibold tabular-nums text-[#F6EEDC]">
                            {formatCOP(product.price)}
                          </span>

                          {inCart ? (
                            <div className="flex h-10 items-center gap-2 rounded-full border border-[#E3B23C] px-2">
                              <button
                                type="button"
                                aria-label={`Quitar una unidad de ${product.name}`}
                                onClick={() => onUpdateQty(product.id, -1)}
                                className="flex h-7 w-7 items-center justify-center rounded-full text-[#E3B23C] hover:bg-[#E3B23C]/15"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-4 text-center font-['Jost',sans-serif] text-xs font-semibold tabular-nums">
                                {inCart.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label={`Agregar una unidad de ${product.name}`}
                                onClick={() => onUpdateQty(product.id, 1)}
                                className="flex h-7 w-7 items-center justify-center rounded-full text-[#E3B23C] hover:bg-[#E3B23C]/15"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onAddToCart(product)}
                              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E3B23C] px-4 font-['Jost',sans-serif] text-xs font-semibold tracking-[0.12em] text-[#E3B23C] uppercase transition-colors hover:bg-[#E3B23C] hover:text-[#17130F]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Agregar</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : generatedTicket ? (
            /* Ticket de Compra Visual + Descargar + Enviar + Borrar pedido */
            <div className="space-y-4">
              <div className="rounded-xl border border-[#C99B2B]/50 bg-[#FBF7EE] p-6 text-[#17130F] shadow-xl">
                <div className="border-b border-dashed border-[#17130F]/25 pb-4 text-center">
                  <p className="font-['Castoro',Georgia,serif] text-3xl tracking-wide text-[#110E09]">
                    {STORE_INFO.brand}
                  </p>
                  <p className="mt-1 font-['Jost',sans-serif] text-xs font-semibold tracking-[0.16em] text-[#8F640F] uppercase">
                    {STORE_INFO.businessName}
                  </p>
                  <p className="mt-1 font-['Jost',sans-serif] text-xs text-[#3B332A]">
                    {STORE_INFO.address}
                  </p>
                  <p className="font-['Jost',sans-serif] text-xs text-[#3B332A]">
                    WhatsApp: {WHATSAPP_DISPLAY}
                  </p>
                </div>

                <div className="space-y-1 border-b border-dashed border-[#17130F]/25 py-3.5 font-['Jost',sans-serif] text-xs">
                  <div className="flex items-center justify-between font-bold text-[#110E09]">
                    <span>TICKET #{generatedTicket.orderCode}</span>
                    <span>{generatedTicket.createdAt}</span>
                  </div>
                  <p className="text-[#2D261F]">
                    <span className="font-semibold">Cliente:</span>{' '}
                    {generatedTicket.customerName}
                  </p>
                  {generatedTicket.customerAddress ? (
                    <p className="text-[#2D261F]">
                      <span className="font-semibold">Entrega:</span>{' '}
                      {generatedTicket.customerAddress}
                    </p>
                  ) : null}
                  {generatedTicket.customerNotes ? (
                    <p className="text-[#2D261F]">
                      <span className="font-semibold">Notas:</span>{' '}
                      {generatedTicket.customerNotes}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2 border-b border-dashed border-[#17130F]/25 py-3.5">
                  {generatedTicket.items.map((item, idx) => (
                    <div
                      key={`${item.name}-${idx}`}
                      className="flex items-start justify-between gap-3 font-['Jost',sans-serif] text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#110E09]">
                          {item.quantity}x {item.name}
                        </p>
                        <p className="text-xs tabular-nums text-[#6E6153]">
                          {formatCOP(item.price)} c/u
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums text-[#110E09]">
                        {formatCOP(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 pt-4">
                  <div className="flex items-center justify-between font-['Jost',sans-serif]">
                    <span className="text-xs font-bold tracking-[0.12em] uppercase">
                      Total a pagar
                    </span>
                    <span className="text-xl font-bold tabular-nums text-[#110E09]">
                      {formatCOP(generatedTicket.total)} COP
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-[#C99B2B] bg-[#F2EAD9] px-3.5 py-2.5">
                    <div>
                      <p className="font-['Jost',sans-serif] text-[10px] font-semibold tracking-[0.14em] text-[#7A5409] uppercase">
                        Pago por {generatedTicket.paymentLabel}
                      </p>
                      <p className="font-['Jost',sans-serif] text-sm font-bold tabular-nums tracking-wider text-[#110E09]">
                        {generatedTicket.paymentNumber}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(paymentMethod, generatedTicket.paymentNumber)
                      }
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[#17130F]/25 px-3 font-['Jost',sans-serif] text-xs font-semibold text-[#110E09] hover:bg-[#110E09]/10"
                    >
                      {copiedField === paymentMethod ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {ticketFeedback ? (
                <p className="text-center font-['Jost',sans-serif] text-xs font-medium text-[#E3B23C]">
                  {ticketFeedback}
                </p>
              ) : null}

              {/* Acciones del Ticket */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleDownloadTicket}
                  className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#E3B23C] px-4 font-['Jost',sans-serif] text-xs font-semibold tracking-[0.11em] text-[#17130F] uppercase transition-colors hover:bg-[#ecc258]"
                >
                  <Download className="h-4 w-4" />
                  <span>Descargar Ticket</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareTicket}
                  className="flex h-11 items-center justify-center gap-2 rounded-full border border-[#E3B23C] px-4 font-['Jost',sans-serif] text-xs font-semibold tracking-[0.11em] text-[#E3B23C] uppercase transition-colors hover:bg-[#E3B23C] hover:text-[#17130F]"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Compartir Ticket</span>
                </button>
              </div>

              <a
                href={buildWhatsAppTicketUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 font-['Jost',sans-serif] text-xs font-semibold tracking-[0.12em] text-[#110E09] uppercase transition-colors hover:bg-[#2fe072]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Enviar Ticket por WhatsApp</span>
              </a>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setGeneratedTicket(null)}
                  className="flex h-10 items-center justify-center rounded-full border border-[#F6EEDC]/20 font-['Jost',sans-serif] text-xs font-semibold tracking-[0.1em] text-[#F6EEDC]/80 uppercase hover:border-[#E3B23C]"
                >
                  Editar Pedido
                </button>
                <button
                  type="button"
                  onClick={handleClearOrder}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-full border border-red-400/40 font-['Jost',sans-serif] text-xs font-semibold tracking-[0.1em] text-red-300 uppercase hover:border-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Borrar Pedido</span>
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="h-10 w-10 text-[#E3B23C]/70" />
              <p className="mt-4 font-['Castoro',Georgia,serif] text-xl text-[#F6EEDC]">
                Tu carrito está vacío
              </p>
              <p className="mt-2 max-w-xs text-sm text-[#F6EEDC]/65">
                Elige tu smash burguer favorita, papas o bebida en nuestra carta.
              </p>
              <button
                type="button"
                onClick={() => setTab('menu')}
                className="mt-6 inline-flex h-11 items-center rounded-full bg-[#E3B23C] px-6 font-['Jost',sans-serif] text-xs font-semibold tracking-[0.14em] text-[#17130F] uppercase"
              >
                Ver la carta
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Cart Header with Borrar Pedido button */}
              <div className="flex items-center justify-between border-b border-[#F6EEDC]/12 pb-3">
                <span className="font-['Jost',sans-serif] text-xs font-semibold tracking-[0.14em] text-[#F6EEDC]/75 uppercase">
                  Productos ({totalItems})
                </span>
                <button
                  type="button"
                  onClick={handleClearOrder}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-red-400/40 px-3 font-['Jost',sans-serif] text-[11px] font-semibold tracking-[0.08em] text-red-300 uppercase transition-colors hover:border-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Borrar pedido</span>
                </button>
              </div>

              {/* Cart items */}
              <div className="divide-y divide-[#F6EEDC]/12">
                {cart.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-3 py-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-['Castoro',Georgia,serif] text-lg text-[#F6EEDC]">
                        {product.name}
                      </p>
                      <p className="font-['Jost',sans-serif] text-xs tabular-nums text-[#F6EEDC]/65">
                        {formatCOP(product.price)} c/u
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex h-9 items-center gap-1.5 rounded-full border border-[#F6EEDC]/20 px-1.5">
                        <button
                          type="button"
                          aria-label={`Disminuir ${product.name}`}
                          onClick={() => onUpdateQty(product.id, -1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full text-[#F6EEDC] hover:text-[#E3B23C]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-4 text-center font-['Jost',sans-serif] text-xs font-semibold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Aumentar ${product.name}`}
                          onClick={() => onUpdateQty(product.id, 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full text-[#F6EEDC] hover:text-[#E3B23C]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="min-w-20 text-right font-['Jost',sans-serif] text-sm font-semibold tabular-nums text-[#E3B23C]">
                        {formatCOP(product.price * quantity)}
                      </span>

                      <button
                        type="button"
                        aria-label={`Eliminar ${product.name}`}
                        onClick={() => onRemoveItem(product.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#F6EEDC]/50 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Payment options: Nequi & Bancolombia */}
              <div className="space-y-3 border-t border-[#F6EEDC]/15 pt-5">
                <p className="font-['Jost',sans-serif] text-xs font-semibold tracking-[0.16em] text-[#E3B23C] uppercase">
                  Medios de Pago por Transferencia
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(['nequi', 'bancolombia'] as const).map((method) => {
                    const acc = PAYMENT_ACCOUNTS[method];
                    const active = paymentMethod === method;
                    return (
                      <div
                        key={method}
                        role="button"
                        tabIndex={0}
                        onClick={() => setPaymentMethod(method)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setPaymentMethod(method);
                          }
                        }}
                        className={`cursor-pointer rounded-xl border p-3.5 transition-colors ${
                          active
                            ? 'border-[#E3B23C] bg-[#E3B23C]/10'
                            : 'border-[#F6EEDC]/15 bg-[#17130D] hover:border-[#F6EEDC]/35'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-['Jost',sans-serif] text-xs font-semibold tracking-[0.12em] text-[#E3B23C] uppercase">
                            {acc.label}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopy(method, acc.number);
                            }}
                            className="inline-flex items-center gap-1 font-['Jost',sans-serif] text-[11px] font-medium text-[#F6EEDC]/75 hover:text-[#E3B23C]"
                          >
                            {copiedField === method ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#E3B23C]" />
                                <span>Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copiar</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="mt-1.5 font-['Jost',sans-serif] text-base font-semibold tabular-nums tracking-wider text-[#F6EEDC]">
                          {acc.number}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Customer Details */}
              <form
                onSubmit={handleGenerateTicket}
                className="space-y-3 border-t border-[#F6EEDC]/15 pt-5"
              >
                <p className="font-['Jost',sans-serif] text-xs font-semibold tracking-[0.16em] text-[#E3B23C] uppercase">
                  Datos de Entrega
                </p>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Tu nombre completo *"
                  className="h-11 w-full rounded-lg border border-[#F6EEDC]/20 bg-[#1B160F] px-3.5 font-['Jost',sans-serif] text-sm text-[#F6EEDC] placeholder:text-[#F6EEDC]/45 focus:border-[#E3B23C] focus:outline-none"
                />
                <input
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="Dirección y barrio (o escribe: Recojo en Villamarlen 1)"
                  className="h-11 w-full rounded-lg border border-[#F6EEDC]/20 bg-[#1B160F] px-3.5 font-['Jost',sans-serif] text-sm text-[#F6EEDC] placeholder:text-[#F6EEDC]/45 focus:border-[#E3B23C] focus:outline-none"
                />
                <input
                  type="text"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Notas adicionales (ej. sin cebolla, salsas aparte)"
                  className="h-11 w-full rounded-lg border border-[#F6EEDC]/20 bg-[#1B160F] px-3.5 font-['Jost',sans-serif] text-sm text-[#F6EEDC] placeholder:text-[#F6EEDC]/45 focus:border-[#E3B23C] focus:outline-none"
                />

                {formError ? (
                  <p className="font-['Jost',sans-serif] text-xs font-medium text-red-400">
                    {formError}
                  </p>
                ) : null}

                <div className="flex items-center justify-between border-t border-[#F6EEDC]/15 pt-4">
                  <span className="font-['Jost',sans-serif] text-xs font-semibold tracking-[0.14em] text-[#F6EEDC]/75 uppercase">
                    Total del Pedido
                  </span>
                  <span className="font-['Jost',sans-serif] text-2xl font-semibold tabular-nums text-[#E3B23C]">
                    {formatCOP(subtotal)} COP
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                  <button
                    type="submit"
                    className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#E3B23C] px-4 font-['Jost',sans-serif] text-xs font-semibold tracking-[0.11em] text-[#17130F] uppercase transition-colors hover:bg-[#ecc258]"
                  >
                    <Receipt className="h-4 w-4" />
                    <span>Generar Ticket</span>
                  </button>
                  <a
                    href={buildWhatsAppTicketUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 font-['Jost',sans-serif] text-xs font-semibold tracking-[0.1em] text-[#110E09] uppercase transition-colors hover:bg-[#2fe072]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Enviar por WhatsApp</span>
                  </a>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F6EEDC]/15 bg-[#17130D] px-6 py-3.5">
          <span className="font-['Jost',sans-serif] text-[11px] tracking-[0.12em] text-[#F6EEDC]/65 uppercase">
            {STORE_INFO.creator}
          </span>
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-['Jost',sans-serif] text-[11px] font-semibold tracking-[0.1em] text-[#25D366] hover:underline"
          >
            WhatsApp {WHATSAPP_DISPLAY}
          </a>
        </div>
      </aside>
    </div>
  );
}
