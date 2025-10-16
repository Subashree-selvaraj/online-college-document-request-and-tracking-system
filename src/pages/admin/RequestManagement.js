import React, { useState, useEffect } from 'react';
import { Card, Table, Badge, Button, Form, Modal, Row, Col, Alert } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { requestsAPI } from '../../api';
import emailService from '../../utils/emailService';

const RequestManagement = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [actionType, setActionType] = useState(null); // 'approve', 'reject', 'upload', or 'view'
  const [remarks, setRemarks] = useState('');
  const [documentLink, setDocumentLink] = useState('');
  const [file, setFile] = useState(null);

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch real data from the API
        const response = await requestsAPI.getAllRequests();
        let fetchedRequests = response.data;
        
        // Process requests to ensure we have student information
        fetchedRequests = fetchedRequests.map(req => {
          // If the student data is nested in a student property (from API)
          if (req.student) {
            return {
              ...req,
              studentId: {
                _id: req.student._id,
                name: req.student.name,
                email: req.student.email,
                department: req.student.department || 'Not specified',
                semester: req.student.semester || 0,
                duesCleared: req.student.duesCleared || false
              }
            };
          }
          // If the studentId is already an object with user details
          else if (req.studentId && typeof req.studentId === 'object') {
            // Already in the correct format
            return req;
          }
          // If studentId is just an ID, create a placeholder
          else {
            return {
              ...req,
              studentId: {
                _id: req.studentId,
                name: 'Student',
                email: 'Not available',
                department: 'Not specified',
                semester: 0,
                duesCleared: false
              }
            };
          }
        });
        
        console.log('Fetched requests:', fetchedRequests);
        setRequests(fetchedRequests);
      } catch (err) {
        console.error('Error fetching requests:', err);
        setError('Failed to load requests. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, []);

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

  const handleFilterChange = (e) => {
    setFilterStatus(e.target.value);
  };

  const filteredRequests = filterStatus === 'all'
    ? requests
    : requests.filter(request => request.status === filterStatus);

  const handleAction = (request, action) => {
    setSelectedRequest(request);
    setActionType(action);
    setRemarks('');
    setDocumentLink('');
    setFile(null);
    setShowModal(true);
  };

  const handleModalClose = () => {
    setShowModal(false);
    setSelectedRequest(null);
    setActionType(null);
    setRemarks('');
    setDocumentLink('');
    setFile(null);
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleSubmitAction = async () => {
    try {
      if (!selectedRequest || !actionType) return;

      let updatedRequest = { ...selectedRequest };
      const studentEmail = selectedRequest.studentId.email;
      const studentName = selectedRequest.studentId.name;
      const documentType = selectedRequest.documentType;

      switch (actionType) {
        case 'approve':
          updatedRequest.status = 'Approved';
          updatedRequest.remarks = remarks;
          
          // Call the API to update request status
          await requestsAPI.updateRequestStatus(selectedRequest._id, {
            status: 'Approved',
            remarks: remarks
          });
          
          // Send email notification
          try {
            await emailService.sendStatusUpdateEmail(
              studentEmail,
              studentName,
              documentType,
              'Approved',
              remarks
            );
          } catch (emailErr) {
            console.error('Error sending email notification:', emailErr);
            // Continue with the process even if email fails
          }
          break;
          
        case 'reject':
          updatedRequest.status = 'Rejected';
          updatedRequest.remarks = remarks;
          
          // Call the API to update request status
          await requestsAPI.updateRequestStatus(selectedRequest._id, {
            status: 'Rejected',
            remarks: remarks
          });
          
          // Send email notification
          try {
            await emailService.sendStatusUpdateEmail(
              studentEmail,
              studentName,
              documentType,
              'Rejected',
              remarks
            );
          } catch (emailErr) {
            console.error('Error sending email notification:', emailErr);
            // Continue with the process even if email fails
          }
          break;
          
        case 'upload':
          updatedRequest.status = 'Completed';
          updatedRequest.remarks = remarks;
          updatedRequest.issuedDocLink = documentLink;
          
          // Upload document or document link
          if (file) {
            const formData = new FormData();
            formData.append('document', file);
            formData.append('remarks', remarks);
            
            await requestsAPI.uploadDocument(selectedRequest._id, formData);
          } else if (documentLink) {
            // If only a link is provided
            await requestsAPI.updateRequestStatus(selectedRequest._id, {
              status: 'Completed',
              remarks: remarks,
              issuedDocLink: documentLink
            });
          }
          
          // Send document ready email notification
          try {
            await emailService.sendDocumentReadyEmail(
              studentEmail,
              studentName,
              documentType,
              documentLink || 'Available in your student dashboard'
            );
          } catch (emailErr) {
            console.error('Error sending email notification:', emailErr);
            // Continue with the process even if email fails
          }
          break;
          
        default:
          break;
      }

      // Update the requests state with the updated request
      setRequests(requests.map(req => 
        req._id === updatedRequest._id ? updatedRequest : req
      ));

      // Close the modal
      handleModalClose();

      // In a real implementation, we would show a success message
      console.log(`Request ${actionType}d successfully`);
    } catch (err) {
      console.error(`Error ${actionType}ing request:`, err);
      setError(`Failed to ${actionType} request. Please try again.`);
    }
  };

  const renderActionButtons = (request) => {
    return (
      <>
        <Button 
          variant="outline-info" 
          size="sm" 
          className="me-2"
          onClick={() => handleAction(request, 'view')}
        >
          View Details
        </Button>
        
        {request.status === 'Pending' && (
          <>
            <Button 
              variant="outline-success" 
              size="sm" 
              className="me-2"
              onClick={() => handleAction(request, 'approve')}
            >
              Approve
            </Button>
            <Button 
              variant="outline-danger" 
              size="sm"
              onClick={() => handleAction(request, 'reject')}
            >
              Reject
            </Button>
          </>
        )}
        
        {request.status === 'Approved' && (
          <Button 
            variant="outline-primary" 
            size="sm"
            onClick={() => handleAction(request, 'upload')}
          >
            Upload Document
          </Button>
        )}
        
        {request.status === 'Completed' && request.issuedDocLink && (
          <Button 
            variant="outline-secondary" 
            size="sm"
            href={request.issuedDocLink} 
            target="_blank" 
            rel="noopener noreferrer"
          >
            View Document
          </Button>
        )}
        
        {request.status === 'Rejected' && (
          <Button 
            variant="outline-info" 
            size="sm"
            onClick={() => handleAction(request, 'approve')}
          >
            Reconsider
          </Button>
        )}
      </>
    );
  };

  const renderModalContent = () => {
    if (!selectedRequest || !actionType) return null;

    switch (actionType) {
      case 'view':
        return (
          <>
            <Modal.Header closeButton>
              <Modal.Title>Request Details</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <h5 className="mb-3">Student Information</h5>
              <Row className="mb-3">
                <Col md={6}>
                  <p><strong>Name:</strong> {selectedRequest.studentId.name}</p>
                  <p><strong>Email:</strong> {selectedRequest.studentId.email}</p>
                </Col>
                <Col md={6}>
                  <p><strong>Department:</strong> {selectedRequest.studentId.department}</p>
                  <p><strong>Semester:</strong> {selectedRequest.studentId.semester}</p>
                  <p><strong>Dues Cleared:</strong> {selectedRequest.studentId.duesCleared ? 'Yes' : 'No'}</p>
                </Col>
              </Row>
              
              <h5 className="mb-3">Request Information</h5>
              <Row className="mb-3">
                <Col md={6}>
                  <p><strong>Document Type:</strong> {selectedRequest.documentType}</p>
                  <p><strong>Status:</strong> <Badge bg={getStatusBadgeVariant(selectedRequest.status)}>{selectedRequest.status}</Badge></p>
                  <p><strong>Date Requested:</strong> {new Date(selectedRequest.createdAt).toLocaleString()}</p>
                </Col>
                <Col md={6}>
                  <p><strong>Last Updated:</strong> {new Date(selectedRequest.updatedAt).toLocaleString()}</p>
                  {selectedRequest.issuedDocLink && (
                    <p>
                      <strong>Document Link:</strong>{' '}
                      <a href={selectedRequest.issuedDocLink} target="_blank" rel="noopener noreferrer">
                        View Document
                      </a>
                    </p>
                  )}
                </Col>
              </Row>
              
              {selectedRequest.remarks && (
                <div className="mb-3">
                  <h6>Remarks:</h6>
                  <p className="p-2 bg-light border rounded">{selectedRequest.remarks}</p>
                </div>
              )}
              
              <h5 className="mb-3">Form Data</h5>
              <div className="p-3 bg-light border rounded">
                {selectedRequest.formData && Object.entries(selectedRequest.formData).map(([key, value]) => (
                  <div key={key} className="mb-2">
                    <strong>{key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}:</strong>{' '}
                    {typeof value === 'object' ? JSON.stringify(value) : value.toString()}
                  </div>
                ))}
              </div>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={handleModalClose}>
                Close
              </Button>
              {selectedRequest.status === 'Pending' && (
                <>
                  <Button variant="success" onClick={() => { handleModalClose(); handleAction(selectedRequest, 'approve'); }}>
                    Approve
                  </Button>
                  <Button variant="danger" onClick={() => { handleModalClose(); handleAction(selectedRequest, 'reject'); }}>
                    Reject
                  </Button>
                </>
              )}
              {selectedRequest.status === 'Approved' && (
                <Button variant="primary" onClick={() => { handleModalClose(); handleAction(selectedRequest, 'upload'); }}>
                  Upload Document
                </Button>
              )}
            </Modal.Footer>
          </>
        );
      case 'approve':
        return (
          <>
            <Modal.Header closeButton>
              <Modal.Title>Approve Request</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <p><strong>Student:</strong> {selectedRequest.studentId.name}</p>
              <p><strong>Document:</strong> {selectedRequest.documentType}</p>
              <Form.Group className="mb-3">
                <Form.Label>Remarks (Optional)</Form.Label>
                <Form.Control 
                  as="textarea" 
                  rows={3} 
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Add any remarks or instructions for the student"
                />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={handleModalClose}>
                Cancel
              </Button>
              <Button variant="success" onClick={handleSubmitAction}>
                Approve Request
              </Button>
            </Modal.Footer>
          </>
        );
      case 'reject':
        return (
          <>
            <Modal.Header closeButton>
              <Modal.Title>Reject Request</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <p><strong>Student:</strong> {selectedRequest.studentId.name}</p>
              <p><strong>Document:</strong> {selectedRequest.documentType}</p>
              <Form.Group className="mb-3">
                <Form.Label>Reason for Rejection</Form.Label>
                <Form.Control 
                  as="textarea" 
                  rows={3} 
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Explain why the request is being rejected"
                  required
                />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={handleModalClose}>
                Cancel
              </Button>
              <Button 
                variant="danger" 
                onClick={handleSubmitAction}
                disabled={!remarks.trim()}
              >
                Reject Request
              </Button>
            </Modal.Footer>
          </>
        );
      case 'upload':
        return (
          <>
            <Modal.Header closeButton>
              <Modal.Title>Upload Document</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <p><strong>Student:</strong> {selectedRequest.studentId.name}</p>
              <p><strong>Document:</strong> {selectedRequest.documentType}</p>
              
              <Form.Group className="mb-3">
                <Form.Label>Upload Document File</Form.Label>
                <Form.Control 
                  type="file" 
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx"
                />
                <Form.Text className="text-muted">
                  Accepted formats: PDF, DOC, DOCX
                </Form.Text>
              </Form.Group>
              
              <Form.Group className="mb-3">
                <Form.Label>Or Provide Document Link</Form.Label>
                <Form.Control 
                  type="url" 
                  value={documentLink}
                  onChange={(e) => setDocumentLink(e.target.value)}
                  placeholder="https://example.com/document.pdf"
                />
              </Form.Group>
              
              <Form.Group className="mb-3">
                <Form.Label>Remarks (Optional)</Form.Label>
                <Form.Control 
                  as="textarea" 
                  rows={3} 
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Add any remarks or instructions for the student"
                />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={handleModalClose}>
                Cancel
              </Button>
              <Button 
                variant="primary" 
                onClick={handleSubmitAction}
                disabled={!file && !documentLink.trim()}
              >
                Complete Request
              </Button>
            </Modal.Footer>
          </>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return <div className="text-center p-5">Loading requests...</div>;
  }

  return (
    <div className="request-management">
      <h2 className="mb-4">Document Request Management</h2>
      
      {error && <Alert variant="danger">{error}</Alert>}
      
      <Card className="shadow-sm mb-4">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h5 className="card-title mb-0">All Requests</h5>
            <Form.Select 
              style={{ width: 'auto' }} 
              value={filterStatus}
              onChange={handleFilterChange}
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Completed">Completed</option>
              <option value="Rejected">Rejected</option>
            </Form.Select>
          </div>
          
          {filteredRequests.length > 0 ? (
            <div className="table-responsive">
              <Table hover>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Document Type</th>
                    <th>Date Requested</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((request) => (
                    <tr key={request._id}>
                      <td>
                        <div>{request.studentId.name}</div>
                        <small className="text-muted">{request.studentId.email}</small>
                      </td>
                      <td>{request.documentType}</td>
                      <td>{new Date(request.createdAt).toLocaleDateString()}</td>
                      <td>
                        <Badge bg={getStatusBadgeVariant(request.status)}>
                          {request.status}
                        </Badge>
                      </td>
                      <td>
                        {renderActionButtons(request)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          ) : (
            <div className="text-center p-3">
              <p>No requests found with the selected filter.</p>
            </div>
          )}
        </Card.Body>
      </Card>
      
      {/* Action Modal */}
      <Modal show={showModal} onHide={handleModalClose} centered>
        {renderModalContent()}
      </Modal>
    </div>
  );
};

export default RequestManagement;