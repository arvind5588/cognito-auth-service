const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 Setting up environment configuration...\n');

// Helper function to validate AWS CLI
function checkAwsCli() {
  try {
    execSync('aws --version', { stdio: 'ignore' });
    return true;
  } catch (error) {
    console.error('❌ AWS CLI not found. Please install AWS CLI first.');
    console.log('   Visit: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html');
    return false;
  }
}

// Helper function to validate Serverless Framework
function checkServerless() {
  try {
    execSync('serverless --version', { stdio: 'ignore' });
    return true;
  } catch (error) {
    console.error('❌ Serverless Framework not found. Please install it first.');
    console.log('   Run: npm install -g serverless');
    return false;
  }
}

// Helper function to check if service is deployed
function checkDeployment() {
  try {
    execSync('serverless info', { stdio: 'ignore' });
    return true;
  } catch (error) {
    return false;
  }
}

try {
  // Pre-flight checks
  console.log('🔍 Running pre-flight checks...');
  
  if (!checkAwsCli()) {
    process.exit(1);
  }
  
  if (!checkServerless()) {
    process.exit(1);
  }
  
  if (!checkDeployment()) {
    throw new Error('Service not deployed. Please run "npm run deploy" first.');
  }
  
  console.log('✅ Pre-flight checks passed\n');
  
  // Get CloudFormation stack outputs
  console.log('📡 Fetching CloudFormation outputs...');
  const stackInfo = execSync('serverless info --verbose', { encoding: 'utf-8' });
  
  // Parse outputs with better regex patterns
  const userPoolIdMatch = stackInfo.match(/UserPoolId:\s*([a-zA-Z0-9_-]+)/);
  const clientIdMatch = stackInfo.match(/UserPoolClientId:\s*([a-zA-Z0-9_-]+)/);
  const apiEndpointMatch = stackInfo.match(/ApiEndpoint:\s*(https?:\/\/[^\s]+)/);
  
  if (!userPoolIdMatch || !clientIdMatch) {
    throw new Error('Could not find Cognito outputs in stack info. Make sure the service is deployed successfully.');
  }
  
  const userPoolId = userPoolIdMatch[1];
  const clientId = clientIdMatch[1];
  const apiEndpoint = apiEndpointMatch ? apiEndpointMatch[1] : '';
  
  // Read existing .env or create from .env.example
  const envPath = path.join(process.cwd(), '.env');
  const envExamplePath = path.join(process.cwd(), '.env.example');
  
  let envContent = '';
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, 'utf-8');
  } else if (fs.existsSync(envExamplePath)) {
    envContent = fs.readFileSync(envExamplePath, 'utf-8');
  } else {
    envContent = `# AWS Configuration
AWS_REGION=us-east-1
AWS_ACCOUNT_ID=

# Cognito Configuration
USER_POOL_ID=
CLIENT_ID=

# Application Configuration
STAGE=dev
SERVICE_NAME=cognito-auth-service

# CORS Configuration
ALLOWED_ORIGINS=*

# JWT Configuration
JWT_ISSUER=
`;
  }
  
  // Validate extracted values
  if (!userPoolId || userPoolId.length < 10) {
    throw new Error('Invalid User Pool ID extracted from stack info');
  }
  
  if (!clientId || clientId.length < 10) {
    throw new Error('Invalid Client ID extracted from stack info');
  }
  
  // Update environment variables with validation
  envContent = envContent.replace(/USER_POOL_ID=.*/, `USER_POOL_ID=${userPoolId}`);
  envContent = envContent.replace(/CLIENT_ID=.*/, `CLIENT_ID=${clientId}`);
  
  // Update API endpoint if available
  if (apiEndpoint) {
    envContent = envContent.replace(/API_ENDPOINT=.*/, `API_ENDPOINT=${apiEndpoint}`);
  }
  
  // Update JWT_ISSUER if not set
  if (!envContent.includes('JWT_ISSUER=https://')) {
    const region = process.env.AWS_REGION || 'us-east-1';
    const jwtIssuer = `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`;
    envContent = envContent.replace(
      /JWT_ISSUER=.*/,
      `JWT_ISSUER=${jwtIssuer}`
    );
  }
  
  // Write updated .env file with backup
  const backupPath = `${envPath}.backup.${Date.now()}`;
  if (fs.existsSync(envPath)) {
    fs.copyFileSync(envPath, backupPath);
    console.log(`💾 Backup created: ${backupPath}`);
  }
  
  fs.writeFileSync(envPath, envContent);
  
  console.log('✅ Environment file updated successfully!\n');
  console.log('📋 Configuration:');
  console.log(`   USER_POOL_ID: ${userPoolId}`);
  console.log(`   CLIENT_ID: ${clientId}`);
  if (apiEndpoint) {
    console.log(`   API_ENDPOINT: ${apiEndpoint}`);
  }
  console.log('\n💡 Your .env file has been updated with the Cognito details.');
  console.log('   You can now test your endpoints or deploy updates.\n');
  
  // Suggest next steps
  console.log('🚀 Next steps:');
  console.log('   1. Test your API: npm run test');
  console.log('   2. View logs: npm run logs:login');
  console.log('   3. Deploy updates: npm run deploy\n');
  
} catch (error) {
  console.error('❌ Error setting up environment:', error.message);
  
  // Provide specific troubleshooting based on error type
  if (error.message.includes('not deployed')) {
    console.log('\n💡 Service not deployed. Please run:');
    console.log('   npm run deploy');
  } else if (error.message.includes('AWS CLI')) {
    console.log('\n💡 AWS CLI issue. Please check:');
    console.log('   1. AWS CLI is installed');
    console.log('   2. AWS credentials are configured');
    console.log('   3. You have proper permissions');
  } else if (error.message.includes('Serverless')) {
    console.log('\n💡 Serverless Framework issue. Please check:');
    console.log('   1. Serverless Framework is installed globally');
    console.log('   2. You are in the correct directory');
  } else {
    console.log('\n💡 Troubleshooting steps:');
    console.log('   1. Ensure service is deployed: npm run deploy');
    console.log('   2. Check AWS credentials: aws sts get-caller-identity');
    console.log('   3. Verify stack exists: serverless info');
  }
  
  console.log('');
  process.exit(1);
}