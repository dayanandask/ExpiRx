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

export const loginUser = async (email, password) => {
  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();
    if (!response.ok) return { success: false, message: data.message || 'Login failed' };
    return { success: true, ...data };
  } catch (error) {
    return { success: false, message: 'Server error. Is the backend running?' };
  }
};

export const registerUser = async (userData) => {
  try {
    const response = await fetch(`${API_URL}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    const data = await response.json();
    if (!response.ok) return { success: false, message: data.message || 'Registration failed' };
    return { success: true, ...data };
  } catch (error) {
    return { success: false, message: 'Server error. Is the backend running?' };
  }
};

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

export const getMarketplaceListings = async (search = '', radius = '') => {
  try {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (radius) params.append('radius', radius);
    const queryString = params.toString() ? `?${params.toString()}` : '';

    const response = await fetch(`${API_URL}/marketplace${queryString}`, {
      headers: getHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch marketplace listings');
    return await response.json();
  } catch (error) {
    console.error('Error fetching marketplace listings:', error);
    return [];
  }
};

export const createMarketplaceListing = async (listingData) => {
  try {
    const response = await fetch(`${API_URL}/marketplace/list`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(listingData)
    });
    const result = await response.json();
    if (!response.ok) return { success: false, message: result.error || 'Failed to list stock' };
    return { success: true, ...result };
  } catch (error) {
    console.error('Error creating listing:', error);
    return { success: false, message: 'Server connection error' };
  }
};

export const buyMarketplaceListing = async (id, quantity) => {
  try {
    const response = await fetch(`${API_URL}/marketplace/buy/${id}`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ quantity })
    });
    const result = await response.json();
    if (!response.ok) return { success: false, message: result.error || 'Failed to purchase listing' };
    return { success: true, ...result };
  } catch (error) {
    console.error('Error buying listing:', error);
    return { success: false, message: 'Server connection error' };
  }
};

export const getMyListings = async () => {
  try {
    const response = await fetch(`${API_URL}/marketplace/my-listings`, {
      headers: getHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch my listings');
    return await response.json();
  } catch (error) {
    console.error('Error fetching my listings:', error);
    return [];
  }
};

export const delistMarketplaceListing = async (id) => {
  try {
    const response = await fetch(`${API_URL}/marketplace/list/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const result = await response.json();
    if (!response.ok) return { success: false, message: result.error || 'Failed to cancel listing' };
    return { success: true, ...result };
  } catch (error) {
    console.error('Error delisting item:', error);
    return { success: false, message: 'Server connection error' };
  }
};

export const getB2BOrders = async () => {
  try {
    const response = await fetch(`${API_URL}/marketplace/orders`, {
      headers: getHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch B2B orders');
    return await response.json();
  } catch (error) {
    console.error('Error fetching B2B orders:', error);
    return { orders: [], walletBalance: 0.0 };
  }
};

export const confirmB2BPayment = async (orderId, paymentId) => {
  try {
    const response = await fetch(`${API_URL}/marketplace/confirm-payment/${orderId}`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ paymentId })
    });
    const result = await response.json();
    if (!response.ok) return { success: false, message: result.error || 'Failed to confirm payment' };
    return { success: true, ...result };
  } catch (error) {
    console.error('Error confirming B2B payment:', error);
    return { success: false, message: 'Server connection error' };
  }
};

export const confirmB2BDelivery = async (orderId) => {
  try {
    const response = await fetch(`${API_URL}/marketplace/confirm-delivery/${orderId}`, {
      method: 'POST',
      headers: getHeaders()
    });
    const result = await response.json();
    if (!response.ok) return { success: false, message: result.error || 'Failed to confirm delivery' };
    return { success: true, ...result };
  } catch (error) {
    console.error('Error confirming B2B delivery:', error);
    return { success: false, message: 'Server connection error' };
  }
};

export const getSavedSearches = async () => {
  try {
    const response = await fetch(`${API_URL}/marketplace/saved-searches`, {
      headers: getHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch saved searches');
    return await response.json();
  } catch (error) {
    console.error('Error fetching saved searches:', error);
    return [];
  }
};

export const saveSearchQuery = async (query) => {
  try {
    const response = await fetch(`${API_URL}/marketplace/saved-searches`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ query })
    });
    const result = await response.json();
    if (!response.ok) return { success: false, message: result.error || 'Failed to save search' };
    return { success: true, ...result };
  } catch (error) {
    console.error('Error saving search:', error);
    return { success: false, message: 'Server connection error' };
  }
};

export const deleteSavedSearch = async (id) => {
  try {
    const response = await fetch(`${API_URL}/marketplace/saved-searches/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const result = await response.json();
    if (!response.ok) return { success: false, message: result.error || 'Failed to delete saved search' };
    return { success: true, ...result };
  } catch (error) {
    console.error('Error deleting saved search:', error);
    return { success: false, message: 'Server connection error' };
  }
};

export const deleteMedicine = async (id) => {
  try {
    const response = await fetch(`${API_URL}/inventory/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    if (!response.ok) throw new Error('Failed to delete medicine');
    return await response.json();
  } catch (error) {
    console.error('Error deleting medicine:', error);
    return { success: false };
  }
};

export const getMyOrders = async () => {
  const result = await getB2BOrders();
  return result.orders || [];
};

