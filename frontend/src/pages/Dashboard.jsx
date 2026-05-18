import { useState, useEffect, useMemo, useCallback } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import Sidebar from '../components/Sidebar';
import BarcodeScanner from '../components/BarcodeScanner';
import AddMedicineModal from '../components/AddMedicineModal';
import { getInventory, addMedicine, getAlerts, markAlertAsRead, getDeadStock } from '../utils/medicineApi';

import { createMarketplaceListing } from '../utils/medicineApi';

const Dashboard = () => {
  const [inventory, setInventory] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [deadStockData, setDeadStockData] = useState({ totalValueAtRisk: 0, items: [] });
  const [showAlerts, setShowAlerts] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedMedicine, setScannedMedicine] = useState(null);
  const [loading, setLoading] = useState(true);

  // Marketplace Listing States
  const [listMedicine, setListMedicine] = useState(null);
  const [listDiscountPrice, setListDiscountPrice] = useState(0);
  const [listQuantity, setListQuantity] = useState(1);
  const [listMessage, setListMessage] = useState('');
  const [listingInProgress, setListingInProgress] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const data = await getInventory();
    setInventory(data);
    
    const alertsData = await getAlerts();
    setAlerts(alertsData);

    const deadData = await getDeadStock(true); // pass true for automatic simulation so they always have data
    setDeadStockData(deadData);
    
    setLoading(false);
  }, []);

  useEffect(() => {
    let isMounted = true;

    Promise.all([getInventory(), getAlerts(), getDeadStock(true)])
      .then(([invData, alertsData, deadData]) => {
        if (isMounted) {
          setInventory(invData);
          setAlerts(alertsData);
          setDeadStockData(deadData);
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleMedicineFound = (medicine) => {
    setScannedMedicine(medicine);
    setIsScanning(false);
  };

  const handleConfirmAdd = async (formData) => {
    const result = await addMedicine(formData);
    if (result.success) {
      setScannedMedicine(null);
      fetchData(); // Refresh list
    } else {
      alert(result.message);
    }
  };

  const handleDismissAlert = async (id) => {
    const res = await markAlertAsRead(id);
    if (res.success) {
      setAlerts(prev => prev.filter(alert => alert.id !== id));
    }
  };

  const handleOpenListModal = (item) => {
    setListMedicine(item);
    setListDiscountPrice(Math.round(item.price * 0.7)); // Default 30% discount
    setListQuantity(item.qty);
    setListMessage('');
  };

  const handleCreateListing = async () => {
    if (!listMedicine) return;

    setListingInProgress(true);
    setListMessage('');

    const res = await createMarketplaceListing({
      medicineId: listMedicine.id,
      discountPrice: parseFloat(listDiscountPrice),
      quantity: parseInt(listQuantity)
    });

    setListingInProgress(false);
    if (res.success) {
      setListMessage('🎉 Success! Stock listed on secondary marketplace.');
      setTimeout(() => {
        setListMedicine(null);
        fetchData(); // refresh list
      }, 2000);
    } else {
      setListMessage(`❌ Error: ${res.message}`);
    }
  };

  // Calculations
  const stats = useMemo(() => {
    const now = new Date();
    const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    const expiringSoon = inventory.filter(m => {
      const exp = new Date(m.expiryDate);
      return exp > now && exp <= thirtyDaysLater;
    });

    const expiringValue = expiringSoon.reduce((sum, m) => sum + (m.price * m.quantity), 0);
    
    return [
      { label: 'Expiring in 30 days', value: `₹${expiringValue.toLocaleString()}`, trend: `↑ ${expiringSoon.length} SKUs affected`, color: 'danger' },
      { label: 'Dead stock value', value: `₹${deadStockData.totalValueAtRisk.toLocaleString()}`, trend: `${deadStockData.items.length} items stagnant`, color: 'warning' },
      { label: 'Recovered this month', value: '₹0', trend: '↑ ₹0 vs last month', color: 'primary' },
      { label: 'Total SKUs', value: inventory.length.toString(), trend: `${inventory.filter(m => m.quantity < 10).length} low stock`, color: 'info' }
    ];
  }, [inventory, deadStockData]);

  // Chart Expiry Ranges (0-30, 31-60, 61-90 days)
  const chartData = useMemo(() => {
    const now = new Date();
    const d30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const d60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    const d90 = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    let v30 = 0;
    let v60 = 0;
    let v90 = 0;

    inventory.forEach((m) => {
      const exp = new Date(m.expiryDate);
      const val = m.price * m.quantity;
      if (exp > now && exp <= d30) {
        v30 += val;
      } else if (exp > d30 && exp <= d60) {
        v60 += val;
      } else if (exp > d60 && exp <= d90) {
        v90 += val;
      }
    });

    return [
      { name: '0-30 Days', value: v30, color: '#ef4444' }, // danger Red
      { name: '31-60 Days', value: v60, color: '#f59e0b' }, // warning Amber
      { name: '61-90 Days', value: v90, color: '#10b981' }  // primary Emerald
    ];
  }, [inventory]);

  const totalAtRisk = useMemo(() => {
    return chartData.reduce((sum, item) => sum + item.value, 0);
  }, [chartData]);

  const urgentItems = useMemo(() => {
    const now = new Date();
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    return inventory
      .filter(m => {
        const exp = new Date(m.expiryDate);
        return exp > now && exp <= sevenDaysLater;
      })
      .map(m => {
        const days = Math.ceil((new Date(m.expiryDate) - now) / (1000 * 60 * 60 * 24));
        return {
          id: m.id,
          name: m.name,
          qty: m.quantity,
          price: m.price,
          expiry: `${days} days`,
          action: 'List'
        };
      });
  }, [inventory]);

  return (
    <div className="layout">
      <Sidebar role="Pharmacist" />
      
      <main className="content">
        <header className="header">
          <div className="welcome">
            <h1>Good morning, Pharmacist</h1>
            <p>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <div className="header-actions">
            <div className="alert-wrapper" style={{ position: 'relative' }}>
              <button className="icon-btn" onClick={() => setShowAlerts(!showAlerts)}>
                🔔
                {alerts.length > 0 && <span className="badge">{alerts.length}</span>}
              </button>
              
              {showAlerts && (
                <div className="alerts-dropdown card">
                  <div className="dropdown-header">
                    <h4>Notifications</h4>
                    {alerts.length > 0 && <span className="alert-count">{alerts.length} new</span>}
                  </div>
                  <div className="dropdown-body">
                    {alerts.length > 0 ? (
                      alerts.map((alert) => (
                        <div key={alert.id} className="dropdown-item">
                          <div className="alert-content">
                            <span className={`alert-indicator ${alert.type === 'EXPIRY_URGENT' ? 'urgent' : ''}`} />
                            <p className="alert-text">{alert.message}</p>
                          </div>
                          <button className="dismiss-btn" onClick={() => handleDismissAlert(alert.id)}>✕</button>
                        </div>
                      ))
                    ) : (
                      <p className="no-alerts">No new notifications</p>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="avatar">P</div>
          </div>
        </header>

        <section className="stats-grid">
          {stats.map((stat, i) => (
            <div key={i} className="card stat-card">
              <span className="stat-label">{stat.label}</span>
              <h2 className={`stat-value text-${stat.color}`}>{stat.value}</h2>
              <p className="stat-trend">{stat.trend}</p>
            </div>
          ))}
        </section>

        <section className="card scan-section">
          <div className="section-header">
            <h3>Scan & add stock</h3>
            {isScanning && <button className="text-btn" onClick={() => setIsScanning(false)}>Cancel</button>}
          </div>
          
          {loading ? (
            <p className="empty-state">Loading inventory...</p>
          ) : isScanning ? (
            <BarcodeScanner onMedicineFound={handleMedicineFound} />
          ) : (
            <div className="scan-area" onClick={() => setIsScanning(true)}>
              <div className="scan-icon">📷</div>
              <p>Point camera at barcode or manually enter batch number to add stock with expiry date</p>
            </div>
          )}
        </section>

        {scannedMedicine && (
          <AddMedicineModal 
            medicine={scannedMedicine} 
            onConfirm={handleConfirmAdd} 
            onCancel={() => setScannedMedicine(null)} 
          />
        )}

        <div className="dashboard-grid">
          <section className="card urgent-list">
            <div className="section-header">
              <h3>Urgent — expires within 7 days</h3>
              <button className="text-btn">View all</button>
            </div>
            <div className="item-list">
              {urgentItems.length > 0 ? urgentItems.map((item, i) => (
                <div key={i} className="urgent-item">
                  <div className="item-info">
                    <span className="item-name">{item.name} × {item.qty}</span>
                  </div>
                  <span className="expiry-badge">{item.expiry}</span>
                  <button className="action-btn" onClick={() => handleOpenListModal(item)}>{item.action}</button>
                </div>
              )) : (
                <p className="empty-state">No urgent expiries. Great job!</p>
              )}
            </div>
          </section>

          <section className="card expiry-chart">
            <div className="section-header">
              <h3>Expiry value — next 90 days</h3>
            </div>
            <div className="chart-container" style={{ height: '220px', width: '100%', marginTop: '1rem' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <XAxis 
                    dataKey="name" 
                    stroke="rgba(255,255,255,0.4)" 
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="rgba(255,255,255,0.4)" 
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `₹${val}`}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div style={{
                            background: '#1c1f26',
                            border: '1px solid var(--border)',
                            padding: '0.75rem',
                            borderRadius: '8px',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
                          }}>
                            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>{payload[0].payload.name}</p>
                            <p style={{ margin: '4px 0 0', fontSize: '1rem', fontWeight: 600, color: payload[0].payload.color }}>
                              ₹{payload[0].value.toLocaleString('en-IN')}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={50}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-footer" style={{ marginTop: '1.5rem' }}>
              <p>Total at risk: <strong>₹{totalAtRisk.toLocaleString('en-IN')}</strong></p>
            </div>
          </section>
        </div>
      </main>

      {/* Marketplace Listing Modal */}
      {listMedicine && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div className="card modal-card" style={{
            width: '100%',
            maxWidth: '450px',
            padding: '2rem',
            border: '1px solid var(--border)',
            background: 'var(--color-card)',
            boxShadow: '0 20px 40px rgba(0,0,0,0.6)'
          }}>
            <h3 style={{ margin: '0 0 1.5rem', fontSize: '1.25rem' }}>List Stock on B2B Marketplace</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Medicine name</p>
                <p style={{ margin: '2px 0 0', fontWeight: 600, fontSize: '1.1rem' }}>{listMedicine.name}</p>
              </div>

              <div>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Original Retail Price</p>
                <p style={{ margin: '2px 0 0', fontWeight: 500 }}>₹{listMedicine.price}</p>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                  Marketplace Offer Price (per unit):
                </label>
                <input 
                  type="number"
                  value={listDiscountPrice}
                  onChange={(e) => setListDiscountPrice(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    background: 'var(--bg-dark)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-main)',
                    borderRadius: '6px'
                  }}
                />
                <small style={{ color: 'var(--primary)', marginTop: '4px', display: 'block' }}>
                  Recommended 30% discount: ₹{Math.round(listMedicine.price * 0.7)}
                </small>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                  Quantity to List:
                </label>
                <input 
                  type="number"
                  value={listQuantity}
                  onChange={(e) => setListQuantity(Math.min(listMedicine.qty, Math.max(1, parseInt(e.target.value) || 1)))}
                  max={listMedicine.qty}
                  min={1}
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    background: 'var(--bg-dark)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-main)',
                    borderRadius: '6px'
                  }}
                />
                <small style={{ color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                  Max Available: {listMedicine.qty} units
                </small>
              </div>

              {listMessage && (
                <p style={{
                  margin: 0,
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  textAlign: 'center'
                }}>{listMessage}</p>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
              <button 
                onClick={() => setListMedicine(null)} 
                disabled={listingInProgress}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  color: 'var(--text-muted)',
                  padding: '0.65rem 1.25rem',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >Cancel</button>
              <button 
                onClick={handleCreateListing}
                disabled={listingInProgress || !listDiscountPrice || !listQuantity}
                style={{
                  background: 'var(--primary)',
                  border: 'none',
                  color: 'white',
                  padding: '0.65rem 1.5rem',
                  borderRadius: '8px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {listingInProgress ? 'Listing...' : 'Confirm Listing'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .layout {
          display: flex;
          min-height: 100vh;
        }

        .content {
          margin-left: 280px;
          flex: 1;
          padding: 2rem 3rem;
        }

        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 3rem;
        }

        .welcome h1 {
          font-size: 2rem;
          margin-bottom: 0.25rem;
        }

        .welcome p {
          color: var(--text-muted);
        }

        .header-actions {
          display: flex;
          gap: 1rem;
          align-items: center;
        }

        .icon-btn {
          background: var(--bg-card);
          border: 1px solid var(--border);
          width: 44px;
          height: 44px;
          border-radius: 12px;
          font-size: 1.25rem;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 1.5rem;
          margin-bottom: 2rem;
        }

        .stat-card {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .stat-label {
          font-size: 0.875rem;
          color: var(--text-muted);
        }

        .stat-value {
          font-size: 1.75rem;
          font-family: var(--font-accent);
        }

        .stat-trend {
          font-size: 0.75rem;
        }

        .text-primary { color: var(--primary); }
        .text-warning { color: var(--warning); }
        .text-danger { color: var(--danger); }
        .text-info { color: var(--info); }

        .dashboard-grid {
          display: grid;
          grid-template-columns: 1.5fr 1fr;
          gap: 1.5rem;
        }

        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
        }

        .item-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .urgent-item {
          display: flex;
          align-items: center;
          gap: 1.5rem;
          padding: 1rem;
          background: rgba(255, 255, 255, 0.02);
          border-radius: 12px;
          border: 1px solid var(--border);
        }

        .item-info { flex: 1; }
        .item-name { font-weight: 500; }

        .expiry-badge {
          background: rgba(239, 68, 68, 0.1);
          color: var(--danger);
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 600;
        }

        .action-btn {
          background: var(--bg-card);
          border: 1px solid var(--border);
          color: var(--text-main);
          padding: 0.5rem 1.25rem;
          border-radius: 8px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
        }

        .action-btn:hover {
          background: var(--border);
        }

        .chart-footer {
          color: var(--text-muted);
          font-size: 0.875rem;
        }
        
        .scan-section {
          margin-bottom: 2rem;
          background: linear-gradient(135deg, var(--bg-card), rgba(16, 185, 129, 0.05));
        }

        .scan-area {
          display: flex;
          align-items: center;
          gap: 2rem;
          padding: 2rem;
          border: 2px dashed var(--border);
          border-radius: 12px;
          cursor: pointer;
          transition: var(--transition);
        }

        .scan-area:hover {
          border-color: var(--primary);
          background: rgba(16, 185, 129, 0.02);
        }

        .scan-icon {
          font-size: 2.5rem;
          opacity: 0.5;
        }

        .scan-area p {
          color: var(--text-muted);
          font-size: 1.1rem;
        }

        .empty-state {
          text-align: center;
          padding: 2rem;
          color: var(--text-muted);
          background: rgba(255,255,255,0.01);
          border-radius: 12px;
          border: 1px dashed var(--border);
        }

        .text-btn {
          background: none;
          border: none;
          color: var(--primary);
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
        }

        .badge {
          position: absolute;
          top: -4px;
          right: -4px;
          background: var(--danger);
          color: white;
          font-size: 0.65rem;
          font-weight: 700;
          padding: 2px 6px;
          border-radius: 10px;
          border: 2px solid var(--color-dark);
        }

        .alerts-dropdown {
          position: absolute;
          top: 55px;
          right: 0;
          width: 320px;
          background: var(--color-card);
          border: 1px solid var(--border);
          border-radius: 12px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.5);
          z-index: 100;
          padding: 0;
          overflow: hidden;
        }

        .dropdown-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1rem;
          border-bottom: 1px solid var(--border);
          background: rgba(255,255,255,0.01);
        }

        .dropdown-header h4 {
          margin: 0;
          font-size: 0.95rem;
          font-weight: 600;
        }

        .alert-count {
          font-size: 0.75rem;
          color: var(--danger);
          font-weight: 600;
          background: rgba(239, 68, 68, 0.1);
          padding: 2px 8px;
          border-radius: 12px;
        }

        .dropdown-body {
          max-height: 280px;
          overflow-y: auto;
        }

        .dropdown-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1rem;
          border-bottom: 1px solid var(--border);
          gap: 1rem;
          transition: background 0.2s;
        }

        .dropdown-item:hover {
          background: rgba(255,255,255,0.02);
        }

        .dropdown-item:last-child {
          border-bottom: none;
        }

        .alert-content {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex: 1;
        }

        .alert-indicator {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--warning);
          flex-shrink: 0;
        }

        .alert-indicator.urgent {
          background: var(--danger);
          box-shadow: 0 0 8px var(--danger);
        }

        .alert-text {
          margin: 0;
          font-size: 0.825rem;
          line-height: 1.3;
          color: var(--text-main);
        }

        .dismiss-btn {
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          font-size: 0.75rem;
          padding: 4px;
          border-radius: 4px;
          transition: var(--transition);
        }

        .dismiss-btn:hover {
          color: var(--danger);
          background: rgba(239, 68, 68, 0.1);
        }

        .no-alerts {
          padding: 2rem 1rem;
          text-align: center;
          color: var(--text-muted);
          font-size: 0.875rem;
          margin: 0;
        }
      `}</style>
    </div>
  );
};

export default Dashboard;
