# Digital Employee Agent

A local, autonomous AI agent with computer control capabilities, omnichannel communication, and intelligent task automation.

## 🤖 Features

### Core Capabilities
- **Computer Control**: Read/write files, launch browsers, automate tasks
- **Omnichannel Communication**: WhatsApp, Telegram, and voice call integration
- **Voice-to-Task**: Accept phone calls and convert speech to actionable tasks
- **Persistent Memory**: Local Markdown-based memory system
- **Self-Improving**: Dynamic skill creation and learning
- **Proactive Monitoring**: Heartbeat system for email, websites, and files

### Communication Channels
- **WhatsApp Bot**: Control the agent via WhatsApp messages
- **Telegram Bot**: Send commands through Telegram
- **Voice Calls**: Accept phone calls and process voice commands
- **CRM Integration**: Seamless connection with web-based CRM system

### Automation Features
- **Browser Automation**: Web scraping, form filling, website monitoring
- **Email Processing**: Automatic email parsing and task creation
- **File System Monitoring**: Watch for file changes and trigger actions
- **Task Queue Management**: Intelligent task prioritization and execution

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- OpenAI API key
- Telegram Bot Token (optional)
- Twilio Account (for voice features, optional)

### Installation

1. **Clone and Install**
   ```bash
   cd local-agent
   npm install
   ```

2. **Configure Environment**
   ```bash
   cp .env.example .env
   # Edit .env with your API keys and settings
   ```

3. **Start the Agent**
   ```bash
   npm start
   ```

### Configuration

Edit the `.env` file with your settings:

```env
# Required
OPENAI_API_KEY=your_openai_api_key_here

# Optional Communication Channels
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
TWILIO_ACCOUNT_SID=your_twilio_account_sid_here
TWILIO_AUTH_TOKEN=your_twilio_auth_token_here

# CRM Integration
CRM_ENABLED=true
CRM_BASE_URL=http://localhost:3000
CRM_API_KEY=your_crm_api_key_here
```

## 📱 Usage

### WhatsApp Commands
Send messages to your connected WhatsApp:
- `"Create work order for AC repair at 123 Main St"`
- `"Check my email for new service requests"`
- `"Monitor website example.com for changes"`

### Telegram Commands
Use your Telegram bot:
- `/task Create invoice for customer John Doe`
- `/status` - Get agent status
- `/help` - List available commands

### Voice Commands
Call your Twilio number:
- "Create a work order for plumbing repair"
- "Check if there are any urgent tasks"
- "Send a message to the team"

### File System Integration
The agent monitors specified directories and can:
- Process new files automatically
- Trigger tasks when files change
- Organize and manage documents

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Digital Employee Agent                    │
├─────────────────────────────────────────────────────────────┤
│  Core Agent (agent.js)                                     │
│  ├── AI Engine (OpenAI GPT-4)                              │
│  ├── Task Manager (Queue & Processing)                     │
│  ├── Memory System (Markdown Files)                        │
│  └── Skill Manager (Dynamic Code Generation)               │
├─────────────────────────────────────────────────────────────┤
│  Communication Layer                                        │
│  ├── WhatsApp Bot (whatsapp-web.js)                       │
│  ├── Telegram Bot (node-telegram-bot-api)                 │
│  └── Voice Handler (Twilio + Speech-to-Text)              │
├─────────────────────────────────────────────────────────────┤
│  Automation Layer                                          │
│  ├── Browser Controller (Puppeteer)                       │
│  ├── File System Monitor (chokidar)                       │
│  └── Email Monitor (IMAP)                                 │
├─────────────────────────────────────────────────────────────┤
│  Integration Layer                                          │
│  └── CRM Connector (REST API + WebSocket)                 │
└─────────────────────────────────────────────────────────────┘
```

## 📂 Project Structure

```
local-agent/
├── src/
│   ├── core/
│   │   ├── agent.js              # Main agent orchestrator
│   │   └── ai-engine.js          # AI processing engine
│   ├── communication/
│   │   ├── whatsapp-bot.js       # WhatsApp integration
│   │   ├── telegram-bot.js       # Telegram integration
│   │   └── message-parser.js     # Message parsing logic
│   ├── voice/
│   │   ├── call-handler.js       # Phone call management
│   │   ├── speech-to-text.js     # Voice transcription
│   │   └── task-extractor.js     # Voice command parsing
│   ├── automation/
│   │   ├── browser-controller.js # Web automation
│   │   ├── web-scraper.js        # Data extraction
│   │   └── form-filler.js        # Form automation
│   ├── monitoring/
│   │   ├── heartbeat-scheduler.js # Proactive monitoring
│   │   ├── email-monitor.js      # Email checking
│   │   └── file-watcher.js       # File system monitoring
│   ├── tasks/
│   │   └── queue-manager.js      # Task queue management
│   ├── memory/
│   │   └── markdown-memory.js    # Persistent memory system
│   ├── skills/
│   │   └── skill-manager.js      # Dynamic skill creation
│   ├── integration/
│   │   └── crm-connector.js      # CRM integration
│   └── utils/
│       └── logger.js             # Logging system
├── memory/                       # Persistent memory storage
├── tasks/                        # Task storage
├── skills/                       # Generated skills
├── logs/                         # Application logs
└── package.json
```

## 🔧 Development

### Running in Development Mode
```bash
npm run dev
```

### Building for Production
```bash
npm run build
```

### Running Tests
```bash
npm test
```

## 🔒 Security

- **Encrypted Storage**: Sensitive data is encrypted at rest
- **Access Control**: IP-based restrictions and user authentication
- **Sandboxed Execution**: Skills run in isolated environments
- **Audit Logging**: All actions are logged for security review

## 🤝 Integration with Web CRM

The Digital Employee Agent seamlessly integrates with the web-based CRM system:

- **Bidirectional Sync**: Tasks created in agent appear in CRM dashboard
- **Real-time Updates**: Status changes sync instantly between systems
- **Unified Workflow**: Voice commands create CRM work orders automatically
- **Shared Memory**: Both systems access the same data and preferences

## 📊 Monitoring & Analytics

- **Task Performance**: Track completion rates and execution times
- **Communication Stats**: Monitor message volumes and response times
- **System Health**: CPU, memory, and disk usage monitoring
- **Error Tracking**: Comprehensive error logging and alerting

## 🛠️ Troubleshooting

### Common Issues

1. **WhatsApp Connection Failed**
   - Ensure QR code is scanned properly
   - Check internet connection
   - Verify session files are not corrupted

2. **Telegram Bot Not Responding**
   - Verify bot token is correct
   - Check if bot is added to allowed users list
   - Ensure bot has proper permissions

3. **Voice Calls Not Working**
   - Verify Twilio credentials
   - Check phone number format
   - Ensure webhook URLs are accessible

4. **Tasks Not Executing**
   - Check OpenAI API key and quota
   - Verify task queue is not paused
   - Review error logs for specific issues

### Logs Location
- Application logs: `./logs/agent.log`
- Error logs: `./logs/error.log`
- Task logs: `./tasks/*/`

## 📈 Performance Optimization

- **Memory Management**: Automatic cleanup of old tasks and memories
- **Task Prioritization**: Intelligent queue management
- **Resource Monitoring**: Automatic scaling based on workload
- **Caching**: Efficient memory caching for frequently accessed data

## 🔄 Updates & Maintenance

- **Auto-Updates**: Agent can update itself when new versions are available
- **Backup System**: Automatic backup of memories and configurations
- **Health Checks**: Self-diagnostic capabilities
- **Maintenance Mode**: Graceful shutdown for updates

## 📞 Support

For support and questions:
- Check the logs for error details
- Review the configuration settings
- Ensure all API keys are valid and have sufficient quota
- Verify network connectivity for external services

## 🎯 Roadmap

- [ ] Multi-language support
- [ ] Advanced skill marketplace
- [ ] Mobile companion app
- [ ] Enterprise SSO integration
- [ ] Advanced analytics dashboard
- [ ] Plugin system for third-party integrations

---

**Digital Employee Agent** - Your autonomous AI assistant for complete business automation.

