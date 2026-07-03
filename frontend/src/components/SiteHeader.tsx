'use client';

import React from 'react';

const SiteHeader: React.FC = () => {
  return (
    <header className="site-header" role="banner">
      <div className="header-top" aria-hidden="true" />
      <div className="header-inner">
        <div className="header-logo">
          <div className="logo-emblem" aria-hidden="true">🇮🇳</div>
          <div className="logo-text">
            <h1>Udyam Registration</h1>
            <p>उद्यम पंजीकरण पोर्टल</p>
          </div>
        </div>
        <div className="header-ministry">
          <p>Ministry of</p>
          <strong>Micro, Small & Medium Enterprises</strong>
          <p style={{ fontSize: '0.7rem', opacity: 0.6 }}>Government of India</p>
        </div>
      </div>
    </header>
  );
};

export default SiteHeader;
