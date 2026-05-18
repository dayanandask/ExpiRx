import { useState, useEffect, useMemo, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import BarcodeScanner from '../components/BarcodeScanner';
import AddMedicineModal from '../components/AddMedicineModal';
import { getInventory, addMedicine } from '../utils/medicineApi';

const Dashboard = () => {
  const [inventory, setInventory] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedMedicine, setScannedMedicine] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const data = await getInventory();
    setInventory(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    let isMounted = true;

    getInventory()
      .then((data) => {
        if (isMounted) {
          setInventory(data);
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
      { label: 'Dead stock value', value: '₹0', trend: '0 items stagnant', color: 'warning' },
      { label: 'Recovered this month', value: '₹0', trend: '↑ ₹0 vs last month', color: 'primary' },
      { label: 'Total SKUs', value: inventory.length.toString(), trend: `${inventory.filter(m => m.quantity < 10).length} low stock`, color: 'info' }
    ];
  }, [inventory]);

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
          name: m.name,
          qty: m.quantity,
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
            <button className="icon-btn">🔔</button>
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
                  <button className="action-btn">{item.action}</button>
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
            <div className="chart-placeholder">
              <div className="bar danger" style={{ height: '20%' }}><span className="bar-label">Next 30</span></div>
              <div className="bar warning" style={{ height: '10%' }}><span className="bar-label">30-60</span></div>
              <div className="bar primary" style={{ height: '5%' }}><span className="bar-label">60-90</span></div>
            </div>
            <div className="chart-footer">
              <p>Total at risk: <strong>₹{stats[0].value.replace('₹', '')}</strong></p>
            </div>
          </section>
        </div>
      </main>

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

        .chart-placeholder {
          height: 200px;
          display: flex;
          align-items: flex-end;
          gap: 2rem;
          padding: 1rem 0;
          border-bottom: 1px solid var(--border);
          margin-bottom: 1rem;
        }

        .bar {
          flex: 1;
          border-radius: 8px 8px 0 0;
          position: relative;
          transition: var(--transition);
        }

        .bar:hover {
          filter: brightness(1.2);
        }

        .bar.danger { background: var(--danger); opacity: 0.8; }
        .bar.warning { background: var(--warning); opacity: 0.8; }
        .bar.primary { background: var(--primary); opacity: 0.8; }

        .bar-label {
          position: absolute;
          bottom: -25px;
          left: 50%;
          transform: translateX(-50%);
          font-size: 0.75rem;
          color: var(--text-muted);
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
      `}</style>
    </div>
  );
};

export default Dashboard;
