import React from 'react';
import Sidebar from '../components/Sidebar';

const Marketplace = () => {
  const listings = [
    {
      name: 'Augmentin 625mg',
      mfg: 'GSK',
      pharmacy: 'MedPlus Koramangala',
      distance: '2.1 km',
      qty: 40,
      minOrder: 10,
      expiry: '18 Jun 2026',
      price: 94,
      mrp: 120,
      discount: '22%',
      tag: 'Best deal'
    },
    {
      name: 'Augmentin 625mg',
      mfg: 'GSK',
      pharmacy: 'Apollo Pharmacy, Indiranagar',
      distance: '4.3 km',
      qty: 80,
      minOrder: 5,
      expiry: '2 Sep 2026',
      price: 110,
      mrp: 120,
      discount: '8%'
    },
    {
      name: 'Augmentin 625mg',
      mfg: 'Cipla generic',
      pharmacy: 'Wellness Pharmacy, HSR Layout',
      distance: '3.8 km',
      qty: 200,
      minOrder: 1,
      expiry: '15 Nov 2026',
      price: 118,
      mrp: 120,
      discount: '2%'
    }
  ];

  return (
    <div className="layout">
      <Sidebar role="Pharmacist" />
      
      <main className="content">
        <header className="header">
          <div className="welcome">
            <h1>Marketplace</h1>
            <p>Bengaluru, 5km radius</p>
          </div>
          <div className="header-actions">
            <div className="avatar">CC</div>
          </div>
        </header>

        <section className="search-bar card">
          <input type="text" placeholder="Search medicine (e.g. Augmentin 625)" defaultValue="Augmentin 625" />
          <button className="filter-btn">📍 Within 5 km</button>
          <button className="filter-btn">🔍 Filters</button>
        </section>

        <div className="results-info">
          <span>{listings.length} LISTINGS FOUND — SORTED BY PRICE</span>
        </div>

        <section className="listings-grid">
          {listings.map((item, i) => (
            <div key={i} className="card listing-card">
              <div className="listing-main">
                {item.tag && <span className="badge-deal">{item.tag}</span>}
                <h3>{item.name} — {item.mfg}</h3>
                <p className="pharmacy-name">{item.pharmacy} · {item.distance}</p>
                
                <div className="listing-details">
                  <div className="detail">
                    <span>Qty available:</span> <strong>{item.qty} strips</strong>
                  </div>
                  <div className="detail">
                    <span>Min order:</span> <strong>{item.minOrder}</strong>
                  </div>
                  <div className="expiry-tag">Exp: {item.expiry}</div>
                </div>
              </div>

              <div className="listing-price">
                <div className="price-info">
                  <span className="current-price">₹{item.price}<small>/strip</small></span>
                  <span className="mrp">MRP ₹{item.mrp}</span>
                  <span className="save-tag">Save {item.discount}</span>
                </div>
                <button className="buy-btn">Buy now</button>
              </div>
            </div>
          ))}
        </section>
      </main>

      <style jsx>{`
        .layout { display: flex; min-height: 100vh; }
        .content { margin-left: 280px; flex: 1; padding: 2rem 3rem; }
        .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
        
        .search-bar {
          display: flex;
          gap: 1rem;
          padding: 1rem;
          margin-bottom: 1rem;
        }

        .search-bar input { flex: 1; border: none; background: transparent; font-size: 1.1rem; }
        .filter-btn {
          background: var(--bg-dark);
          border: 1px solid var(--border);
          color: var(--text-main);
          padding: 0.5rem 1.25rem;
          border-radius: 8px;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .results-info {
          font-size: 0.75rem;
          color: var(--text-muted);
          margin-bottom: 1rem;
          letter-spacing: 0.05em;
        }

        .listings-grid {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .listing-card {
          display: grid;
          grid-template-columns: 1fr 200px;
          gap: 2rem;
          transition: var(--transition);
        }

        .listing-card:hover {
          border-color: var(--info);
          transform: translateX(4px);
        }

        .badge-deal {
          background: rgba(59, 130, 246, 0.1);
          color: var(--info);
          padding: 0.25rem 0.75rem;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 600;
          display: inline-block;
          margin-bottom: 0.5rem;
        }

        .pharmacy-name {
          color: var(--text-muted);
          margin-bottom: 1rem;
        }

        .listing-details {
          display: flex;
          gap: 2rem;
          align-items: center;
        }

        .detail span { color: var(--text-muted); font-size: 0.875rem; }
        
        .expiry-tag {
          background: var(--bg-dark);
          padding: 0.25rem 0.75rem;
          border-radius: 4px;
          font-size: 0.875rem;
          color: var(--warning);
          border: 1px solid var(--warning);
        }

        .listing-price {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          align-items: flex-end;
          border-left: 1px solid var(--border);
          padding-left: 2rem;
        }

        .price-info { text-align: right; }
        .current-price { display: block; font-size: 1.5rem; font-weight: 700; }
        .current-price small { font-size: 0.75rem; font-weight: 400; color: var(--text-muted); }
        .mrp { display: block; font-size: 0.875rem; color: var(--text-muted); text-decoration: line-through; }
        .save-tag { font-size: 0.875rem; color: var(--primary); font-weight: 600; }

        .buy-btn {
          background: var(--bg-dark);
          border: 1px solid var(--border);
          color: var(--text-main);
          width: 100%;
          padding: 0.75rem;
          border-radius: 8px;
          font-weight: 600;
        }

        .buy-btn:hover {
          background: var(--primary);
          border-color: var(--primary);
          color: white;
        }
      `}</style>
    </div>
  );
};

export default Marketplace;
