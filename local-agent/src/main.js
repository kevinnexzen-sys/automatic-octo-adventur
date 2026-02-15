const { app, BrowserWindow, ipcMain, Menu, Tray } = require('electron');
const path = require('path');
const DigitalEmployee = require('./core/agent');
const config = require('./config/config');

class DigitalEmployeeApp {
  constructor() {
    this.mainWindow = null;
    this.tray = null;
    this.agent = null;
    this.isQuitting = false;
  }

  async initialize() {
    // Set up app event listeners
    app.whenReady().then(() => this.createWindow());
    app.on('window-all-closed', this.onWindowAllClosed.bind(this));
    app.on('activate', this.onActivate.bind(this));
    app.on('before-quit', () => { this.isQuitting = true; });

    // Initialize the Digital Employee Agent
    this.agent = new DigitalEmployee();
    await this.agent.initialize();

    console.log('🤖 Digital Employee Agent initialized successfully!');
  }

  createWindow() {
    // Create the browser window
    this.mainWindow = new BrowserWindow({
      width: 1200,
      height: 800,
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false,
        enableRemoteModule: true
      },
      icon: path.join(__dirname, '../assets/icon.png'),
      show: false, // Start hidden
      skipTaskbar: true // Don't show in taskbar initially
    });

    // Load the agent dashboard
    this.mainWindow.loadFile(path.join(__dirname, 'ui/dashboard.html'));

    // Create system tray
    this.createTray();

    // Handle window events
    this.mainWindow.on('close', (event) => {
      if (!this.isQuitting) {
        event.preventDefault();
        this.mainWindow.hide();
        return false;
      }
    });

    this.mainWindow.on('minimize', (event) => {
      event.preventDefault();
      this.mainWindow.hide();
    });

    // Set up IPC handlers
    this.setupIPC();
  }

  createTray() {
    this.tray = new Tray(path.join(__dirname, '../assets/tray-icon.png'));
    
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Show Dashboard',
        click: () => {
          this.mainWindow.show();
          this.mainWindow.focus();
        }
      },
      {
        label: 'Agent Status',
        submenu: [
          {
            label: `Status: ${this.agent?.isRunning ? 'Active' : 'Inactive'}`,
            enabled: false
          },
          {
            label: this.agent?.isRunning ? 'Stop Agent' : 'Start Agent',
            click: () => {
              if (this.agent?.isRunning) {
                this.agent.stop();
              } else {
                this.agent.start();
              }
            }
          }
        ]
      },
      { type: 'separator' },
      {
        label: 'Settings',
        click: () => {
          this.mainWindow.show();
          this.mainWindow.webContents.send('navigate-to', 'settings');
        }
      },
      {
        label: 'View Logs',
        click: () => {
          this.mainWindow.show();
          this.mainWindow.webContents.send('navigate-to', 'logs');
        }
      },
      { type: 'separator' },
      {
        label: 'Quit Digital Employee',
        click: () => {
          this.isQuitting = true;
          app.quit();
        }
      }
    ]);

    this.tray.setContextMenu(contextMenu);
    this.tray.setToolTip('Digital Employee Agent');
    
    this.tray.on('double-click', () => {
      this.mainWindow.show();
      this.mainWindow.focus();
    });
  }

  setupIPC() {
    // Agent control
    ipcMain.handle('agent-start', async () => {
      return await this.agent.start();
    });

    ipcMain.handle('agent-stop', async () => {
      return await this.agent.stop();
    });

    ipcMain.handle('agent-status', async () => {
      return {
        isRunning: this.agent.isRunning,
        uptime: this.agent.uptime,
        tasksCompleted: this.agent.tasksCompleted,
        lastActivity: this.agent.lastActivity
      };
    });

    // Task management
    ipcMain.handle('get-tasks', async () => {
      return await this.agent.taskManager.getAllTasks();
    });

    ipcMain.handle('add-task', async (event, task) => {
      return await this.agent.taskManager.addTask(task);
    });

    ipcMain.handle('execute-task', async (event, taskId) => {
      return await this.agent.executeTask(taskId);
    });

    // Memory management
    ipcMain.handle('get-memory', async () => {
      return await this.agent.memory.getAllMemories();
    });

    ipcMain.handle('save-memory', async (event, key, value) => {
      return await this.agent.memory.save(key, value);
    });

    // Skills management
    ipcMain.handle('get-skills', async () => {
      return await this.agent.skillManager.getAllSkills();
    });

    ipcMain.handle('create-skill', async (event, skillData) => {
      return await this.agent.skillManager.createSkill(skillData);
    });

    // Communication channels
    ipcMain.handle('send-whatsapp', async (event, number, message) => {
      return await this.agent.whatsappBot.sendMessage(number, message);
    });

    ipcMain.handle('send-telegram', async (event, chatId, message) => {
      return await this.agent.telegramBot.sendMessage(chatId, message);
    });
  }

  onWindowAllClosed() {
    // On macOS, keep app running even when all windows are closed
    if (process.platform !== 'darwin') {
      app.quit();
    }
  }

  onActivate() {
    // On macOS, re-create window when dock icon is clicked
    if (BrowserWindow.getAllWindows().length === 0) {
      this.createWindow();
    }
  }
}

// Initialize and start the Digital Employee App
const digitalEmployeeApp = new DigitalEmployeeApp();
digitalEmployeeApp.initialize().catch(console.error);

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

