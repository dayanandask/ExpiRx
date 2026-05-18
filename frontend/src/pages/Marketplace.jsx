import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { getMarketplaceListings, buyMarketplaceListing } from '../utils/medicineApi';

const Marketplace = () => {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [radius, setRadius] = useState('');
  const [selectedListing, setSelectedListing] = useState(null);
  const [buyQuantity, setBuyQuantity] = useState(1);
  const [transacting, setTransacting] = useState(false);
  const [message, setMessage] = useState('');

  const fetchListings = async (search = searchQuery, radiusVal = radius) => {
    setLoading(true);
    const data = await getMarketplaceListings(search, radiusVal);
    setListings(data);
    setLoading(false);
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchListings(searchQuery, radius);
    }, 300); // 300ms debounce

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, radius]);

  const handleOpenBuyModal = (listing) => {
    setSelectedListing(listing);
    setBuyQuantity(listing.quantity); // Default to full amount for convenience
    setMessage('');
  };

  const handleCloseModal = () => {
    setSelectedListing(null);
    setBuyQuantity(1);
  };

  const handleConfirmBuy = async () => {
    if (!selectedListing) return;
    
    setTransacting(true);
    setMessage('');
    
    const result = await buyMarketplaceListing(selectedListing.id, buyQuantity);
    setTransacting(false);
    
    if (result.success) {
      setMessage('🎉 Success! Stock acquired and transferred to your inventory.');
      setTimeout(() => {
        handleCloseModal();
        fetchListings(searchQuery, radius); // Refresh listings list
      }, 2000);
    } else {
      setMessage(`❌ Error: ${result.message}`);
    }
  };

  return (
    <div className="layout">
      <Sidebar role="Pharmacist" />
      
      <main className="content">
        <header className="header">
          <div className="welcome">
            <h1>B2B Secondary Marketplace</h1>
            <p>Acquire expiring stock at highly discounted rates to recover capital and fulfill demand</p>
          </div>
          <div className="header-actions">
            <div className="avatar">P</div>
          </div>
        </header>

        <section className="search-bar card" style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span>🔍</span>
            <input 
              type="text" 
              placeholder="Search medicine by name, manufacturer, or pharmacy..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ flex: 1, border: 'none', background: 'transparent', outline: 'none', color: 'var(--text-main)' }}
            />
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderLeft: '1px solid var(--border)', paddingLeft: '1.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>📍 Range:</span>
            <select 
              value={radius} 
              onChange={(e) => setRadius(e.target.value)}
              style={{
                background: 'var(--bg-dark)',
                border: '1px solid var(--border)',
                color: 'var(--text-main)',
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="">All Partners</option>
              <option value="5">Within 5 km</option>
              <option value="10">Within 10 km</option>
              <option value="25">Within 25 km</option>
            </select>
          </div>
        </section>

        <div className="results-info">
          <span>{listings.length} ACTIVE LISTINGS FOUND</span>
        </div>

        {loading ? (
          <p className="empty-state">Loading marketplace listings...</p>
        ) : listings.length > 0 ? (
          <section className="listings-grid">
            {listings.map((item) => {
              const mrp = item.medicine.price;
              const price = item.discountPrice;
              const discountPercent = Math.round(((mrp - price) / mrp) * 100);

              // Calculate date formatting
              const expiryDateFormatted = new Date(item.medicine.expiryDate).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              });

              return (
                <div key={item.id} className="card listing-card">
                  <div className="listing-main">
                    {discountPercent >= 20 && <span className="badge-deal">🔥 HIGH DISCOUNT ({discountPercent}% Off)</span>}
                    <h3>{item.medicine.name} — <small style={{ opacity: 0.7 }}>{item.medicine.manufacturer}</small></h3>
                    <p className="pharmacy-name">
                      🏢 {item.seller.name} 
                      <span className="city-tag">
                        {item.distance !== null ? `📍 ${item.distance} km away` : `📍 ${item.seller.city}`}
                      </span>
                    </p>
                    
                    <div className="listing-details">
                      <div className="detail">
                        <span>Quantity available:</span> <strong>{item.quantity} {item.medicine.unit}</strong>
                      </div>
                      <div className="expiry-tag">Exp: {expiryDateFormatted}</div>
                    </div>
                  </div>

                  <div className="listing-price">
                    <div className="price-info">
                      <span className="current-price">₹{price}<small>/{item.medicine.unit}</small></span>
                      <span className="mrp">MRP ₹{mrp}</span>
                      <span className="save-tag">Save {discountPercent}%</span>
                    </div>
                    <button className="buy-btn" onClick={() => handleOpenBuyModal(item)}>Liquidate now</button>
                  </div>
                </div>
              );
            })}
          </section>
        ) : (
          <div className="empty-state">
            <p>No active marketplace listings match your query.</p>
            <p style={{ fontSize: '0.85rem', marginTop: '0.5rem', opacity: 0.6 }}>
              Add a listing from another pharmacy account or list your own stock to populate the marketplace.
            </p>
          </div>
        )}
      </main>

      {/* Glassmorphism Purchase Modal */}
      {selectedListing && (
        <div className="modal-overlay">
          <div className="card modal-card">
            <h3>Fulfill Marketplace Stock Transaction</h3>
            
            <div className="modal-body">
              <p className="modal-drug-title">
                <strong>{selectedListing.medicine.name}</strong> — {selectedListing.medicine.manufacturer}
              </p>
              
              <div className="modal-details-grid">
                <div className="modal-detail-row">
                  <span>Seller Pharmacy:</span>
                  <strong>{selectedListing.seller.name} ({selectedListing.seller.city})</strong>
                </div>
                <div className="modal-detail-row">
                  <span>Expiry Date:</span>
                  <strong className="text-warning">
                    {new Date(selectedListing.medicine.expiryDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </strong>
                </div>
                <div className="modal-detail-row">
                  <span>Original MRP:</span>
                  <span style={{ textDecoration: 'line-through' }}>₹{selectedListing.medicine.price}</span>
                </div>
                <div className="modal-detail-row">
                  <span>Marketplace Offer Price:</span>
                  <strong className="text-primary">₹{selectedListing.discountPrice}</strong>
                </div>
              </div>

              <div className="quantity-selector">
                <label>Select Purchase Quantity:</label>
                <div className="qty-control">
                  <button 
                    onClick={() => setBuyQuantity(prev => Math.max(1, prev - 1))}
                    disabled={buyQuantity <= 1 || transacting}
                  >-</button>
                  <input 
                    type="number" 
                    value={buyQuantity} 
                    onChange={(e) => setBuyQuantity(Math.min(selectedListing.quantity, Math.max(1, parseInt(e.target.value) || 1)))}
                    max={selectedListing.quantity}
                    min={1}
                    disabled={transacting}
                  />
                  <button 
                    onClick={() => setBuyQuantity(prev => Math.min(selectedListing.quantity, prev + 1))}
                    disabled={buyQuantity >= selectedListing.quantity || transacting}
                  >+</button>
                </div>
                <small className="qty-avail">Available: {selectedListing.quantity} {selectedListing.medicine.unit}</small>
              </div>

              <div className="financial-summary">
                <div className="summary-row">
                  <span>Total Settlement Price:</span>
                  <strong className="total-cost">₹{(selectedListing.discountPrice * buyQuantity).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                </div>
                <div className="summary-row savings">
                  <span>Total Capital Saved:</span>
                  <strong>₹{((selectedListing.medicine.price - selectedListing.discountPrice) * buyQuantity).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                </div>
              </div>

              {message && <p className="modal-message">{message}</p>}
            </div>

            <div className="modal-actions">
              <button className="cancel-btn" onClick={handleCloseModal} disabled={transacting}>Cancel</button>
              <button className="confirm-btn" onClick={handleConfirmBuy} disabled={transacting}>
                {transacting ? 'Processing...' : 'Confirm Acquisition'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .layout { display: flex; min-height: 100vh; }
        .content { margin-left: 280px; flex: 1; padding: 2rem 3rem; }
        .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
        
        .search-bar {
          display: flex;
          gap: 1rem;
          padding: 1rem;
          margin-bottom: 1.5rem;
        }

        .search-bar input { flex: 1; border: none; background: transparent; font-size: 1.05rem; outline: none; color: var(--text-main); }
        .filter-btn {
          background: var(--bg-dark);
          border: 1px solid var(--border);
          color: var(--text-main);
          padding: 0.5rem 1.25rem;
          border-radius: 8px;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-weight: 500;
        }

        .results-info {
          font-size: 0.75rem;
          color: var(--text-muted);
          margin-bottom: 1rem;
          letter-spacing: 0.05em;
          font-weight: 600;
        }

        .listings-grid {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .listing-card {
          display: grid;
          grid-template-columns: 1fr 240px;
          gap: 2rem;
          transition: var(--transition);
        }

        .listing-card:hover {
          border-color: var(--primary);
          transform: translateX(4px);
        }

        .badge-deal {
          background: rgba(16, 185, 129, 0.1);
          color: var(--primary);
          padding: 0.25rem 0.75rem;
          border-radius: 4px;
          font-size: 0.7rem;
          font-weight: 700;
          display: inline-block;
          margin-bottom: 0.75rem;
        }

        .pharmacy-name {
          color: var(--text-main);
          margin-bottom: 1rem;
          font-size: 0.9rem;
          font-weight: 500;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .city-tag {
          font-size: 0.8rem;
          color: var(--text-muted);
          background: rgba(255,255,255,0.03);
          padding: 2px 8px;
          border-radius: 4px;
        }

        .listing-details {
          display: flex;
          gap: 2rem;
          align-items: center;
        }

        .detail span { color: var(--text-muted); font-size: 0.875rem; }
        
        .expiry-tag {
          background: rgba(245, 158, 11, 0.1);
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
          font-size: 0.8rem;
          color: var(--warning);
          border: 1px solid rgba(245, 158, 11, 0.2);
          font-weight: 600;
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
        .current-price { display: block; font-size: 1.6rem; font-weight: 700; color: var(--primary); }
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
          cursor: pointer;
          transition: var(--transition);
        }

        .buy-btn:hover {
          background: var(--primary);
          border-color: var(--primary);
          color: white;
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.2);
        }

        .empty-state {
          text-align: center;
          padding: 4rem 2rem;
          color: var(--text-muted);
          background: rgba(255,255,255,0.01);
          border-radius: 12px;
          border: 1px dashed var(--border);
        }

        /* Modal CSS styling */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.7);
          backdrop-filter: blur(8px);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 1000;
          padding: 1rem;
        }

        .modal-card {
          width: 100%;
          max-width: 500px;
          padding: 2rem;
          border: 1px solid var(--border);
          background: var(--color-card);
          box-shadow: 0 20px 40px rgba(0,0,0,0.6);
        }

        .modal-card h3 {
          margin: 0 0 1.5rem;
          font-size: 1.25rem;
          font-weight: 600;
        }

        .modal-body {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .modal-drug-title {
          font-size: 1.1rem;
          border-bottom: 1px solid var(--border);
          padding-bottom: 0.75rem;
          margin: 0;
        }

        .modal-details-grid {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          font-size: 0.875rem;
        }

        .modal-detail-row {
          display: flex;
          justify-content: space-between;
          color: var(--text-muted);
        }

        .modal-detail-row strong {
          color: var(--text-main);
        }

        .text-warning { color: var(--warning) !important; }
        .text-primary { color: var(--primary) !important; }

        .quantity-selector {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          background: rgba(255,255,255,0.01);
          padding: 1rem;
          border-radius: 8px;
          border: 1px solid var(--border);
        }

        .quantity-selector label {
          font-size: 0.825rem;
          color: var(--text-muted);
        }

        .qty-control {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .qty-control button {
          width: 32px;
          height: 32px;
          background: var(--bg-dark);
          border: 1px solid var(--border);
          color: var(--text-main);
          border-radius: 4px;
          cursor: pointer;
          font-weight: bold;
        }

        .qty-control button:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }

        .qty-control input {
          width: 80px;
          height: 32px;
          background: var(--bg-dark);
          border: 1px solid var(--border);
          color: var(--text-main);
          text-align: center;
          border-radius: 4px;
          font-size: 0.95rem;
        }

        .qty-avail {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .financial-summary {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          background: rgba(16, 185, 129, 0.05);
          padding: 1rem;
          border-radius: 8px;
          border: 1px solid rgba(16, 185, 129, 0.1);
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          font-size: 0.9rem;
        }

        .total-cost {
          font-size: 1.2rem;
          color: var(--primary);
        }

        .savings strong {
          color: var(--primary);
        }

        .modal-message {
          margin: 0;
          font-size: 0.85rem;
          font-weight: 500;
          text-align: center;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 1rem;
          margin-top: 2rem;
        }

        .cancel-btn {
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text-muted);
          padding: 0.65rem 1.25rem;
          border-radius: 8px;
          cursor: pointer;
        }

        .confirm-btn {
          background: var(--primary);
          border: none;
          color: white;
          padding: 0.65rem 1.5rem;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
        }

        .confirm-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default Marketplace;
