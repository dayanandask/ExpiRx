import { useState } from 'react';
import Tesseract from 'tesseract.js';

const AddMedicineModal = ({ medicine, onConfirm, onCancel }) => {
  const [formData, setFormData] = useState({
    name: medicine?.name || '',
    manufacturer: medicine?.manufacturer || '',
    batchNumber: '',
    expiryDate: '',
    quantity: 1,
    unit: 'tabs',
    price: 0
  });

  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatus, setOcrStatus] = useState('');

  const parseExpiryDateText = (text) => {
    // Normalization
    const normalized = text.toLowerCase().replace(/\s+/g, ' ');
    console.log("Raw OCR Extracted Text:", normalized);
    
    // 1. Check for MM/YYYY or MM-YYYY (e.g. 12/2028 or 12-2028)
    const mmYyyyRegex = /(?:exp|expiry|date)?\b(0[1-9]|1[0-2])[-/](20\d{2})\b/;
    let match = normalized.match(mmYyyyRegex);
    if (match) {
      return `${match[2]}-${match[1]}-01`;
    }

    // 2. Check for MM/YY or MM-YY (e.g. 12/28 or 12-28)
    const mmYyRegex = /(?:exp|expiry|date)?\b(0[1-9]|1[0-2])[-/](\d{2})\b/;
    match = normalized.match(mmYyRegex);
    if (match) {
      return `20${match[2]}-${match[1]}-01`;
    }

    // 3. Check for Named Months like "dec 2028" or "december 2028"
    const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    for (let i = 0; i < months.length; i++) {
      const monthIndex = String(i + 1).padStart(2, '0');
      const monthPattern = new RegExp(`\\b${months[i]}[a-z]*\\s*(\\d{4}|\\d{2})\\b`);
      match = normalized.match(monthPattern);
      if (match) {
        const year = match[1].length === 2 ? `20${match[1]}` : match[1];
        return `${year}-${monthIndex}-01`;
      }
    }

    // 4. Fallback: Search for stand-alone DD/MM/YYYY or DD-MM-YYYY format
    const fullDateRegex = /\b(\d{2})[-/](0[1-9]|1[0-2])[-/](20\d{2})\b/;
    match = normalized.match(fullDateRegex);
    if (match) {
      return `${match[3]}-${match[2]}-${match[1]}`;
    }

    return null;
  };

  const handleOCRScan = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setOcrLoading(true);
    setOcrProgress(0);
    setOcrStatus('Initializing WebAssembly OCR...');

    try {
      const result = await Tesseract.recognize(
        file,
        'eng',
        {
          logger: m => {
            if (m.status === 'recognizing text') {
              setOcrProgress(m.progress);
              setOcrStatus(`Reading text: ${Math.round(m.progress * 100)}%`);
            }
          }
        }
      );

      const parsedDate = parseExpiryDateText(result.data.text);
      if (parsedDate) {
        setFormData(prev => ({ ...prev, expiryDate: parsedDate }));
        setOcrStatus(`🎉 Expiry detected: ${parsedDate}`);
      } else {
        setOcrStatus('⚠️ Expiry date text not recognized. Try entering manually.');
      }
    } catch (err) {
      console.error(err);
      setOcrStatus('❌ OCR scanning failed. Please try again.');
    } finally {
      setOcrLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'quantity' || name === 'price' ? parseFloat(value) : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(formData);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>Confirm Medicine Details</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Name</label>
            <input name="name" value={formData.name} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Manufacturer</label>
            <input name="manufacturer" value={formData.manufacturer} onChange={handleChange} required />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Batch Number</label>
              <input name="batchNumber" value={formData.batchNumber} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <label style={{ margin: 0 }}>Expiry Date</label>
                <label htmlFor="ocr-upload" style={{
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid var(--primary)',
                  color: 'var(--primary)',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  transition: 'all 0.2s ease'
                }} className="ocr-badge-btn">
                  📷 OCR Auto-Fill
                </label>
              </div>
              <input 
                type="file" 
                id="ocr-upload" 
                accept="image/*" 
                style={{ display: 'none' }} 
                onChange={handleOCRScan} 
              />
              <input type="date" name="expiryDate" value={formData.expiryDate} onChange={handleChange} required />
              
              {ocrLoading && (
                <div style={{ 
                  fontSize: '0.75rem', 
                  color: 'var(--primary)', 
                  marginTop: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <span className="spinner-mini"></span> 
                  {ocrStatus}
                </div>
              )}
              {ocrStatus && !ocrLoading && (
                <div style={{ 
                  fontSize: '0.75rem', 
                  color: ocrStatus.includes('Expiry detected') ? '#10b981' : '#f59e0b', 
                  marginTop: '6px',
                  fontWeight: 500
                }}>
                  {ocrStatus}
                </div>
              )}
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Quantity</label>
              <input type="number" name="quantity" value={formData.quantity} onChange={handleChange} min="1" required />
            </div>
            <div className="form-group">
              <label>Unit</label>
              <select name="unit" value={formData.unit} onChange={handleChange}>
                <option value="tabs">Tablets</option>
                <option value="caps">Capsules</option>
                <option value="bottles">Bottles</option>
                <option value="strips">Strips</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Price per unit (₹)</label>
            <input type="number" name="price" value={formData.price} onChange={handleChange} min="0" step="0.01" required />
          </div>
          
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
            <button type="submit" className="btn-primary">Add to Inventory</button>
          </div>
        </form>
      </div>

      <style jsx>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.8);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .modal-content {
          background: var(--bg-card);
          padding: 2.5rem;
          border-radius: 20px;
          width: 100%;
          max-width: 500px;
          border: 1px solid var(--border);
          box-shadow: 0 20px 40px rgba(0,0,0,0.4);
        }

        h2 { margin-bottom: 2rem; color: var(--text-main); }

        .form-group { margin-bottom: 1.25rem; display: flex; flex-direction: column; gap: 0.5rem; }
        .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }

        label { font-size: 0.875rem; color: var(--text-muted); }
        
        input, select {
          background: rgba(255,255,255,0.05);
          border: 1px solid var(--border);
          color: white;
          padding: 0.75rem 1rem;
          border-radius: 8px;
          font-size: 1rem;
        }

        .modal-actions {
          display: flex;
          gap: 1rem;
          margin-top: 2rem;
        }

        .btn-primary {
          background: var(--primary);
          color: white;
          border: none;
          padding: 0.75rem 1.5rem;
          border-radius: 8px;
          flex: 2;
          font-weight: 600;
          cursor: pointer;
        }

        .btn-secondary {
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text-main);
          padding: 0.75rem 1.5rem;
          border-radius: 8px;
          flex: 1;
          cursor: pointer;
        }

        .ocr-badge-btn:hover {
          background: var(--primary) !important;
          color: white !important;
          box-shadow: 0 4px 10px rgba(16, 185, 129, 0.2);
        }

        .spinner-mini {
          display: inline-block;
          width: 12px;
          height: 12px;
          border: 2px solid rgba(16, 185, 129, 0.2);
          border-radius: 50%;
          border-top-color: var(--primary);
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default AddMedicineModal;
