
import { useEffect, useState } from 'react';

import {
  Wrench,
  Package,
  CalendarDays,
  Clock3,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  FileText
} from 'lucide-react';

import api from '../api/axios';

function ServiceRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await api.get('/services');

      if (response.data.success) {
        setRequests(response.data.requests || []);
      } else {
        setError(
          response.data.message || 'Unable to load service requests.'
        );
      }

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load service requests.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const formatDate = (date) => {
    if (!date) return 'Not available';

    const value = String(date).split('T')[0];
    const [year, month, day] = value.split('-');

    if (!year || !month || !day) return 'Not available';

    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    ).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const statusDetails = {
    SUBMITTED: {
      label: 'Submitted',
      className: 'submitted',
      icon: Clock3
    },
    IN_PROGRESS: {
      label: 'In Progress',
      className: 'in-progress',
      icon: RefreshCw
    },
    RESOLVED: {
      label: 'Resolved',
      className: 'resolved',
      icon: CheckCircle
    },
    REJECTED: {
      label: 'Rejected',
      className: 'rejected',
      icon: AlertCircle
    }
  };

  return (
    <div className="dashboard-container">

      {/* PAGE HEADER */}
      <section className="welcome-section">
        <div>
          <p className="eyebrow">VAULTORA WORKSPACE</p>

          <h1>Service Requests</h1>

          <p className="welcome-subtitle">
            Keep track of issues reported for your registered products.
          </p>
        </div>

        <button
          className="text-button"
          onClick={fetchRequests}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </section>

      {/* LOADING */}
      {loading ? (

        <div className="panel service-message">
          <RefreshCw size={22} className="my-products-spinner" />
          <p>Loading your service requests...</p>
        </div>

      ) : error ? (

        /* ERROR */
        <div className="panel service-message">
          <AlertCircle size={22} />
          <p>{error}</p>

          <button
            className="text-button"
            onClick={fetchRequests}
          >
            Try again
          </button>
        </div>

      ) : requests.length === 0 ? (

        /* EMPTY STATE */
        <div className="panel service-empty-state">

          <div className="service-empty-icon">
            <Wrench size={38} />
          </div>

          <h2>No Service Requests Yet</h2>

          <p>
            You haven't submitted any service requests.
            If you're facing an issue with a registered
            product, raise a request from My Products.
            Your submitted requests will appear here.
          </p>

          <div className="service-steps">

            <div>
              <Package size={19} />
              <span>Choose a registered product</span>
            </div>

            <div>
              <Wrench size={19} />
              <span>Describe the issue you're facing</span>
            </div>

            <div>
              <Clock3 size={19} />
              <span>View your submitted requests</span>
            </div>

          </div>

          <span className="service-note">
            Your product issues, organized in one place.
          </span>

        </div>

      ) : (

        /* SERVICE REQUEST LIST */
        <section className="service-request-list">

          <div className="service-list-heading">
            <div>
              <h2>Your Requests</h2>
              <p>
                {requests.length} service request
                {requests.length !== 1 ? 's' : ''} recorded
              </p>
            </div>
          </div>

          {requests.map((request) => {

            const status =
              statusDetails[request.request_status] ||
              statusDetails.SUBMITTED;

            const StatusIcon = status.icon;

            return (

              <div
                className="panel service-request-card"
                key={request.request_id}
              >

                {/* PRODUCT AND STATUS */}
                <div className="service-card-top">

                  <div className="service-product-icon">
                    <Package size={23} />
                  </div>

                  <div className="service-product-info">
                    <h3>{request.product_name}</h3>

                    <p>
                      {request.brand || 'Registered product'}
                    </p>
                  </div>

                  <span className={`service-status ${status.className}`}>
                    <StatusIcon size={14} />
                    {status.label}
                  </span>

                </div>

                {/* ISSUE DETAILS */}
                <div className="service-issue-details">

                  <div className="service-issue-title">
                    <FileText size={17} />
                    <h4>{request.issue_title}</h4>
                  </div>

                  <p>
                    {request.issue_description ||
                      'No additional description provided.'}
                  </p>

                </div>

                {/* SUBMISSION DETAILS */}
                <div className="service-card-footer">

                  <span>
                    <CalendarDays size={15} />
                    Submitted: {formatDate(request.requested_at)}
                  </span>

                  <span>
                    Request #{request.request_id}
                  </span>

                </div>

                {/* RESOLVED DATE */}
                {request.request_status === 'RESOLVED' &&
                  request.resolved_at && (
                    <div className="service-resolved-date">
                      <CheckCircle size={15} />
                      Resolved on: {formatDate(request.resolved_at)}
                    </div>
                  )}

              </div>

            );
          })}

        </section>
      )}

    </div>
  );
}

export default ServiceRequests;
