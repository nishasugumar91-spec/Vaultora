
import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Package,
  ShieldCheck,
  Bell,
  Wrench,
  Sun,
  Moon,
  Plus,
  ArrowUpRight,
  Clock3,
  CheckCircle2,
  AlertCircle,
  Laptop,
  Smartphone,
  ChevronRight,
  Menu,
  X,
  LogOut,
  Shield,
} from 'lucide-react';

import Auth from './components/Auth';
import AddProduct from './components/AddProduct';
import MyProducts from './components/MyProducts';
import Warranties from './components/Warranties';
import Notifications from './components/Notifications';
import ServiceRequests from './components/ServiceRequests';
import api from './api/axios';
import './App.css';

const navigation = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'My Products', icon: Package },
  { name: 'Warranties', icon: ShieldCheck },
  { name: 'Notifications', icon: Bell },
  { name: 'Service Requests', icon: Wrench },
];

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

function App() {
  const [theme, setTheme] = useState(
    document.documentElement.getAttribute('data-theme') || 'light'
  );

  const [activePage, setActivePage] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('vaultora_user');
    const token = localStorage.getItem('vaultora_token');

    if (savedUser && token) {
      try {
        return JSON.parse(savedUser);
      } catch {
        localStorage.removeItem('vaultora_user');
        localStorage.removeItem('vaultora_token');
      }
    }

    return null;
  });

  const [dashboard, setDashboard] = useState({
    total_products: 0,
    active_warranties: 0,
    expiring_soon: 0,
    pending_requests: 0,
    recent_products: [],
  });

  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');

  // Fetch dashboard information
  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setDashboardError('');

      const response = await api.get('/products/dashboard');

      if (response.data.success) {
        setDashboard(response.data.dashboard);
      }
    } catch (error) {
      console.error('Dashboard loading error:', error);

      setDashboardError(
        error.response?.data?.message || 'Unable to load dashboard data'
      );

      if (error.response?.status === 401) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchDashboard();
    }
  }, [user]);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem('vaultora_token');
    localStorage.removeItem('vaultora_user');
    setUser(null);
    setActivePage('Dashboard');
  };

  // Theme toggle
  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';

    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  // Navigate to a page
  const navigateTo = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
  };

  // After product registration
  const handleProductAdded = () => {
    fetchDashboard();
  };

  // Login screen
  if (!user) {
    return (
      <Auth
        onLogin={(loggedInUser) => {
          localStorage.setItem(
            'vaultora_user',
            JSON.stringify(loggedInUser)
          );
          setUser(loggedInUser);
        }}
      />
    );
  }

  const total = dashboard.total_products;
  const active = dashboard.active_warranties;
  const expiring = dashboard.expiring_soon;
  const pending = dashboard.pending_requests;

  const protectionPercentage =
    total > 0 ? Math.round((active / total) * 100) : 0;

  return (
    <div className="app-layout">

      {/* SIDEBAR */}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>

        <div className="brand">
          <div className="brand-icon">
            <Shield size={23} />
          </div>

          <div>
            <h2>VAULTORA</h2>
            <span>SMART ASSET CARE</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="nav-section">
          <p className="nav-heading">WORKSPACE</p>

          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? 'active' : ''
                }`}
                onClick={() => navigateTo(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>

        <div className="sidebar-bottom">

          <div className="sidebar-help">
            <div className="help-icon">
              <ShieldCheck size={22} />
            </div>

            <h4>Your assets, protected.</h4>
            <p>Keep track of every warranty in one place.</p>
          </div>

          <button className="nav-item" onClick={handleLogout}>
            <LogOut size={19} />
            <span>Sign out</span>
          </button>

        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* TOP BAR */}
        <header className="topbar">

          <div className="topbar-left">

            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div className="breadcrumb">
              Workspace <ChevronRight size={15} />
              <strong>{activePage}</strong>
            </div>

          </div>

          <div className="topbar-actions">

            <button
              className="icon-button"
              onClick={toggleTheme}
              title="Toggle theme"
            >
              {theme === 'light' ? (
                <Moon size={19} />
              ) : (
                <Sun size={19} />
              )}
            </button>

            <div className="profile">

              <div className="avatar">
                {user.full_name?.charAt(0).toUpperCase() || 'U'}
              </div>

              <div className="profile-info">
                <strong>{user.full_name}</strong>
                <span>
                  {user.role === 'ADMIN'
                    ? 'Administrator'
                    : 'Personal account'}
                </span>
              </div>

            </div>

          </div>
        </header>

        {/* PAGE CONTENT */}

        {activePage === 'Add Product' ? (

          <AddProduct
            onBack={() => navigateTo('Dashboard')}
            onProductAdded={handleProductAdded}
          />

        ) : activePage === 'My Products' ? (

          <MyProducts
            onAddProduct={() => navigateTo('Add Product')}
          />

        ) : activePage === 'Warranties' ? (

          <Warranties />

        ) : activePage === 'Notifications' ? (

          <Notifications />

        ) : activePage === 'Service Requests' ? (

          /* SERVICE REQUESTS - LIVE BACKEND DATA */
          <ServiceRequests />

        ) : activePage === 'Dashboard' ? (

          /* DASHBOARD */
          <div className="dashboard-container">

            <section className="welcome-section">

              <div>
                <p className="eyebrow">VAULTORA WORKSPACE</p>

                <h1>
                  Welcome, {user.full_name?.split(' ')[0]} <span>✦</span>
                </h1>

                <p className="welcome-subtitle">
                  Here's what's happening with your products today.
                </p>
              </div>

              <button
                className="primary-button"
                onClick={() => navigateTo('Add Product')}
              >
                <Plus size={18} />
                Add product
              </button>

            </section>

            {dashboardError && (
              <div className="panel">
                <p>{dashboardError}</p>
                <button className="text-button" onClick={fetchDashboard}>
                  Try again
                </button>
              </div>
            )}

            {/* STATISTICS */}
            <section className="stats-grid">

              <div className="stat-card">
                <div className="stat-top">
                  <div className="stat-icon purple-bg">
                    <Package size={21} />
                  </div>
                  <span className="stat-label">TOTAL PRODUCTS</span>
                </div>

                <h2>{loading ? '...' : total}</h2>
                <p>Registered products</p>
                <div className="stat-decoration purple-decoration" />
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <div className="stat-icon green-bg">
                    <ShieldCheck size={21} />
                  </div>
                  <span className="stat-label">ACTIVE WARRANTIES</span>
                </div>

                <h2>{loading ? '...' : active}</h2>
                <p>Currently protected</p>
                <div className="stat-decoration green-decoration" />
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <div className="stat-icon coral-bg">
                    <Clock3 size={21} />
                  </div>
                  <span className="stat-label">EXPIRING SOON</span>
                </div>

                <h2>{loading ? '...' : expiring}</h2>
                <p>Within the next 30 days</p>
                <div className="stat-decoration coral-decoration" />
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <div className="stat-icon blue-bg">
                    <Wrench size={21} />
                  </div>
                  <span className="stat-label">SERVICE REQUESTS</span>
                </div>

                <h2>{loading ? '...' : pending}</h2>
                <p>Awaiting resolution</p>
                <div className="stat-decoration blue-decoration" />
              </div>

            </section>

            {/* OVERVIEW */}
            <section className="content-grid">

              <div className="panel warranty-panel">

                <div className="panel-heading">
                  <div>
                    <h3>Warranty overview</h3>
                    <p>Your protection at a glance</p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => navigateTo('Warranties')}
                  >
                    View details <ArrowUpRight size={16} />
                  </button>
                </div>

                <div className="warranty-overview">

                  <div className="warranty-circle">
                    <div>
                      <strong>
                        {loading ? '...' : `${protectionPercentage}%`}
                      </strong>
                      <span>Protected</span>
                    </div>
                  </div>

                  <div className="warranty-legend">

                    <div>
                      <span className="legend-dot active-dot" />
                      <div>
                        <strong>{active}</strong>
                        <p>Active warranties</p>
                      </div>
                    </div>

                    <div>
                      <span className="legend-dot expiring-dot" />
                      <div>
                        <strong>{expiring}</strong>
                        <p>Expiring soon</p>
                      </div>
                    </div>

                    <div>
                      <span className="legend-dot expired-dot" />
                      <div>
                        <strong>{Math.max(total - active, 0)}</strong>
                        <p>Not currently active</p>
                      </div>
                    </div>

                  </div>
                </div>
              </div>

              <div className="panel alert-panel">

                <div className="panel-heading">
                  <div>
                    <h3>Attention needed</h3>
                    <p>Don't miss important updates</p>
                  </div>

                  <AlertCircle
                    size={21}
                    className="alert-heading-icon"
                  />
                </div>

                {expiring > 0 ? (
                  <div className="alert-item">
                    <div className="alert-product-icon">
                      <Clock3 size={21} />
                    </div>

                    <div className="alert-details">
                      <strong>Warranty expiring soon</strong>
                      <p>{expiring} product(s) expire within 30 days</p>
                    </div>

                    <ChevronRight size={18} />
                  </div>
                ) : (
                  <div className="alert-item">
                    <div className="alert-product-icon">
                      <CheckCircle2 size={21} />
                    </div>

                    <div className="alert-details">
                      <strong>You're all caught up!</strong>
                      <p>No upcoming warranty expiry alerts</p>
                    </div>
                  </div>
                )}

                <div className="alert-item">
                  <div className="alert-product-icon">
                    <Wrench size={21} />
                  </div>

                  <div className="alert-details">
                    <strong>Service requests</strong>
                    <p>{pending} request(s) awaiting resolution</p>
                  </div>

                  <ChevronRight size={18} />
                </div>

                <button
                  className="alert-footer"
                  onClick={() => navigateTo('Notifications')}
                >
                  Review notifications <ArrowUpRight size={15} />
                </button>

              </div>

            </section>

            {/* PRODUCTS TABLE */}
            <section className="panel products-panel">

              <div className="panel-heading">
                <div>
                  <h3>Recently added products</h3>
                  <p>Keep an eye on your registered assets</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => navigateTo('My Products')}
                >
                  View all <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="products-list">

                {loading ? (
                  <p>Loading your products...</p>
                ) : dashboard.recent_products.length === 0 ? (
                  <div className="product-row">
                    <div className="product-icon purple">
                      <Package size={22} />
                    </div>

                    <div className="product-name">
                      <strong>No products registered yet</strong>
                      <span>Add your first product to get started.</span>
                    </div>
                  </div>
                ) : (
                  dashboard.recent_products.map((product) => {
                    const isExpiring =
                      product.warranty_status === 'EXPIRING_SOON';

                    const isActive =
                      product.warranty_status === 'ACTIVE';

                    const Icon = /phone|mobile/i.test(
                      product.product_name
                    ) ? Smartphone : Laptop;

                    const statusLabel = {
                      ACTIVE: 'Active',
                      EXPIRING_SOON: 'Expiring soon',
                      EXPIRED: 'Expired',
                      NOT_SPECIFIED: 'Not specified',
                      UPCOMING: 'Upcoming',
                    }[product.warranty_status] || 'Unknown';

                    return (
                      <div
                        className="product-row"
                        key={product.product_id}
                      >

                        <div className="product-icon purple">
                          <Icon size={22} />
                        </div>

                        <div className="product-name">
                          <strong>{product.product_name}</strong>
                          <span>
                            {product.brand || 'Unknown brand'}
                            {product.model_number
                              ? ` · ${product.model_number}`
                              : ''}
                          </span>
                        </div>

                        <div className="product-expiry">
                          <span>Warranty expires</span>
                          <strong>
                            {formatDate(product.warranty_end_date)}
                          </strong>
                        </div>

                        <span
                          className={`status-pill ${
                            isActive
                              ? 'status-active'
                              : isExpiring
                                ? 'status-expiring'
                                : ''
                          }`}
                        >
                          {isActive ? (
                            <CheckCircle2 size={13} />
                          ) : (
                            <Clock3 size={13} />
                          )}

                          {statusLabel}
                        </span>

                        <button className="row-action">
                          <ChevronRight size={19} />
                        </button>

                      </div>
                    );
                  })
                )}

              </div>
            </section>

            {/* FOOTER */}
            <footer className="dashboard-footer">
              <span>© 2026 VAULTORA. All rights reserved.</span>
              <span>
                Designed with care <span className="footer-heart">♥</span>
              </span>
            </footer>

          </div>

        ) : (

          /* OTHER PAGES */
          <div className="dashboard-container">
            <section className="welcome-section">
              <div>
                <p className="eyebrow">VAULTORA WORKSPACE</p>
                <h1>{activePage}</h1>
                <p className="welcome-subtitle">
                  This section is coming soon.
                </p>
              </div>
            </section>
          </div>

        )}

      </main>
    </div>
  );
}

export default App;
