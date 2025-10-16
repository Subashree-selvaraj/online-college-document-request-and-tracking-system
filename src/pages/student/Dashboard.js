import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { requestsAPI } from '../../api';
import { Alert } from 'react-bootstrap';

const Dashboard = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [recentRequests, setRecentRequests] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    completed: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  
  // Check for success message in location state (from redirect)
  useEffect(() => {
    if (location.state?.successMessage) {
      setSuccessMessage(location.state.successMessage);
      // Clear the success message after 5 seconds
      const timer = setTimeout(() => {
        setSuccessMessage('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [location]);

  // Define fetchDashboardData with useCallback to prevent infinite loops
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check if user exists and has an id property
      if (!user) {
        setError('User information not available. Please log in again.');
        setLoading(false);
        return;
      }
      
      // Use user.id if _id is not available
      const userId = user._id || user.id;
      
      if (!userId) {
        console.error('User ID not available:', user);
        setError('User ID not available. Please log in again.');
        setLoading(false);
        return;
      }
      
      console.log('Fetching dashboard data for user ID:', userId);
      
      // Fetch student requests from the API
      const response = await requestsAPI.getStudentRequests(userId);
      const requests = response.data;
      
      // Calculate stats
      const calculatedStats = {
        total: requests.length,
        pending: requests.filter(req => req.status === 'Pending').length,
        approved: requests.filter(req => req.status === 'Approved').length,
        completed: requests.filter(req => req.status === 'Completed').length,
        rejected: requests.filter(req => req.status === 'Rejected').length,
      };
      
      setRecentRequests(requests);
      setStats(calculatedStats);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Initial data fetch
  useEffect(() => {
    if (user) {
      fetchDashboardData();
      
      // Set up polling for real-time updates (every 30 seconds)
      const pollingInterval = setInterval(() => {
        fetchDashboardData();
      }, 30000);
      
      // Clean up interval on component unmount
      return () => clearInterval(pollingInterval);
    }
  }, [user, fetchDashboardData]);

  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'Pending':
        return 'warning';
      case 'Approved':
        return 'info';
      case 'Completed':
        return 'success';
      case 'Rejected':
        return 'danger';
      default:
        return 'secondary';
    }
  };
  
  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Pending':
        return 'bg-warning';
      case 'Approved':
        return 'bg-info';
      case 'Completed':
        return 'bg-success';
      case 'Rejected':
        return 'bg-danger';
      default:
        return 'bg-secondary';
    }
  };

  if (loading) {
    return <div className="text-center p-5">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  return (
    <div className="student-dashboard">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>Student Dashboard</h1>
        <Link to="/student/new-request" className="btn btn-primary">
          <i className="bi bi-plus-circle me-2"></i> New Request
        </Link>
      </div>
      
      {successMessage && (
        <Alert variant="success" dismissible onClose={() => setSuccessMessage('')}>
          {successMessage}
        </Alert>
      )}
      
      {loading ? (
        <div className="text-center p-5">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : (
        <div className="dashboard-content">
          {/* Welcome Section */}
          <div className="card mb-4 border-0 shadow-sm">
            <div className="card-body">
              <h2 className="card-title">Welcome, {user?.name || 'Student'}!</h2>
              <p className="card-text text-muted">
                Department: {user?.department || 'Computer Science'} | 
                Semester: {user?.semester || '6'} | 
                Dues Status: <span className="text-success">Cleared</span>
              </p>
            </div>
          </div>
          
          {/* Stats Section */}
          <div className="row mb-4 g-3">
            <div className="col-md-3">
              <div className="card h-100 border-0 shadow-sm">
                <div className="card-body text-center">
                  <h5 className="card-title text-muted">Total Requests</h5>
                  <p className="card-text display-4 fw-bold">{stats.total}</p>
                </div>
              </div>
            </div>
            <div className="col-md-9">
              <div className="card h-100 border-0 shadow-sm">
                <div className="card-body">
                  <h5 className="card-title text-muted mb-4">Request Status</h5>
                  <div className="row text-center">
                    <div className="col-md-3">
                      <div className="p-3 rounded mb-2" style={{backgroundColor: '#fff3cd'}}>
                        <h3 className="text-warning mb-0">{stats.pending}</h3>
                      </div>
                      <div className="small fw-bold">Pending</div>
                    </div>
                    <div className="col-md-3">
                      <div className="p-3 rounded mb-2" style={{backgroundColor: '#cff4fc'}}>
                        <h3 className="text-info mb-0">{stats.approved}</h3>
                      </div>
                      <div className="small fw-bold">Approved</div>
                    </div>
                    <div className="col-md-3">
                      <div className="p-3 rounded mb-2" style={{backgroundColor: '#d1e7dd'}}>
                        <h3 className="text-success mb-0">{stats.completed}</h3>
                      </div>
                      <div className="small fw-bold">Completed</div>
                    </div>
                    <div className="col-md-3">
                      <div className="p-3 rounded mb-2" style={{backgroundColor: '#f8d7da'}}>
                        <h3 className="text-danger mb-0">{stats.rejected}</h3>
                      </div>
                      <div className="small fw-bold">Rejected</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Recent Requests Section */}
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
              <h5 className="mb-0">Recent Requests</h5>
              <div>
                <select className="form-select form-select-sm" defaultValue="all">
                  <option value="all">All Requests</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="completed">Completed</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
            <div className="card-body">
              {recentRequests.length === 0 ? (
                <div className="text-center p-5">
                  <div className="mb-4">
                    <i className="bi bi-file-earmark-text" style={{fontSize: '3rem'}}></i>
                  </div>
                  <h5>No requests found</h5>
                  <p className="text-muted">Create your first document request!</p>
                  <Link to="/student/new-request" className="btn btn-primary">
                    New Request
                  </Link>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>Document Type</th>
                        <th>Reason</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentRequests.map((request) => (
                        <tr key={request._id}>
                          <td className="fw-medium">{request.documentType}</td>
                          <td className="text-truncate" style={{maxWidth: '200px'}}>{request.reason}</td>
                          <td>
                            <span className={`badge ${getStatusBadgeClass(request.status)}`}>
                              {request.status}
                            </span>
                          </td>
                          <td>{new Date(request.createdAt).toLocaleDateString()}</td>
                          <td>
                            <Link 
                              to={`/student/requests/${request._id}`} 
                              className="btn btn-sm btn-outline-primary me-2"
                            >
                              <i className="bi bi-eye me-1"></i> View
                            </Link>
                            {request.status === 'Completed' && request.issuedDocLink && (
                              <a 
                                href={request.issuedDocLink} 
                                className="btn btn-sm btn-success"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="bi bi-download me-1"></i> Download
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;