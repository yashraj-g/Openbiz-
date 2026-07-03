'use client';

import React from 'react';

const SiteFooter: React.FC = () => {
  return (
    <footer className="site-footer" role="contentinfo">
      <div className="footer-inner">
        <div className="tricolour-bar" aria-hidden="true">
          <span style={{ background: '#FF6600' }} />
          <span style={{ background: '#FFFFFF' }} />
          <span style={{ background: '#138808' }} />
        </div>
        <nav className="footer-links" aria-label="Footer navigation">
          <a href="#" aria-label="Home">Home</a>
          <a href="#" aria-label="Help">Help &amp; FAQ</a>
          <a href="#" aria-label="Contact Us">Contact Us</a>
          <a href="#" aria-label="Privacy Policy">Privacy Policy</a>
          <a href="#" aria-label="Terms of Service">Terms of Service</a>
          <a href="#" aria-label="Screen Reader Access">Screen Reader Access</a>
        </nav>
        <p className="footer-copy">
          © 2024 Ministry of Micro, Small &amp; Medium Enterprises, Government of India.
          All Rights Reserved.
        </p>
        <p className="footer-copy" style={{ opacity: 0.5 }}>
          Site designed &amp; developed for educational purposes.
        </p>
      </div>
    </footer>
  );
};

export default SiteFooter;
