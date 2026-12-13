import { STORE_INFO, WHATSAPP_DISPLAY, formatCOP } from '@/lib/constants';

export interface TicketItem {
  name: string;
  quantity: number;
  price: number;
}

export interface TicketData {
  orderCode: string;
  createdAt: string;
  customerName: string;
  customerAddress: string;
  customerNotes: string;
  paymentLabel: string;
  paymentNumber: string;
  items: TicketItem[];
  total: number;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

export async function renderTicketPngBlob(ticket: TicketData): Promise<Blob> {
  const W = 720;
  const padX = 48;
  const contentW = W - padX * 2;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) throw new Error('Canvas 2D no disponible');

  mctx.font = '500 22px Jost, sans-serif';
  const addressLines = wrapLines(mctx, STORE_INFO.address, contentW);
  const customerLines = wrapLines(mctx, `Cliente: ${ticket.customerName}`, contentW);
  const deliveryLines = ticket.customerAddress
    ? wrapLines(mctx, `Entrega: ${ticket.customerAddress}`, contentW)
    : [];
  const noteLines = ticket.customerNotes
    ? wrapLines(mctx, `Notas: ${ticket.customerNotes}`, contentW)
    : [];

  const itemBlocks = ticket.items.map((item) => {
    mctx.font = '600 22px Jost, sans-serif';
    const label = `${item.quantity}x ${item.name}`;
    const wrapped = wrapLines(mctx, label, contentW - 150);
    return { item, wrapped };
  });

  const itemsHeight = itemBlocks.reduce(
    (acc, block) => acc + Math.max(1, block.wrapped.length) * 30 + 18,
    0
  );

  const H =
    255 +
    addressLines.length * 28 +
    customerLines.length * 28 +
    deliveryLines.length * 28 +
    noteLines.length * 28 +
    itemsHeight +
    280;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible');

  // Warm paper background
  ctx.fillStyle = '#FBF7EE';
  ctx.fillRect(0, 0, W, H);

  // Subtle dark top accent bar
  ctx.fillStyle = '#110E09';
  ctx.fillRect(0, 0, W, 16);
  ctx.fillStyle = '#E3B23C';
  ctx.fillRect(0, 16, W, 5);

  const drawDashedLine = (yPos: number) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(23, 19, 15, 0.28)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(padX, yPos);
    ctx.lineTo(W - padX, yPos);
    ctx.stroke();
    ctx.restore();
  };

  let y = 74;

  // Brand title
  ctx.fillStyle = '#110E09';
  ctx.textAlign = 'center';
  ctx.font = '400 44px Castoro, Georgia, serif';
  ctx.fillText(STORE_INFO.brand, W / 2, y);
  y += 34;

  ctx.fillStyle = '#8F640F';
  ctx.font = '600 20px Jost, sans-serif';
  ctx.fillText(STORE_INFO.businessName.toUpperCase(), W / 2, y);
  y += 30;

  ctx.fillStyle = '#3B332A';
  ctx.font = '500 18px Jost, sans-serif';
  for (const line of addressLines) {
    ctx.fillText(line, W / 2, y);
    y += 26;
  }
  ctx.fillText(`WhatsApp: ${WHATSAPP_DISPLAY}`, W / 2, y);
  y += 28;

  drawDashedLine(y);
  y += 34;

  // Ticket metadata
  ctx.textAlign = 'left';
  ctx.fillStyle = '#110E09';
  ctx.font = '700 22px Jost, sans-serif';
  ctx.fillText(`TICKET DE COMPRA #${ticket.orderCode}`, padX, y);
  y += 28;

  ctx.fillStyle = '#4B4136';
  ctx.font = '500 18px Jost, sans-serif';
  ctx.fillText(`Fecha: ${ticket.createdAt}`, padX, y);
  y += 30;

  ctx.fillStyle = '#110E09';
  ctx.font = '500 20px Jost, sans-serif';
  for (const line of customerLines) {
    ctx.fillText(line, padX, y);
    y += 28;
  }
  for (const line of deliveryLines) {
    ctx.fillText(line, padX, y);
    y += 28;
  }
  for (const line of noteLines) {
    ctx.fillText(line, padX, y);
    y += 28;
  }

  y += 8;
  drawDashedLine(y);
  y += 34;

  // Column header
  ctx.fillStyle = '#6E6153';
  ctx.font = '600 16px Jost, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PRODUCTO', padX, y);
  ctx.textAlign = 'right';
  ctx.fillText('SUBTOTAL', W - padX, y);
  y += 28;

  // Items
  for (const { item, wrapped } of itemBlocks) {
    ctx.fillStyle = '#110E09';
    ctx.font = '600 21px Jost, sans-serif';
    ctx.textAlign = 'left';
    wrapped.forEach((line, idx) => {
      ctx.fillText(line, padX, y + idx * 28);
    });

    ctx.textAlign = 'right';
    ctx.fillText(formatCOP(item.price * item.quantity), W - padX, y);

    const nextY = y + wrapped.length * 28;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6E6153';
    ctx.font = '500 16px Jost, sans-serif';
    ctx.fillText(`${formatCOP(item.price)} c/u`, padX, nextY);
    y = nextY + 22;
  }

  y += 6;
  drawDashedLine(y);
  y += 40;

  // Total
  ctx.fillStyle = '#110E09';
  ctx.textAlign = 'left';
  ctx.font = '700 24px Jost, sans-serif';
  ctx.fillText('TOTAL A PAGAR', padX, y);

  ctx.textAlign = 'right';
  ctx.font = '700 30px Jost, sans-serif';
  ctx.fillText(`${formatCOP(ticket.total)} COP`, W - padX, y);
  y += 38;

  // Payment box
  ctx.fillStyle = '#F2EAD9';
  ctx.fillRect(padX, y, contentW, 74);
  ctx.strokeStyle = '#C99B2B';
  ctx.lineWidth = 2;
  ctx.strokeRect(padX, y, contentW, 74);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7A5409';
  ctx.font = '600 15px Jost, sans-serif';
  ctx.fillText('MEDIO DE PAGO SELECCIONADO', padX + 18, y + 27);

  ctx.fillStyle = '#110E09';
  ctx.font = '700 22px Jost, sans-serif';
  ctx.fillText(`${ticket.paymentLabel}: ${ticket.paymentNumber}`, padX + 18, y + 56);
  y += 108;

  drawDashedLine(y);
  y += 34;

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#110E09';
  ctx.font = '400 22px Castoro, Georgia, serif';
  ctx.fillText('¡Gracias por tu pedido en EL ANTOJAO!', W / 2, y);
  y += 28;

  ctx.fillStyle = '#6E6153';
  ctx.font = '500 15px Jost, sans-serif';
  ctx.fillText(STORE_INFO.creator.toUpperCase(), W / 2, y);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('No se pudo generar la imagen del ticket'));
    }, 'image/png');
  });
}

export function createTicketCode(): string {
  const arr = new Uint16Array(1);
  if (typeof window !== 'undefined' && window.crypto) {
    window.crypto.getRandomValues(arr);
  } else {
    arr[0] = Date.now() % 9000;
  }
  return `ANT-${1000 + (arr[0] % 9000)}`;
}

export function buildTicketTextMessage(ticket: TicketData): string {
  const itemLines = ticket.items.map(
    (item) =>
      `• ${item.quantity}x ${item.name} — ${formatCOP(item.price * item.quantity)}`
  );

  return [
    `*${STORE_INFO.brand} — ${STORE_INFO.businessName}*`,
    `📍 ${STORE_INFO.address}`,
    `🧾 *Ticket de Compra #${ticket.orderCode}*`,
    ticket.createdAt ? `🗓️ ${ticket.createdAt}` : null,
    '',
    ...itemLines,
    '',
    `💰 *Total:* ${formatCOP(ticket.total)} COP`,
    `💳 *Pago (${ticket.paymentLabel}):* ${ticket.paymentNumber}`,
    `👤 *Cliente:* ${ticket.customerName}`,
    ticket.customerAddress ? `🏠 *Entrega:* ${ticket.customerAddress}` : null,
    ticket.customerNotes ? `📝 *Notas:* ${ticket.customerNotes}` : null,
    '',
    `_${STORE_INFO.creator}_`,
  ]
    .filter((l) => l !== null)
    .join('\n');
}
