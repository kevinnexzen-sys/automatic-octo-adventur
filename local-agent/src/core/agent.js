const EventEmitter = require('events');
const TaskManager = require('../tasks/queue-manager');
const MarkdownMemory = require('../memory/markdown-memory');
const WhatsAppBot = require('../communication/whatsapp-bot');
const TelegramBot = require('../communication/telegram-bot');
const VoiceHandler = require('../voice/call-handler');
const BrowserController = require('../automation/browser-controller');
const HeartbeatScheduler = require('../monitoring/heartbeat-scheduler');
const SkillManager = require('../skills/skill-manager');
const CRMConnector = require('../integration/crm-connector');
const AIEngine = require('./ai-engine');
const Logger = require('../utils/logger');

class DigitalEmployee extends EventEmitter {
  constructor() {
    super();
    this.isRunning = false;
    this.startTime = null;
    this.tasksCompleted = 0;
    this.lastActivity = null;
    
    // Initialize core components
    this.logger = new Logger('DigitalEmployee');
    this.memory = new MarkdownMemory();
    this.taskManager = new TaskManager();
    this.aiEngine = new AIEngine();
    this.skillManager = new SkillManager();
    this.crmConnector = new CRMConnector();
    
    // Communication channels
    this.whatsappBot = new WhatsAppBot();
    this.telegramBot = new TelegramBot();
    this.voiceHandler = new VoiceHandler();
    
    // Automation components
    this.browserController = new BrowserController();
    this.heartbeatScheduler = new HeartbeatScheduler();
    
    // Bind event handlers
    this.setupEventHandlers();
  }

  async initialize() {
    try {
      this.logger.info('🚀 Initializing Digital Employee Agent...');
      
      // Initialize core components
      await this.memory.initialize();
      await this.taskManager.initialize();
      await this.aiEngine.initialize();
      await this.skillManager.initialize();
      
      // Initialize communication channels
      await this.whatsappBot.initialize();
      await this.telegramBot.initialize();
      await this.voiceHandler.initialize();
      
      // Initialize automation components
      await this.browserController.initialize();
      await this.heartbeatScheduler.initialize();
      
      // Initialize CRM connection
      await this.crmConnector.initialize();
      
      this.logger.info('✅ Digital Employee Agent initialized successfully');
      this.emit('initialized');
      
      return true;
    } catch (error) {
      this.logger.error('❌ Failed to initialize Digital Employee Agent:', error);
      throw error;
    }
  }

  async start() {
    if (this.isRunning) {
      this.logger.warn('Agent is already running');
      return false;
    }

    try {
      this.logger.info('🟢 Starting Digital Employee Agent...');
      
      this.isRunning = true;
      this.startTime = new Date();
      
      // Start communication channels
      await this.whatsappBot.start();
      await this.telegramBot.start();
      await this.voiceHandler.start();
      
      // Start monitoring systems
      await this.heartbeatScheduler.start();
      
      // Start task processing
      await this.taskManager.start();
      
      // Connect to CRM
      await this.crmConnector.connect();
      
      this.logger.info('✅ Digital Employee Agent started successfully');
      this.emit('started');
      
      return true;
    } catch (error) {
      this.logger.error('❌ Failed to start Digital Employee Agent:', error);
      this.isRunning = false;
      throw error;
    }
  }

  async stop() {
    if (!this.isRunning) {
      this.logger.warn('Agent is not running');
      return false;
    }

    try {
      this.logger.info('🔴 Stopping Digital Employee Agent...');
      
      this.isRunning = false;
      
      // Stop communication channels
      await this.whatsappBot.stop();
      await this.telegramBot.stop();
      await this.voiceHandler.stop();
      
      // Stop monitoring systems
      await this.heartbeatScheduler.stop();
      
      // Stop task processing
      await this.taskManager.stop();
      
      // Disconnect from CRM
      await this.crmConnector.disconnect();
      
      this.logger.info('✅ Digital Employee Agent stopped successfully');
      this.emit('stopped');
      
      return true;
    } catch (error) {
      this.logger.error('❌ Failed to stop Digital Employee Agent:', error);
      throw error;
    }
  }

  setupEventHandlers() {
    // Task events
    this.taskManager.on('task-added', (task) => {
      this.logger.info(`📝 New task added: ${task.title}`);
      this.emit('task-added', task);
    });

    this.taskManager.on('task-completed', (task) => {
      this.tasksCompleted++;
      this.lastActivity = new Date();
      this.logger.info(`✅ Task completed: ${task.title}`);
      this.emit('task-completed', task);
    });

    this.taskManager.on('task-failed', (task, error) => {
      this.logger.error(`❌ Task failed: ${task.title}`, error);
      this.emit('task-failed', task, error);
    });

    // Communication events
    this.whatsappBot.on('message-received', async (message) => {
      await this.handleIncomingMessage('whatsapp', message);
    });

    this.telegramBot.on('message-received', async (message) => {
      await this.handleIncomingMessage('telegram', message);
    });

    this.voiceHandler.on('call-received', async (call) => {
      await this.handleIncomingCall(call);
    });

    // Monitoring events
    this.heartbeatScheduler.on('heartbeat', async (type, data) => {
      await this.handleHeartbeat(type, data);
    });

    // CRM events
    this.crmConnector.on('work-order-created', async (workOrder) => {
      await this.handleWorkOrderCreated(workOrder);
    });

    this.crmConnector.on('technician-assigned', async (assignment) => {
      await this.handleTechnicianAssigned(assignment);
    });
  }

  async handleIncomingMessage(channel, message) {
    try {
      this.logger.info(`💬 Received ${channel} message: ${message.text}`);
      
      // Parse the message using AI
      const intent = await this.aiEngine.parseIntent(message.text);
      
      // Create task based on intent
      const task = await this.createTaskFromIntent(intent, message);
      
      if (task) {
        await this.taskManager.addTask(task);
        
        // Send confirmation back to user
        const response = `✅ Task created: ${task.title}`;
        if (channel === 'whatsapp') {
          await this.whatsappBot.sendMessage(message.from, response);
        } else if (channel === 'telegram') {
          await this.telegramBot.sendMessage(message.chat.id, response);
        }
      }
      
      this.lastActivity = new Date();
    } catch (error) {
      this.logger.error(`Failed to handle ${channel} message:`, error);
    }
  }

  async handleIncomingCall(call) {
    try {
      this.logger.info(`📞 Received call from: ${call.from}`);
      
      // Convert speech to text
      const transcript = await this.voiceHandler.speechToText(call.audioStream);
      
      // Parse the transcript using AI
      const intent = await this.aiEngine.parseIntent(transcript);
      
      // Create task based on intent
      const task = await this.createTaskFromIntent(intent, { 
        source: 'voice',
        caller: call.from,
        transcript: transcript
      });
      
      if (task) {
        await this.taskManager.addTask(task);
        
        // Respond to caller
        const response = `Thank you for calling. I've created a task: ${task.title}. You'll receive updates via SMS.`;
        await this.voiceHandler.textToSpeech(call.callSid, response);
      }
      
      this.lastActivity = new Date();
    } catch (error) {
      this.logger.error('Failed to handle incoming call:', error);
    }
  }

  async handleHeartbeat(type, data) {
    try {
      this.logger.debug(`💓 Heartbeat: ${type}`);
      
      switch (type) {
        case 'email-check':
          await this.processNewEmails(data);
          break;
        case 'website-monitor':
          await this.processWebsiteChanges(data);
          break;
        case 'file-watch':
          await this.processFileChanges(data);
          break;
      }
      
      this.lastActivity = new Date();
    } catch (error) {
      this.logger.error(`Failed to handle heartbeat ${type}:`, error);
    }
  }

  async handleWorkOrderCreated(workOrder) {
    try {
      this.logger.info(`🔧 Work order created: ${workOrder.id}`);
      
      // Auto-assign technician if enabled
      if (workOrder.autoAssign) {
        const assignment = await this.aiEngine.assignTechnician(workOrder);
        if (assignment) {
          await this.crmConnector.assignTechnician(workOrder.id, assignment.technicianId);
        }
      }
      
      this.lastActivity = new Date();
    } catch (error) {
      this.logger.error('Failed to handle work order creation:', error);
    }
  }

  async handleTechnicianAssigned(assignment) {
    try {
      this.logger.info(`👷 Technician assigned: ${assignment.technicianId} to ${assignment.workOrderId}`);
      
      // Send notification to technician
      const technician = await this.crmConnector.getTechnician(assignment.technicianId);
      if (technician && technician.phone) {
        const message = `New work order assigned: ${assignment.workOrder.title} at ${assignment.workOrder.address}`;
        
        // Send via WhatsApp if available, otherwise SMS
        if (technician.whatsapp) {
          await this.whatsappBot.sendMessage(technician.whatsapp, message);
        } else {
          // TODO: Implement SMS sending
          this.logger.info(`Would send SMS to ${technician.phone}: ${message}`);
        }
      }
      
      this.lastActivity = new Date();
    } catch (error) {
      this.logger.error('Failed to handle technician assignment:', error);
    }
  }

  async createTaskFromIntent(intent, context) {
    try {
      const task = {
        id: require('uuid').v4(),
        title: intent.title || 'Untitled Task',
        description: intent.description || '',
        type: intent.type || 'general',
        priority: intent.priority || 'medium',
        source: context.source || 'unknown',
        context: context,
        createdAt: new Date(),
        status: 'pending'
      };

      // Add specific fields based on task type
      switch (intent.type) {
        case 'work-order':
          task.workOrder = {
            customer: intent.customer,
            address: intent.address,
            serviceType: intent.serviceType,
            urgency: intent.urgency
          };
          break;
        case 'browser-automation':
          task.automation = {
            url: intent.url,
            actions: intent.actions
          };
          break;
        case 'file-operation':
          task.fileOperation = {
            operation: intent.operation,
            path: intent.path,
            content: intent.content
          };
          break;
      }

      return task;
    } catch (error) {
      this.logger.error('Failed to create task from intent:', error);
      return null;
    }
  }

  async executeTask(taskId) {
    try {
      const task = await this.taskManager.getTask(taskId);
      if (!task) {
        throw new Error(`Task not found: ${taskId}`);
      }

      this.logger.info(`🚀 Executing task: ${task.title}`);

      let result;
      switch (task.type) {
        case 'work-order':
          result = await this.executeWorkOrderTask(task);
          break;
        case 'browser-automation':
          result = await this.executeBrowserTask(task);
          break;
        case 'file-operation':
          result = await this.executeFileTask(task);
          break;
        default:
          result = await this.executeGenericTask(task);
      }

      await this.taskManager.completeTask(taskId, result);
      this.lastActivity = new Date();
      
      return result;
    } catch (error) {
      this.logger.error(`Failed to execute task ${taskId}:`, error);
      await this.taskManager.failTask(taskId, error.message);
      throw error;
    }
  }

  async executeWorkOrderTask(task) {
    // Create work order in CRM
    const workOrder = await this.crmConnector.createWorkOrder(task.workOrder);
    
    // Save to memory
    await this.memory.save(`work-order-${workOrder.id}`, workOrder);
    
    return { workOrderId: workOrder.id, status: 'created' };
  }

  async executeBrowserTask(task) {
    // Execute browser automation
    const result = await this.browserController.executeActions(
      task.automation.url,
      task.automation.actions
    );
    
    return result;
  }

  async executeFileTask(task) {
    // Execute file operation
    const fs = require('fs-extra');
    const { operation, path: filePath, content } = task.fileOperation;
    
    switch (operation) {
      case 'read':
        return await fs.readFile(filePath, 'utf8');
      case 'write':
        await fs.writeFile(filePath, content);
        return { success: true, path: filePath };
      case 'delete':
        await fs.remove(filePath);
        return { success: true, deleted: filePath };
      default:
        throw new Error(`Unknown file operation: ${operation}`);
    }
  }

  async executeGenericTask(task) {
    // Try to find or create a skill for this task
    const skill = await this.skillManager.findOrCreateSkill(task);
    if (skill) {
      return await this.skillManager.executeSkill(skill.id, task);
    }
    
    // Fallback to AI processing
    return await this.aiEngine.processTask(task);
  }

  get uptime() {
    if (!this.startTime) return 0;
    return Date.now() - this.startTime.getTime();
  }

  async processNewEmails(emails) {
    for (const email of emails) {
      const intent = await this.aiEngine.parseEmailIntent(email);
      if (intent) {
        const task = await this.createTaskFromIntent(intent, { 
          source: 'email',
          email: email
        });
        if (task) {
          await this.taskManager.addTask(task);
        }
      }
    }
  }

  async processWebsiteChanges(changes) {
    for (const change of changes) {
      const task = {
        id: require('uuid').v4(),
        title: `Website Change Detected: ${change.url}`,
        description: `Change detected on ${change.url}: ${change.description}`,
        type: 'website-change',
        source: 'website-monitor',
        context: change,
        createdAt: new Date(),
        status: 'pending'
      };
      
      await this.taskManager.addTask(task);
    }
  }

  async processFileChanges(changes) {
    for (const change of changes) {
      const task = {
        id: require('uuid').v4(),
        title: `File Change Detected: ${change.path}`,
        description: `File ${change.type}: ${change.path}`,
        type: 'file-change',
        source: 'file-watcher',
        context: change,
        createdAt: new Date(),
        status: 'pending'
      };
      
      await this.taskManager.addTask(task);
    }
  }
}

module.exports = DigitalEmployee;

