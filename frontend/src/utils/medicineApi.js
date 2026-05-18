/**
 * Fetches medicine metadata from Open Food Facts API (or similar public databases)
 * @param {string} barcode 
 */
export const fetchMedicineByBarcode = async (barcode) => {
  try {
    // Open Food Facts API is a public JSON API
    const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
    const data = await response.json();

    if (data.status === 1) {
      const product = data.product;
      return {
        name: product.product_name || product.generic_name || 'Unknown Medicine',
        manufacturer: product.brands || 'Unknown Manufacturer',
        success: true
      };
    }
    
    return { success: false, message: 'Product not found in database' };
  } catch (error) {
    console.error('Error fetching from Open Food Facts:', error);
    return { success: false, message: 'API Error' };
  }
};

const API_URL = 'http://localhost:3000/api'; // Update if your backend runs on a different port

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : ''
  };
};

export const getInventory = async () => {
  try {
    const response = await fetch(`${API_URL}/inventory`, {
      headers: getHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch inventory');
    return await response.json();
  } catch (error) {
    console.error('Error fetching inventory:', error);
    return [];
  }
};

export const addMedicine = async (medicineData) => {
  try {
    const response = await fetch(`${API_URL}/inventory`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(medicineData)
    });
    
    const result = await response.json();
    
    if (!response.ok) {
      return { success: false, message: result.message || 'Failed to add medicine' };
    }
    
    return { success: true, data: result };
  } catch (error) {
    console.error('Error adding medicine:', error);
    return { success: false, message: 'Server connection error' };
  }
};

export const getAlerts = async () => {
  try {
    const response = await fetch(`${API_URL}/alerts`, {
      headers: getHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch alerts');
    return await response.json();
  } catch (error) {
    console.error('Error fetching alerts:', error);
    return [];
  }
};

export const markAlertAsRead = async (id) => {
  try {
    const response = await fetch(`${API_URL}/alerts/${id}/read`, {
      method: 'PUT',
      headers: getHeaders()
    });
    if (!response.ok) throw new Error('Failed to mark alert as read');
    return await response.json();
  } catch (error) {
    console.error('Error marking alert as read:', error);
    return { success: false };
  }
};

export const getDeadStock = async (simulate = false) => {
  try {
    const response = await fetch(`${API_URL}/inventory/dead-stock${simulate ? '?simulate=true' : ''}`, {
      headers: getHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch dead stock');
    return await response.json();
  } catch (error) {
    console.error('Error fetching dead stock:', error);
    return { success: false, totalValueAtRisk: 0, items: [] };
  }
};
