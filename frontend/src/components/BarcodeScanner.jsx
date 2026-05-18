import { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { fetchMedicineByBarcode } from '../utils/medicineApi';

const BarcodeScanner = ({ onMedicineFound }) => {
  const [error, setError] = useState(null);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      /* verbose= */ false
    );

    scanner.render(
      async (decodedText) => {
        const result = await fetchMedicineByBarcode(decodedText);
        if (result.success) {
          onMedicineFound(result);
        } else {
          onMedicineFound({ name: 'Unknown', manufacturer: 'Unknown', barcode: decodedText });
        }
        scanner.clear().catch(err => console.error(err));
      },
      () => {
        setError('Point the camera at a barcode to scan.');
      }
    );

    return () => {
      scanner.clear().catch(error => console.error("Failed to clear scanner", error));
    };
  }, [onMedicineFound]);

  return (
    <div className="scanner-container">
      <div id="reader" style={{ width: '100%', borderRadius: '12px', overflow: 'hidden' }}></div>
      {error && <p className="error-text">{error}</p>}
      
      <style jsx>{`
        .scanner-container {
          max-width: 500px;
          margin: 0 auto;
          background: var(--bg-card);
          padding: 1rem;
          border-radius: 16px;
          border: 1px solid var(--border);
        }

        #reader__status_span {
          display: none !important;
        }

        #reader__dashboard_section_csr button {
          background: var(--primary) !important;
          color: white !important;
          border: none !important;
          padding: 0.5rem 1rem !important;
          border-radius: 8px !important;
          margin-top: 1rem !important;
        }

        .error-text {
          color: var(--danger);
          font-size: 0.875rem;
          margin-top: 1rem;
          text-align: center;
        }
      `}</style>
    </div>
  );
};

export default BarcodeScanner;
