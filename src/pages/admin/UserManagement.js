import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Form, Button, Badge, Modal, Spinner, Alert } from 'react-bootstrap';
import { userAPI } from '../../api';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [duesCleared, setDuesCleared] = useState(false);
  const [filterRole, setFilterRole] = useState('all');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch all users
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await userAPI.getAllUsers();
      setUsers(response.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to load users. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Handle opening the modal to update user eligibility
  const handleUpdateEligibility = (user) => {
    setSelectedUser(user);
    setDuesCleared(user.duesCleared);
    setShowModal(true);
  };

  // Handle closing the modal
  const handleModalClose = () => {
    setShowModal(false);
    setSelectedUser(null);
  };

  // Handle submitting the eligibility update
  const handleSubmitEligibility = async () => {
    try {
      await userAPI.updateUserEligibility(selectedUser._id, { duesCleared });
      
      // Update the user in the local state
      setUsers(users.map(user => 
        user._id === selectedUser._id ? { ...user, duesCleared } : user
      ));
      
      handleModalClose();
    } catch (err) {
      console.error('Error updating user eligibility:', err);
      setError('Failed to update user eligibility. Please try again.');
    }
  };

  // Filter users based on search term, role, and department
  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = filterRole === 'all' || user.role === filterRole;
    
    const matchesDepartment = 
      filterDepartment === 'all' || 
      (user.department && user.department === filterDepartment);
    
    return matchesSearch && matchesRole && matchesDepartment;
  });

  // Get unique departments for filter dropdown
  const departments = [...new Set(users
    .filter(user => user.department)
    .map(user => user.department))];

  return (
    <Container fluid className="py-4">
      <Row className="mb-4">
        <Col>
          <h2 className="mb-4">User Management</h2>
          
          {error && <Alert variant="danger">{error}</Alert>}
          
          <Card>
            <Card.Header>
              <Row>
                <Col md={3}>
                  <Form.Group>
                    <Form.Control 
                      type="text" 
                      placeholder="Search by name or email"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </Form.Group>
                </Col>
                <Col md={3}>
                  <Form.Group>
                    <Form.Select 
                      value={filterRole}
                      onChange={(e) => setFilterRole(e.target.value)}
                    >
                      <option value="all">All Roles</option>
                      <option value="student">Students</option>
                      <option value="admin">Admins</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={3}>
                  <Form.Group>
                    <Form.Select 
                      value={filterDepartment}
                      onChange={(e) => setFilterDepartment(e.target.value)}
                      disabled={departments.length === 0}
                    >
                      <option value="all">All Departments</option>
                      {departments.map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={3} className="text-end">
                  <Button 
                    variant="primary" 
                    onClick={fetchUsers}
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Spinner
                          as="span"
                          animation="border"
                          size="sm"
                          role="status"
                          aria-hidden="true"
                        />
                        <span className="ms-2">Loading...</span>
                      </>
                    ) : (
                      'Refresh'
                    )}
                  </Button>
                </Col>
              </Row>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <div className="text-center py-5">
                  <Spinner animation="border" />
                </div>
              ) : filteredUsers.length === 0 ? (
                <Alert variant="info">No users found matching the criteria.</Alert>
              ) : (
                <Table responsive hover>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Department</th>
                      <th>Semester</th>
                      <th>Dues Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map(user => (
                      <tr key={user._id}>
                        <td>{user.name}</td>
                        <td>{user.email}</td>
                        <td>
                          <Badge bg={user.role === 'admin' ? 'danger' : 'primary'}>
                            {user.role}
                          </Badge>
                        </td>
                        <td>{user.department || '-'}</td>
                        <td>{user.semester || '-'}</td>
                        <td>
                          {user.role === 'student' ? (
                            <Badge bg={user.duesCleared ? 'success' : 'warning'}>
                              {user.duesCleared ? 'Cleared' : 'Pending'}
                            </Badge>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td>
                          {user.role === 'student' && (
                            <Button 
                              variant="outline-primary" 
                              size="sm"
                              onClick={() => handleUpdateEligibility(user)}
                            >
                              Update Eligibility
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Modal for updating eligibility */}
      <Modal show={showModal} onHide={handleModalClose}>
        <Modal.Header closeButton>
          <Modal.Title>Update Eligibility Status</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedUser && (
            <>
              <p><strong>Student:</strong> {selectedUser.name}</p>
              <p><strong>Email:</strong> {selectedUser.email}</p>
              <p><strong>Department:</strong> {selectedUser.department}</p>
              <p><strong>Semester:</strong> {selectedUser.semester}</p>
              
              <Form.Group className="mb-3">
                <Form.Label>Dues Status</Form.Label>
                <Form.Select 
                  value={duesCleared.toString()}
                  onChange={(e) => setDuesCleared(e.target.value === 'true')}
                >
                  <option value="true">Cleared</option>
                  <option value="false">Pending</option>
                </Form.Select>
              </Form.Group>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleModalClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmitEligibility}>
            Update Status
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default UserManagement;