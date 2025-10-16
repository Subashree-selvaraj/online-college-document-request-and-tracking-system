import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Alert, Button } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../api';

const Profile = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [profileData, setProfileData] = useState(null);

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // In a real implementation, we would fetch from the API
        // const response = await authAPI.getProfile();
        // setProfileData(response.data);
        
        // For now, use the user data from context
        setProfileData(user);
      } catch (err) {
        console.error('Error fetching profile data:', err);
        setError('Failed to load profile data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [user]);

  if (loading) {
    return <div className="text-center p-5">Loading profile...</div>;
  }

  if (error) {
    return <Alert variant="danger">{error}</Alert>;
  }

  if (!profileData) {
    return <Alert variant="warning">No profile data available.</Alert>;
  }

  return (
    <div className="student-profile">
      <h1 className="mb-4">My Profile</h1>
      
      <Card className="shadow-sm mb-4">
        <Card.Header className="bg-primary text-white">
          <h5 className="mb-0">Personal Information</h5>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={6} className="mb-3">
              <h6>Full Name</h6>
              <p className="text-muted">{profileData.name}</p>
            </Col>
            <Col md={6} className="mb-3">
              <h6>Email Address</h6>
              <p className="text-muted">{profileData.email}</p>
            </Col>
            <Col md={6} className="mb-3">
              <h6>Department</h6>
              <p className="text-muted">{profileData.department}</p>
            </Col>
            <Col md={6} className="mb-3">
              <h6>Semester</h6>
              <p className="text-muted">{profileData.semester}</p>
            </Col>
            <Col md={6} className="mb-3">
              <h6>Dues Status</h6>
              <p>
                <span className={`badge ${profileData.duesCleared ? 'bg-success' : 'bg-danger'}`}>
                  {profileData.duesCleared ? 'Cleared' : 'Pending'}
                </span>
              </p>
            </Col>
            <Col md={6} className="mb-3">
              <h6>Account Type</h6>
              <p className="text-muted text-capitalize">{profileData.role}</p>
            </Col>
          </Row>
        </Card.Body>
      </Card>
      
      <Card className="shadow-sm">
        <Card.Header className="bg-primary text-white">
          <h5 className="mb-0">Account Settings</h5>
        </Card.Header>
        <Card.Body>
          <Row className="mb-3">
            <Col md={12}>
              <Button variant="outline-primary" className="me-2">
                <i className="bi bi-key me-2"></i>
                Change Password
              </Button>
              <Button variant="outline-secondary">
                <i className="bi bi-envelope me-2"></i>
                Update Email Preferences
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>
    </div>
  );
};

export default Profile;