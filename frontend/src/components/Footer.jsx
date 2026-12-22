import React from 'react';

export default function Footer({ onFilterCategory }) {
  const goCategory = (cat) => {
    if (onFilterCategory) onFilterCategory(cat);
    const el = document.querySelector('#archive-catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#0d1943] text-white/70 pt-16 pb-10 px-4 md:px-8">
      <div className="max-w-[1300px] mx-auto grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
        <div className="space-y-4">
          <div
            className="text-xl font-extrabold text-white tracking-tight uppercase"
            style={{ fontFamily: 'var(--f-accent)' }}
          >
            THRIFT DAKAITS
          </div>
          <p className="text-xs leading-relaxed text-white/60">
            Give Clothes A Second Chance. Curated archival streetwear, 90s–2000s sportswear, and authenticated vintage silhouettes.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4">Archive Categories</h4>
          <ul className="list-none space-y-2 text-xs pl-0">
            {['Outerwear', 'Tops', 'Hoodies', 'Tees', 'Bottoms'].map((cat) => (
              <li key={cat}>
                <button
                  type="button"
                  onClick={() => goCategory(cat)}
                  className="hover:text-white transition-colors"
                >
                  {cat}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4">Authentication</h4>
          <ul className="list-none space-y-2 text-xs pl-0 text-white/60">
            <li>Eco-Sanitized &amp; Steamed</li>
            <li>Measured Pit-to-Pit Specs</li>
            <li>Verified Era &amp; Care Tags</li>
            <li>Promo Codes: ARCHIVE10 / DAKAITS20</li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4">Storefront &amp; Socials</h4>
          <ul className="list-none space-y-2 text-xs pl-0 text-white/60">
            <li>WhatsApp: +91 7986729527</li>
            <li>Instagram: @thrift_dakaits</li>
            <li>
              <a
                href="https://github.com/Pr1ncx/cc-task"
                target="_blank"
                rel="noreferrer"
                className="hover:text-white underline"
              >
                github.com/Pr1ncx/cc-task
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-[1300px] mx-auto border-t border-white/10 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-white/50">
        <p>&copy; 2026 Thrift Dakaits — Give Clothes A Second Chance.</p>
        <div className="flex gap-2 items-center font-mono text-[10px]">
          <span className="border border-white/20 rounded px-2 py-1 text-white/80">ARCHIVAL VERIFIED</span>
          <span className="border border-white/20 rounded px-2 py-1 text-white/80">USD $</span>
          <span className="border border-white/20 rounded px-2 py-1 text-white/80">GLOBAL DISPATCH</span>
        </div>
      </div>
    </footer>
  );
}
