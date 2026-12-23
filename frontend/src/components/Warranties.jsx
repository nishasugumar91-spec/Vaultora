
import { useEffect, useState } from 'react';
import {
    ShieldCheck,
    CalendarDays,
    RefreshCw,
    History,
    ChevronDown,
    ChevronUp,
    AlertCircle,
    CheckCircle2
} from 'lucide-react';

import api from '../api/axios';
import './Warranties.css';

function formatDate(date) {
    if (!date) return 'Not specified';

    const parts = String(date).split('T')[0].split('-');

    if (parts.length !== 3) return date;

    return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function Warranties() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const [expandedProduct, setExpandedProduct] = useState(null);
    const [history, setHistory] = useState({});

    const [renewingProduct, setRenewingProduct] = useState(null);
    const [newExpiryDate, setNewExpiryDate] = useState('');
    const [renewalNotes, setRenewalNotes] = useState('');
    const [saving, setSaving] = useState(false);

    const fetchProducts = async () => {
        try {
            setLoading(true);

            const response = await api.get('/products');
            setProducts(response.data.products || []);
            setError('');
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to load your warranties.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchHistory = async (productId) => {
        try {
            const response = await api.get(
                `/warranty-renewals/${productId}/history`
            );

            setHistory(prev => ({
                ...prev,
                [productId]: response.data.history || []
            }));
        } catch (err) {
            setMessage(
                err.response?.data?.message ||
                'Unable to load renewal history.'
            );
        }
    };

    const toggleHistory = async (productId) => {
        if (expandedProduct === productId) {
            setExpandedProduct(null);
            return;
        }

        setExpandedProduct(productId);

        if (!history[productId]) {
            await fetchHistory(productId);
        }
    };

    const openRenewal = (product) => {
        setRenewingProduct(
            renewingProduct === product.product_id
                ? null
                : product.product_id
        );

        setNewExpiryDate('');
        setRenewalNotes('');
        setMessage('');
    };

    const handleRenewal = async (product) => {
        if (!newExpiryDate) {
            setMessage('Please select the new warranty expiry date.');
            return;
        }

        const currentExpiry = String(
            product.warranty_end_date
        ).split('T')[0];

        if (newExpiryDate <= currentExpiry) {
            setMessage(
                'New expiry date must be later than the current expiry date.'
            );
            return;
        }

        setSaving(true);
        setMessage('');

        try {
            const response = await api.post(
                `/warranty-renewals/${product.product_id}`,
                {
                    new_expiry_date: newExpiryDate,
                    renewal_notes: renewalNotes.trim() || null
                }
            );

            setMessage(
                response.data.message ||
                'Warranty renewed successfully!'
            );

            setRenewingProduct(null);
            setNewExpiryDate('');
            setRenewalNotes('');

            // Refresh current warranty details
            await fetchProducts();

            // Refresh renewal history
            const historyResponse = await api.get(
                `/warranty-renewals/${product.product_id}/history`
            );

            setHistory(prev => ({
                ...prev,
                [product.product_id]: historyResponse.data.history || []
            }));

        } catch (err) {
            setMessage(
                err.response?.data?.message ||
                'Warranty renewal failed. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    };

    const getStatus = (status) => {
        const styles = {
            ACTIVE: 'active',
            EXPIRED: 'expired',
            EXPIRING_SOON: 'expiring',
            UPCOMING: 'upcoming',
            NOT_SPECIFIED: 'unknown'
        };

        return styles[status] || 'unknown';
    };

    if (loading) {
        return (
            <div className="warranty-loading">
                <RefreshCw className="spin" size={28} />
                <p>Loading your warranties...</p>
            </div>
        );
    }

    return (
        <div className="warranties-page">

            <div className="warranties-header">
                <div>
                    <span className="warranty-eyebrow">
                        PROTECTION CENTER
                    </span>
                    <h1>My Warranties</h1>
                    <p>
                        Track expiry dates and manage your product protection.
                    </p>
                </div>

                <div className="warranty-total">
                    <ShieldCheck size={25} />
                    <div>
                        <strong>{products.length}</strong>
                        <span>Registered Products</span>
                    </div>
                </div>
            </div>

            {message && (
                <div className="warranty-message">
                    <AlertCircle size={17} />
                    {message}
                    <button onClick={() => setMessage('')}>×</button>
                </div>
            )}

            {error && (
                <div className="warranty-message">
                    <AlertCircle size={17} />
                    {error}
                    <button onClick={fetchProducts}>Retry</button>
                </div>
            )}

            {!error && products.length === 0 && (
                <div className="warranty-empty">
                    <ShieldCheck size={45} />
                    <h3>No products registered yet</h3>
                    <p>Add a product to start managing its warranty.</p>
                </div>
            )}

            <div className="warranty-list">

                {products.map(product => (
                    <div
                        className="warranty-card"
                        key={product.product_id}
                    >

                        <div className="warranty-card-main">

                            <div className="warranty-product-icon">
                                <ShieldCheck size={25} />
                            </div>

                            <div className="warranty-product-info">
                                <h3>{product.product_name}</h3>

                                <p>
                                    {product.brand || 'Unknown brand'}
                                    {product.model_number
                                        ? ` · ${product.model_number}`
                                        : ''}
                                </p>

                                <div className="warranty-expiry">
                                    <CalendarDays size={15} />
                                    <span>
                                        Expires: {formatDate(product.warranty_end_date)}
                                    </span>
                                </div>
                            </div>

                            <span className={`warranty-status ${getStatus(product.warranty_status)}`}>
                                {String(product.warranty_status || 'UNKNOWN')
                                    .replaceAll('_', ' ')}
                            </span>

                        </div>

                        <div className="warranty-card-actions">

                            <button
                                className="renew-button"
                                onClick={() => openRenewal(product)}
                                disabled={!product.warranty_end_date}
                            >
                                <RefreshCw size={15} />
                                Renew Warranty
                            </button>

                            <button
                                className="history-button"
                                onClick={() => toggleHistory(product.product_id)}
                            >
                                <History size={15} />
                                Renewal History

                                {expandedProduct === product.product_id
                                    ? <ChevronUp size={15} />
                                    : <ChevronDown size={15} />}
                            </button>

                        </div>

                        {renewingProduct === product.product_id && (
                            <div className="renewal-form">

                                <h4>Renew {product.product_name}</h4>

                                <p>
                                    Enter the new expiry date from your renewed
                                    warranty information.
                                </p>

                                <label>
                                    Current expiry date
                                </label>

                                <input
                                    type="text"
                                    value={formatDate(product.warranty_end_date)}
                                    disabled
                                />

                                <label>
                                    New warranty expiry date
                                </label>

                                <input
                                    type="date"
                                    value={newExpiryDate}
                                    min={String(product.warranty_end_date).split('T')[0]}
                                    onChange={e => setNewExpiryDate(e.target.value)}
                                    disabled={saving}
                                />

                                <label>
                                    Renewal notes (optional)
                                </label>

                                <textarea
                                    value={renewalNotes}
                                    onChange={e => setRenewalNotes(e.target.value)}
                                    placeholder="Enter renewal details..."
                                    rows={3}
                                    disabled={saving}
                                />

                                <button
                                    className="submit-renewal"
                                    onClick={() => handleRenewal(product)}
                                    disabled={saving || !newExpiryDate}
                                >
                                    {saving ? (
                                        <>
                                            <RefreshCw size={15} className="spin" />
                                            Saving renewal...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 size={15} />
                                            Confirm Warranty Renewal
                                        </>
                                    )}
                                </button>

                            </div>
                        )}

                        {expandedProduct === product.product_id && (
                            <div className="renewal-history">

                                <h4>Renewal History</h4>

                                {!history[product.product_id] ? (
                                    <p>Loading history...</p>
                                ) : history[product.product_id].length === 0 ? (
                                    <p>No previous renewals found.</p>
                                ) : (
                                    history[product.product_id].map(item => (
                                        <div
                                            className="history-item"
                                            key={item.renewal_id}
                                        >
                                            <CheckCircle2 size={18} />

                                            <div>
                                                <strong>
                                                    {formatDate(item.old_expiry_date)}
                                                    {' → '}
                                                    {formatDate(item.new_expiry_date)}
                                                </strong>

                                                <p>
                                                    Renewed on {formatDate(item.renewal_date)}
                                                </p>

                                                {item.renewal_notes && (
                                                    <p>{item.renewal_notes}</p>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}

                            </div>
                        )}

                    </div>
                ))}

            </div>
        </div>
    );
}

export default Warranties;
