import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import { useAuth } from '../../context/AuthContext';

const Layout = ({ children }) => {
  const { user } = useAuth();

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <div className="flex-grow-1">
        {user ? (
          <Container fluid className="p-0">
            <Row className="g-0">
              <Col md={3} lg={2} className="d-md-block d-none">
                <Sidebar />
              </Col>
              <Col md={9} lg={10} className="p-3">
                {children}
              </Col>
            </Row>
          </Container>
        ) : (
          <Container className="py-4">{children}</Container>
        )}
      </div>
    </div>
  );
};

export default Layout;