import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Badge, Button, Row, Col, Alert } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { requestsAPI } from '../../api';
import emailService from '../../utils/emailService';

const RequestDetails = () => {
  const { requestId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notificationEnabled, setNotificationEnabled] = useState(true);
  const [notificationMessage, setNotificationMessage] = useState('');

  const fetchRequestDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch request details from the API
      const response = await requestsAPI.getRequestById(requestId);
      setRequest(response.data);
    } catch (err) {
      console.error('Error fetching request details:', err);
      setError('Failed to load request details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (requestId) {
      fetchRequestDetails();
      
      // Set up polling for real-time updates (every 30 seconds)
      const pollingInterval = setInterval(() => {
        fetchRequestDetails();
      }, 30000);
      
      // Clean up interval on component unmount
      return () => clearInterval(pollingInterval);
    }
  }, [requestId]);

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

  const getStatusStep = (status) => {
    switch (status) {
      case 'Pending':
        return 1;
      case 'Approved':
        return 2;
      case 'Completed':
        return 3;
      case 'Rejected':
        return -1; // Special case for rejected
      default:
        return 0;
    }
  };

  if (loading) {
    return <div className="text-center p-5">Loading request details...</div>;
  }

  if (error) {
    return <Alert variant="danger">{error}</Alert>;
  }

  if (!request) {
    return <Alert variant="warning">Request not found.</Alert>;
  }

  return (
    <div className="request-details">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Request Details</h2>
        <Button 
          variant="outline-secondary" 
          onClick={() => navigate('/student/dashboard')}
        >
          Back to Dashboard
        </Button>
      </div>
      
      <Card className="shadow-sm mb-4">
        <Card.Body>
          <Row>
            <Col md={6}>
              <h5>Document Type</h5>
              <p className="fs-5">{request.documentType}</p>
            </Col>
            <Col md={6} className="text-md-end">
              <h5>Status</h5>
              <Badge 
                bg={getStatusBadgeVariant(request.status)} 
                className="fs-6 p-2"
              >
                {request.status}
              </Badge>
            </Col>
          </Row>
          
          <hr />
          
          <Row className="mb-4">
            <Col md={6}>
              <h5>Request Date</h5>
              <p>{new Date(request.createdAt).toLocaleDateString()}</p>
            </Col>
            <Col md={6}>
              <h5>Last Updated</h5>
              <p>{new Date(request.updatedAt).toLocaleDateString()}</p>
            </Col>
          </Row>
          
          {/* Progress Tracker */}
          {request.status !== 'Rejected' && (
            <div className="progress-tracker mb-4">
              <div className="progress" style={{ height: '4px' }}>
                <div 
                  className="progress-bar" 
                  role="progressbar" 
                  style={{ 
                    width: `${(getStatusStep(request.status) / 3) * 100}%` 
                  }}
                  aria-valuenow={getStatusStep(request.status)} 
                  aria-valuemin="0" 
                  aria-valuemax="3"
                ></div>
              </div>
              
              <div className="d-flex justify-content-between mt-2">
                <div className="text-center">
                  <div 
                    className={`rounded-circle d-flex align-items-center justify-content-center mb-1 ${getStatusStep(request.status) >= 1 ? 'bg-primary' : 'bg-light'}`} 
                    style={{ width: '30px', height: '30px', color: getStatusStep(request.status) >= 1 ? 'white' : 'black' }}
                  >
                    1
                  </div>
                  <small>Submitted</small>
                </div>
                <div className="text-center">
                  <div 
                    className={`rounded-circle d-flex align-items-center justify-content-center mb-1 ${getStatusStep(request.status) >= 2 ? 'bg-primary' : 'bg-light'}`} 
                    style={{ width: '30px', height: '30px', color: getStatusStep(request.status) >= 2 ? 'white' : 'black' }}
                  >
                    2
                  </div>
                  <small>Approved</small>
                </div>
                <div className="text-center">
                  <div 
                    className={`rounded-circle d-flex align-items-center justify-content-center mb-1 ${getStatusStep(request.status) >= 3 ? 'bg-primary' : 'bg-light'}`} 
                    style={{ width: '30px', height: '30px', color: getStatusStep(request.status) >= 3 ? 'white' : 'black' }}
                  >
                    3
                  </div>
                  <small>Completed</small>
                </div>
              </div>
            </div>
          )}
          
          {/* Rejection Notice */}
          {request.status === 'Rejected' && (
            <Alert variant="danger" className="mb-4">
              <Alert.Heading>Request Rejected</Alert.Heading>
              <p>Your request has been rejected. Please see the remarks below for more information.</p>
            </Alert>
          )}
          
          {/* Request Details */}
          <h5 className="mb-3">Request Details</h5>
          <Row className="mb-4">
            {Object.entries(request.formData).map(([key, value]) => (
              <Col md={6} key={key} className="mb-3">
                <h6 className="text-capitalize">{key.replace(/([A-Z])/g, ' $1')}</h6>
                <p>{value}</p>
              </Col>
            ))}
          </Row>
          
          {/* Admin Remarks */}
          {request.remarks && (
            <div className="mb-4">
              <h5>Remarks</h5>
              <Alert variant="info">
                {request.remarks}
              </Alert>
            </div>
          )}
          
          {/* Document Download */}
          {request.status === 'Completed' && request.issuedDocLink && (
            <div className="text-center mt-4">
              <h5 className="mb-3">Your document is ready!</h5>
              <Button 
                variant="success" 
                size="lg" 
                href={request.issuedDocLink} 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <i className="bi bi-download me-2"></i>
                Download Document
              </Button>
            </div>
          )}
          
          {/* Email Notification Preferences */}
          <div className="mt-4">
            <h5 className="mb-3">Email Notifications</h5>
            <div className="d-flex align-items-center">
              <div className="form-check form-switch">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="notification-switch"
                  checked={notificationEnabled}
                  onChange={() => {
                    const newState = !notificationEnabled;
                    setNotificationEnabled(newState);
                    
                    // Update notification preferences
                    if (request) {
                      if (newState) {
                        emailService.enableNotifications(user.email, request._id);
                        setNotificationMessage('Email notifications enabled for this request.');
                      } else {
                        emailService.disableNotifications(user.email, request._id);
                        setNotificationMessage('Email notifications disabled for this request.');
                      }
                    }
                  }}
                />
                <label className="form-check-label" htmlFor="notification-switch">
                  Receive email updates about this request
                </label>
              </div>
            </div>
            {notificationMessage && (
              <Alert variant="info" className="mt-2">
                {notificationMessage}
              </Alert>
            )}
          </div>
        </Card.Body>
      </Card>
    </div>
  );
};

export default RequestDetails;