import { useState } from 'react';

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
              <label>Expiry Date</label>
              <input type="date" name="expiryDate" value={formData.expiryDate} onChange={handleChange} required />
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
      `}</style>
    </div>
  );
};

export default AddMedicineModal;
