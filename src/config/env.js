require('dotenv').config();

const config = {
  aws: {
    region: process.env.AWS_REGION || process.env.REGION || 'us-east-1',
    accountId: process.env.AWS_ACCOUNT_ID,
  },
  cognito: {
    userPoolId: process.env.USER_POOL_ID,
    clientId: process.env.CLIENT_ID,
  },
  app: {
    stage: process.env.STAGE || 'dev',
    serviceName: process.env.SERVICE_NAME || 'cognito-auth-service',
    isOffline: process.env.IS_OFFLINE === 'true',
  },
  cors: {
    allowedOrigins: process.env.ALLOWED_ORIGINS || '*',
  },
  jwt: {
    issuer: process.env.JWT_ISSUER || `https://cognito-idp.${process.env.AWS_REGION}.amazonaws.com/${process.env.USER_POOL_ID}`,
  },
};

// Validate required configuration
const validateConfig = () => {
  const required = [
    { key: 'cognito.userPoolId', value: config.cognito.userPoolId },
    { key: 'cognito.clientId', value: config.cognito.clientId },
    { key: 'aws.region', value: config.aws.region },
  ];

  const missing = required.filter(item => !item.value);

  if (missing.length > 0) {
    const missingKeys = missing.map(item => item.key).join(', ');
    throw new Error(`Missing required environment variables: ${missingKeys}`);
  }
};

module.exports = {
  config,
  validateConfig,
};