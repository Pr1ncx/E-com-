import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { assetUrl } from '../utils/apiClient';

gsap.registerPlugin(ScrollTrigger);

export default function HangRailShowcase({ products, onOpenPDP }) {
  const sectionRef = useRef(null);
  const rackRef = useRef(null);
  const itemRefs = useRef([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const railProducts = products.filter((p) => p.featuredOnRail).slice(0, 6);
  const itemsList = railProducts.length > 0 ? railProducts : products.slice(0, 6);
  const activeProduct = itemsList[activeIndex] || itemsList[0];

  const itemsListRef = useRef(itemsList);
  itemsListRef.current = itemsList;
  const onOpenPDPRef = useRef(onOpenPDP);
  onOpenPDPRef.current = onOpenPDP;

  useEffect(() => {
    const rack = rackRef.current;
    const itemEls = itemRefs.current.filter(Boolean);
    if (!rack || itemEls.length === 0) return;

    const trackState = {
      isDown: false,
      startX: 0,
      scrollLeft: 0,
      dragDistance: 0,
      velocityX: 0,
      lastX: 0,
      lastTime: 0,
    };

    const garments = itemEls.map((el, i) => ({
      el,
      angle: 0,
      angularVelocity: 0,
      mass: 1.0 + (i % 3) * 0.1,
      stiffness: 0.072,
      damping: 0.915,
    }));

    const cleanups = [];

    garments.forEach((g) => {
      const onEnter = () => {
        if (trackState.isDown) return;
        garments.forEach((other) => {
          if (other !== g) other.el.classList.remove('rk-live');
        });
        g.el.classList.add('rk-live');
        g.angularVelocity += Math.random() > 0.5 ? 5.2 : -5.2;
        const idx = parseInt(g.el.dataset.idx, 10);
        if (!Number.isNaN(idx)) setActiveIndex(idx);
      };

      const onLeave = () => {
        g.el.classList.remove('rk-live');
        g.angularVelocity += g.angularVelocity > 0 ? -2.6 : 2.6;
      };

      g.el.addEventListener('mouseenter', onEnter);
      g.el.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        g.el.removeEventListener('mouseenter', onEnter);
        g.el.removeEventListener('mouseleave', onLeave);
      });
    });

    const onPointerDown = (e) => {
      if (e.target.closest('button') || e.target.closest('a')) return;
      trackState.isDown = true;
      trackState.startX = e.pageX - rack.offsetLeft;
      trackState.scrollLeft = rack.scrollLeft;
      trackState.lastX = e.pageX;
      trackState.lastTime = performance.now();
      trackState.dragDistance = 0;
      trackState.velocityX = 0;
      rack.classList.add('is-dragging');
      rack.setPointerCapture(e.pointerId);
      garments.forEach((g) => g.el.classList.remove('rk-live'));
    };

    const onPointerMove = (e) => {
      if (!trackState.isDown) return;
      const now = performance.now();
      const dt = Math.max(now - trackState.lastTime, 6);
      const x = e.pageX - rack.offsetLeft;
      const walk = (x - trackState.startX) * 1.3;
      const dx = e.pageX - trackState.lastX;
      trackState.dragDistance += Math.abs(dx);

      const instantVel = (dx / dt) * 16.67;
      trackState.velocityX = trackState.velocityX * 0.4 + instantVel * 0.6;
      rack.scrollLeft = trackState.scrollLeft - walk;

      const maxSwing = 26;
      const swingForce = -Math.max(-maxSwing, Math.min(maxSwing, trackState.velocityX * 1.4));
      garments.forEach((g, idx) => {
        const lag = 1 - idx * 0.03;
        g.angularVelocity += (swingForce * lag - g.angle) * 0.22;
      });

      trackState.lastX = e.pageX;
      trackState.lastTime = now;
    };

    const endDrag = (e) => {
      if (!trackState.isDown) return;
      trackState.isDown = false;
      rack.classList.remove('is-dragging');

      if (trackState.dragDistance < 8) {
        const item = e.target.closest('.rk-item');
        if (item && item.dataset.idx !== undefined) {
          const idx = parseInt(item.dataset.idx, 10);
          const targetProd = itemsListRef.current[idx];
          if (targetProd) onOpenPDPRef.current(targetProd);
        }
      }
    };

    const onWheel = (e) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (Math.abs(delta) > 1) {
        rack.scrollLeft += delta;
        const wheelSwing = Math.max(-18, Math.min(18, -delta * 0.4));
        garments.forEach((g, idx) => {
          g.angularVelocity += wheelSwing * (1 - idx * 0.02) * 0.15;
        });
      }
    };

    rack.addEventListener('pointerdown', onPointerDown);
    rack.addEventListener('pointermove', onPointerMove);
    rack.addEventListener('pointerup', endDrag);
    rack.addEventListener('pointercancel', endDrag);
    rack.addEventListener('wheel', onWheel, { passive: true });

    const tick = () => {
      if (!trackState.isDown && Math.abs(trackState.velocityX) > 0.1) {
        rack.scrollLeft -= trackState.velocityX;
        trackState.velocityX *= 0.93;
        if (Math.abs(trackState.velocityX) < 0.05) trackState.velocityX = 0;
      }

      garments.forEach((g) => {
        const restoringForce = -g.stiffness * g.angle;
        g.angularVelocity = (g.angularVelocity + restoringForce / g.mass) * g.damping;
        g.angle += g.angularVelocity;

        if (Math.abs(g.angle) < 0.006 && Math.abs(g.angularVelocity) < 0.006) {
          g.angle = 0;
          g.angularVelocity = 0;
        }
        g.el.style.setProperty('--rk-sw', `${g.angle.toFixed(2)}deg`);
      });
    };

    gsap.ticker.add(tick);

    const ctx = gsap.context(() => {
      gsap.from('.rk-item', {
        opacity: 0,
        y: 36,
        duration: 0.8,
        ease: 'power3.out',
        stagger: 0.07,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 82%',
          once: true,
        },
      });
    }, sectionRef);

    return () => {
      cleanups.forEach((fn) => fn());
      rack.removeEventListener('pointerdown', onPointerDown);
      rack.removeEventListener('pointermove', onPointerMove);
      rack.removeEventListener('pointerup', endDrag);
      rack.removeEventListener('pointercancel', endDrag);
      rack.removeEventListener('wheel', onWheel);
      gsap.ticker.remove(tick);
      ctx.revert();
    };
  }, [itemsList.length]);

  if (itemsList.length === 0) return null;

  return (
    <section id="view-collection" ref={sectionRef} className="rk-sec">
      <div className="rk-wrap">
        <div className="rk-railcap">
          <p>CURATED DROP</p>
          <span className="rk-railcap-sep" />
          <p className="rk-railcap-dim">PENDULUM HANG RAIL · DRAG OR HOVER</p>
        </div>

        <div className="rk-stage">
          <div className="rk-rod" aria-hidden="true">
            <div className="rk-rod-bar" />
          </div>

          <div
            ref={rackRef}
            className="rk-rack"
            id="rack-viewport"
            style={{ '--rk-h': '410px', '--rk-gap': '22px' }}
          >
            {itemsList.map((prod, idx) => (
              <div
                key={prod.id}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                className="rk-item"
                role="button"
                tabIndex={0}
                data-idx={idx}
                onClick={() => onOpenPDP(prod)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenPDP(prod);
                  }
                }}
                style={{ '--rk-sw': '0deg' }}
              >
                <div className="rk-garment">
                  <div className="rk-view" data-rk-pos="0">
                    <img src={assetUrl(prod.sideImg || prod.image)} alt={`${prod.title} side profile`} loading="eager" decoding="async" />
                  </div>
                  <div className="rk-view" data-rk-pos="1">
                    <img src={assetUrl(prod.frontImg || prod.image)} alt={`${prod.title} front flatlay`} loading="eager" decoding="async" />
                  </div>
                </div>
                <div className="rk-tag rk-tag-single" aria-hidden="true">
                  <div className="rk-tag-inner">
                    <span className="rk-tag-face rk-tag-front">${Math.round(prod.priceVal)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {activeProduct && (
          <div className="rk-caption">
            <div className="rk-cap-name" id="rk-active-title">
              <p>
                {activeProduct.title} — {activeProduct.price}
              </p>
            </div>
            <div className="rk-cta-w">
              <button
                type="button"
                onClick={() => onOpenPDP(activeProduct)}
                className="rk-cta"
              >
                <span>Shop {activeProduct.shortVariant || activeProduct.title}</span>
                <span>→</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
