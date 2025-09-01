# Website Security Monitoring Dashboard

A comprehensive Next.js application for monitoring websites for suspicious keywords and content.

## Features

### 1. Manual Domain Checking
- Enter any website domain to perform an immediate security check
- Searches for suspicious keywords using Google via SearchAPI.io
- Results are displayed in real-time

### 2. Keyword Management
- Default keywords: ["judol", "slot", "casino", "poker", "judi online", "togel"]
- Add custom keywords through the dashboard
- Remove keywords as needed
- All keywords are stored in the database

### 3. Auto-Monitoring
- Add domains to automatic monitoring list
- Configurable refresh intervals (1, 3, 6, 12, or 24 hours)
- Automatic checks run in the background
- Results are stored in the database

### 4. Telegram Notifications
- Configure Telegram bot token and chat ID
- Automatic notifications when suspicious content is found
- HTML-formatted messages with detailed information

### 5. Results History
- View last 50 monitoring results
- Sortable table with timestamp, domain, keyword, title, link, and snippet
- Results persist in the database

### 6. Configuration Management
- Clean, modern configuration interface
- Store API keys securely in the database
- Enable/disable auto-refresh functionality
- Configure monitoring intervals

## Setup Instructions

### 1. Prerequisites
- Node.js 18+ installed
- SearchAPI.io account and API key
- Telegram bot token and chat ID (optional)

### 2. Configuration
1. Click the "Configuration" button in the top-right corner
2. Enter your SearchAPI.io key
3. (Optional) Enter Telegram bot token and chat ID for notifications
4. Enable auto-refresh if desired
5. Set your preferred refresh interval
6. Click "Save Configuration"

### 3. Adding Keywords
1. Go to the "Monitoring" tab
2. In the "Keywords to Monitor" section, enter a new keyword
3. Press Enter or click the "+" button
4. Keywords are immediately saved to the database

### 4. Manual Checking
1. Enter a domain in the "Website Domain" field
2. Click "Run Check Now"
3. Results will appear in the "Results History" tab

### 5. Auto-Monitoring Setup
1. Enter a domain in the "Website Domain" field
2. Click "Add to Auto-Monitor"
3. The domain will be added to your monitoring list
4. Ensure auto-refresh is enabled in configuration

## API Endpoints

### Configuration
- `GET /api/config` - Get current configuration
- `POST /api/config` - Save configuration

### Keywords
- `GET /api/keywords` - Get all active keywords
- `POST /api/keywords` - Add new keyword
- `DELETE /api/keywords?id={id}` - Remove keyword

### Domains
- `GET /api/domains` - Get all monitored domains
- `POST /api/domains` - Add domain to monitoring
- `DELETE /api/domains?id={id}` - Remove domain from monitoring

### Checking
- `POST /api/check` - Run manual check
- `POST /api/auto-refresh` - Run auto-check on all monitored domains

### Results
- `GET /api/results?limit=50&offset=0` - Get monitoring results

### Initialization
- `POST /api/init` - Initialize default keywords

## Database Schema

### MonitoringResult
- Stores individual search results
- Includes domain, keyword, title, link, snippet, and timestamp

### MonitoringConfig
- Stores configuration settings
- Includes Telegram credentials, API keys, and refresh settings

### MonitoringKeyword
- Stores keywords to monitor
- Can be activated/deactivated

### MonitoredDomain
- Stores domains for auto-monitoring
- Can be activated/deactivated

## Security Features

- All API keys and sensitive data are stored in the database
- No client-side storage of sensitive information
- Secure API endpoints with proper error handling
- Input validation on all endpoints

## Troubleshooting

### Common Issues

1. **SearchAPI.io Errors**
   - Ensure your API key is valid and has credits
   - Check the SearchAPI.io documentation for rate limits

2. **Telegram Notifications Not Working**
   - Verify your bot token is correct
   - Ensure your chat ID is valid
   - Check that your bot can send messages to the chat

3. **Auto-Refresh Not Running**
   - Ensure auto-refresh is enabled in configuration
   - Verify you have domains added to auto-monitoring
   - Check that your SearchAPI.io key is configured

4. **Database Issues**
   - Ensure the database file exists and is writable
   - Check Prisma schema is properly synced

## Deployment

The application is ready for deployment on any platform that supports Node.js:
- Vercel (recommended)
- Netlify
- AWS
- DigitalOcean
- Any VPS with Node.js

For production deployment, ensure you:
1. Set up environment variables for database URL
2. Configure your SearchAPI.io key
3. Set up Telegram notifications if desired
4. Consider setting up a cron job for auto-refresh if needed

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review the API endpoint documentation
3. Verify your configuration settings
4. Check browser console for errors