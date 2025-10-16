import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Card, Row, Col, Button } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { requestsAPI } from '../../api';

const Dashboard = () => {
  // const { user } = useAuth(); // user not used
  const [pendingRequests, setPendingRequests] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    completed: 0,
    rejected: 0,
  });
  const [documentDistribution, setDocumentDistribution] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Define fetchDashboardData with useCallback to prevent infinite loops
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Fetching admin dashboard data');
      
      // Fetch real data from the API
      const response = await requestsAPI.getAllRequests();
      let requests = response.data;
      
      // Process requests to ensure we have student information
      requests = requests.map(req => {
        // If the student data is nested in a student property (from API)
        if (req.student) {
          return {
            ...req,
            studentName: req.student.name,
            studentEmail: req.student.email,
            studentId: req.student._id
          };
        }
        // If the studentId is an object with user details
        else if (req.studentId && typeof req.studentId === 'object') {
          return {
            ...req,
            studentName: req.studentId.name,
            studentEmail: req.studentId.email,
            studentId: req.studentId._id
          };
        }
        // Return as is if we can't extract student info
        return req;
      });
      
      console.log('Processed requests:', requests);
      
      // Calculate stats
      const calculatedStats = {
        total: requests.length,
        pending: requests.filter(req => req.status === 'Pending').length,
        approved: requests.filter(req => req.status === 'Approved').length,
        completed: requests.filter(req => req.status === 'Completed').length,
        rejected: requests.filter(req => req.status === 'Rejected').length,
      };
      
      // Calculate document distribution
      const distribution = {};
      requests.forEach(req => {
        if (!distribution[req.documentType]) {
          distribution[req.documentType] = 0;
        }
        distribution[req.documentType]++;
      });
      
      setPendingRequests(requests.filter(req => req.status === 'Pending'));
      setStats(calculatedStats);
      setDocumentDistribution(distribution);
    } catch (err) {
      console.error('Error fetching admin dashboard data:', err);
      setError('Failed to load dashboard data. Please try again.');
      
      // Fallback to empty data if API fails
      setPendingRequests([]);
      setStats({
        total: 0,
        pending: 0,
        approved: 0,
        completed: 0,
        rejected: 0,
      });
      setDocumentDistribution({});
    } finally {
      setLoading(false);
    }
  }, []);
  
  useEffect(() => {
      // Set up polling for real-time updates (every 30 seconds)
      const pollingInterval = setInterval(() => {
        fetchDashboardData();
      }, 30000);
      
      // Clean up interval on component unmount
      return () => clearInterval(pollingInterval);
    }, [fetchDashboardData]);
  useEffect(() => {
    fetchDashboardData();
  }, []);

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Pending': return 'bg-warning';
      case 'Approved': return 'bg-info';
      case 'Completed': return 'bg-success';
      case 'Rejected': return 'bg-danger';
      default: return 'bg-secondary';
    }
  };

  if (loading) {
    return (
      <div className="text-center p-5">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  return (
    <div className="admin-dashboard p-3">
      <h2 className="mb-4">Admin Dashboard</h2>
      
      {/* Stats Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="text-center mb-3">
            <Card.Body>
              <h3>{stats.total}</h3>
              <Card.Text>Total Requests</Card.Text>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center mb-3 bg-warning bg-opacity-25">
            <Card.Body>
              <h3>{stats.pending}</h3>
              <Card.Text>Pending</Card.Text>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center mb-3 bg-success bg-opacity-25">
            <Card.Body>
              <h3>{stats.completed}</h3>
              <Card.Text>Completed</Card.Text>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center mb-3 bg-danger bg-opacity-25">
            <Card.Body>
              <h3>{stats.rejected}</h3>
              <Card.Text>Rejected</Card.Text>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Pending Requests Table */}
      <Card className="mb-4">
        <Card.Header className="bg-primary text-white">
          <h5 className="mb-0">Pending Requests</h5>
        </Card.Header>
        <Card.Body>
          <div className="table-responsive">
            <table className="table table-hover">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Student</th>
                  <th>Document Type</th>
                  <th>Date Requested</th>
                  <th>Required By</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingRequests.length > 0 ? (
                  pendingRequests.map((request) => (
                    <tr key={request._id}>
                      <td>{request.studentId}</td>
                      <td>
                        <div>{request.studentName}</div>
                        <small className="text-muted">{request.studentEmail}</small>
                      </td>
                      <td>{request.documentType}</td>
                      <td>{new Date(request.createdAt).toLocaleDateString()}</td>
                      <td>{new Date(request.requiredDate).toLocaleDateString()}</td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(request.status)}`}>
                          {request.status}
                        </span>
                      </td>
                      <td>
                        <Link to={`/admin/requests/${request._id}`} className="btn btn-sm btn-primary me-2">
                          View
                        </Link>
                        <Button variant="success" size="sm" className="me-2">
                          Approve
                        </Button>
                        <Button variant="danger" size="sm">
                          Reject
                        </Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="text-center">
                      No pending requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="text-end">
            <Link to="/admin/requests" className="btn btn-outline-primary">
              View All Requests
            </Link>
          </div>
        </Card.Body>
      </Card>

      {/* Document Distribution */}
      <Row>
        <Col md={6}>
          <Card>
            <Card.Header className="bg-primary text-white">
              <h5 className="mb-0">Document Type Distribution</h5>
            </Card.Header>
            <Card.Body>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Document Type</th>
                      <th>Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(documentDistribution).map(([type, count], index) => (
                      <tr key={index}>
                        <td>{type}</td>
                        <td>{count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card>
            <Card.Header className="bg-primary text-white">
              <h5 className="mb-0">Quick Actions</h5>
            </Card.Header>
            <Card.Body>
              <div className="d-grid gap-2">
                <Link to="/admin/requests" className="btn btn-outline-primary">
                  Manage All Requests
                </Link>
                <Link to="/admin/users" className="btn btn-outline-secondary">
                  Manage Users
                </Link>
                <Link to="/admin/documents" className="btn btn-outline-info">
                  Manage Document Types
                </Link>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;