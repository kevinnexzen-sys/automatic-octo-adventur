const OpenAI = require('openai');
const Logger = require('../utils/logger');

class AIEngine {
  constructor() {
    this.logger = new Logger('AIEngine');
    this.openai = null;
    this.isInitialized = false;
  }

  async initialize() {
    try {
      this.logger.info('🧠 Initializing AI Engine...');
      
      // Initialize OpenAI client
      this.openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY
      });
      
      // Test the connection
      await this.testConnection();
      
      this.isInitialized = true;
      this.logger.info('✅ AI Engine initialized successfully');
      
      return true;
    } catch (error) {
      this.logger.error('❌ Failed to initialize AI Engine:', error);
      throw error;
    }
  }

  async testConnection() {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'user', content: 'Test connection. Respond with "OK".' }
        ],
        max_tokens: 10
      });
      
      if (response.choices[0].message.content.includes('OK')) {
        this.logger.info('✅ AI Engine connection test successful');
      } else {
        throw new Error('Unexpected response from AI');
      }
    } catch (error) {
      this.logger.error('❌ AI Engine connection test failed:', error);
      throw error;
    }
  }

  async parseIntent(text) {
    try {
      this.logger.debug(`🔍 Parsing intent for: "${text}"`);
      
      const prompt = `
You are a Digital Employee AI that parses user messages into structured intents.
Analyze the following message and extract the intent, task type, and relevant details.

Message: "${text}"

Respond with a JSON object containing:
{
  "title": "Brief task title",
  "description": "Detailed description",
  "type": "work-order|browser-automation|file-operation|email|general",
  "priority": "low|medium|high|urgent",
  "customer": "customer name if mentioned",
  "address": "address if mentioned",
  "serviceType": "HVAC|Plumbing|Electrical|General if work order",
  "urgency": "routine|urgent|emergency if work order",
  "url": "URL if browser task",
  "actions": ["action1", "action2"] if browser task,
  "operation": "read|write|delete if file operation",
  "path": "file path if file operation",
  "content": "file content if writing"
}

Only include fields that are relevant to the detected intent.
`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: text }
        ],
        max_tokens: 500,
        temperature: 0.1
      });

      const intentText = response.choices[0].message.content.trim();
      
      // Parse JSON response
      let intent;
      try {
        intent = JSON.parse(intentText);
      } catch (parseError) {
        this.logger.warn('Failed to parse AI response as JSON, using fallback');
        intent = this.createFallbackIntent(text);
      }

      this.logger.debug('🎯 Parsed intent:', intent);
      return intent;
      
    } catch (error) {
      this.logger.error('Failed to parse intent:', error);
      return this.createFallbackIntent(text);
    }
  }

  async parseEmailIntent(email) {
    try {
      this.logger.debug(`📧 Parsing email intent from: ${email.from}`);
      
      const prompt = `
You are a Digital Employee AI that analyzes emails to determine if they contain service requests.
Analyze the following email and determine if it's a service request that should create a work order.

From: ${email.from}
Subject: ${email.subject}
Body: ${email.text}

If this is a service request, respond with a JSON object:
{
  "isServiceRequest": true,
  "title": "Work order title",
  "description": "Detailed description",
  "type": "work-order",
  "priority": "low|medium|high|urgent",
  "customer": "customer name",
  "address": "service address if mentioned",
  "serviceType": "HVAC|Plumbing|Electrical|General",
  "urgency": "routine|urgent|emergency",
  "phone": "phone number if mentioned",
  "email": "customer email"
}

If this is NOT a service request, respond with:
{
  "isServiceRequest": false,
  "reason": "Brief explanation why this isn't a service request"
}
`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: `Email content provided above` }
        ],
        max_tokens: 500,
        temperature: 0.1
      });

      const intentText = response.choices[0].message.content.trim();
      const intent = JSON.parse(intentText);

      if (intent.isServiceRequest) {
        this.logger.info('✅ Service request detected in email');
        return intent;
      } else {
        this.logger.debug(`📧 Email not a service request: ${intent.reason}`);
        return null;
      }
      
    } catch (error) {
      this.logger.error('Failed to parse email intent:', error);
      return null;
    }
  }

  async assignTechnician(workOrder) {
    try {
      this.logger.debug(`👷 Finding technician for work order: ${workOrder.id}`);
      
      // This would integrate with the CRM's technician database
      // For now, we'll use AI to make assignment decisions
      
      const prompt = `
You are a Digital Employee AI that assigns technicians to work orders.
Analyze the work order and suggest the best technician assignment strategy.

Work Order:
- Service Type: ${workOrder.serviceType}
- Address: ${workOrder.address}
- Priority: ${workOrder.priority}
- Description: ${workOrder.description}

Respond with a JSON object:
{
  "assignmentStrategy": "proximity|specialty|availability|workload",
  "requiredSkills": ["skill1", "skill2"],
  "searchRadius": "miles from job site",
  "priorityFactors": ["factor1", "factor2"],
  "notes": "Additional assignment notes"
}
`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: 'Analyze the work order above' }
        ],
        max_tokens: 300,
        temperature: 0.1
      });

      const assignment = JSON.parse(response.choices[0].message.content.trim());
      this.logger.debug('🎯 Technician assignment strategy:', assignment);
      
      return assignment;
      
    } catch (error) {
      this.logger.error('Failed to assign technician:', error);
      return null;
    }
  }

  async processTask(task) {
    try {
      this.logger.debug(`⚙️ Processing generic task: ${task.title}`);
      
      const prompt = `
You are a Digital Employee AI that processes various tasks.
Analyze the task and provide a processing strategy or result.

Task:
- Title: ${task.title}
- Description: ${task.description}
- Type: ${task.type}
- Context: ${JSON.stringify(task.context, null, 2)}

Respond with a JSON object:
{
  "action": "Description of action to take",
  "result": "Expected result or outcome",
  "nextSteps": ["step1", "step2"],
  "requiresHuman": true/false,
  "confidence": 0.0-1.0
}
`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: 'Process the task above' }
        ],
        max_tokens: 400,
        temperature: 0.2
      });

      const result = JSON.parse(response.choices[0].message.content.trim());
      this.logger.debug('⚙️ Task processing result:', result);
      
      return result;
      
    } catch (error) {
      this.logger.error('Failed to process task:', error);
      return {
        action: 'Task processing failed',
        result: 'Error occurred during AI processing',
        nextSteps: ['Review task manually'],
        requiresHuman: true,
        confidence: 0.0
      };
    }
  }

  async generateSkillCode(skillDescription) {
    try {
      this.logger.debug(`💻 Generating skill code for: ${skillDescription}`);
      
      const prompt = `
You are a Digital Employee AI that writes JavaScript/TypeScript code for new skills.
Create a skill module based on the description provided.

Skill Description: ${skillDescription}

Generate a complete Node.js module with the following structure:
- Class-based skill with execute() method
- Proper error handling
- Logging integration
- Input validation
- Return structured results

Respond with valid JavaScript code only, no explanations.
`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: skillDescription }
        ],
        max_tokens: 1000,
        temperature: 0.1
      });

      const code = response.choices[0].message.content.trim();
      this.logger.debug('💻 Generated skill code');
      
      return code;
      
    } catch (error) {
      this.logger.error('Failed to generate skill code:', error);
      return null;
    }
  }

  createFallbackIntent(text) {
    return {
      title: `Process: ${text.substring(0, 50)}${text.length > 50 ? '...' : ''}`,
      description: text,
      type: 'general',
      priority: 'medium'
    };
  }

  async analyzeConversation(messages) {
    try {
      const prompt = `
Analyze this conversation and extract key insights, action items, and sentiment.

Conversation:
${messages.map(m => `${m.sender}: ${m.text}`).join('\n')}

Respond with JSON:
{
  "sentiment": "positive|neutral|negative",
  "actionItems": ["item1", "item2"],
  "keyTopics": ["topic1", "topic2"],
  "urgency": "low|medium|high",
  "followUpRequired": true/false
}
`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: 'Analyze the conversation above' }
        ],
        max_tokens: 300,
        temperature: 0.1
      });

      return JSON.parse(response.choices[0].message.content.trim());
      
    } catch (error) {
      this.logger.error('Failed to analyze conversation:', error);
      return null;
    }
  }
}

module.exports = AIEngine;

