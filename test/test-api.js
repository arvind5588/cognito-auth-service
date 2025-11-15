const axios = require('axios');
require('dotenv').config();

// Configuration
const API_BASE_URL = process.env.API_ENDPOINT || 'http://localhost:3000';
const TEST_USER = {
  email: 'test@example.com',
  password: 'TestPassword123!',
  name: 'Test User'
};

// Helper function to make API calls
async function apiCall(endpoint, method = 'GET', data = null) {
  try {
    const config = {
      method,
      url: `${API_BASE_URL}/${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
      },
    };
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
      status: error.response?.status || 500
    };
  }
}

// Test functions
async function testSignup() {
  console.log('🧪 Testing signup...');
  const result = await apiCall('auth/signup', 'POST', TEST_USER);
  
  if (result.success) {
    console.log('✅ Signup successful:', result.data);
    return true;
  } else {
    console.log('❌ Signup failed:', result.error);
    return false;
  }
}

async function testLogin() {
  console.log('🧪 Testing login...');
  const result = await apiCall('auth/login', 'POST', {
    email: TEST_USER.email,
    password: TEST_USER.password
  });
  
  if (result.success) {
    console.log('✅ Login successful:', result.data);
    return result.data.tokens;
  } else {
    console.log('❌ Login failed:', result.error);
    return null;
  }
}

async function testRefreshToken(refreshToken) {
  console.log('🧪 Testing token refresh...');
  const result = await apiCall('auth/refresh', 'POST', {
    refreshToken
  });
  
  if (result.success) {
    console.log('✅ Token refresh successful:', result.data);
    return result.data.tokens;
  } else {
    console.log('❌ Token refresh failed:', result.error);
    return null;
  }
}

async function testVerifyToken(accessToken) {
  console.log('🧪 Testing token verification...');
  const result = await apiCall('auth/verify', 'POST', {
    token: accessToken
  });
  
  if (result.success) {
    console.log('✅ Token verification successful:', result.data);
    return true;
  } else {
    console.log('❌ Token verification failed:', result.error);
    return false;
  }
}

// Main test runner
async function runTests() {
  console.log('🚀 Starting API tests...\n');
  console.log(`📍 API Base URL: ${API_BASE_URL}\n`);
  
  try {
    // Test signup
    const signupSuccess = await testSignup();
    console.log('');
    
    // Test login
    const tokens = await testLogin();
    console.log('');
    
    if (!tokens) {
      console.log('❌ Cannot continue tests without valid tokens');
      return;
    }
    
    // Test token refresh
    const newTokens = await testRefreshToken(tokens.refreshToken);
    console.log('');
    
    // Test token verification
    const verifySuccess = await testVerifyToken(tokens.accessToken);
    console.log('');
    
    // Summary
    console.log('📊 Test Summary:');
    console.log(`   Signup: ${signupSuccess ? '✅' : '❌'}`);
    console.log(`   Login: ${tokens ? '✅' : '❌'}`);
    console.log(`   Token Refresh: ${newTokens ? '✅' : '❌'}`);
    console.log(`   Token Verification: ${verifySuccess ? '✅' : '❌'}`);
    
  } catch (error) {
    console.error('💥 Test runner error:', error.message);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests();
}

module.exports = {
  runTests,
  testSignup,
  testLogin,
  testRefreshToken,
  testVerifyToken
};
