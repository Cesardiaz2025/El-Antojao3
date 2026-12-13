'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { MessageCircle, ShoppingBag } from 'lucide-react';
import {
  ASSETS,
  BG_COLOR,
  ClipKey,
  FPS,
  MENU_PRODUCTS,
  MenuProduct,
  ProductCategory,
  SECTION2_LABELS,
  SECTION3_TAGS,
  STORE_INFO,
  WHATSAPP_DISPLAY,
  WHATSAPP_URL,
  clamp,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  seg,
  smoothstep,
} from '@/lib/constants';
import { createFilmWorker } from '@/lib/film-worker';
import MenuCartDrawer, { CartItem } from '@/components/MenuCartDrawer';

const CART_STORAGE_KEY = 'el_antojao_cart_v1';

interface LenisInstance {
  raf: (time: number) => void;
  scrollTo: (target: number, options?: { duration?: number }) => void;
  stop: () => void;
  start: () => void;
  destroy: () => void;
}

declare global {
  interface Window {
    Lenis?: new (options?: {
      duration?: number;
      easing?: (t: number) => number;
      smoothWheel?: boolean;
    }) => LenisInstance;
  }
}

function FlameSvg({ className }: { className?: string }) {
  return (
    <svg
      className={className ? `fl ${className}` : 'fl'}
      viewBox="0 0 12 16"
      aria-hidden="true"
    >
      <path
        d="M6 0c1 3 5 5 5 9.5A5 5 0 0 1 1 9.5C1 7 3 6 3 3.5 4.5 5 4.8 6 5 7 6 5 6.5 3 6 0z"
        fill="var(--mus)"
      />
    </svg>
  );
}

function ArrowSvg() {
  return (
    <svg viewBox="0 0 22 12" fill="none" aria-hidden="true">
      <path
        d="M0 6h20M15 1l5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function BurgerScrollStory() {
  const storyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const s1aRef = useRef<HTMLDivElement>(null);
  const s1bRef = useRef<HTMLDivElement>(null);
  const s2tRef = useRef<HTMLDivElement>(null);
  const s3tRef = useRef<HTMLDivElement>(null);
  const creditRef = useRef<HTMLParagraphElement>(null);
  const prevArrowRef = useRef<HTMLButtonElement>(null);
  const nextArrowRef = useRef<HTMLButtonElement>(null);
  const dashRef = useRef<HTMLDivElement>(null);
  const dashBarRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const labRefs = useRef<(HTMLDivElement | null)[]>([]);
  const labLineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const tagRefs = useRef<(HTMLDivElement | null)[]>([]);

  const lenisRef = useRef<LenisInstance | null>(null);
  const reducedMotionRef = useRef(false);

  // Cart & Drawer state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'menu' | 'cart'>('menu');
  const [drawerCategory, setDrawerCategory] = useState<ProductCategory | 'todas'>('todas');
  const [drawerSearch, setDrawerSearch] = useState('');

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(CART_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as CartItem[];
          if (Array.isArray(parsed)) {
            setCart(parsed);
          }
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (drawerOpen) {
      lenisRef.current?.stop();
    } else {
      lenisRef.current?.start();
    }
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const persistCart = (next: CartItem[]) => {
    setCart(next);
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleAddToCart = (product: MenuProduct) => {
    const existing = cart.find((item) => item.product.id === product.id);
    if (existing) {
      persistCart(
        cart.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      persistCart([...cart, { product, quantity: 1 }]);
    }
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    const next = cart
      .map((item) =>
        item.product.id === productId
          ? { ...item, quantity: item.quantity + delta }
          : item
      )
      .filter((item) => item.quantity > 0);
    persistCart(next);
  };

  const handleRemoveItem = (productId: string) => {
    persistCart(cart.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => {
    persistCart([]);
  };

  const openMenu = (
    cat: ProductCategory | 'todas' = 'todas',
    tab: 'menu' | 'cart' = 'menu',
    searchQuery = ''
  ) => {
    setDrawerCategory(cat);
    setDrawerTab(tab);
    setDrawerSearch(searchQuery);
    setDrawerOpen(true);
  };

  const openProductFromTag = (productId: string) => {
    const product = MENU_PRODUCTS.find((p) => p.id === productId);
    if (product) {
      openMenu('hamburguesas', 'menu', product.name);
    } else {
      openMenu('hamburguesas', 'menu');
    }
  };

  const totalCartItems = cart.reduce((acc, item) => acc + item.quantity, 0);

  const scrollToTop = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (lenisRef.current && !reducedMotionRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.2 });
    } else {
      window.scrollTo({ top: 0, behavior: reducedMotionRef.current ? 'auto' : 'smooth' });
    }
  };

  const scrollToProgress = (targetS: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const H = stage.clientHeight || window.innerHeight;
    const isMobile = window.innerWidth <= 820;
    const targetY = targetS * (isMobile ? 5.2 : 6) * H;
    if (reducedMotionRef.current) {
      window.scrollTo(0, targetY);
    } else if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 1.2 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const story = storyRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const plate = plateRef.current;
    if (!story || !stage || !canvas || !plate) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let destroyed = false;
    let rafId = 0;

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = motionMq.matches;
    const onMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotionRef.current = ev.matches;
      if (ev.matches && lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
    };
    motionMq.addEventListener('change', onMotionChange);

    let W = window.innerWidth;
    let H = stage.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let isMobile = W <= 820;
    let u = isMobile ? 1 : Math.min(W / 1440, H / 810);

    const updateLayoutMetrics = () => {
      W = window.innerWidth;
      H = stage.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      isMobile = W <= 820;
      u = isMobile ? 1 : Math.min(W / 1440, H / 810);

      document.documentElement.style.setProperty('--u', `${u}px`);
      story.style.height = `${H + (isMobile ? 5.2 : 6) * H}px`;

      const targetW = Math.round(W * dpr);
      const targetH = Math.round(H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    updateLayoutMetrics();
    window.addEventListener('resize', updateLayoutMetrics);

    plate.crossOrigin = 'anonymous';
    plate.src = ASSETS.plate;

    let startStillImg: HTMLImageElement | null = null;
    let startStillReady = false;
    const still = new Image();
    still.crossOrigin = 'anonymous';
    still.onload = () => {
      if (!destroyed) {
        startStillImg = still;
        startStillReady = true;
      }
    };
    still.src = ASSETS.startStill;

    let revealed = false;
    const revealEls = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
    const runReveal = () => {
      if (revealed || destroyed) return;
      revealed = true;
      if (reducedMotionRef.current) {
        revealEls.forEach((el) => {
          el.style.opacity = '1';
          el.style.transform = 'none';
        });
        return;
      }
      revealEls.forEach((el, idx) => {
        const orderAttr = el.dataset.revealIndex;
        const order = orderAttr ? Number(orderAttr) : idx;
        el.animate(
          [
            { opacity: 0, transform: 'translateY(16px)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 1000,
            delay: 150 + 80 * order,
            easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
            fill: 'forwards',
          }
        );
      });
    };

    const failsafeTimer = window.setTimeout(() => {
      if (!revealed && !destroyed) {
        revealed = true;
        revealEls.forEach((el) => {
          el.style.opacity = '1';
          el.style.transform = 'none';
        });
      }
    }, 2600);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(runReveal);
    } else {
      runReveal();
    }

    const clipBlobs: Record<ClipKey, Map<number, Blob>> = {
      A: new Map(),
      B: new Map(),
      C: new Map(),
    };
    const clipMaxIndex: Record<ClipKey, number> = {
      A: 105,
      B: 105,
      C: 105,
    };

    const lruBitmaps = new Map<string, ImageBitmap>();
    const pendingBitmaps = new Set<string>();
    const LRU_CAPACITY = 60;

    const touchBitmap = (cacheKey: string): ImageBitmap | undefined => {
      const bmp = lruBitmaps.get(cacheKey);
      if (bmp) {
        lruBitmaps.delete(cacheKey);
        lruBitmaps.set(cacheKey, bmp);
      }
      return bmp;
    };

    const ensureBitmap = (key: ClipKey, idx: number) => {
      const cacheKey = `${key}:${idx}`;
      if (lruBitmaps.has(cacheKey) || pendingBitmaps.has(cacheKey)) return;
      const blob = clipBlobs[key].get(idx);
      if (!blob) return;

      pendingBitmaps.add(cacheKey);
      createImageBitmap(blob)
        .then((bmp) => {
          pendingBitmaps.delete(cacheKey);
          if (destroyed) {
            bmp.close();
            return;
          }
          if (lruBitmaps.size >= LRU_CAPACITY) {
            const oldestKey = lruBitmaps.keys().next().value;
            if (oldestKey !== undefined) {
              const oldBmp = lruBitmaps.get(oldestKey);
              lruBitmaps.delete(oldestKey);
              oldBmp?.close();
            }
          }
          lruBitmaps.set(cacheKey, bmp);
        })
        .catch(() => {
          pendingBitmaps.delete(cacheKey);
        });
    };

    const getBestBitmap = (key: ClipKey, idx: number): CanvasImageSource | null => {
      const clampedIdx = clamp(idx, 0, clipMaxIndex[key]);
      const exactKey = `${key}:${clampedIdx}`;
      const exact = touchBitmap(exactKey);
      if (exact) return exact;

      ensureBitmap(key, clampedIdx);

      for (let j = clampedIdx - 1; j >= 0; j--) {
        const hit = touchBitmap(`${key}:${j}`);
        if (hit) return hit;
        if (clipBlobs[key].has(j)) {
          ensureBitmap(key, j);
        }
      }

      if (key === 'B') {
        for (let j = clipMaxIndex.A; j >= 0; j--) {
          const hit = touchBitmap(`A:${j}`);
          if (hit) return hit;
        }
      } else if (key === 'C') {
        for (let j = clipMaxIndex.B; j >= 0; j--) {
          const hit = touchBitmap(`B:${j}`);
          if (hit) return hit;
        }
      }

      if (startStillReady && startStillImg) {
        return startStillImg;
      }
      return null;
    };

    const prefetchAround = (key: ClipKey, idx: number, dir: number) => {
      const maxIdx = clipMaxIndex[key];
      for (let d = -3; d <= 8; d++) {
        const target = clamp(idx + d * dir, 0, maxIdx);
        ensureBitmap(key, target);
      }
    };

    let introStartedAt: number | null = null;
    let introDone = false;
    let worker: Worker | null = null;
    let clipATimeout = 0;
    let bgStarted = false;

    const startBackgroundClips = () => {
      if (bgStarted || destroyed || !worker) return;
      bgStarted = true;
      worker.postMessage({ key: 'B', url: ASSETS.clipB });
      worker.postMessage({ key: 'C', url: ASSETS.clipC });
    };

    const onClipAReady = () => {
      if (destroyed) return;
      window.clearTimeout(clipATimeout);
      if (introStartedAt === null) {
        introStartedAt = performance.now();
      }
      startBackgroundClips();
    };

    try {
      worker = createFilmWorker();
      worker.onmessage = (ev: MessageEvent) => {
        if (destroyed) return;
        const msg = ev.data as
          | { type: 'frame'; key: ClipKey; i: number; blob: Blob }
          | { type: 'done'; key: ClipKey; maxIndex: number }
          | { type: 'error'; key: ClipKey; message: string };

        if (msg.type === 'frame') {
          clipBlobs[msg.key].set(msg.i, msg.blob);
          if (msg.i > clipMaxIndex[msg.key]) {
            clipMaxIndex[msg.key] = msg.i;
          }
          if (msg.key === 'A' && msg.i < 16) {
            ensureBitmap('A', msg.i);
          }
        } else if (msg.type === 'done') {
          if (typeof msg.maxIndex === 'number' && msg.maxIndex > 0) {
            clipMaxIndex[msg.key] = msg.maxIndex;
          }
          if (msg.key === 'A') {
            onClipAReady();
          }
        } else if (msg.type === 'error') {
          if (msg.key === 'A') {
            onClipAReady();
          }
        }
      };

      clipATimeout = window.setTimeout(onClipAReady, 15000);
      worker.postMessage({ key: 'A', url: ASSETS.clipA });
    } catch {
      onClipAReady();
    }

    let prevS = 0;
    let scrollDir = 1;

    const getSourceSize = (src: CanvasImageSource): { w: number; h: number } => {
      if (src instanceof HTMLImageElement) {
        return { w: src.naturalWidth || 1920, h: src.naturalHeight || 1080 };
      }
      if (src instanceof ImageBitmap) {
        return { w: src.width, h: src.height };
      }
      return { w: 1600, h: 900 };
    };

    const drawFrameWithStretch = (
      src: CanvasImageSource,
      fx: number,
      fy: number,
      fw: number,
      fh: number,
      alpha: number
    ) => {
      if (alpha <= 0.001) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(src, fx, fy, fw, fh);
      if (fy > 0) {
        const { w: sw, h: sh } = getSourceSize(src);
        const srcRows = Math.max(1, (2 / 900) * sh);
        ctx.drawImage(src, 0, 0, sw, srcRows, fx, 0, fw, fy + 0.75);
      }
      ctx.restore();
    };

    const tick = (now: number) => {
      if (destroyed) return;

      if (!reducedMotionRef.current && !lenisRef.current && typeof window.Lenis === 'function') {
        lenisRef.current = new window.Lenis({
          duration: 1.35,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
        });
      }
      if (lenisRef.current) {
        lenisRef.current.raf(now);
      }

      const scrollSpan = (isMobile ? 5.2 : 6) * H;
      const s = scrollSpan > 0 ? clamp(window.scrollY / scrollSpan, 0, 1) : 0;

      if (s > prevS + 0.0001) scrollDir = 1;
      else if (s < prevS - 0.0001) scrollDir = -1;
      prevS = s;

      if (s > 0.0002) {
        introDone = true;
      }

      let activeKey: ClipKey = 'A';
      let activeTime = 0;
      let useStartStillOnly = false;

      if (!introDone && s <= 0.0002) {
        if (reducedMotionRef.current) {
          activeKey = 'A';
          activeTime = 4.24;
        } else if (introStartedAt === null || clipBlobs.A.size === 0) {
          useStartStillOnly = true;
        } else {
          activeKey = 'A';
          activeTime = Math.min((now - introStartedAt) / 1000, 4.24);
        }
      } else if (s <= 0.0002) {
        activeKey = 'B';
        activeTime = 0;
      } else if (s <= 0.30) {
        activeKey = 'B';
        activeTime = seg(s, 0, 0.30) * 2.0;
      } else if (s <= 0.40) {
        activeKey = 'B';
        activeTime = 2.0 + easeOutCubic(seg(s, 0.30, 0.40)) * 2.2;
      } else if (s <= 0.55) {
        activeKey = 'B';
        activeTime = 4.2;
      } else if (s <= 0.75) {
        activeKey = 'C';
        activeTime = seg(s, 0.55, 0.75) * 3.3;
      } else {
        activeKey = 'C';
        activeTime = 3.3;
      }

      const k2 = easeInOutCubic(seg(s, 0.02, 0.14));
      let fx = 0;
      let fy = 0;
      let fw = 0;
      let fh = 0;

      if (!isMobile) {
        fw = lerp(1394, 1477, k2) * u;
        fh = (fw * 9) / 16;
        fy = H / 2 + lerp(-431, -374, k2) * u;
        fx = W / 2 + lerp(4, -16, k2) * u - lerp(0.492, 0.48, k2) * fw;
      } else {
        fw = 2.2 * W;
        fh = (fw * 9) / 16;
        const cx = lerp(0.5 * W, 0.385 * W, k2);
        const cy = lerp(0.5 * H, 0.53 * H, k2);
        fx = cx - 0.485 * fw;
        fy = cy - 0.5 * fh;
      }

      const plateOp = smoothstep(seg(s, 0.765, 0.845));
      let plateW = 1440 * u;
      let plateH = 810 * u;
      let plateLeft = W / 2 - 720 * u;
      let plateTop = H / 2 - 405 * u;

      if (isMobile) {
        plateW = 1.04 * W;
        const aspect =
          plate.naturalWidth > 0 ? plate.naturalHeight / plate.naturalWidth : 9 / 16;
        plateH = plateW * aspect;
        plateLeft = (W - plateW) / 2;
        const s3tEl = s3tRef.current;
        const s3tBottom = s3tEl ? s3tEl.offsetTop + s3tEl.offsetHeight : 84 + 130;
        const availTop = s3tBottom + 24;
        const availBot = H - 70;
        plateTop = availTop + (availBot - availTop - plateH) / 2;
      }

      plate.style.left = `${plateLeft}px`;
      plate.style.top = `${plateTop}px`;
      plate.style.width = `${plateW}px`;
      plate.style.height = `${plateH}px`;
      plate.style.opacity = String(plateOp);
      plate.style.visibility = plateOp > 0.001 ? 'visible' : 'hidden';

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const land = easeInOutCubic(seg(s, 0.75, 0.85));

      let bmp0: CanvasImageSource | null = null;
      let bmp1: CanvasImageSource | null = null;
      let frac = 0;

      if (useStartStillOnly) {
        bmp0 = startStillReady && startStillImg ? startStillImg : null;
      } else {
        const framePos = activeTime * FPS;
        const i0 = clamp(Math.floor(framePos), 0, clipMaxIndex[activeKey]);
        const i1 = clamp(i0 + 1, 0, clipMaxIndex[activeKey]);
        frac = framePos - Math.floor(framePos);

        prefetchAround(activeKey, i0, scrollDir);

        if (activeKey === 'B' && activeTime < 0.6) {
          ensureBitmap('A', clipMaxIndex.A);
        } else if (activeKey === 'C' && activeTime < 0.6) {
          ensureBitmap('B', clipMaxIndex.B);
        }

        bmp0 = getBestBitmap(activeKey, i0);
        if (frac > 0.001 && i1 !== i0) {
          const nextCached = touchBitmap(`${activeKey}:${i1}`);
          if (nextCached) {
            bmp1 = nextCached;
          } else {
            ensureBitmap(activeKey, i1);
          }
        }
      }

      if (land <= 0.0001) {
        ctx.fillStyle = BG_COLOR;
        ctx.fillRect(0, 0, W, H);

        if (bmp0) {
          drawFrameWithStretch(bmp0, fx, fy, fw, fh, 1);
        }
        if (bmp1 && frac > 0.001) {
          drawFrameWithStretch(bmp1, fx, fy, fw, fh, frac);
        }

        if (!useStartStillOnly && activeKey === 'B' && activeTime < 0.5) {
          const seamBmp = getBestBitmap('A', clipMaxIndex.A);
          if (seamBmp) {
            drawFrameWithStretch(
              seamBmp,
              fx,
              fy,
              fw,
              fh,
              1 - smoothstep(activeTime / 0.5)
            );
          }
        } else if (!useStartStillOnly && activeKey === 'C' && activeTime < 0.5) {
          const seamBmp = getBestBitmap('B', clipMaxIndex.B);
          if (seamBmp) {
            drawFrameWithStretch(
              seamBmp,
              fx,
              fy,
              fw,
              fh,
              1 - smoothstep(activeTime / 0.5)
            );
          }
        }

        ctx.fillStyle = BG_COLOR;
        if (fx > 0) {
          ctx.fillRect(0, 0, fx + 0.5, H);
        }
        if (fx + fw < W) {
          ctx.fillRect(fx + fw - 0.5, 0, W - (fx + fw) + 1, H);
        }
        if (fy + fh < H) {
          ctx.fillRect(0, fy + fh - 0.5, W, H - (fy + fh) + 1);
        }

        const feather = Math.max(40, 0.04 * fw);
        const visBottom = Math.min(H, fy + fh);
        if (visBottom > 0) {
          const gradL = ctx.createLinearGradient(fx, 0, fx + feather, 0);
          gradL.addColorStop(0, BG_COLOR);
          gradL.addColorStop(1, 'rgba(17, 14, 9, 0)');
          ctx.fillStyle = gradL;
          ctx.fillRect(fx, 0, feather, visBottom);

          const gradR = ctx.createLinearGradient(fx + fw, 0, fx + fw - feather, 0);
          gradR.addColorStop(0, BG_COLOR);
          gradR.addColorStop(1, 'rgba(17, 14, 9, 0)');
          ctx.fillStyle = gradR;
          ctx.fillRect(fx + fw - feather, 0, feather, visBottom);
        }

        if (fy + fh - feather < H) {
          const visLeft = Math.max(0, fx);
          const visRight = Math.min(W, fx + fw);
          if (visRight > visLeft) {
            const gradB = ctx.createLinearGradient(0, fy + fh, 0, fy + fh - feather);
            gradB.addColorStop(0, BG_COLOR);
            gradB.addColorStop(1, 'rgba(17, 14, 9, 0)');
            ctx.fillStyle = gradB;
            ctx.fillRect(visLeft, fy + fh - feather, visRight - visLeft, feather);
          }
        }
      } else {
        ctx.clearRect(0, 0, W, H);

        const startCx = fx + 0.493 * fw;
        const startCy = fy + 0.53 * fh;
        const scaleK = (0.151 * plateW) / (0.346 * fw);
        const targetCx = plateLeft + 0.4155 * plateW;
        const targetCy = plateTop + 0.808 * plateH - (0.833 - 0.53) * fh * scaleK;

        const curCx = lerp(startCx, targetCx, land);
        const curCy = lerp(startCy, targetCy, land);
        const curScale = lerp(1, scaleK, land);

        const drawW = fw * curScale;
        const drawH = fh * curScale;
        const drawX = curCx - 0.493 * drawW;
        const drawY = curCy - 0.53 * drawH;

        if (bmp0) {
          ctx.drawImage(bmp0, drawX, drawY, drawW, drawH);
        }
        if (bmp1 && frac > 0.001) {
          ctx.save();
          ctx.globalAlpha = frac;
          ctx.drawImage(bmp1, drawX, drawY, drawW, drawH);
          ctx.restore();
        }

        const mask = clamp(land * 3, 0, 1);
        const mult = lerp(3, 1, mask);
        const rx = 0.2 * drawW * mult;
        const ry = 0.36 * drawH * mult;

        ctx.save();
        ctx.globalCompositeOperation = 'destination-in';
        ctx.translate(curCx, curCy);
        ctx.scale(rx, ry);
        const radGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        radGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
        radGrad.addColorStop(0.8, 'rgba(0, 0, 0, 1)');
        radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = radGrad;
        const cover = Math.max(W, H) / Math.max(1, Math.min(rx, ry)) + 4;
        ctx.fillRect(-cover, -cover, cover * 2, cover * 2);
        ctx.restore();
      }

      // UI timing updates
      const op1 = 1 - smoothstep(seg(s, 0.02, 0.085));
      const drift1 = -seg(s, 0, 0.1) * 60 * u;
      [s1aRef.current, s1bRef.current].forEach((el) => {
        if (!el) return;
        el.style.opacity = String(op1);
        el.style.visibility = op1 > 0.001 ? 'visible' : 'hidden';
        el.style.transform = `translateY(${drift1}px)`;
      });

      const s2tEl = s2tRef.current;
      if (s2tEl) {
        const opIn2 = smoothstep(seg(s, 0.06, 0.12));
        const opOut2 = 1 - smoothstep(seg(s, 0.60, 0.72));
        const op2 = opIn2 * opOut2;
        const rise2 = (1 - easeOutCubic(seg(s, 0.06, 0.13))) * 26 * u;
        const exit2 = -easeInOutCubic(seg(s, 0.60, 0.72)) * 0.28 * H;
        s2tEl.style.opacity = String(op2);
        s2tEl.style.visibility = op2 > 0.001 ? 'visible' : 'hidden';
        s2tEl.style.transform = `translate(-50%, ${rise2 + exit2}px)`;
      }

      for (let i = 0; i < SECTION2_LABELS.length; i++) {
        const labEl = labRefs.current[i];
        const lineEl = labLineRefs.current[i];
        if (!labEl || !lineEl) continue;

        const spec = SECTION2_LABELS[i];
        const tIn = seg(s, 0.36 + 0.012 * i, 0.40 + 0.012 * i);
        const opLab = smoothstep(tIn) * (1 - smoothstep(seg(s, 0.555, 0.585)));
        const lineScale = 0.2 + 0.8 * easeOutCubic(tIn);

        if (!isMobile) {
          const lineStart = W / 2 + (spec.dx - 720) * u;
          const lineEnd = W / 2 + (960 - 720) * u;
          labEl.style.left = `${lineStart}px`;
          labEl.style.top = `${H / 2 + (spec.dy - 405) * u}px`;
          labEl.style.transform = 'translateY(-50%)';
          lineEl.style.width = `${Math.max(0, lineEnd - lineStart)}px`;
        } else {
          const lineStart = fx + spec.mx * fw + 7;
          const lineEnd = Math.max(lineStart + 8, 0.655 * W);
          labEl.style.left = `${lineStart}px`;
          labEl.style.top = `${fy + spec.my * fh}px`;
          labEl.style.transform = 'translateY(-50%)';
          lineEl.style.width = `${lineEnd - lineStart}px`;
        }

        lineEl.style.transform = `scaleX(${lineScale})`;
        labEl.style.opacity = String(opLab);
        labEl.style.visibility = opLab > 0.001 ? 'visible' : 'hidden';
      }

      const opArrow =
        smoothstep(seg(s, 0.10, 0.14)) * (1 - smoothstep(seg(s, 0.58, 0.66)));
      [prevArrowRef.current, nextArrowRef.current].forEach((btn) => {
        if (!btn) return;
        btn.style.opacity = String(opArrow);
        btn.style.visibility = opArrow > 0.001 ? 'visible' : 'hidden';
      });

      const dashEl = dashRef.current;
      if (dashEl) {
        const opDash = 1 - smoothstep(seg(s, 0.68, 0.76));
        dashEl.style.opacity = String(opDash);
        dashEl.style.visibility = opDash > 0.001 ? 'visible' : 'hidden';
        const activeIdx = s < 0.08 ? 0 : 1;
        dashBarRefs.current.forEach((bar, idx) => {
          if (!bar) return;
          if (idx === activeIdx) bar.classList.add('active');
          else bar.classList.remove('active');
        });
      }

      const s3tEl = s3tRef.current;
      const t3 = seg(s, 0.80, 0.88);
      const op3 = smoothstep(t3);
      if (s3tEl) {
        const rise3 = (1 - easeOutCubic(t3)) * 30 * u;
        s3tEl.style.opacity = String(op3);
        s3tEl.style.visibility = op3 > 0.001 ? 'visible' : 'hidden';
        s3tEl.style.transform = `translateY(${rise3}px)`;
      }

      const creditEl = creditRef.current;
      if (creditEl) {
        creditEl.style.opacity = String(op3);
        creditEl.style.visibility = op3 > 0.001 ? 'visible' : 'hidden';
      }

      const halfWordH = (isMobile ? 9.5 : 17 * u) * 0.5;
      for (let i = 0; i < SECTION3_TAGS.length; i++) {
        const tagEl = tagRefs.current[i];
        if (!tagEl) continue;
        const spec = SECTION3_TAGS[i];
        const tTag = seg(s, 0.83 + 0.01 * i, 0.89 + 0.01 * i);
        const opTag = smoothstep(tTag);
        const riseTag = (1 - easeOutCubic(tTag)) * 10;

        tagEl.style.left = `${plateLeft + spec.x * plateW}px`;
        tagEl.style.top = `${plateTop + spec.y * plateH - halfWordH}px`;
        tagEl.style.transform = `translate(-50%, ${riseTag}px)`;
        tagEl.style.opacity = String(opTag);
        tagEl.style.visibility = opTag > 0.001 ? 'visible' : 'hidden';
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      destroyed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(failsafeTimer);
      window.clearTimeout(clipATimeout);
      window.removeEventListener('resize', updateLayoutMetrics);
      motionMq.removeEventListener('change', onMotionChange);
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      if (worker) {
        worker.terminate();
      }
      lruBitmaps.forEach((bmp) => bmp.close());
      lruBitmaps.clear();
    };
  }, []);

  return (
    <>
      <header id="nav">
        <button
          type="button"
          className="menu-btn"
          aria-label="Abrir carta y menú"
          onClick={() => openMenu('todas', 'menu')}
        >
          <span />
          <span />
          <span />
        </button>

        <Link href="/" className="wordmark-sm" onClick={scrollToTop}>
          EL{' '}
          <span className="fl-wrap">
            A
            <FlameSvg className="fl-a" />
          </span>
          NTOJAO
        </Link>

        <Link href="/" className="logo-center" onClick={scrollToTop}>
          EL{' '}
          <span className="fl-wrap">
            A
            <FlameSvg className="fl-a" />
          </span>
          NTOJA
          <span className="fl-wrap">
            O
            <FlameSvg className="fl-u" />
          </span>
        </Link>

        <nav className="nav-links" aria-label="Categorías del menú">
          <button
            type="button"
            onClick={() => openMenu('hamburguesas', 'menu')}
          >
            HAMBURGUESAS
          </button>
          <button
            type="button"
            onClick={() => openMenu('acompanantes', 'menu')}
          >
            ACOMPAÑANTES
          </button>
          <button type="button" onClick={() => openMenu('bebidas', 'menu')}>
            BEBIDAS
          </button>
        </nav>

        <button
          type="button"
          className="nav-pill"
          onClick={() =>
            openMenu('todas', totalCartItems > 0 ? 'cart' : 'menu')
          }
        >
          PEDIR AHORA
        </button>

        <button
          type="button"
          className="nav-cart-btn"
          aria-label={`Abrir carrito (${totalCartItems} productos)`}
          onClick={() => openMenu('todas', 'cart')}
        >
          <ShoppingBag className="h-[15px] w-[15px]" />
          <span className="tabular-nums">{totalCartItems}</span>
        </button>

        <button
          type="button"
          className="search-btn"
          aria-label="Buscar en el menú"
          onClick={() => openMenu('todas', 'menu')}
        >
          <svg viewBox="0 0 26 26" fill="none" aria-hidden="true">
            <circle
              cx="10.5"
              cy="10.5"
              r="7"
              stroke="var(--ink)"
              strokeWidth="1.8"
            />
            <line
              x1="16"
              y1="16"
              x2="22"
              y2="22"
              stroke="var(--ink)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </header>

      <a
        id="chat"
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Pedir por WhatsApp al ${WHATSAPP_DISPLAY}`}
        title={`WhatsApp ${WHATSAPP_DISPLAY}`}
      >
        <MessageCircle strokeWidth={2} aria-hidden="true" />
      </a>

      <main id="story" ref={storyRef}>
        <div id="stage" ref={stageRef}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            id="plate"
            ref={plateRef}
            alt="Línea de seis hamburguesas gourmet EL ANTOJAO sobre piedra oscura"
            referrerPolicy="no-referrer"
          />

          <canvas id="cv" ref={canvasRef} />

          <div id="u1" className="ui">
            <div id="s1a" ref={s1aRef}>
              <p className="eb reveal" data-reveal-index="0">
                SECCIÓN 1 — LA BURGUER
              </p>
              <h1 className="h reveal" data-reveal-index="1">
                Burguers,
                <br />
                armadas capa
                <br />
                por capa.
              </h1>
              <button
                type="button"
                className="btn reveal"
                data-reveal-index="2"
                onClick={() => openMenu('todas', 'menu')}
              >
                PEDIR AHORA
                <ArrowSvg />
              </button>
            </div>

            <div id="s1b" ref={s1bRef}>
              <h2 className="h reveal" data-reveal-index="3">
                Aplastadas
                <br />
                al momento.
              </h2>
              <p className="p reveal" data-reveal-index="4">
                Carne fresca, ingredientes reales,
                <br />
                armada con detalle y
                <br />
                sellada a la plancha para
                <br />
                máximo sabor en cada mordisco.
              </p>
              <button
                type="button"
                className="btn btn-mob reveal"
                data-reveal-index="2"
                onClick={() => openMenu('todas', 'menu')}
              >
                PEDIR AHORA
                <ArrowSvg />
              </button>
            </div>
          </div>

          <div id="u2" className="ui">
            <div id="s2t" ref={s2tRef}>
              <p className="eb">SECCIÓN 2 — EL ARMADO</p>
              <h2 className="h">Sabor en cada capa.</h2>
            </div>

            {SECTION2_LABELS.map((label, i) => (
              <div
                key={label.text}
                className="lab"
                ref={(el) => {
                  labRefs.current[i] = el;
                }}
              >
                <span
                  className="lab-line"
                  ref={(el) => {
                    labLineRefs.current[i] = el;
                  }}
                />
                <span className="lab-word">{label.text}</span>
              </div>
            ))}

            <button
              id="prev-arrow"
              ref={prevArrowRef}
              type="button"
              className="arrow-btn"
              aria-label="Paso anterior del armado"
              onClick={() => scrollToProgress(0.30)}
            >
              <svg viewBox="0 0 26 44" fill="none" aria-hidden="true">
                <path
                  d="M24 2L3 22l21 20"
                  stroke="var(--ink)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <button
              id="next-arrow"
              ref={nextArrowRef}
              type="button"
              className="arrow-btn"
              aria-label="Siguiente paso del armado"
              onClick={() => scrollToProgress(0.40)}
            >
              <svg viewBox="0 0 26 44" fill="none" aria-hidden="true">
                <path
                  d="M2 2l21 20L2 42"
                  stroke="var(--ink)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          <div id="u3" className="ui">
            <div id="s3t" ref={s3tRef}>
              <h2 className="h">
                Una burguer para
                <br />
                cada antojo.
              </h2>
              <p className="s3-sub">El menú de la casa.</p>
              <button
                type="button"
                className="btn fill"
                onClick={() => openMenu('todas', 'menu')}
              >
                VER EL MENÚ
                <ArrowSvg />
              </button>
            </div>

            {SECTION3_TAGS.map((tag, i) => (
              <div
                key={tag.text}
                className="tag"
                ref={(el) => {
                  tagRefs.current[i] = el;
                }}
              >
                <button
                  type="button"
                  className="tag-btn"
                  onClick={() => openProductFromTag(tag.productId)}
                >
                  <span className="tag-word">{tag.text}</span>
                  <span className="tag-tick" />
                </button>
              </div>
            ))}

            <p id="credit" ref={creditRef}>
              {STORE_INFO.businessName} · {STORE_INFO.address} · {STORE_INFO.creator}
            </p>
          </div>

          <div id="dash" ref={dashRef} aria-hidden="true">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className={idx === 0 ? 'dash-bar active' : 'dash-bar'}
                ref={(el) => {
                  dashBarRefs.current[idx] = el;
                }}
              />
            ))}
          </div>
        </div>
      </main>

      <MenuCartDrawer
        isOpen={drawerOpen}
        initialTab={drawerTab}
        initialCategory={drawerCategory}
        initialSearch={drawerSearch}
        cart={cart}
        onClose={() => setDrawerOpen(false)}
        onAddToCart={handleAddToCart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />
    </>
  );
}
