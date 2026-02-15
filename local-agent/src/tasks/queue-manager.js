const EventEmitter = require('events');
const fs = require('fs-extra');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const Logger = require('../utils/logger');

class TaskManager extends EventEmitter {
  constructor() {
    super();
    this.logger = new Logger('TaskManager');
    this.tasks = new Map();
    this.queue = [];
    this.processing = false;
    this.maxConcurrentTasks = 3;
    this.activeTasks = new Set();
    this.taskHistory = [];
    this.tasksDir = path.join(process.cwd(), 'tasks');
    this.isInitialized = false;
  }

  async initialize() {
    try {
      this.logger.info('📋 Initializing Task Manager...');
      
      // Ensure tasks directory exists
      await fs.ensureDir(this.tasksDir);
      await fs.ensureDir(path.join(this.tasksDir, 'pending'));
      await fs.ensureDir(path.join(this.tasksDir, 'completed'));
      await fs.ensureDir(path.join(this.tasksDir, 'failed'));
      
      // Load existing tasks
      await this.loadExistingTasks();
      
      this.isInitialized = true;
      this.logger.info('✅ Task Manager initialized successfully');
      
      return true;
    } catch (error) {
      this.logger.error('❌ Failed to initialize Task Manager:', error);
      throw error;
    }
  }

  async loadExistingTasks() {
    try {
      const pendingDir = path.join(this.tasksDir, 'pending');
      const files = await fs.readdir(pendingDir);
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          const filePath = path.join(pendingDir, file);
          const taskData = await fs.readJson(filePath);
          
          this.tasks.set(taskData.id, taskData);
          this.queue.push(taskData.id);
        }
      }
      
      this.logger.info(`📚 Loaded ${this.queue.length} pending tasks`);
    } catch (error) {
      this.logger.error('Failed to load existing tasks:', error);
    }
  }

  async start() {
    if (this.processing) {
      this.logger.warn('Task Manager is already running');
      return false;
    }

    this.logger.info('🚀 Starting Task Manager...');
    this.processing = true;
    
    // Start processing queue
    this.processQueue();
    
    this.logger.info('✅ Task Manager started successfully');
    return true;
  }

  async stop() {
    if (!this.processing) {
      this.logger.warn('Task Manager is not running');
      return false;
    }

    this.logger.info('🛑 Stopping Task Manager...');
    this.processing = false;
    
    // Wait for active tasks to complete
    while (this.activeTasks.size > 0) {
      this.logger.info(`⏳ Waiting for ${this.activeTasks.size} active tasks to complete...`);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    this.logger.info('✅ Task Manager stopped successfully');
    return true;
  }

  async addTask(taskData) {
    try {
      // Generate task ID if not provided
      if (!taskData.id) {
        taskData.id = uuidv4();
      }

      // Set default values
      const task = {
        id: taskData.id,
        title: taskData.title || 'Untitled Task',
        description: taskData.description || '',
        type: taskData.type || 'general',
        priority: taskData.priority || 'medium',
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        source: taskData.source || 'unknown',
        context: taskData.context || {},
        retryCount: 0,
        maxRetries: taskData.maxRetries || 3,
        ...taskData
      };

      // Save task to memory and file
      this.tasks.set(task.id, task);
      await this.saveTaskToFile(task);
      
      // Add to queue based on priority
      this.addToQueue(task.id, task.priority);
      
      this.logger.info(`📝 Task added: ${task.title} (${task.id})`);
      this.emit('task-added', task);
      
      return task;
      
    } catch (error) {
      this.logger.error('Failed to add task:', error);
      throw error;
    }
  }

  addToQueue(taskId, priority) {
    // Insert task based on priority
    const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
    const taskPriority = priorityOrder[priority] || 2;
    
    let insertIndex = this.queue.length;
    for (let i = 0; i < this.queue.length; i++) {
      const existingTask = this.tasks.get(this.queue[i]);
      const existingPriority = priorityOrder[existingTask.priority] || 2;
      
      if (taskPriority < existingPriority) {
        insertIndex = i;
        break;
      }
    }
    
    this.queue.splice(insertIndex, 0, taskId);
  }

  async processQueue() {
    while (this.processing) {
      try {
        // Process tasks if we have capacity
        while (this.queue.length > 0 && this.activeTasks.size < this.maxConcurrentTasks) {
          const taskId = this.queue.shift();
          const task = this.tasks.get(taskId);
          
          if (task && task.status === 'pending') {
            this.processTask(task);
          }
        }
        
        // Wait before checking queue again
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        this.logger.error('Error in queue processing:', error);
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }
  }

  async processTask(task) {
    try {
      this.activeTasks.add(task.id);
      
      // Update task status
      task.status = 'processing';
      task.startedAt = new Date().toISOString();
      task.updatedAt = new Date().toISOString();
      
      await this.saveTaskToFile(task);
      
      this.logger.info(`🚀 Processing task: ${task.title} (${task.id})`);
      this.emit('task-started', task);
      
      // Execute the task (this would be handled by the main agent)
      this.emit('task-execute', task);
      
    } catch (error) {
      this.logger.error(`Failed to process task ${task.id}:`, error);
      await this.failTask(task.id, error.message);
    }
  }

  async completeTask(taskId, result = null) {
    try {
      const task = this.tasks.get(taskId);
      if (!task) {
        throw new Error(`Task not found: ${taskId}`);
      }

      // Update task status
      task.status = 'completed';
      task.completedAt = new Date().toISOString();
      task.updatedAt = new Date().toISOString();
      task.result = result;
      
      // Remove from active tasks
      this.activeTasks.delete(taskId);
      
      // Move to completed directory
      await this.moveTaskFile(task, 'completed');
      
      // Add to history
      this.taskHistory.unshift({
        ...task,
        duration: new Date(task.completedAt) - new Date(task.startedAt)
      });
      
      // Keep only last 1000 tasks in history
      if (this.taskHistory.length > 1000) {
        this.taskHistory = this.taskHistory.slice(0, 1000);
      }
      
      this.logger.info(`✅ Task completed: ${task.title} (${task.id})`);
      this.emit('task-completed', task);
      
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to complete task ${taskId}:`, error);
      throw error;
    }
  }

  async failTask(taskId, errorMessage) {
    try {
      const task = this.tasks.get(taskId);
      if (!task) {
        throw new Error(`Task not found: ${taskId}`);
      }

      task.retryCount = (task.retryCount || 0) + 1;
      task.lastError = errorMessage;
      task.updatedAt = new Date().toISOString();
      
      // Check if we should retry
      if (task.retryCount < task.maxRetries) {
        task.status = 'pending';
        task.nextRetryAt = new Date(Date.now() + (task.retryCount * 60000)).toISOString(); // Exponential backoff
        
        // Add back to queue
        this.addToQueue(taskId, task.priority);
        
        this.logger.warn(`🔄 Task failed, retrying (${task.retryCount}/${task.maxRetries}): ${task.title}`);
        this.emit('task-retry', task);
        
      } else {
        // Mark as failed
        task.status = 'failed';
        task.failedAt = new Date().toISOString();
        
        // Move to failed directory
        await this.moveTaskFile(task, 'failed');
        
        this.logger.error(`❌ Task failed permanently: ${task.title} (${task.id})`);
        this.emit('task-failed', task, errorMessage);
      }
      
      // Remove from active tasks
      this.activeTasks.delete(taskId);
      
      await this.saveTaskToFile(task);
      
      return true;
      
    } catch (error) {
      this.logger.error(`Failed to fail task ${taskId}:`, error);
      throw error;
    }
  }

  async getTask(taskId) {
    return this.tasks.get(taskId) || null;
  }

  async getAllTasks() {
    return Array.from(this.tasks.values());
  }

  async getTasksByStatus(status) {
    return Array.from(this.tasks.values()).filter(task => task.status === status);
  }

  async getTasksByType(type) {
    return Array.from(this.tasks.values()).filter(task => task.type === type);
  }

  async getTaskHistory(limit = 100) {
    return this.taskHistory.slice(0, limit);
  }

  async pauseTask(taskId) {
    const task = this.tasks.get(taskId);
    if (task && task.status === 'processing') {
      task.status = 'paused';
      task.pausedAt = new Date().toISOString();
      task.updatedAt = new Date().toISOString();
      
      await this.saveTaskToFile(task);
      
      this.logger.info(`⏸️ Task paused: ${task.title} (${task.id})`);
      this.emit('task-paused', task);
      
      return true;
    }
    return false;
  }

  async resumeTask(taskId) {
    const task = this.tasks.get(taskId);
    if (task && task.status === 'paused') {
      task.status = 'pending';
      task.resumedAt = new Date().toISOString();
      task.updatedAt = new Date().toISOString();
      
      // Add back to queue
      this.addToQueue(taskId, task.priority);
      
      await this.saveTaskToFile(task);
      
      this.logger.info(`▶️ Task resumed: ${task.title} (${task.id})`);
      this.emit('task-resumed', task);
      
      return true;
    }
    return false;
  }

  async cancelTask(taskId) {
    const task = this.tasks.get(taskId);
    if (task && ['pending', 'processing', 'paused'].includes(task.status)) {
      task.status = 'cancelled';
      task.cancelledAt = new Date().toISOString();
      task.updatedAt = new Date().toISOString();
      
      // Remove from queue and active tasks
      const queueIndex = this.queue.indexOf(taskId);
      if (queueIndex > -1) {
        this.queue.splice(queueIndex, 1);
      }
      this.activeTasks.delete(taskId);
      
      await this.saveTaskToFile(task);
      
      this.logger.info(`❌ Task cancelled: ${task.title} (${task.id})`);
      this.emit('task-cancelled', task);
      
      return true;
    }
    return false;
  }

  async saveTaskToFile(task) {
    try {
      const fileName = `${task.id}.json`;
      let filePath;
      
      switch (task.status) {
        case 'completed':
          filePath = path.join(this.tasksDir, 'completed', fileName);
          break;
        case 'failed':
          filePath = path.join(this.tasksDir, 'failed', fileName);
          break;
        default:
          filePath = path.join(this.tasksDir, 'pending', fileName);
      }
      
      await fs.writeJson(filePath, task, { spaces: 2 });
      
    } catch (error) {
      this.logger.error(`Failed to save task ${task.id} to file:`, error);
    }
  }

  async moveTaskFile(task, newStatus) {
    try {
      const fileName = `${task.id}.json`;
      const oldPath = path.join(this.tasksDir, 'pending', fileName);
      const newPath = path.join(this.tasksDir, newStatus, fileName);
      
      if (await fs.pathExists(oldPath)) {
        await fs.move(oldPath, newPath);
      }
      
    } catch (error) {
      this.logger.error(`Failed to move task file ${task.id}:`, error);
    }
  }

  getQueueStats() {
    const stats = {
      queueLength: this.queue.length,
      activeTasks: this.activeTasks.size,
      totalTasks: this.tasks.size,
      tasksByStatus: {},
      tasksByType: {},
      tasksByPriority: {}
    };
    
    for (const task of this.tasks.values()) {
      // Count by status
      stats.tasksByStatus[task.status] = (stats.tasksByStatus[task.status] || 0) + 1;
      
      // Count by type
      stats.tasksByType[task.type] = (stats.tasksByType[task.type] || 0) + 1;
      
      // Count by priority
      stats.tasksByPriority[task.priority] = (stats.tasksByPriority[task.priority] || 0) + 1;
    }
    
    return stats;
  }

  async cleanupOldTasks(daysOld = 30) {
    try {
      const cutoffDate = new Date(Date.now() - (daysOld * 24 * 60 * 60 * 1000));
      let cleanedCount = 0;
      
      for (const [taskId, task] of this.tasks.entries()) {
        const taskDate = new Date(task.completedAt || task.failedAt || task.createdAt);
        
        if (taskDate < cutoffDate && ['completed', 'failed', 'cancelled'].includes(task.status)) {
          // Remove from memory
          this.tasks.delete(taskId);
          
          // Remove file
          const fileName = `${taskId}.json`;
          const filePath = path.join(this.tasksDir, task.status, fileName);
          
          if (await fs.pathExists(filePath)) {
            await fs.remove(filePath);
          }
          
          cleanedCount++;
        }
      }
      
      this.logger.info(`🧹 Cleaned up ${cleanedCount} old tasks`);
      return cleanedCount;
      
    } catch (error) {
      this.logger.error('Failed to cleanup old tasks:', error);
      return 0;
    }
  }
}

module.exports = TaskManager;

