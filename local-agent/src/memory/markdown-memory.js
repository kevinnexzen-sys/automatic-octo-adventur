const fs = require('fs-extra');
const path = require('path');
const MarkdownIt = require('markdown-it');
const Logger = require('../utils/logger');

class MarkdownMemory {
  constructor() {
    this.logger = new Logger('MarkdownMemory');
    this.memoryDir = path.join(process.cwd(), 'memory');
    this.md = new MarkdownIt();
    this.cache = new Map();
    this.isInitialized = false;
  }

  async initialize() {
    try {
      this.logger.info('🧠 Initializing Markdown Memory System...');
      
      // Ensure memory directory exists
      await fs.ensureDir(this.memoryDir);
      
      // Create subdirectories for different types of memories
      await fs.ensureDir(path.join(this.memoryDir, 'conversations'));
      await fs.ensureDir(path.join(this.memoryDir, 'tasks'));
      await fs.ensureDir(path.join(this.memoryDir, 'skills'));
      await fs.ensureDir(path.join(this.memoryDir, 'preferences'));
      await fs.ensureDir(path.join(this.memoryDir, 'contacts'));
      await fs.ensureDir(path.join(this.memoryDir, 'work-orders'));
      await fs.ensureDir(path.join(this.memoryDir, 'automation'));
      
      // Load existing memories into cache
      await this.loadMemoriesIntoCache();
      
      this.isInitialized = true;
      this.logger.info('✅ Markdown Memory System initialized successfully');
      
      return true;
    } catch (error) {
      this.logger.error('❌ Failed to initialize Markdown Memory System:', error);
      throw error;
    }
  }

  async loadMemoriesIntoCache() {
    try {
      const categories = ['conversations', 'tasks', 'skills', 'preferences', 'contacts', 'work-orders', 'automation'];
      
      for (const category of categories) {
        const categoryDir = path.join(this.memoryDir, category);
        const files = await fs.readdir(categoryDir);
        
        for (const file of files) {
          if (file.endsWith('.md')) {
            const filePath = path.join(categoryDir, file);
            const content = await fs.readFile(filePath, 'utf8');
            const key = `${category}/${file.replace('.md', '')}`;
            
            // Parse markdown and extract metadata
            const memory = this.parseMarkdownMemory(content);
            this.cache.set(key, memory);
          }
        }
      }
      
      this.logger.info(`📚 Loaded ${this.cache.size} memories into cache`);
    } catch (error) {
      this.logger.error('Failed to load memories into cache:', error);
    }
  }

  async save(key, data, category = 'general') {
    try {
      this.logger.debug(`💾 Saving memory: ${key}`);
      
      // Determine file path
      const fileName = `${key.replace(/[^a-zA-Z0-9-_]/g, '_')}.md`;
      const filePath = path.join(this.memoryDir, category, fileName);
      
      // Create markdown content
      const markdown = this.createMarkdownMemory(key, data);
      
      // Save to file
      await fs.writeFile(filePath, markdown, 'utf8');
      
      // Update cache
      const fullKey = `${category}/${key}`;
      this.cache.set(fullKey, {
        key,
        data,
        category,
        createdAt: new Date(),
        updatedAt: new Date(),
        filePath
      });
      
      this.logger.debug(`✅ Memory saved: ${key}`);
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to save memory ${key}:`, error);
      throw error;
    }
  }

  async load(key, category = 'general') {
    try {
      const fullKey = `${category}/${key}`;
      
      // Check cache first
      if (this.cache.has(fullKey)) {
        return this.cache.get(fullKey);
      }
      
      // Load from file
      const fileName = `${key.replace(/[^a-zA-Z0-9-_]/g, '_')}.md`;
      const filePath = path.join(this.memoryDir, category, fileName);
      
      if (await fs.pathExists(filePath)) {
        const content = await fs.readFile(filePath, 'utf8');
        const memory = this.parseMarkdownMemory(content);
        
        // Update cache
        this.cache.set(fullKey, memory);
        
        return memory;
      }
      
      return null;
      
    } catch (error) {
      this.logger.error(`Failed to load memory ${key}:`, error);
      return null;
    }
  }

  async update(key, data, category = 'general') {
    try {
      const existing = await this.load(key, category);
      if (existing) {
        // Merge with existing data
        const updatedData = { ...existing.data, ...data };
        return await this.save(key, updatedData, category);
      } else {
        return await this.save(key, data, category);
      }
    } catch (error) {
      this.logger.error(`Failed to update memory ${key}:`, error);
      throw error;
    }
  }

  async delete(key, category = 'general') {
    try {
      const fileName = `${key.replace(/[^a-zA-Z0-9-_]/g, '_')}.md`;
      const filePath = path.join(this.memoryDir, category, fileName);
      
      if (await fs.pathExists(filePath)) {
        await fs.remove(filePath);
      }
      
      const fullKey = `${category}/${key}`;
      this.cache.delete(fullKey);
      
      this.logger.debug(`🗑️ Memory deleted: ${key}`);
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to delete memory ${key}:`, error);
      throw error;
    }
  }

  async search(query, category = null) {
    try {
      const results = [];
      
      for (const [key, memory] of this.cache.entries()) {
        if (category && !key.startsWith(`${category}/`)) {
          continue;
        }
        
        // Search in key, data, and content
        const searchText = `${memory.key} ${JSON.stringify(memory.data)}`.toLowerCase();
        if (searchText.includes(query.toLowerCase())) {
          results.push(memory);
        }
      }
      
      return results;
      
    } catch (error) {
      this.logger.error(`Failed to search memories for "${query}":`, error);
      return [];
    }
  }

  async getAllMemories(category = null) {
    try {
      const memories = [];
      
      for (const [key, memory] of this.cache.entries()) {
        if (category && !key.startsWith(`${category}/`)) {
          continue;
        }
        memories.push(memory);
      }
      
      return memories;
      
    } catch (error) {
      this.logger.error('Failed to get all memories:', error);
      return [];
    }
  }

  createMarkdownMemory(key, data) {
    const timestamp = new Date().toISOString();
    
    let markdown = `# ${key}\n\n`;
    markdown += `**Created:** ${timestamp}\n`;
    markdown += `**Type:** ${data.type || 'general'}\n\n`;
    
    if (data.description) {
      markdown += `## Description\n\n${data.description}\n\n`;
    }
    
    if (data.tags && data.tags.length > 0) {
      markdown += `## Tags\n\n${data.tags.map(tag => `- ${tag}`).join('\n')}\n\n`;
    }
    
    // Add structured data
    markdown += `## Data\n\n\`\`\`json\n${JSON.stringify(data, null, 2)}\n\`\`\`\n\n`;
    
    // Add conversation history if present
    if (data.conversation && data.conversation.length > 0) {
      markdown += `## Conversation History\n\n`;
      for (const message of data.conversation) {
        markdown += `**${message.sender}** (${message.timestamp}):\n${message.text}\n\n`;
      }
    }
    
    // Add task history if present
    if (data.tasks && data.tasks.length > 0) {
      markdown += `## Related Tasks\n\n`;
      for (const task of data.tasks) {
        markdown += `- [${task.status}] ${task.title} (${task.createdAt})\n`;
      }
      markdown += '\n';
    }
    
    // Add notes section
    if (data.notes) {
      markdown += `## Notes\n\n${data.notes}\n\n`;
    }
    
    return markdown;
  }

  parseMarkdownMemory(content) {
    try {
      const lines = content.split('\n');
      const memory = {
        key: '',
        data: {},
        createdAt: null,
        updatedAt: new Date(),
        content: content
      };
      
      // Extract title (first h1)
      const titleMatch = content.match(/^# (.+)$/m);
      if (titleMatch) {
        memory.key = titleMatch[1];
      }
      
      // Extract created date
      const createdMatch = content.match(/\*\*Created:\*\* (.+)$/m);
      if (createdMatch) {
        memory.createdAt = new Date(createdMatch[1]);
      }
      
      // Extract JSON data
      const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/);
      if (jsonMatch) {
        try {
          memory.data = JSON.parse(jsonMatch[1]);
        } catch (parseError) {
          this.logger.warn('Failed to parse JSON data in memory:', parseError);
        }
      }
      
      return memory;
      
    } catch (error) {
      this.logger.error('Failed to parse markdown memory:', error);
      return null;
    }
  }

  async saveConversation(contactId, messages) {
    const conversationData = {
      type: 'conversation',
      contactId,
      messages,
      lastMessage: messages[messages.length - 1],
      messageCount: messages.length,
      updatedAt: new Date()
    };
    
    return await this.save(`conversation-${contactId}`, conversationData, 'conversations');
  }

  async saveTask(taskId, taskData) {
    const task = {
      type: 'task',
      ...taskData,
      savedAt: new Date()
    };
    
    return await this.save(taskId, task, 'tasks');
  }

  async savePreference(key, value) {
    const preference = {
      type: 'preference',
      key,
      value,
      updatedAt: new Date()
    };
    
    return await this.save(key, preference, 'preferences');
  }

  async getPreference(key, defaultValue = null) {
    const preference = await this.load(key, 'preferences');
    return preference ? preference.data.value : defaultValue;
  }

  async saveContact(contactId, contactData) {
    const contact = {
      type: 'contact',
      ...contactData,
      updatedAt: new Date()
    };
    
    return await this.save(contactId, contact, 'contacts');
  }

  async getRecentConversations(limit = 10) {
    const conversations = await this.getAllMemories('conversations');
    return conversations
      .sort((a, b) => new Date(b.data.updatedAt) - new Date(a.data.updatedAt))
      .slice(0, limit);
  }

  async getTaskHistory(limit = 50) {
    const tasks = await this.getAllMemories('tasks');
    return tasks
      .sort((a, b) => new Date(b.data.createdAt) - new Date(a.data.createdAt))
      .slice(0, limit);
  }

  getCacheStats() {
    const stats = {
      totalMemories: this.cache.size,
      categories: {}
    };
    
    for (const key of this.cache.keys()) {
      const category = key.split('/')[0];
      stats.categories[category] = (stats.categories[category] || 0) + 1;
    }
    
    return stats;
  }
}

module.exports = MarkdownMemory;

