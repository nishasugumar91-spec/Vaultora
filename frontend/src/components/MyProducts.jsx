
import { useEffect, useState } from 'react';
import {
  Package,
  Search,
  CalendarDays,
  ShieldCheck,
  Clock,
  AlertCircle,
  RefreshCw,
  Plus,
  Tag,
  Wrench,
  X,
  Send,
  CheckCircle,
} from 'lucide-react';

import api from '../api/axios';
import './MyProducts.css';

const formatDate = (date) => {
  if (!date) return 'Not specified';

  const value = String(date).split('T')[0];
  const [year, month, day] = value.split('-');

  if (!year || !month || !day) return 'Not specified';

  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day)
  ).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getStatus = (product) => {
  const expiry = product.warranty_end_date;

  if (!expiry) return 'NOT_SPECIFIED';

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const endDate = new Date(
    `${String(expiry).split('T')[0]}T00:00:00`
  );

  if (Number.isNaN(endDate.getTime())) return 'NOT_SPECIFIED';
  if (endDate < today) return 'EXPIRED';

  const days = Math.ceil(
    (endDate - today) / (1000 * 60 * 60 * 24)
  );

  if (days <= 30) return 'EXPIRING_SOON';

  return 'ACTIVE';
};

const statusDetails = {
  ACTIVE: {
    label: 'Active warranty',
    className: 'my-product-active',
    icon: ShieldCheck,
  },
  EXPIRING_SOON: {
    label: 'Expiring soon',
    className: 'my-product-expiring',
    icon: Clock,
  },
  EXPIRED: {
    label: 'Expired',
    className: 'my-product-expired',
    icon: AlertCircle,
  },
  NOT_SPECIFIED: {
    label: 'Not specified',
    className: 'my-product-unknown',
    icon: AlertCircle,
  },
};

export default function MyProducts({ onAddProduct }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Service request states
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [issueTitle, setIssueTitle] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [serviceLoading, setServiceLoading] = useState(false);
  const [serviceError, setServiceError] = useState('');
  const [serviceSuccess, setServiceSuccess] = useState('');

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await api.get('/products');

      if (response.data.success) {
        setProducts(response.data.products || []);
      } else {
        setError(response.data.message || 'Unable to load products.');
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load your products. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const filteredProducts = products.filter((product) => {
    const searchText = search.toLowerCase();

    return [
      product.product_name,
      product.brand,
      product.model_number,
      product.category_name,
      product.serial_number,
    ].some((value) =>
      String(value || '').toLowerCase().includes(searchText)
    );
  });

  // Open service request form
  const openServiceForm = (product) => {
    setSelectedProduct(product);
    setIssueTitle('');
    setIssueDescription('');
    setServiceError('');
    setServiceSuccess('');
  };

  // Close service request form
  const closeServiceForm = () => {
    if (serviceLoading) return;

    setSelectedProduct(null);
    setIssueTitle('');
    setIssueDescription('');
    setServiceError('');
  };

  // Submit service request
  const handleServiceRequest = async (event) => {
    event.preventDefault();

    if (!selectedProduct) return;

    if (!issueTitle.trim() || !issueDescription.trim()) {
      setServiceError('Please enter both the issue title and description.');
      return;
    }

    try {
      setServiceLoading(true);
      setServiceError('');
      setServiceSuccess('');

      const response = await api.post('/services', {
        product_id: selectedProduct.product_id,
        issue_title: issueTitle.trim(),
        issue_description: issueDescription.trim(),
      });

      if (response.data.success) {
        setServiceSuccess('Your service request has been submitted successfully!');

        setIssueTitle('');
        setIssueDescription('');

        // Close the form after a short delay
        setTimeout(() => {
          setSelectedProduct(null);
          setServiceSuccess('');
        }, 1200);
      } else {
        setServiceError(
          response.data.message || 'Unable to submit service request.'
        );
      }
    } catch (err) {
      setServiceError(
        err.response?.data?.message ||
        'Unable to submit your request. Please try again.'
      );
    } finally {
      setServiceLoading(false);
    }
  };

  return (
    <div className="my-products-page">

      {/* PAGE HEADER */}
      <div className="my-products-header">
        <div>
          <p className="my-products-eyebrow">VAULTORA WORKSPACE</p>
          <h1>My Products</h1>
          <p>All your registered products, organized in one place.</p>
        </div>

        <button
          className="my-products-add-button"
          onClick={onAddProduct}
        >
          <Plus size={18} />
          Add product
        </button>
      </div>

      {/* PRODUCT SUMMARY */}
      <div className="my-products-summary">
        <div className="my-products-summary-icon">
          <Package size={23} />
        </div>

        <div>
          <span>Total registered products</span>
          <strong>{products.length}</strong>
        </div>
      </div>

      {/* SEARCH AND REFRESH */}
      <div className="my-products-toolbar">
        <div className="my-products-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search products, brands or categories..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <button
          className="my-products-refresh"
          onClick={fetchProducts}
          disabled={loading}
          title="Refresh products"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="my-products-error">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button onClick={fetchProducts}>Retry</button>
        </div>
      )}

      {/* PRODUCT CONTENT */}
      {loading ? (
        <div className="my-products-empty">
          <RefreshCw size={28} className="my-products-spinner" />
          <p>Loading your products...</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="my-products-empty">
          <div className="my-products-empty-icon">
            <Package size={34} />
          </div>

          <h3>
            {search
              ? 'No matching products'
              : 'No products registered yet'}
          </h3>

          <p>
            {search
              ? 'Try searching with a different product name or brand.'
              : 'Your registered products will appear here.'}
          </p>

          {!search && (
            <button
              className="my-products-add-button"
              onClick={onAddProduct}
            >
              <Plus size={17} />
              Add your first product
            </button>
          )}
        </div>
      ) : (
        <div className="my-products-grid">
          {filteredProducts.map((product) => {
            const status = statusDetails[getStatus(product)];
            const StatusIcon = status.icon;

            return (
              <article
                className="my-product-card"
                key={product.product_id}
              >
                <div className="my-product-card-top">
                  <div className="my-product-icon">
                    <Package size={25} />
                  </div>

                  <span className={`my-product-status ${status.className}`}>
                    <StatusIcon size={14} />
                    {status.label}
                  </span>
                </div>

                <div className="my-product-information">
                  <span className="my-product-category">
                    {product.category_name || 'Uncategorized'}
                  </span>

                  <h3>{product.product_name}</h3>

                  <p className="my-product-brand">
                    {product.brand || 'Brand not specified'}
                    {product.model_number
                      ? ` · ${product.model_number}`
                      : ''}
                  </p>
                </div>

                <div className="my-product-details">

                  <div className="my-product-detail">
                    <CalendarDays size={16} />
                    <div>
                      <span>Purchase date</span>
                      <strong>
                        {formatDate(product.purchase_date)}
                      </strong>
                    </div>
                  </div>

                  <div className="my-product-detail">
                    <ShieldCheck size={16} />
                    <div>
                      <span>Warranty expiry</span>
                      <strong>
                        {formatDate(product.warranty_end_date)}
                      </strong>
                    </div>
                  </div>

                  <div className="my-product-detail">
                    <Tag size={16} />
                    <div>
                      <span>Serial number</span>
                      <strong>
                        {product.serial_number || 'Not provided'}
                      </strong>
                    </div>
                  </div>

                  {product.retailer_name && (
                    <div className="my-product-detail">
                      <Package size={16} />
                      <div>
                        <span>Purchased from</span>
                        <strong>{product.retailer_name}</strong>
                      </div>
                    </div>
                  )}
                </div>

                <div className="my-product-card-footer">
                  <span>Product ID: #{product.product_id}</span>
                  <span>Vaultora protected</span>
                </div>

                {/* SERVICE REQUEST BUTTON */}
                <button
                  className="my-product-service-button"
                  onClick={() => openServiceForm(product)}
                >
                  <Wrench size={17} />
                  Raise Service Request
                </button>

              </article>
            );
          })}
        </div>
      )}

      {/* SERVICE REQUEST MODAL */}
      {selectedProduct && (
        <div
          className="service-modal-overlay"
          onClick={closeServiceForm}
        >
          <div
            className="service-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="service-modal-header">
              <div>
                <span className="service-modal-eyebrow">
                  VAULTORA SUPPORT
                </span>

                <h2>Raise Service Request</h2>

                <p>
                  Report an issue with your registered product.
                </p>
              </div>

              <button
                type="button"
                className="service-modal-close"
                onClick={closeServiceForm}
                disabled={serviceLoading}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <div className="service-selected-product">
              <Package size={20} />

              <div>
                <strong>{selectedProduct.product_name}</strong>
                <span>
                  {selectedProduct.brand || 'Brand not specified'}
                  {' · '}
                  Product #{selectedProduct.product_id}
                </span>
              </div>
            </div>

            {serviceSuccess ? (
              <div className="service-success-message">
                <CheckCircle size={24} />
                <div>
                  <strong>Request submitted!</strong>
                  <p>{serviceSuccess}</p>
                </div>
              </div>
            ) : (
              <form
                className="service-request-form"
                onSubmit={handleServiceRequest}
              >
                <label htmlFor="issueTitle">
                  Issue title
                </label>

                <input
                  id="issueTitle"
                  type="text"
                  placeholder="Example: Battery not charging"
                  value={issueTitle}
                  onChange={(event) =>
                    setIssueTitle(event.target.value)
                  }
                  maxLength={150}
                  required
                />

                <label htmlFor="issueDescription">
                  Describe the issue
                </label>

                <textarea
                  id="issueDescription"
                  placeholder="Explain the problem you are experiencing with this product..."
                  value={issueDescription}
                  onChange={(event) =>
                    setIssueDescription(event.target.value)
                  }
                  rows={4}
                  maxLength={2000}
                  required
                />

                {serviceError && (
                  <div className="service-form-error">
                    <AlertCircle size={16} />
                    {serviceError}
                  </div>
                )}

                <div className="service-modal-actions">
                  <button
                    type="button"
                    className="service-cancel-button"
                    onClick={closeServiceForm}
                    disabled={serviceLoading}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="service-submit-button"
                    disabled={serviceLoading}
                  >
                    {serviceLoading ? (
                      <>
                        <RefreshCw size={17} className="my-products-spinner" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send size={17} />
                        Submit Request
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
