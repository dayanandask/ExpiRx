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
