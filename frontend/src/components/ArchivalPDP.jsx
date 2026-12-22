import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useBag } from '../context/BagContext';
import { assetUrl } from '../utils/apiClient';

function isLightHex(hex) {
  if (!hex || typeof hex !== 'string') return false;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72;
}

export default function ArchivalPDP({ product, allProducts, onSelectProduct, onClose, onGoHome }) {
  const { addToBag, setIsBagOpen } = useBag();
  const [imageMode, setImageMode] = useState(0); // 0 = Garment Cutout, 1 = Tag / Detail Closeup
  const [quantity, setQuantity] = useState(1);
  const stageImgRef = useRef(null);
  const textBlockRef = useRef(null);
  const wrapperRef = useRef(null);
  const rightPaneRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isOpen = Boolean(product);

  useEffect(() => {
    setImageMode(0);
    setQuantity(1);
    if (rightPaneRef.current) {
      rightPaneRef.current.scrollTop = 0;
    }
  }, [product?.id]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);

    const ctx = gsap.context(() => {
      gsap.fromTo(
        wrapperRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.35, ease: 'power2.out' }
      );
      gsap.fromTo(
        stageImgRef.current,
        { opacity: 0, scale: 0.92 },
        { opacity: 1, scale: 1, duration: 0.45, ease: 'power3.out' }
      );
    }, wrapperRef);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
      ctx.revert();
    };
  }, [isOpen]);

  if (!product) return null;

  const variantChoices = allProducts.filter((p) => p.featuredOnRail || p.id === product.id);
  const uniqueChoices = Array.from(new Map(variantChoices.map((p) => [p.id, p])).values()).slice(0, 7);

  const isOutOfStock = product.stock !== undefined && product.stock <= 0;
  const maxStock = product.stock > 0 ? product.stock : 1;

  const displayImage = assetUrl(
    imageMode === 1 && product.lifestyleImg
      ? product.lifestyleImg
      : product.cutoutImg || product.image
  );

  const leftCircleColor = product.emblemLeft || '#1226aa';
  const rightCircleColor = product.emblemRight || '#0d1943';
  const leftTextColor = isLightHex(leftCircleColor) ? '#0d1943' : '#ffffff';
  const rightTextColor = isLightHex(rightCircleColor) ? '#0d1943' : '#ffffff';

  const handleToggleView = () => {
    if (!stageImgRef.current) {
      setImageMode((m) => (m === 0 ? 1 : 0));
      return;
    }
    gsap.to(stageImgRef.current, {
      opacity: 0,
      scale: 0.95,
      duration: 0.18,
      onComplete: () => {
        setImageMode((m) => (m === 0 ? 1 : 0));
        gsap.to(stageImgRef.current, { opacity: 1, scale: 1, duration: 0.32, ease: 'power3.out' });
      },
    });
  };

  const handleVariantSwitch = (nextProduct) => {
    if (nextProduct.id === product.id) return;
    if (!stageImgRef.current || !textBlockRef.current) {
      onSelectProduct(nextProduct);
      return;
    }
    gsap.to([stageImgRef.current, textBlockRef.current], {
      opacity: 0,
      y: -8,
      duration: 0.18,
      onComplete: () => {
        onSelectProduct(nextProduct);
        gsap.fromTo(
          [stageImgRef.current, textBlockRef.current],
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' }
        );
      },
    });
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToBag(product, quantity);
    setIsBagOpen(true);
  };

  return (
    <section
      ref={wrapperRef}
      id="view-pdp"
      className="pdp open"
      data-lenis-prevent
      aria-label={`${product.title} Archival Details`}
    >
      {/* Left Sticky Colored Visual Stage */}
      <div
        className="pdp__left"
        style={{ backgroundColor: product.stageBg || '#23344d' }}
      >
        <div className="pdp__emblem">
          <svg viewBox="0 0 74 38" width="74" height="38">
            <circle cx="20" cy="19" r="18" fill={leftCircleColor} opacity="0.95" />
            <text
              x="20"
              y="23"
              textAnchor="middle"
              fontSize="10"
              fontWeight="900"
              fill={leftTextColor}
              fontFamily="'Syne', sans-serif"
            >
              TD
            </text>
            <circle cx="53" cy="19" r="18" fill={rightCircleColor} />
            <text
              x="53"
              y="23"
              textAnchor="middle"
              fontSize="9"
              fontWeight="900"
              fill={rightTextColor}
              fontFamily="'Syne', sans-serif"
            >
              2026
            </text>
          </svg>
        </div>

        <div
          className="pdp__stage"
          style={{
            width: imageMode === 1 ? '85%' : '70%',
            maxWidth: imageMode === 1 ? '500px' : '440px',
          }}
        >
          <img
            ref={stageImgRef}
            src={displayImage}
            alt={product.title}
            className="pdp__image"
            style={{
              objectFit: imageMode === 1 ? 'cover' : 'contain',
              borderRadius: imageMode === 1 ? '10px' : '0px',
            }}
          />
        </div>

        {product.lifestyleImg && (
          <>
            <button
              type="button"
              onClick={handleToggleView}
              className="pdp__arrow pdp__arrow--prev"
              aria-label="Toggle garment and tag detail view"
            >
              ←
            </button>
            <button
              type="button"
              onClick={handleToggleView}
              className="pdp__arrow pdp__arrow--next"
              aria-label="Toggle garment and tag detail view"
            >
              →
            </button>
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider text-[#0d1943] shadow">
              {imageMode === 0 ? 'Full Garment Cutout' : 'Authentic Tag & Detail'}
            </div>
          </>
        )}
      </div>

      {/* Right Scrollable Archival Spec Sheet */}
      <div className="pdp__right" ref={rightPaneRef} data-lenis-prevent>
        {/* Persistent Top Action Bar inside PDP */}
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-zinc-200 px-6 md:px-12 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-zinc-200 hover:border-[#0d1943] text-xs font-bold uppercase tracking-wider text-[#0d1943] transition-colors"
            >
              ← Back to Collection
            </button>
            <button
              type="button"
              onClick={onGoHome || onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-100 hover:bg-[#1226aa] hover:text-white text-xs font-bold uppercase tracking-wider text-[#0d1943] transition-colors"
            >
              Home
            </button>
          </div>
        </div>

        <div className="pdp__well">
          <div ref={textBlockRef}>
            <div className="flex flex-wrap items-center gap-2.5 mb-5">
              <div className="pdp__price !mb-0">{product.price}</div>
              {product.conditionGrade && (
                <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full bg-indigo-50 text-[#1226aa] border border-indigo-100">
                  Condition {product.conditionGrade}
                </span>
              )}
              <span
                className={`text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full ${
                  isOutOfStock
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {isOutOfStock ? 'Sold Out' : `${product.stock} in Archive`}
              </span>
            </div>

            <h1 className="pdp__title">{product.title}</h1>
            <h3 className="pdp__subtitle">{product.variant || product.era}</h3>

            <div className="pdp__desc">
              <p>{product.descP1 || product.desc}</p>
              {product.bullets && product.bullets.length > 0 && (
                <ul>
                  {product.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
              {product.descP2 && <p>{product.descP2}</p>}
            </div>
          </div>

          {/* Synchronized Variant Switcher */}
          <div className="pdp__variants">
            {uniqueChoices.map((choice) => {
              const dots = choice.dots && choice.dots.length >= 2 ? choice.dots : ['#0d1943', '#e5e7eb'];
              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => handleVariantSwitch(choice)}
                  title={`${choice.title} (${choice.price})`}
                  className={`variant ${choice.id === product.id ? 'active' : ''}`}
                >
                  <div
                    className="variant__thumb"
                    style={{ background: choice.stageBg || '#f4f4f5' }}
                  >
                    <img
                      src={assetUrl(choice.cutoutImg || choice.image)}
                      alt={choice.shortVariant || choice.title}
                      className="w-full h-full object-contain rounded-sm"
                    />
                  </div>
                  <div className="flex justify-center mt-1">
                    <span
                      className="variant__dot"
                      style={{ background: dots[0], border: '1px solid rgba(0,0,0,0.18)', marginRight: '-4px', zIndex: 2 }}
                    />
                    <span
                      className="variant__dot"
                      style={{ background: dots[1], border: '1px solid rgba(0,0,0,0.18)', zIndex: 1 }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quantity Stepper + Add to Cart */}
          <div className="pdp__purchase">
            {!isOutOfStock && (
              <div className="stepper">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => (q > 1 ? q - 1 : 1))}
                  className="stepper__btn"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="stepper__val">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => (q < maxStock ? q + 1 : q))}
                  className="stepper__btn"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              className={`td-btn-pill flex-1 ${
                isOutOfStock ? '!bg-zinc-300 !text-zinc-600 cursor-not-allowed' : ''
              }`}
            >
              <span>{isOutOfStock ? 'Archived / Sold Out' : 'Add to Cart'}</span>
              {!isOutOfStock && <span>→</span>}
            </button>
          </div>

          {/* Archival Technical Accordions */}
          <div className="pdp__accordions">
            <details className="accordion" open>
              <summary className="accordion__head">
                <span>Item Specifications</span>
                <span className="accordion__icon">+</span>
              </summary>
              <div className="accordion__body">
                <p>{product.specs || product.desc}</p>
              </div>
            </details>

            <details className="accordion">
              <summary className="accordion__head">
                <span>Condition &amp; Authentication</span>
                <span className="accordion__icon">+</span>
              </summary>
              <div className="accordion__body">
                <p>
                  {product.condition ||
                    `Condition Grade: ${product.conditionGrade || '9/10'}. Verified authentic archival piece inspected by Thrift Dakaits.`}
                </p>
              </div>
            </details>

            <details className="accordion">
              <summary className="accordion__head">
                <span>Measurements &amp; Fit Guide</span>
                <span className="accordion__icon">+</span>
              </summary>
              <div className="accordion__body">
                <p>
                  {product.measurements ||
                    'Measured flat pit-to-pit and collar-to-hem. Refer to bullet measurements above for exact vintage sizing.'}
                </p>
              </div>
            </details>

            <details className="accordion">
              <summary className="accordion__head">
                <span>Shipping &amp; Store Pickup</span>
                <span className="accordion__icon">+</span>
              </summary>
              <div className="accordion__body">
                <p>
                  Worldwide dispatch within 24 hours. Free shipping on orders over $150. In-store pickup available at the Thrift Dakaits storefront. WhatsApp: +91 7986729527 · IG: @thrift_dakaits.
                </p>
              </div>
            </details>
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-7">
            <button type="button" onClick={onClose} className="pdp__back !mt-0">
              ← Back to collection
            </button>
            <button type="button" onClick={onGoHome || onClose} className="pdp__back !mt-0">
              ↑ Back to Home
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
