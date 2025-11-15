# AWS Cognito Authentication Service

A complete serverless authentication service using AWS Cognito, Lambda, and Node.js with environment variable configuration.

## Features

- ✅ User signup with email verification
- ✅ User login with JWT tokens
- ✅ Token refresh mechanism
- ✅ Token verification
- ✅ Secure password policies
- ✅ CORS enabled API endpoints
- ✅ Environment-based configuration with .env file
- ✅ Automatic setup script for Cognito credentials

## Prerequisites

- Node.js 18.x or later
- AWS CLI configured with appropriate credentials
- Serverless Framework installed globally

## Installation

1. **Clone or create the project directory:**
```bash
mkdir cognito-auth-service
cd cognito-auth-service
```

2. **Install dependencies:**
```bash
npm install
```

3. **Install Serverless Framework globally (if not already installed):**
```bash
npm install -g serverless
```

4. **Configure AWS credentials:**
```bash
aws configure
```

5. **Create your .env file:**
```bash
cp .env.example .env
```

Edit the `.env` file and add your AWS configuration:
```env
AWS_REGION=us-east-1
AWS_ACCOUNT_ID=your-account-id
STAGE=dev
SERVICE_NAME=cognito-auth-service
ALLOWED_ORIGINS=*
```

## Deployment

### First-time Deployment

1. **Deploy the service:**
```bash
npm run deploy
```

2. **Setup environment variables automatically:**
```bash
npm run setup:env
```

This script will automatically update your `.env` file with the User Pool ID and Client ID from the deployment.

3. **Deploy again to apply the environment variables:**
```bash
npm run deploy
```

### Subsequent Deployments

For production deployment:
```bash
npm run deploy:prod
```

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
# AWS Configuration
AWS_REGION=us-east-1
AWS_ACCOUNT_ID=123456789012

# Cognito Configuration (auto-populated after first deployment)
USER_POOL_ID=us-east-1_xxxxxxxxx
CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx

# Application Configuration
STAGE=dev
SERVICE_NAME=cognito-auth-service

# CORS Configuration
ALLOWED_ORIGINS=*

# JWT Configuration (auto-generated)
JWT_ISSUER=https://cognito-idp.us-east-1.amazonaws.com/us-east-1_xxxxxxxxx
```

**Note:** The `USER_POOL_ID`, `CLIENT_ID`, and `JWT_ISSUER` will be automatically populated after running `npm run setup:env`.

## Project Structure

```
.
├── src/
│   ├── config/
│   │   └── env.js              # Environment configuration loader
│   └── handlers/
│       └── auth.js              # Authentication handlers
├── scripts/
│   └── setup-env.js            # Post-deployment setup script
├── .env                        # Environment variables (not in git)
├── .env.example               # Environment variables template
├── .gitignore                 # Git ignore file
├── serverless.yml             # Serverless configuration
├── package.json              # Dependencies
└── README.md                # Documentation
```

## API Endpoints

After deployment, you'll receive an API endpoint. Use it for the following operations:

### 1. Signup
**POST** `{API_ENDPOINT}/auth/signup`

Register a new user.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "name": "John Doe"
}
```

**Response:**
```json
{
  "message": "User registered successfully",
  "userSub": "uuid",
  "userConfirmed": false
}
```

### 2. Login
**POST** `{API_ENDPOINT}/auth/login`

Authenticate user and receive JWT tokens.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "tokens": {
    "accessToken": "eyJraWQiOiJ...",
    "idToken": "eyJraWQiOiJ...",
    "refreshToken": "eyJjdHkiOiJ...",
    "expiresIn": 3600
  }
}
```

### 3. Refresh Token
**POST** `{API_ENDPOINT}/auth/refresh`

Refresh access and ID tokens using refresh token.

**Request Body:**
```json
{
  "refreshToken": "eyJjdHkiOiJ..."
}
```

**Response:**
```json
{
  "message": "Token refreshed successfully",
  "tokens": {
    "accessToken": "eyJraWQiOiJ...",
    "idToken": "eyJraWQiOiJ...",
    "expiresIn": 3600
  }
}
```

### 4. Verify Token
**POST** `{API_ENDPOINT}/auth/verify`

Verify if a token is valid.

**Request Body:**
```json
{
  "token": "eyJraWQiOiJ..."
}
```

**Response:**
```json
{
  "message": "Token is valid",
  "user": {
    "sub": "uuid",
    "email": "user@example.com",
    "name": "John Doe"
  }
}
```

## Testing with cURL

Replace `{API_ENDPOINT}` with your actual API endpoint from the deployment output.

### Signup
```bash
curl -X POST {API_ENDPOINT}/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123!",
    "name": "Test User"
  }'
```

### Login
```bash
curl -X POST {API_ENDPOINT}/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123!"
  }'
```

### Refresh Token
```bash
curl -X POST {API_ENDPOINT}/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "your-refresh-token"
  }'
```

### Verify Token
```bash
curl -X POST {API_ENDPOINT}/auth/verify \
  -H "Content-Type: application/json" \
  -d '{
    "token": "your-access-token"
  }'
```

## NPM Scripts

- `npm run deploy` - Deploy to AWS (default stage: dev)
- `npm run deploy:prod` - Deploy to production stage
- `npm run remove` - Remove all deployed resources
- `npm run logs:signup` - View signup function logs (live tail)
- `npm run logs:login` - View login function logs (live tail)
- `npm run info` - Display service information
- `npm run setup:env` - Setup environment variables after deployment

## Configuration Management

### Environment Variables Priority

The service reads configuration in the following order:
1. Environment variables from Lambda (set by Serverless)
2. Local `.env` file (for development)
3. Default values in `src/config/env.js`

### Updating Configuration

1. Update your `.env` file with new values
2. Redeploy the service: `npm run deploy`

### Multiple Stages

You can maintain different configurations for different stages:

```bash
# Deploy to dev
npm run deploy

# Deploy to prod
npm run deploy:prod
```

Create stage-specific env files if needed:
- `.env.dev`
- `.env.prod`

## Security Features

- Password requirements: min 8 chars, uppercase, lowercase, numbers, symbols
- JWT token verification with public key validation
- Email verification on signup
- Secure token refresh mechanism
- Token validity: Access/ID tokens (1 hour), Refresh token (30 days)
- CORS configuration via environment variables
- Sensitive data stored in environment variables

## Error Handling

The service includes comprehensive error handling for:
- Missing required fields
- Invalid credentials
- Unconfirmed users
- Expired tokens
- Invalid tokens
- Missing environment variables

## Troubleshooting

### Missing Environment Variables Error

If you see "Missing required environment variables", ensure:
1. You've created a `.env` file from `.env.example`
2. You've run `npm run setup:env` after first deployment
3. The `.env` file contains valid `USER_POOL_ID` and `CLIENT_ID`

### User Not Confirmed Error

If you receive a "User email not confirmed" error:
1. Check your email for the verification code
2. Manually confirm the user in AWS Cognito console
3. Or implement a confirmation endpoint

### Invalid Credentials

Ensure the password meets requirements:
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one symbol

### Deployment Issues

If deployment fails:
```bash
# Check your AWS credentials
aws sts get-caller-identity

# Verify Serverless installation
serverless --version

# Check for syntax errors in serverless.yml
serverless print
```

## Local Development

For local testing without deployment:

1. Install serverless-offline plugin:
```bash
npm install --save-dev serverless-offline
```

2. Add to `serverless.yml`:
```yaml
plugins:
  - serverless-offline
```

3. Run locally:
```bash
serverless offline
```

## Monitoring and Logs

### View Logs

```bash
# View login function logs
npm run logs:login

# View signup function logs
npm run logs:signup

# View all logs for a specific function
serverless logs -f functionName -t
```

### CloudWatch Metrics

Monitor your functions in AWS CloudWatch:
- Invocation count
- Error rate
- Duration
- Throttles

## Best Practices

1. **Never commit `.env` file** - It contains sensitive credentials
2. **Use different stages** - Separate dev, staging, and production
3. **Rotate credentials regularly** - Update tokens and secrets periodically
4. **Monitor costs** - Check AWS billing for Lambda and Cognito usage
5. **Set up CloudWatch alarms** - Get notified of errors or high usage
6. **Use strong passwords** - Enforce password policies
7. **Enable MFA** - Add multi-factor authentication for production

## Production Checklist

Before deploying to production:

- [ ] Update CORS settings to specific origins (not `*`)
- [ ] Set up custom domain name
- [ ] Configure proper email sending (SES instead of Cognito default)
- [ ] Enable CloudWatch alarms
- [ ] Set up backup and disaster recovery
- [ ] Review IAM permissions (principle of least privilege)
- [ ] Enable AWS CloudTrail for audit logging
- [ ] Configure rate limiting and throttling
- [ ] Set up monitoring and alerting
- [ ] Document API endpoints
- [ ] Implement comprehensive error logging

## Environment-Specific Configuration

### Development
```env
AWS_REGION=us-east-1
STAGE=dev
ALLOWED_ORIGINS=http://localhost:3000
```

### Production
```env
AWS_REGION=us-east-1
STAGE=prod
ALLOWED_ORIGINS=https://yourdomain.com
```

## API Response Examples

### Success Response
```json
{
  "message": "Operation successful",
  "data": {
    ...
  }
}
```

### Error Response
```json
{
  "error": "Detailed error message"
}
```

## Cleanup

Remove all deployed resources:

```bash
npm run remove
```

**Warning:** This will delete the Cognito User Pool and all users. Make sure to backup data if needed.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Support

For issues and questions:
- Check the troubleshooting section
- Review AWS Cognito documentation
- Check Serverless Framework docs

## License

MIT

## Additional Resources

- [AWS Cognito Documentation](https://docs.aws.amazon.com/cognito/)
- [Serverless Framework Documentation](https://www.serverless.com/framework/docs)
- [AWS SDK for JavaScript](https://docs.aws.amazon.com/sdk-for-javascript/)
- [JWT.io - JSON Web Tokens](https://jwt.io/)

---

**Note:** Remember to keep your `.env` file secure and never commit it to version control. Use `.env.example` as a template for other developers.