import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { 
  getMarketplaceListings, 
  buyMarketplaceListing, 
  getB2BOrders, 
  confirmB2BPayment, 
  confirmB2BDelivery 
} from '../utils/medicineApi';

const Marketplace = () => {
  const [activeTab, setActiveTab] = useState('listings'); // 'listings' | 'orders'
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [radius, setRadius] = useState('');
  
  // Escrow / Orders State
  const [orders, setOrders] = useState([]);
  const [walletBalance, setWalletBalance] = useState(0.0);
  const [ordersLoading, setOrdersLoading] = useState(false);
  
  // Checkout Modal State
  const [selectedListing, setSelectedListing] = useState(null);
  const [buyQuantity, setBuyQuantity] = useState(1);
  const [transacting, setTransacting] = useState(false);
  const [message, setMessage] = useState('');

  // Razorpay Overlay State
  const [showRazorpay, setShowRazorpay] = useState(false);
  const [razorpayDetails, setRazorpayDetails] = useState(null);
  const [razorpayMethod, setRazorpayMethod] = useState('card');
  const [razorpayProcessing, setRazorpayProcessing] = useState(false);
  const [razorpaySuccess, setRazorpaySuccess] = useState(false);

  // Delivery Confirm State
  const [confirmingOrderId, setConfirmingOrderId] = useState(null);

  const fetchListings = async (search = searchQuery, radiusVal = radius) => {
    setLoading(true);
    const data = await getMarketplaceListings(search, radiusVal);
    setListings(data);
    setLoading(false);
  };

  const fetchOrders = async () => {
    setOrdersLoading(true);
    const res = await getB2BOrders();
    if (res) {
      setOrders(res.orders || []);
      setWalletBalance(res.walletBalance || 0.0);
    }
    setOrdersLoading(false);
  };

  useEffect(() => {
    if (activeTab === 'listings') {
      const delayDebounce = setTimeout(() => {
        fetchListings(searchQuery, radius);
      }, 300); // 300ms debounce
      return () => clearTimeout(delayDebounce);
    } else {
      fetchOrders();
    }
  }, [searchQuery, radius, activeTab]);

  const handleOpenBuyModal = (listing) => {
    setSelectedListing(listing);
    setBuyQuantity(listing.quantity); // Default to full amount for convenience
    setMessage('');
  };

  const handleCloseModal = () => {
    setSelectedListing(null);
    setBuyQuantity(1);
    setMessage('');
  };

  // Step 1: Initiate buy order (Generates Razorpay link/id from fastify backend)
  const handleInitiateBuy = async () => {
    if (!selectedListing) return;
    
    setTransacting(true);
    setMessage('');
    
    const result = await buyMarketplaceListing(selectedListing.id, buyQuantity);
    setTransacting(false);
    
    if (result.success) {
      // Order generated successfully. Close primary buy modal & trigger Razorpay Gateway
      setRazorpayDetails({
        orderId: result.order.id,
        razorpayOrderId: result.razorpayOrderId,
        amount: result.amount,
        totalAmount: result.order.totalAmount,
        medicineName: selectedListing.medicine.name,
        qty: buyQuantity
      });
      handleCloseModal();
      setShowRazorpay(true);
    } else {
      setMessage(`❌ Error: ${result.message}`);
    }
  };

  // Step 2: Simulated Razorpay payment processing
  const handleRazorpaySettle = async () => {
    setRazorpayProcessing(true);
    
    // Simulate gateway handshakes
    setTimeout(async () => {
      setRazorpayProcessing(false);
      setRazorpaySuccess(true);
      
      // Simulate receipt feedback screen
      setTimeout(async () => {
        const mockPayId = `pay_rzp_${Math.random().toString(36).substring(2, 14)}`;
        
        // Call backend API confirm-payment to verify signature/settlement & trigger Escrow hold
        await confirmB2BPayment(razorpayDetails.orderId, mockPayId);
        
        setShowRazorpay(false);
        setRazorpaySuccess(false);
        setRazorpayDetails(null);
        
        // Shift view to Orders History
        setActiveTab('orders');
        fetchOrders();
      }, 1500);
    }, 1200);
  };

  // Step 3: Buyer confirms receipt and triggers circular inventory migration and seller payout
  const handleConfirmDelivery = async (orderId) => {
    setConfirmingOrderId(orderId);
    const res = await confirmB2BDelivery(orderId);
    setConfirmingOrderId(null);

    if (res.success) {
      alert(`🎉 Escrow finalized successfully! \n\nStock transferred to your inventory. \nPlatform fees processed, seller payout released!`);
      fetchOrders();
    } else {
      alert(`❌ Delivery confirmation failed: ${res.message}`);
    }
  };

  return (
    <div className="layout">
      <Sidebar role="Pharmacist" />
      
      <main className="content">
        <header className="header">
          <div className="welcome">
            <h1>B2B Secondary Marketplace</h1>
            <p>Acquire expiring stock at highly discounted rates or liquidate near-expiry inventory</p>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <div className="wallet-pill card">
              <span className="wallet-icon">💰</span>
              <div className="wallet-info">
                <span className="wallet-label">Recovered Capital</span>
                <strong className="wallet-amount">₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
              </div>
            </div>
            <div className="avatar">P</div>
          </div>
        </header>

        {/* Tab Selector Buttons */}
        <div className="tabs-container">
          <button 
            className={`tab-btn ${activeTab === 'listings' ? 'active' : ''}`}
            onClick={() => setActiveTab('listings')}
          >
            🛍️ Browse Local Listings
          </button>
          <button 
            className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            🛡️ Escrow & B2B Orders
          </button>
        </div>

        {activeTab === 'listings' ? (
          <>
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
          </>
        ) : (
          /* ORDERS AND ESCROW MONITOR TAB */
          <div className="orders-section">
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', fontWeight: 600 }}>Active Transactions \& Escrow Tracking</h2>
            
            {ordersLoading ? (
              <p className="empty-state">Loading transactions history...</p>
            ) : orders.length > 0 ? (
              <div className="orders-list">
                {orders.map((order) => {
                  const isBuyer = order.buyerId !== order.sellerId; // Local simulator check
                  const dateString = new Date(order.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                  });

                  return (
                    <div key={order.id} className="card order-row">
                      <div className="order-main-info">
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '0.5rem' }}>
                          <span className={`role-badge ${isBuyer ? 'buyer' : 'seller'}`}>
                            {isBuyer ? '📥 BUY' : '📤 SELL'}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ID: {order.id.slice(0, 12)}...</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>• {dateString}</span>
                        </div>
                        
                        <h3 style={{ fontSize: '1.05rem', margin: '0 0 0.5rem' }}>
                          {order.listing.medicine.name} — <small style={{ opacity: 0.7 }}>Qty: {order.quantity}</small>
                        </h3>

                        <div className="order-details-meta">
                          <span>{isBuyer ? `Seller Pharmacy: 🏢 ${order.seller.name}` : `Buyer Pharmacy: 🏢 ${order.buyer.name}`}</span>
                          <span className="fee-tag">Payout: ₹{order.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                      </div>

                      <div className="order-actions-col">
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.75rem' }}>
                          {/* Payment status badge */}
                          {order.paymentStatus === 'PENDING' && (
                            <span className="pay-badge pending">❌ Payment Pending</span>
                          )}
                          {order.paymentStatus === 'HELD_IN_ESCROW' && (
                            <span className="pay-badge escrow">🔒 Escrow Held (₹{order.totalAmount})</span>
                          )}
                          {order.paymentStatus === 'RELEASED' && (
                            <span className="pay-badge released">✅ Escrow Released</span>
                          )}

                          {/* Action for Buyer to confirm and release funds */}
                          {isBuyer && order.paymentStatus === 'HELD_IN_ESCROW' && (
                            <button 
                              className="confirm-delivery-btn"
                              disabled={confirmingOrderId === order.id}
                              onClick={() => handleConfirmDelivery(order.id)}
                            >
                              {confirmingOrderId === order.id ? 'Releasing...' : '📦 Confirm Receipt & Release Funds'}
                            </button>
                          )}
                          
                          {/* Seller Fee cut overview log */}
                          {!isBuyer && order.paymentStatus === 'RELEASED' && (
                            <small style={{ color: 'var(--primary)', fontSize: '0.75rem', fontWeight: 600 }}>
                              * Net Payout (98%): ₹{(order.totalAmount * 0.98).toFixed(2)} credited
                            </small>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">
                <p>No active Escrow orders found.</p>
                <p style={{ fontSize: '0.85rem', marginTop: '0.5rem', opacity: 0.6 }}>
                  Acquire or list expiring stock on the marketplace tab to generate active orders.
                </p>
              </div>
            )}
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
              <button className="confirm-btn" onClick={handleInitiateBuy} disabled={transacting}>
                {transacting ? 'Processing...' : 'Confirm Acquisition'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RAZORPAY SECURE PAYMENT GATEWAY SIMULATION */}
      {showRazorpay && razorpayDetails && (
        <div className="modal-overlay" style={{ zIndex: 1200 }}>
          <div className="razorpay-container card">
            
            {/* Header Brand */}
            <div className="razorpay-header">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '1.25rem' }}>💳</span>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, letterSpacing: '0.05em' }}>RAZORPAY</h4>
                    <small style={{ fontSize: '0.65rem', opacity: 0.8 }}>SECURE ESCROW CHECKOUT</small>
                  </div>
                </div>
                <span className="rzp-shield">🛡️ Secure Payment</span>
              </div>
            </div>

            {/* Payment Body details */}
            <div className="razorpay-body">
              {razorpayProcessing ? (
                <div className="rzp-loader-screen">
                  <div className="rzp-spinner"></div>
                  <p style={{ marginTop: '1.5rem', fontWeight: 600, fontSize: '0.9rem' }}>Contacting banking servers...</p>
                  <small style={{ color: 'var(--text-muted)' }}>Do not click back or close this window.</small>
                </div>
              ) : razorpaySuccess ? (
                <div className="rzp-success-screen">
                  <div className="rzp-success-checkmark">✓</div>
                  <p style={{ marginTop: '1.5rem', fontWeight: 700, fontSize: '1.15rem', color: '#10b981' }}>Payment Successful!</p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Holding ₹{razorpayDetails.totalAmount} in Secure Escrow</p>
                </div>
              ) : (
                <>
                  <div className="rzp-summary-box">
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>TRANSACTION REFERENCE: {razorpayDetails.razorpayOrderId}</span>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.95rem' }}>{razorpayDetails.qty}x {razorpayDetails.medicineName}</strong>
                      <span style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--primary)' }}>₹{razorpayDetails.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>

                  <div className="rzp-methods-grid">
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>SELECT PAYMENT METHOD:</span>
                    
                    <div 
                      className={`rzp-method-row ${razorpayMethod === 'card' ? 'active' : ''}`}
                      onClick={() => setRazorpayMethod('card')}
                    >
                      <input type="radio" checked={razorpayMethod === 'card'} onChange={() => {}} />
                      <span>💳 Credit / Debit Card</span>
                    </div>

                    <div 
                      className={`rzp-method-row ${razorpayMethod === 'upi' ? 'active' : ''}`}
                      onClick={() => setRazorpayMethod('upi')}
                    >
                      <input type="radio" checked={razorpayMethod === 'upi'} onChange={() => {}} />
                      <span>📲 UPI (GPay / PhonePe / Paytm)</span>
                    </div>

                    <div 
                      className={`rzp-method-row ${razorpayMethod === 'net' ? 'active' : ''}`}
                      onClick={() => setRazorpayMethod('net')}
                    >
                      <input type="radio" checked={razorpayMethod === 'net'} onChange={() => {}} />
                      <span>🏦 Indian Netbanking Portal</span>
                    </div>
                  </div>

                  {razorpayMethod === 'card' && (
                    <div className="rzp-form">
                      <input type="text" placeholder="Card Number (4111 2222 3333 4444)" disabled />
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <input type="text" placeholder="MM/YY" style={{ flex: 1 }} disabled />
                        <input type="text" placeholder="CVV" style={{ width: '80px' }} disabled />
                      </div>
                    </div>
                  )}

                  {razorpayMethod === 'upi' && (
                    <div className="rzp-form">
                      <input type="text" placeholder="Enter Virtual Payment Address (e.g. pharmacy@ybl)" style={{ outline: '1px solid var(--primary)' }} />
                    </div>
                  )}

                  <button className="rzp-pay-btn" onClick={handleRazorpaySettle}>
                    Pay ₹{razorpayDetails.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} Securely
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .layout { display: flex; min-height: 100vh; }
        .content { margin-left: 280px; flex: 1; padding: 2rem 3rem; }
        .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
        
        .wallet-pill {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.5rem 1.25rem;
          border: 1px solid var(--border);
          background: rgba(16, 185, 129, 0.03);
          border-radius: 30px;
        }

        .wallet-icon { font-size: 1.35rem; }
        .wallet-info { display: flex; flex-direction: column; }
        .wallet-label { font-size: 0.65rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; }
        .wallet-amount { font-size: 1.05rem; color: var(--primary); font-weight: 700; }

        .tabs-container {
          display: flex;
          gap: 1rem;
          border-bottom: 1px solid var(--border);
          padding-bottom: 1rem;
          margin-bottom: 2rem;
        }

        .tab-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          padding: 0.5rem 1rem;
          border-radius: 6px;
          transition: var(--transition);
        }

        .tab-btn.active {
          background: rgba(16, 185, 129, 0.08);
          color: var(--primary);
        }

        .search-bar {
          display: flex;
          gap: 1rem;
          padding: 1rem;
          margin-bottom: 1.5rem;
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

        /* Order Row Styling */
        .orders-list {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .order-row {
          display: grid;
          grid-template-columns: 1fr 300px;
          padding: 1.5rem;
          gap: 1.5rem;
          align-items: center;
        }

        .role-badge {
          font-size: 0.65rem;
          font-weight: 800;
          padding: 2px 8px;
          border-radius: 4px;
        }

        .role-badge.buyer { background: rgba(16, 185, 129, 0.1); color: var(--primary); }
        .role-badge.seller { background: rgba(244, 63, 94, 0.1); color: #f43f5e; }

        .order-details-meta {
          display: flex;
          gap: 1.5rem;
          font-size: 0.825rem;
          color: var(--text-muted);
        }

        .fee-tag {
          color: var(--text-main);
          font-weight: 600;
        }

        .pay-badge {
          font-size: 0.75rem;
          font-weight: 700;
          padding: 0.35rem 0.85rem;
          border-radius: 20px;
          display: inline-block;
        }

        .pay-badge.pending { background: rgba(239, 68, 68, 0.1); color: #ef4444; }
        .pay-badge.escrow { background: rgba(245, 158, 11, 0.1); color: var(--warning); border: 1px solid rgba(245, 158, 11, 0.2); }
        .pay-badge.released { background: rgba(16, 185, 129, 0.1); color: var(--primary); }

        .confirm-delivery-btn {
          background: var(--primary);
          border: none;
          color: white;
          padding: 0.5rem 1rem;
          border-radius: 6px;
          font-size: 0.825rem;
          font-weight: 600;
          cursor: pointer;
          transition: var(--transition);
        }

        .confirm-delivery-btn:hover {
          background: #059669;
          box-shadow: 0 4px 10px rgba(16, 185, 129, 0.25);
        }

        /* Modal Overlay CSS */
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

        /* Razorpay secure simulation interface CSS */
        .razorpay-container {
          width: 100%;
          max-width: 440px;
          background: #ffffff;
          color: #172554;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 30px 60px rgba(0,0,0,0.8);
          border: 1px solid #e2e8f0;
        }

        .razorpay-header {
          background: #0b1530;
          color: #ffffff;
          padding: 1.25rem 1.5rem;
        }

        .rzp-shield {
          font-size: 0.7rem;
          background: rgba(16, 185, 129, 0.2);
          color: #34d399;
          padding: 4px 10px;
          border-radius: 20px;
          font-weight: 700;
        }

        .razorpay-body {
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
          min-height: 380px;
          justify-content: space-between;
        }

        .rzp-summary-box {
          background: #f8fafc;
          padding: 1rem;
          border-radius: 8px;
          border: 1px solid #f1f5f9;
        }

        .rzp-methods-grid {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .rzp-method-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          font-size: 0.875rem;
          transition: all 0.2s ease;
        }

        .rzp-method-row.active {
          border-color: #3b82f6;
          background: rgba(59, 130, 246, 0.05);
        }

        .rzp-form {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .rzp-form input {
          width: 100%;
          height: 38px;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 0 0.75rem;
          font-size: 0.85rem;
          color: #1e293b;
        }

        .rzp-pay-btn {
          width: 100%;
          background: #3b82f6;
          color: #ffffff;
          border: none;
          height: 48px;
          border-radius: 8px;
          font-size: 1rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .rzp-pay-btn:hover {
          background: #2563eb;
        }

        .rzp-loader-screen, .rzp-success-screen {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          text-align: center;
          padding: 2rem;
        }

        .rzp-spinner {
          width: 50px;
          height: 50px;
          border: 4px solid #f1f5f9;
          border-top-color: #3b82f6;
          border-radius: 50%;
          animation: spin 1s infinite linear;
        }

        .rzp-success-checkmark {
          width: 60px;
          height: 60px;
          background: #ecfdf5;
          color: #10b981;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 2.2rem;
          font-weight: 800;
          border: 3px solid #34d399;
          animation: scaleIn 0.3s ease-out forwards;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @keyframes scaleIn {
          0% { transform: scale(0.7); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default Marketplace;
