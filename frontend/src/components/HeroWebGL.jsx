import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FilmPass } from 'three/examples/jsm/postprocessing/FilmPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { assetUrl } from '../utils/apiClient';

export default function HeroWebGL({ onNavigateSection }) {
  const heroRef = useRef(null);
  const containerRef = useRef(null);
  const mediaRef = useRef(null);
  const threeContainerRef = useRef(null);
  const diffOverlayRef = useRef(null);
  const baseTopRef = useRef(null);
  const baseBottomRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Sync clipped difference-mode typography 1:1 over the 3D storefront box
  useEffect(() => {
    function updateHeroDiffClip() {
      const media = mediaRef.current;
      const container = containerRef.current;
      const overlay = diffOverlayRef.current;
      const baseTop = baseTopRef.current;
      const baseBottom = baseBottomRef.current;
      if (!media || !container || !overlay) return;

      const mRect = media.getBoundingClientRect();
      const cRect = container.getBoundingClientRect();

      const topInset = Math.max(0, mRect.top - cRect.top);
      const rightInset = Math.max(0, cRect.right - mRect.right);
      const bottomInset = Math.max(0, cRect.bottom - mRect.bottom);
      const leftInset = Math.max(0, mRect.left - cRect.left);

      overlay.style.clipPath = `inset(${topInset.toFixed(1)}px ${rightInset.toFixed(1)}px ${bottomInset.toFixed(1)}px ${leftInset.toFixed(1)}px)`;

      const diffTop = overlay.querySelector('.framer-title-top');
      const diffBottom = overlay.querySelector('.framer-title-bottom');

      if (baseTop && diffTop) {
        const bTopRect = baseTop.getBoundingClientRect();
        diffTop.style.position = 'absolute';
        diffTop.style.top = `${bTopRect.top - cRect.top}px`;
        diffTop.style.left = `${bTopRect.left - cRect.left}px`;
        diffTop.style.width = `${bTopRect.width}px`;
        diffTop.style.margin = '0';
      }

      if (baseBottom && diffBottom) {
        const bBotRect = baseBottom.getBoundingClientRect();
        diffBottom.style.position = 'absolute';
        diffBottom.style.top = `${bBotRect.top - cRect.top}px`;
        diffBottom.style.left = `${bBotRect.left - cRect.left}px`;
        diffBottom.style.width = `${bBotRect.width}px`;
        diffBottom.style.margin = '0';
      }
    }

    function fixHeroHeight() {
      if (heroRef.current) {
        heroRef.current.style.height = `${window.innerHeight}px`;
      }
      updateHeroDiffClip();
    }

    fixHeroHeight();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateHeroDiffClip);
    }

    window.addEventListener('resize', fixHeroHeight, { passive: true });
    window.addEventListener('orientationchange', fixHeroHeight, { passive: true });

    return () => {
      window.removeEventListener('resize', fixHeroHeight);
      window.removeEventListener('orientationchange', fixHeroHeight);
    };
  }, []);

  // Three.js WebGL Storefront with UnrealBloomPass & FilmPass post-processing
  useEffect(() => {
    const container = threeContainerRef.current;
    if (!container) return;

    let renderer;
    let composer;
    let bloomPass;
    let planeMesh;
    let loadedTexture;
    let animId = null;
    let isDisposed = false;
    let isVisible = true;
    let observer;

    try {
      const width = container.clientWidth || 480;
      const height = container.clientHeight || 614;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0a0a0a);

      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.set(0, 0, 5);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const uniforms = {
        u_texture: { value: null },
        u_uvScale: { value: new THREE.Vector2(1, 1) },
        u_uvOffset: { value: new THREE.Vector2(0, 0) },
      };

      const storeMaterial = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `
          varying vec2 v_uv;
          void main() {
            v_uv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D u_texture;
          uniform vec2 u_uvScale;
          uniform vec2 u_uvOffset;
          varying vec2 v_uv;

          void main() {
            vec2 uv = v_uv * u_uvScale + u_uvOffset;
            vec4 color = texture2D(u_texture, uv);
            gl_FragColor = vec4(color.rgb, 1.0);
          }
        `,
      });

      const imgAspect = 1024 / 575;

      const updatePlaneGeometry = () => {
        const vFOV = THREE.MathUtils.degToRad(camera.fov);
        const visibleHeight = 2 * Math.tan(vFOV / 2) * camera.position.z;
        const visibleWidth = visibleHeight * camera.aspect;

        if (!planeMesh) {
          const geo = new THREE.PlaneGeometry(visibleWidth, visibleHeight, 16, 16);
          planeMesh = new THREE.Mesh(geo, storeMaterial);
          scene.add(planeMesh);
        } else {
          planeMesh.geometry.dispose();
          planeMesh.geometry = new THREE.PlaneGeometry(visibleWidth, visibleHeight, 16, 16);
        }

        const canvasAspect = visibleWidth / visibleHeight;
        if (canvasAspect > imgAspect) {
          const scaleY = imgAspect / canvasAspect;
          uniforms.u_uvScale.value.set(1.0, scaleY);
          uniforms.u_uvOffset.value.set(0.0, (1.0 - scaleY) / 2.0);
        } else {
          const scaleX = canvasAspect / imgAspect;
          uniforms.u_uvScale.value.set(scaleX, 1.0);
          uniforms.u_uvOffset.value.set((1.0 - scaleX) / 2.0, 0.0);
        }
      };

      const textureLoader = new THREE.TextureLoader();
      textureLoader.load(assetUrl('/assets/thrift-dakaits-storefront.jpg'), (tex) => {
        if (isDisposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        loadedTexture = tex;
        uniforms.u_texture.value = tex;
      });

      updatePlaneGeometry();

      composer = new EffectComposer(renderer);
      const renderPass = new RenderPass(scene, camera);
      composer.addPass(renderPass);

      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.35,
        0.35,
        0.74
      );
      composer.addPass(bloomPass);

      const filmPass = new FilmPass(0.24, false);
      composer.addPass(filmPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);

      const onResize = () => {
        if (isDisposed || !container) return;
        const w = container.clientWidth || 480;
        const h = container.clientHeight || 614;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        camera.aspect = w / h;
        camera.updateProjectionMatrix();

        renderer.setSize(w, h);
        renderer.setPixelRatio(dpr);
        updatePlaneGeometry();

        composer.setSize(w, h);
        bloomPass.resolution.set(w, h);
      };

      const animate = () => {
        if (isDisposed || !isVisible) {
          animId = null;
          return;
        }
        animId = requestAnimationFrame(animate);
        composer.render();
      };

      onResize();
      animId = requestAnimationFrame(animate);

      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              isVisible = entry.isIntersecting;
              if (isVisible && !animId && !isDisposed) {
                animId = requestAnimationFrame(animate);
              }
            });
          },
          { threshold: 0.05 }
        );
        observer.observe(container);
      }

      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('orientationchange', onResize, { passive: true });

      return () => {
        isDisposed = true;
        if (animId) cancelAnimationFrame(animId);
        if (observer) observer.disconnect();
        window.removeEventListener('resize', onResize);
        window.removeEventListener('orientationchange', onResize);
        if (loadedTexture) loadedTexture.dispose();
        if (planeMesh) planeMesh.geometry.dispose();
        storeMaterial.dispose();
        if (composer) composer.dispose();
        if (renderer) {
          renderer.dispose();
          if (renderer.domElement && renderer.domElement.parentNode === container) {
            container.removeChild(renderer.domElement);
          }
        }
      };
    } catch (err) {
      console.warn('WebGL storefront fallback activated:', err);
      setWebglFailed(true);
    }
  }, []);

  return (
    <section id="view-hero" ref={heroRef} className="section section--hero framer-hero-section">
      <div className="framer-1rb3rmm" ref={containerRef}>
        <div className="framer-title-top" ref={baseTopRef}>
          <h1 className="framer-title framer-title--top">THRIFT</h1>
        </div>

        <div
          className="framer-media"
          id="hero-store-frame"
          ref={mediaRef}
          onClick={() => onNavigateSection('#view-collection')}
          role="img"
          aria-label="Thrift Dakaits storefront rendered with WebGL bloom and archival film grain"
        >
          {!webglFailed ? (
            <div ref={threeContainerRef} className="framer-media-three" />
          ) : (
            <img
              src={assetUrl('/assets/thrift-dakaits-storefront.jpg')}
              alt="Thrift Dakaits Storefront"
              className="framer-media-img"
            />
          )}
        </div>

        <div className="framer-title-bottom" ref={baseBottomRef}>
          <div className="framer-title framer-title--bottom">DAKAITS</div>
        </div>

        {/* Mathematical difference inversion layer clipped to storefront frame */}
        <div className="framer-diff-overlay" ref={diffOverlayRef} aria-hidden="true">
          <div className="framer-title-top">
            <div className="framer-title framer-title--top">THRIFT</div>
          </div>
          <div className="framer-title-bottom">
            <div className="framer-title framer-title--bottom">DAKAITS</div>
          </div>
        </div>

        {/* Editorial footer & Thrift Dakaits CTAs */}
        <div className="framer-hero-footer">
          <p className="framer-desc">
            GIVING CLOTHES A SECOND CHANCE. WE CURATE RARE ARCHIVAL STREETWEAR AND ICONIC 90S–2000S APPAREL THROUGH STRATEGY, ETHICAL SOURCING, AND AUTHENTIC RESTORATION.
          </p>
          <div className="framer-1hkbb8t">
            <button
              type="button"
              onClick={() => onNavigateSection('#view-collection')}
              className="framer-btn framer-btn--primary"
            >
              <span className="framer-btn__slot">
                <span className="framer-btn__label">SHOP THE DROP</span>
                <span className="framer-btn__label framer-btn__label--clone" aria-hidden="true">
                  EXPLORE RACK
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('#archive-catalog')}
              className="framer-btn framer-btn--secondary"
            >
              <span className="framer-btn__slot">
                <span className="framer-btn__label">BROWSE ARCHIVE</span>
                <span className="framer-btn__label framer-btn__label--clone" aria-hidden="true">
                  ALL PIECES
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
