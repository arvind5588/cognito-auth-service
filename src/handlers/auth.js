const {
  CognitoIdentityProviderClient,
  SignUpCommand,
  InitiateAuthCommand,
  AdminInitiateAuthCommand,
  GetUserCommand,
} = require('@aws-sdk/client-cognito-identity-provider');
const jwt = require('jsonwebtoken');
const jwkToPem = require('jwk-to-pem');
const axios = require('axios');
const { config, validateConfig } = require('../config/env');

// Validate configuration on load
validateConfig();

const client = new CognitoIdentityProviderClient({ region: config.aws.region });

// Cache for JWKs
let jwks = null;

// Helper function to get JWKs
async function getJWKs() {
  if (jwks) return jwks;
  
  const url = `https://cognito-idp.${config.aws.region}.amazonaws.com/${config.cognito.userPoolId}/.well-known/jwks.json`;
  const response = await axios.get(url);
  jwks = response.data;
  return jwks;
}

// Helper function to verify JWT token
async function verifyJWT(token) {
  try {
    const decodedToken = jwt.decode(token, { complete: true });
    if (!decodedToken) {
      throw new Error('Invalid token');
    }

    const jwksData = await getJWKs();
    const key = jwksData.keys.find(k => k.kid === decodedToken.header.kid);
    
    if (!key) {
      throw new Error('Public key not found');
    }

    const pem = jwkToPem(key);
    return jwt.verify(token, pem, { algorithms: ['RS256'] });
  } catch (err) {
    throw new Error(`Token verification failed: ${err.message}`);
  }
}

// Response helper
const response = (statusCode, body) => ({
  statusCode,
  headers: {
    'Access-Control-Allow-Origin': config.cors.allowedOrigins,
    'Access-Control-Allow-Credentials': true,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(body),
});

// Signup Handler
module.exports.signup = async (event) => {
  try {
    const { email, password, name } = JSON.parse(event.body);

    if (!email || !password || !name) {
      return response(400, { error: 'Email, password, and name are required' });
    }

    const params = {
      ClientId: config.cognito.clientId,
      Username: email,
      Password: password,
      UserAttributes: [
        { Name: 'email', Value: email },
        { Name: 'name', Value: name },
      ],
    };

    const command = new SignUpCommand(params);
    const result = await client.send(command);

    return response(200, {
      message: 'User registered successfully',
      userSub: result.UserSub,
      userConfirmed: result.UserConfirmed,
    });
  } catch (err) {
    console.error('Signup error:', err);
    return response(500, {
      error: err.message || 'Failed to register user',
    });
  }
};

// Login Handler
module.exports.login = async (event) => {
  try {
    const { email, password } = JSON.parse(event.body);

    if (!email || !password) {
      return response(400, { error: 'Email and password are required' });
    }

    const params = {
      AuthFlow: 'ADMIN_NO_SRP_AUTH',
      UserPoolId: config.cognito.userPoolId,
      ClientId: config.cognito.clientId,
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password,
      },
    };

    const command = new AdminInitiateAuthCommand(params);
    const result = await client.send(command);

    return response(200, {
      message: 'Login successful',
      tokens: {
        accessToken: result.AuthenticationResult.AccessToken,
        idToken: result.AuthenticationResult.IdToken,
        refreshToken: result.AuthenticationResult.RefreshToken,
        expiresIn: result.AuthenticationResult.ExpiresIn,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    
    if (err.name === 'NotAuthorizedException') {
      return response(401, { error: 'Invalid email or password' });
    }
    
    if (err.name === 'UserNotConfirmedException') {
      return response(403, { error: 'User email not confirmed' });
    }

    return response(500, {
      error: err.message || 'Failed to login',
    });
  }
};

// Refresh Token Handler
module.exports.refreshToken = async (event) => {
  try {
    const { refreshToken } = JSON.parse(event.body);

    if (!refreshToken) {
      return response(400, { error: 'Refresh token is required' });
    }

    const params = {
      AuthFlow: 'REFRESH_TOKEN_AUTH',
      ClientId: config.cognito.clientId,
      AuthParameters: {
        REFRESH_TOKEN: refreshToken,
      },
    };

    const command = new InitiateAuthCommand(params);
    const result = await client.send(command);

    return response(200, {
      message: 'Token refreshed successfully',
      tokens: {
        accessToken: result.AuthenticationResult.AccessToken,
        idToken: result.AuthenticationResult.IdToken,
        expiresIn: result.AuthenticationResult.ExpiresIn,
      },
    });
  } catch (err) {
    console.error('Refresh token error:', err);
    return response(401, {
      error: err.message || 'Failed to refresh token',
    });
  }
};

// Verify Token Handler
module.exports.verifyToken = async (event) => {
  try {
    const { token } = JSON.parse(event.body);

    if (!token) {
      return response(400, { error: 'Token is required' });
    }

    const verified = await verifyJWT(token);

    return response(200, {
      message: 'Token is valid',
      user: {
        sub: verified.sub,
        email: verified.email,
        name: verified.name,
      },
    });
  } catch (err) {
    console.error('Verify token error:', err);
    return response(401, {
      error: 'Invalid or expired token',
    });
  }
};