# Configuration Management

This document describes the configuration system for the CORS proxy server.

## Configuration Sources

The configuration system supports multiple sources with the following priority order (highest to lowest):

1. **Environment Variables** - Highest priority
2. **Configuration Files** - Medium priority  
3. **Default Values** - Lowest priority

## Configuration Files

The system will automatically load configuration from JSON files in the following order:

1. `config.json` (in the project root)
2. `config.{NODE_ENV}.json` (environment-specific config)
3. `config.json` (in the current working directory)

### Example Configuration Files

- `config.example.json` - Production configuration template
- `config.development.json` - Development environment configuration

## Environment Variables

All configuration options can be overridden using environment variables:

### Server Configuration
- `PORT` - Server port (default: 3001)
- `NODE_ENV` - Node environment (default: development)

### CORS Configuration
- `CORS_ORIGINS` - Comma-separated list of allowed origins (default: http://localhost:5173)

### Bilibili API Configuration
- `BILIBILI_API_BASE` - Base URL for Bilibili API (default: https://api.bilibili.com)
- `REQUEST_TIMEOUT` - Request timeout in milliseconds (default: 10000)

### Security Configuration
- `MAX_REQUEST_SIZE` - Maximum request body size (default: 1mb)
- `MAX_URL_LENGTH` - Maximum URL length (default: 2048)
- `RATE_LIMIT_WINDOW_MS` - Rate limiting window in milliseconds (default: 900000)
- `RATE_LIMIT_MAX_REQUESTS` - Maximum requests per window (default: 100)
- `ALLOWED_DOMAINS` - Comma-separated list of allowed domains (optional)

### Logging Configuration
- `LOG_LEVEL` - Logging level: error, warn, info, debug (default: info)

### Health Check Configuration
- `HEALTH_CHECK_CACHE_MS` - Health check cache duration in milliseconds (default: 30000)
- `HEALTH_CHECK_TIMEOUT` - Health check timeout in milliseconds (default: 5000)

### Process Management Configuration
- `GRACEFUL_SHUTDOWN_TIMEOUT` - Graceful shutdown timeout in milliseconds (default: 10000)

## Configuration Validation

The system performs comprehensive validation of all configuration values:

- **Port**: Must be between 1-65535
- **Environment**: Must be one of: development, production, test
- **URLs**: Must be valid HTTP/HTTPS URLs
- **Timeouts**: Must be within reasonable ranges
- **Arrays**: Must be properly formatted arrays
- **Log Level**: Must be one of: error, warn, info, debug

If validation fails, the server will exit with an error message listing all validation issues.

## Configuration Summary

When the server starts (except in test mode), it will print a configuration summary showing:

- Environment
- Port
- Number of CORS origins configured
- Bilibili API base URL
- Request timeout
- Rate limiting settings
- Log level
- Domain restriction status

## Usage Examples

### Using Environment Variables

```bash
# Set environment variables
export PORT=8080
export NODE_ENV=production
export CORS_ORIGINS="https://example.com,https://www.example.com"
export LOG_LEVEL=debug

# Start the server
npm start
```

### Using Configuration Files

Create a `config.production.json` file:

```json
{
  "port": 8080,
  "corsOrigins": [
    "https://example.com",
    "https://www.example.com"
  ],
  "logLevel": "info",
  "rateLimitMaxRequests": 200
}
```

Then start with:

```bash
NODE_ENV=production npm start
```

### Mixed Configuration

You can combine configuration files with environment variables. Environment variables will override file settings:

```bash
# Use config.production.json but override the port
NODE_ENV=production PORT=9000 npm start
```

## Best Practices

1. **Use configuration files for base settings** - Store common settings in environment-specific config files
2. **Use environment variables for secrets and deployment-specific values** - Override sensitive or deployment-specific settings with environment variables
3. **Validate your configuration** - The system will validate all settings and report errors clearly
4. **Use the configuration summary** - Check the startup summary to ensure your configuration is loaded correctly
5. **Keep sensitive data in environment variables** - Don't commit sensitive configuration to version control

## Troubleshooting

### Configuration Not Loading

1. Check that your configuration file is valid JSON
2. Verify the file is in the correct location
3. Check the startup logs for configuration loading messages
4. Ensure environment variables are properly set

### Validation Errors

1. Read the validation error messages carefully
2. Check that all values are within the specified ranges
3. Verify that URLs are properly formatted
4. Ensure arrays are properly formatted (comma-separated for environment variables)

### Environment Variables Not Working

1. Verify environment variables are exported properly
2. Check for typos in variable names
3. Ensure values are properly formatted (especially arrays and numbers)
4. Use the configuration summary to verify values are loaded correctly