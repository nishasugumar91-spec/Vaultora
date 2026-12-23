
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Package,
  Store,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Download,
  Plus,
} from 'lucide-react';

import api from '../api/axios';
import './AddProduct.css';

const initialForm = {
  product_name: '',
  category_name: '',
  brand: '',
  model_number: '',
  serial_number: '',
  purchase_date: '',
  purchase_price: '',
  warranty_start_date: '',
  warranty_end_date: '',
  retailer_name: '',
};

export default function AddProduct({ onBack, onProductAdded }) {
  const [form, setForm] = useState(initialForm);

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoryError, setCategoryError] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successProduct, setSuccessProduct] = useState(null);

  // ==========================================
  // FETCH CATEGORIES FROM MYSQL DATABASE
  // ==========================================
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCategoriesLoading(true);
        setCategoryError('');

        // Matches GET /categories inside productRoutes.js
        const response = await api.get('/products/categories');

        const categoryList = response.data.categories || [];

        setCategories(categoryList);

      } catch (err) {
        console.error('Category fetch error:', err);

        setCategoryError(
          err.response?.data?.message ||
          'Unable to load product categories.'
        );

      } finally {
        setCategoriesLoading(false);
      }
    };

    fetchCategories();
  }, []);

  // ==========================================
  // HANDLE INPUT CHANGES
  // ==========================================
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ==========================================
  // SUBMIT PRODUCT
  // ==========================================
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.category_name) {
      setError('Please select a product category.');
      return;
    }

    if (
      form.warranty_start_date &&
      form.warranty_end_date &&
      form.warranty_end_date < form.warranty_start_date
    ) {
      setError(
        'Warranty end date cannot be earlier than its start date.'
      );
      return;
    }

    setLoading(true);

    try {
      const response = await api.post('/products', {
        ...form,
        purchase_price: form.purchase_price
          ? Number(form.purchase_price)
          : null,
      });

      if (!response.data.success) {
        throw new Error(
          response.data.message || 'Unable to add product.'
        );
      }

      setSuccessProduct(response.data.product);

      onProductAdded?.();

    } catch (err) {
      console.error('Add product error:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Something went wrong while adding the product.'
      );

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // DOWNLOAD QR CODE
  // ==========================================
  const downloadQR = () => {
    if (!successProduct?.qr_code) return;

    const link = document.createElement('a');

    link.href = successProduct.qr_code;
    link.download = `Vaultora-${successProduct.product_id}-QR.png`;

    link.click();
  };

  // ==========================================
  // SUCCESS SCREEN
  // ==========================================
  if (successProduct) {
    return (
      <div className="add-product-page">
        <div className="add-product-success">

          <CheckCircle2 size={58} />

          <h2>Product added successfully!</h2>

          <p>
            Your product has been registered in Vaultora.
            Its unique QR code has been generated.
          </p>

          {successProduct.qr_code && (
            <img
              className="product-qr-code"
              src={successProduct.qr_code}
              alt="Product QR code"
            />
          )}

          <p className="qr-note">
            Keep this QR code to identify and share your product record.
          </p>

          <button
            type="button"
            className="add-product-submit"
            onClick={downloadQR}
          >
            <Download size={17} />
            Download QR code
          </button>

          <button
            type="button"
            className="add-product-back"
            onClick={onBack}
          >
            <ArrowLeft size={17} />
            Back to dashboard
          </button>

          <button
            type="button"
            className="add-product-back"
            onClick={() => {
              setForm(initialForm);
              setSuccessProduct(null);
              setError('');
            }}
          >
            <Plus size={17} />
            Add another product
          </button>

        </div>
      </div>
    );
  }

  // ==========================================
  // ADD PRODUCT FORM
  // ==========================================
  return (
    <div className="add-product-page">

      <div className="add-product-header">

        <button
          type="button"
          className="add-product-back"
          onClick={onBack}
        >
          <ArrowLeft size={17} />
          Back to dashboard
        </button>

        <div>
          <span className="add-product-eyebrow">
            VAULTORA WORKSPACE
          </span>

          <h1>Add a new product</h1>

          <p>
            Register your product and keep its warranty details safe.
          </p>
        </div>

      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="add-product-message error">
          <AlertCircle size={19} />
          {error}
        </div>
      )}

      <form
        className="add-product-form"
        onSubmit={handleSubmit}
      >

        {/* ==================================
            PRODUCT INFORMATION
        ================================== */}
        <section className="add-product-section">

          <div className="add-product-section-title">
            <Package size={23} />

            <div>
              <h3>Product information</h3>
              <p>Enter the basic details of your product.</p>
            </div>
          </div>

          <div className="add-product-grid">

            <label className="add-product-field">
              Product name *

              <input
                className="add-product-input"
                name="product_name"
                value={form.product_name}
                onChange={handleChange}
                placeholder="e.g. Laptop"
                required
              />
            </label>

            {/* CATEGORY DROPDOWN FROM DATABASE */}
            <label className="add-product-field">
              Category *

              <select
                className="add-product-input"
                name="category_name"
                value={form.category_name}
                onChange={handleChange}
                required
                disabled={
                  categoriesLoading ||
                  categories.length === 0
                }
              >
                <option value="">
                  {categoriesLoading
                    ? 'Loading categories...'
                    : 'Select a category'}
                </option>

                {categories.map((category) => (
                  <option
                    key={category.category_id}
                    value={category.category_name}
                  >
                    {category.category_name}
                  </option>
                ))}
              </select>

              {categoriesLoading && (
                <span className="category-error">
                  Loading categories...
                </span>
              )}

              {categoryError && (
                <span className="category-error">
                  {categoryError}
                </span>
              )}

              {!categoriesLoading &&
                !categoryError &&
                categories.length === 0 && (
                  <span className="category-error">
                    No categories available.
                  </span>
                )}
            </label>

            <label className="add-product-field">
              Brand

              <input
                className="add-product-input"
                name="brand"
                value={form.brand}
                onChange={handleChange}
                placeholder="e.g. Lenovo"
              />
            </label>

            <label className="add-product-field">
              Model number

              <input
                className="add-product-input"
                name="model_number"
                value={form.model_number}
                onChange={handleChange}
                placeholder="Enter model number"
              />
            </label>

            <label className="add-product-field full-width">
              Serial number

              <input
                className="add-product-input"
                name="serial_number"
                value={form.serial_number}
                onChange={handleChange}
                placeholder="Enter serial number (optional)"
              />
            </label>

          </div>
        </section>

        {/* ==================================
            PURCHASE AND WARRANTY DETAILS
        ================================== */}
        <section className="add-product-section">

          <div className="add-product-section-title">
            <CalendarDays size={23} />

            <div>
              <h3>Purchase and warranty details</h3>

              <p>
                Keep track of when your product was purchased and protected.
              </p>
            </div>
          </div>

          <div className="add-product-grid">

            <label className="add-product-field">
              Purchase date *

              <input
                className="add-product-input"
                type="date"
                name="purchase_date"
                value={form.purchase_date}
                onChange={handleChange}
                required
              />
            </label>

            <label className="add-product-field">
              Purchase price

              <input
                className="add-product-input"
                type="number"
                min="0"
                step="0.01"
                name="purchase_price"
                value={form.purchase_price}
                onChange={handleChange}
                placeholder="Enter amount"
              />
            </label>

            <label className="add-product-field">
              Warranty start date

              <input
                className="add-product-input"
                type="date"
                name="warranty_start_date"
                value={form.warranty_start_date}
                onChange={handleChange}
              />
            </label>

            <label className="add-product-field">
              Warranty expiry date

              <input
                className="add-product-input"
                type="date"
                name="warranty_end_date"
                value={form.warranty_end_date}
                onChange={handleChange}
                min={form.warranty_start_date || undefined}
              />
            </label>

          </div>
        </section>

        {/* ==================================
            SELLER INFORMATION
        ================================== */}
        <section className="add-product-section">

          <div className="add-product-section-title">
            <Store size={23} />

            <div>
              <h3>Seller information</h3>
              <p>Where did you purchase this product?</p>
            </div>
          </div>

          <div className="add-product-grid">

            <label className="add-product-field full-width">
              Retailer / Store name

              <input
                className="add-product-input"
                name="retailer_name"
                value={form.retailer_name}
                onChange={handleChange}
                placeholder="e.g. Amazon, Reliance Digital"
              />
            </label>

          </div>
        </section>

        {/* ==================================
            FORM FOOTER
        ================================== */}
        <div className="add-product-footer">

          <p>* Required fields</p>

          <button
            type="submit"
            className="add-product-submit"
            disabled={
              loading ||
              categoriesLoading ||
              categories.length === 0
            }
          >
            {loading ? (
              <>
                <LoaderCircle
                  size={18}
                  className="spinning"
                />
                Registering...
              </>
            ) : (
              <>
                <Plus size={18} />
                Register product
              </>
            )}
          </button>

        </div>

      </form>
    </div>
  );
}
