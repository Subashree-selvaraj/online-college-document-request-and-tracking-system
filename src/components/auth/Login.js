import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { useAuth } from '../../context/AuthContext';
import { Container, Row, Col, Card, Button, Alert, ToggleButton, ButtonGroup } from 'react-bootstrap';

// Validation schema
const LoginSchema = Yup.object().shape({
  email: Yup.string()
    .email('Invalid email address')
    .required('Email is required'),
  password: Yup.string()
    .required('Password is required')
    .min(6, 'Password must be at least 6 characters'),
});

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loginError, setLoginError] = useState('');
  const [selectedRole, setSelectedRole] = useState('student');

  const handleSubmit = async (values, { setSubmitting }) => {
    try {
      setLoginError('');
      // Add the selected role to the login credentials
      const loginData = { ...values, role: selectedRole };
      const user = await login(loginData);
      
      // Redirect based on user role
      if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/student/dashboard');
      }
    } catch (error) {
      console.error('Login error:', error);
      
      // For development purposes, create a mock login if the backend is not fully implemented
      if (process.env.NODE_ENV === 'development') {
        console.log('Using mock login for development');
        
        // Create a mock token with user data
        const mockUser = {
          _id: '123456',
          name: values.email.split('@')[0],
          email: values.email,
          role: selectedRole
        };
        
        // Create a mock token that expires in 1 day
        const mockToken = btoa(JSON.stringify({
          ...mockUser,
          exp: Math.floor(Date.now() / 1000) + 86400
        }));
        
        // Save the mock token
        localStorage.setItem('token', mockToken);
        
        // Redirect based on role
        if (selectedRole === 'admin') {
          navigate('/admin/dashboard');
        } else {
          navigate('/student/dashboard');
        }
      } else {
        setLoginError(error.response?.data?.message || 'Login failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="mt-5">
      <Row className="justify-content-center">
        <Col md={6}>
          <Card className="shadow-sm">
            <Card.Body className="p-4">
              <h2 className="text-center mb-4">Login</h2>
              
              <div className="d-flex justify-content-center mb-4">
                <ButtonGroup>
                  <ToggleButton
                    id="toggle-student"
                    type="radio"
                    variant={selectedRole === 'student' ? 'primary' : 'outline-primary'}
                    name="radio"
                    value="student"
                    checked={selectedRole === 'student'}
                    onChange={(e) => setSelectedRole(e.currentTarget.value)}
                  >
                    Student
                  </ToggleButton>
                  <ToggleButton
                    id="toggle-admin"
                    type="radio"
                    variant={selectedRole === 'admin' ? 'primary' : 'outline-primary'}
                    name="radio"
                    value="admin"
                    checked={selectedRole === 'admin'}
                    onChange={(e) => setSelectedRole(e.currentTarget.value)}
                  >
                    Admin
                  </ToggleButton>
                </ButtonGroup>
              </div>
              
              {loginError && (
                <Alert variant="danger">{loginError}</Alert>
              )}
              
              <Formik
                initialValues={{ email: '', password: '' }}
                validationSchema={LoginSchema}
                onSubmit={handleSubmit}
              >
                {({ isSubmitting }) => (
                  <Form>
                    <div className="mb-3">
                      <label htmlFor="email" className="form-label">Email</label>
                      <Field
                        type="email"
                        name="email"
                        className="form-control"
                        placeholder="Enter your email"
                      />
                      <ErrorMessage
                        name="email"
                        component="div"
                        className="text-danger mt-1"
                      />
                    </div>

                    <div className="mb-3">
                      <label htmlFor="password" className="form-label">Password</label>
                      <Field
                        type="password"
                        name="password"
                        className="form-control"
                        placeholder="Enter your password"
                      />
                      <ErrorMessage
                        name="password"
                        component="div"
                        className="text-danger mt-1"
                      />
                    </div>

                    <Button
                      variant="primary"
                      type="submit"
                      className="w-100 mt-3"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Logging in...' : 'Login'}
                    </Button>
                  </Form>
                )}
              </Formik>
              
              <div className="text-center mt-3">
                <p>
                  Please contact the administrator if you don't have an account
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Login;