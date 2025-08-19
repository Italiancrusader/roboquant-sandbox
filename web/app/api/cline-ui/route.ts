import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs'

export async function GET(req: NextRequest) {
  try {
    // Serve the built Cline webview UI
    const clinePath = path.join(process.cwd(), '..', 'cline', 'webview-ui', 'build', 'index.html')
    
    if (fs.existsSync(clinePath)) {
      const html = fs.readFileSync(clinePath, 'utf-8')
      
      // Inject our configuration
      const modifiedHtml = html.replace(
        '</head>',
        `<script>
          window.CLINE_CONFIG = {
            apiEndpoint: '/api/cline',
            anthropicKey: '${process.env.ANTHROPIC_API_KEY}',
            mode: 'standalone'
          };
        </script>
        </head>`
      )
      
      return new NextResponse(modifiedHtml, {
        headers: {
          'Content-Type': 'text/html',
        },
      })
    } else {
      // Fallback: Create a minimal Cline-like UI
      const fallbackHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cline AI Agent</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #1e1e1e;
      color: #e0e0e0;
      height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .header {
      padding: 12px 16px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }
    .header h1 {
      font-size: 18px;
      font-weight: 600;
    }
    .header p {
      font-size: 12px;
      opacity: 0.9;
      margin-top: 2px;
    }
    .chat-container {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
    }
    .message {
      margin-bottom: 16px;
      animation: fadeIn 0.3s ease-in;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .message.user {
      text-align: right;
    }
    .message-bubble {
      display: inline-block;
      max-width: 80%;
      padding: 10px 14px;
      border-radius: 12px;
      background: #2d2d2d;
    }
    .message.user .message-bubble {
      background: #667eea;
      color: white;
    }
    .message.assistant .message-bubble {
      background: #2d2d2d;
      border: 1px solid #3d3d3d;
    }
    .message.system {
      text-align: center;
      font-size: 12px;
      color: #888;
      margin: 20px 0;
    }
    .task-indicator {
      padding: 8px 12px;
      background: #2d2d2d;
      border-left: 3px solid #667eea;
      margin: 12px 0;
      font-size: 13px;
    }
    .task-step {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 0;
      font-size: 12px;
      color: #aaa;
    }
    .task-step.active {
      color: #667eea;
    }
    .task-step.completed {
      color: #4ade80;
    }
    .approval-request {
      background: #fef3c7;
      color: #92400e;
      padding: 12px;
      border-radius: 8px;
      margin: 12px 0;
    }
    .approval-actions {
      display: flex;
      gap: 8px;
      margin-top: 12px;
    }
    .approval-actions button {
      padding: 6px 12px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 13px;
      transition: opacity 0.2s;
    }
    .approval-actions button:hover {
      opacity: 0.8;
    }
    .approve { background: #4ade80; color: white; }
    .reject { background: #f87171; color: white; }
    .modify { background: #60a5fa; color: white; }
    .input-container {
      padding: 16px;
      background: #2d2d2d;
      border-top: 1px solid #3d3d3d;
    }
    .input-row {
      display: flex;
      gap: 8px;
    }
    .input-field {
      flex: 1;
      padding: 10px 14px;
      background: #1e1e1e;
      border: 1px solid #3d3d3d;
      border-radius: 8px;
      color: #e0e0e0;
      font-size: 14px;
    }
    .input-field:focus {
      outline: none;
      border-color: #667eea;
    }
    .send-button-container {
      position: relative;
      display: inline-block;
    }
    .send-button {
      position: relative;
      padding: 0;
      width: 120px;
      height: 44px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 22px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 600;
      overflow: hidden;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
    .send-button::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, #764ba2 0%, #f093fb 100%);
      opacity: 0;
      transition: opacity 0.3s ease;
    }
    .send-button:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(102, 126, 234, 0.5);
    }
    .send-button:hover::before {
      opacity: 1;
    }
    .send-button:active {
      transform: translateY(0);
      box-shadow: 0 2px 10px rgba(102, 126, 234, 0.4);
    }
    .send-button.sending {
      background: linear-gradient(135deg, #48bb78 0%, #38a169 100%);
      width: 44px;
      border-radius: 50%;
      pointer-events: none;
    }
    .send-button.error {
      background: linear-gradient(135deg, #f56565 0%, #e53e3e 100%);
      animation: shake 0.5s ease-in-out;
    }
    .send-button.pulse {
      animation: pulse 1.5s ease-in-out infinite;
    }
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-5px); }
      75% { transform: translateX(5px); }
    }
    @keyframes pulse {
      0%, 100% { 
        transform: scale(1);
        box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
      }
      50% { 
        transform: scale(1.05);
        box-shadow: 0 6px 25px rgba(102, 126, 234, 0.6);
      }
    }
    .send-button-content {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .send-icon {
      width: 18px;
      height: 18px;
      transition: transform 0.3s ease;
    }
    .send-button:hover .send-icon {
      transform: translateX(2px);
    }
    .send-button.sending .send-icon {
      animation: rotate 1s linear infinite;
    }
    @keyframes rotate {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    .send-text {
      font-size: 14px;
      letter-spacing: 0.5px;
    }
    .send-button.sending .send-text {
      display: none;
    }
    .shortcut-hint {
      position: absolute;
      top: -25px;
      right: 0;
      background: #2d2d2d;
      color: #888;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 10px;
      opacity: 0;
      transition: opacity 0.2s ease;
      pointer-events: none;
      white-space: nowrap;
    }
    .send-button:hover ~ .shortcut-hint {
      opacity: 1;
    }
    .pulse-ring {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 100%;
      height: 100%;
      border: 2px solid rgba(102, 126, 234, 0.5);
      border-radius: 22px;
      animation: pulse-ring 1.5s ease-out infinite;
      pointer-events: none;
      opacity: 0;
    }
    .send-button:focus-visible .pulse-ring {
      opacity: 1;
    }
    @keyframes pulse-ring {
      0% {
        transform: translate(-50%, -50%) scale(1);
        opacity: 1;
      }
      100% {
        transform: translate(-50%, -50%) scale(1.3);
        opacity: 0;
      }
    }
    .thinking {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background: #2d2d2d;
      border-radius: 8px;
      font-size: 13px;
      color: #aaa;
    }
    .thinking-dots {
      display: flex;
      gap: 4px;
    }
    .thinking-dots span {
      width: 4px;
      height: 4px;
      background: #667eea;
      border-radius: 50%;
      animation: bounce 1.4s ease-in-out infinite;
    }
    .thinking-dots span:nth-child(2) {
      animation-delay: 0.2s;
    }
    .thinking-dots span:nth-child(3) {
      animation-delay: 0.4s;
    }
    @keyframes bounce {
      0%, 80%, 100% { transform: scale(1); opacity: 0.5; }
      40% { transform: scale(1.3); opacity: 1; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>🤖 Cline Autonomous Agent</h1>
    <p>AI-powered coding assistant with full sandbox access</p>
    <span class="connection-status" title="Connection Status"></span>
  </div>
  
  <div class="chat-container" id="chat">
    <div class="message system">
      <div class="message-bubble">
        Welcome! I'm Cline, your autonomous coding agent. I can help you build, debug, and improve your code.
        I have full access to your sandbox environment and can execute commands, read/write files, and more.
        What would you like to build today?
      </div>
    </div>
  </div>
  
  <div class="input-container">
    <div class="input-row" style="position: relative;">
      <input 
        type="text" 
        class="input-field" 
        id="messageInput"
        placeholder="Tell me what you want to build..."
        maxlength="2000"
        autofocus
      />
      <span id="charCounter" style="position: absolute; bottom: 5px; right: 140px; font-size: 11px; color: #888;">0/2000</span>
      <div class="send-button-container">
        <button class="send-button" id="sendButton" aria-label="Send message">
          <span class="send-button-content">
            <svg class="send-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 2L11 13"></path>
              <path d="M22 2L15 22L11 13L2 9L22 2Z"></path>
            </svg>
            <span class="send-text">Send</span>
          </span>
          <div class="pulse-ring"></div>
        </button>
        <span class="shortcut-hint">Press Enter or Ctrl+Enter</span>
      </div>
    </div>
  </div>

  <script>
    // Debug helper with visual indicator
    const DEBUG = true;
    const debugLog = (category, message, data = null) => {
      if (!DEBUG) return;
      const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
      const logMsg = '[' + timestamp + '] [' + category + '] ' + message;
      console.log('%c' + logMsg, 'color: #667eea; font-weight: bold;', data || '');
      
      // Also show in UI debug panel
      const debugPanel = document.getElementById('debugPanel');
      if (debugPanel) {
        const entry = document.createElement('div');
        entry.className = 'debug-entry';
        entry.innerHTML = '<span class="debug-time">' + timestamp + '</span> <span class="debug-cat">[' + category + ']</span> ' + message;
        debugPanel.insertBefore(entry, debugPanel.firstChild);
        
        // Keep only last 50 entries
        while (debugPanel.children.length > 50) {
          debugPanel.removeChild(debugPanel.lastChild);
        }
      }
    };

    // Track UI state
    const uiState = {
      isConnected: false,
      isSending: false,
      messageCount: 0,
      lastError: null,
      soundEnabled: false,
      typingTimeout: null
    };
    
    // Sound effects (optional)
    const sounds = {
      send: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBz',
      receive: 'data:audio/wav;base64,UklGRigBAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQBAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIA='
    };
    
    function playSound(type) {
      if (uiState.soundEnabled && sounds[type]) {
        const audio = new Audio(sounds[type]);
        audio.volume = 0.3;
        audio.play().catch(() => {});
      }
    }

    // Global error handler
    window.addEventListener('error', (event) => {
      debugLog('ERROR', 'Uncaught error: ' + event.message, {
        filename: event.filename,
        line: event.lineno,
        col: event.colno,
        error: event.error
      });
      showError('Unexpected error: ' + event.message);
      return true;
    });
    
    window.addEventListener('unhandledrejection', (event) => {
      debugLog('ERROR', 'Unhandled promise rejection: ' + event.reason);
      showError('Unhandled error: ' + event.reason);
      return true;
    });
    
    // Initialize Cline communication
    window.addEventListener('load', () => {
      debugLog('INIT', 'Page loaded, sending ready message to parent');
      parent.postMessage({ type: 'cline:ready' }, '*');
      updateConnectionStatus(true);
    });

    // Handle messages from parent
    window.addEventListener('message', (event) => {
      const { type, payload } = event.data;
      debugLog('MESSAGE_IN', 'Received: ' + type, payload);
      
      switch (type) {
        case 'init':
          debugLog('INIT', 'Cline initialized with config', payload);
          uiState.isConnected = true;
          updateConnectionStatus(true);
          break;
        case 'step:result':
          handleStepResult(payload);
          break;
        case 'approval:response':
          handleApprovalResponse(payload);
          break;
        case 'user:message':
          addMessage('user', payload.content);
          processMessage(payload.content);
          break;
        default:
          debugLog('MESSAGE_IN', 'Unknown message type: ' + type);
      }
    });

    function sendMessage() {
      try {
        debugLog('SEND', 'sendMessage() called');
        
        const input = document.getElementById('messageInput');
        const sendBtn = document.getElementById('sendButton');
        
        if (!input) {
          debugLog('ERROR', 'Input field not found!');
          showError('Input field not found');
          return;
        }
        
        const message = input.value.trim();
        debugLog('SEND', 'Message content: "' + message + '"');
        
        if (!message) {
          debugLog('WARN', 'Empty message, ignoring');
          // Visual feedback for empty message
          input.style.borderColor = '#f87171';
          sendBtn.classList.add('error');
          setTimeout(() => {
            input.style.borderColor = '';
            sendBtn.classList.remove('error');
          }, 500);
          return;
        }
        
        if (uiState.isSending) {
          debugLog('WARN', 'Already sending a message, please wait');
          return;
        }
        
        // Update UI state
        uiState.isSending = true;
        uiState.messageCount++;
        
        // Visual feedback - animated button state
        if (sendBtn) {
          sendBtn.classList.add('sending');
          sendBtn.disabled = true;
          const sendIcon = sendBtn.querySelector('.send-icon');
          const sendText = sendBtn.querySelector('.send-text');
          if (sendIcon) {
            sendIcon.innerHTML = '<path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>';
          }
        }
        
        debugLog('UI', 'Adding user message to chat');
        addMessage('user', message);
        input.value = '';
        playSound('send');
        
        // Reset character counter
        const counter = document.getElementById('charCounter');
        if (counter) {
          counter.textContent = '0/2000';
          counter.style.color = '#888';
        }
        
        // Send to parent for processing
        debugLog('IPC', 'Sending message to parent frame');
        parent.postMessage({
          type: 'cline:message',
          payload: { message: { id: Date.now().toString(), role: 'user', content: message } }
        }, '*');
        
        // Start processing with REAL Claude API - NO SIMULATION
        debugLog('API', 'Starting Claude API processing');
        processMessage(message);
        
      } catch (error) {
        debugLog('ERROR', 'Error in sendMessage: ' + error.message, error);
        showError('Failed to send message: ' + error.message);
        resetSendButton();
      }
    }
    
    function resetSendButton() {
      const sendBtn = document.getElementById('sendButton');
      if (sendBtn) {
        sendBtn.classList.remove('sending', 'error');
        sendBtn.disabled = false;
        const sendIcon = sendBtn.querySelector('.send-icon');
        if (sendIcon) {
          sendIcon.innerHTML = '<path d="M22 2L11 13"></path><path d="M22 2L15 22L11 13L2 9L22 2Z"></path>';
        }
        // Add success animation
        sendBtn.style.transform = 'scale(0.95)';
        setTimeout(() => {
          sendBtn.style.transform = '';
        }, 100);
      }
      uiState.isSending = false;
    }
    
    function updateConnectionStatus(connected) {
      const statusDot = document.querySelector('.connection-status');
      if (statusDot) {
        statusDot.style.backgroundColor = connected ? '#4ade80' : '#f87171';
        statusDot.title = connected ? 'Connected' : 'Disconnected';
      }
    }
    
    function showError(message) {
      uiState.lastError = message;
      const errorDiv = document.createElement('div');
      errorDiv.className = 'error-toast';
      errorDiv.textContent = '⚠️ ' + message;
      errorDiv.style.cssText = 'position: fixed; top: 20px; right: 20px; background: #f87171; color: white; padding: 12px 20px; border-radius: 8px; z-index: 1000; animation: slideIn 0.3s ease-out;';
      document.body.appendChild(errorDiv);
      
      setTimeout(() => {
        errorDiv.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => errorDiv.remove(), 300);
      }, 3000);
    }
    
    // Add event listeners when DOM is ready
    window.addEventListener('DOMContentLoaded', () => {
      debugLog('DOM', 'DOMContentLoaded event fired');
      
      const sendBtn = document.getElementById('sendButton');
      const inputField = document.getElementById('messageInput');
      
      if (sendBtn) {
        debugLog('DOM', 'Send button found, adding click listener');
        sendBtn.addEventListener('click', (e) => {
          debugLog('CLICK', 'Send button clicked');
          e.preventDefault();
          sendMessage();
        });
        
        // Add ripple effect on click
        sendBtn.addEventListener('mousedown', (e) => {
          if (!uiState.isSending) {
            const ripple = document.createElement('span');
            ripple.className = 'ripple';
            ripple.style.cssText = 'position: absolute; background: rgba(255,255,255,0.5); border-radius: 50%; transform: scale(0); animation: ripple-effect 0.6s ease-out;';
            const rect = sendBtn.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            ripple.style.width = ripple.style.height = size + 'px';
            ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
            ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
            sendBtn.appendChild(ripple);
            setTimeout(() => ripple.remove(), 600);
          }
        });
      } else {
        debugLog('ERROR', 'Send button not found in DOM!');
      }
      
      if (inputField) {
        debugLog('DOM', 'Input field found, adding keypress listener');
        
        inputField.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            debugLog('KEYPRESS', 'Enter key pressed in input field');
            e.preventDefault();
            sendMessage();
          } else if (e.key === 'Enter' && e.ctrlKey) {
            debugLog('KEYPRESS', 'Ctrl+Enter pressed in input field');
            e.preventDefault();
            sendMessage();
          }
        });
        
        // Add input validation and typing indicator
        inputField.addEventListener('input', (e) => {
          const length = e.target.value.length;
          const counter = document.getElementById('charCounter');
          if (counter) {
            counter.textContent = length + '/2000';
            if (length > 1900) {
              counter.style.color = '#f87171';
            } else if (length > 1500) {
              counter.style.color = '#fbbf24';
            } else {
              counter.style.color = '#888';
            }
          }
          
          // Show typing indicator
          const sendBtn = document.getElementById('sendButton');
          if (sendBtn && length > 0 && !uiState.isSending) {
            sendBtn.classList.add('pulse');
            clearTimeout(uiState.typingTimeout);
            uiState.typingTimeout = setTimeout(() => {
              sendBtn.classList.remove('pulse');
            }, 1000);
          }
        });
        
        // Focus indicator
        inputField.addEventListener('focus', () => {
          inputField.style.boxShadow = '0 0 0 2px #667eea';
        });
        
        inputField.addEventListener('blur', () => {
          inputField.style.boxShadow = '';
        });
      } else {
        debugLog('ERROR', 'Input field not found in DOM!');
      }
      
      // Add debug panel toggle
      const debugToggle = document.createElement('button');
      debugToggle.innerHTML = '🐛';
      debugToggle.style.cssText = 'position: fixed; bottom: 20px; left: 20px; width: 40px; height: 40px; border-radius: 50%; background: #2d2d2d; border: 2px solid #667eea; cursor: pointer; z-index: 1000; font-size: 20px;';
      debugToggle.title = 'Toggle Debug Panel';
      debugToggle.onclick = toggleDebugPanel;
      document.body.appendChild(debugToggle);
      
      debugLog('INIT', 'All event listeners attached successfully');
    });

    async function processMessage(message) {
      debugLog('PROCESS', 'Starting message processing');
      const startTime = Date.now();
      
      showThinking();
      
      try {
        // Send to Claude API
        debugLog('API', 'Sending request to /api/cline/chat');
        const response = await fetch('/api/cline/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messages: [
              { role: 'user', content: message }
            ]
          })
        });
        
        debugLog('API', 'Response status: ' + response.status);
        
        if (!response.ok) {
          throw new Error('API returned status ' + response.status);
        }
        
        const data = await response.json();
        const responseTime = Date.now() - startTime;
        debugLog('API', 'Response received in ' + responseTime + 'ms', data);
        
        hideThinking();
        resetSendButton();
        
        if (data.refusal) {
          debugLog('API', 'Claude refused the request');
          addMessage('assistant', '⚠️ ' + data.content);
        } else {
          // Process Claude's response
          let content = data.content;
          debugLog('CONTENT', 'Processing response content', { length: content.length });
          
          // Check for commands in the response
          if (content.includes('<bash>') || content.includes('<read>')) {
            debugLog('COMMANDS', 'Found commands in response');
            // Parse and execute commands using RegExp constructor
            const bashMatches = content.match(/<bash>(.*?)<\/bash>/gs) || [];
            const readMatches = content.match(/<read>(.*?)<\/read>/gs) || [];
            
            // Create task steps from commands
            const steps = [];
            bashMatches.forEach((match, i) => {
              const cmd = match.replace(/<\/?bash>/g, '').trim();
              steps.push({
                id: 'bash-' + i,
                type: 'execute_command',
                description: 'Running: ' + cmd,
                status: 'pending',
                input: { command: cmd }
              });
            });
            
            readMatches.forEach((match, i) => {
              const path = match.replace(/<\/?read>/g, '').trim();
              steps.push({
                id: 'read-' + i,
                type: 'read_file',
                description: 'Reading: ' + path,
                status: 'pending',
                input: { path: path }
              });
            });
            
            if (steps.length > 0) {
              const task = {
                id: Date.now().toString(),
                description: 'Executing Claude\'s plan',
                status: 'executing',
                steps: steps,
                currentStepIndex: 0
              };
              
              parent.postMessage({
                type: 'cline:task:start',
                payload: { task }
              }, '*');
              
              // Execute steps
              for (const step of steps) {
                showTaskStep(step);
                parent.postMessage({
                  type: 'cline:task:step',
                  payload: { step }
                }, '*');
                
                // Wait for step result
                await new Promise(resolve => {
                  const handler = (event) => {
                    if (event.data.type === 'step:result' && event.data.payload.stepId === step.id) {
                      window.removeEventListener('message', handler);
                      resolve(event.data.payload.output);
                    }
                  };
                  window.addEventListener('message', handler);
                });
              }
            }
            
            // Show Claude's response - use RegExp constructor to avoid escaping issues
            const cleanContent = content.replace(/<(bash|read)>.*?<\/(bash|read)>/gs, '[Command executed]');
            addMessage('assistant', cleanContent);
          } else {
            // Just show the response
            addMessage('assistant', content);
            playSound('receive');
          }
        }
      } catch (error) {
        debugLog('ERROR', 'Failed to process message: ' + error.message, error);
        hideThinking();
        resetSendButton();
        
        // Show detailed error to user
        const errorMessage = 'Error connecting to Claude: ' + error.message;
        addMessage('assistant', errorMessage);
        showError(errorMessage);
        
        // Log full error details
        console.error('Claude API error:', error);
        
        // Track error in UI state
        uiState.lastError = error.message;
      }
    }

    // REMOVED generateTaskSteps - NO MOCK DATA, ONLY REAL CLAUDE API
    // REMOVED executeNextStep - NO SIMULATION, ONLY REAL RESPONSES

    function handleStepResult(payload) {
      // Handle step completion
      addMessage('system', 'Step completed: ' + payload.output);
    }

    function handleApprovalResponse(payload) {
      // Handle approval response
      addMessage('system', 'Approval: ' + payload.decision);
    }

    function addMessage(role, content) {
      const chat = document.getElementById('chat');
      const messageDiv = document.createElement('div');
      messageDiv.className = 'message ' + role;
      messageDiv.innerHTML = '<div class="message-bubble">' + content + '</div>';
      chat.appendChild(messageDiv);
      chat.scrollTop = chat.scrollHeight;
    }

    function showThinking() {
      const chat = document.getElementById('chat');
      const thinkingDiv = document.createElement('div');
      thinkingDiv.id = 'thinking';
      thinkingDiv.className = 'thinking';
      thinkingDiv.innerHTML = 
        '<span>Cline is thinking</span>' +
        '<div class="thinking-dots">' +
          '<span></span>' +
          '<span></span>' +
          '<span></span>' +
        '</div>';
      chat.appendChild(thinkingDiv);
      chat.scrollTop = chat.scrollHeight;
    }

    function hideThinking() {
      const thinking = document.getElementById('thinking');
      if (thinking) thinking.remove();
    }

    function showTaskStep(step) {
      const chat = document.getElementById('chat');
      const stepDiv = document.createElement('div');
      stepDiv.className = 'task-indicator';
      stepDiv.innerHTML = 
        '<div class="task-step ' + step.status + '">' +
          '<span>▶</span>' +
          '<span>' + step.description + '</span>' +
        '</div>';
      chat.appendChild(stepDiv);
      chat.scrollTop = chat.scrollHeight;
    }

    // Debug panel functionality
    function toggleDebugPanel() {
      let panel = document.getElementById('debugPanelContainer');
      
      if (!panel) {
        // Create debug panel if it doesn't exist
        panel = document.createElement('div');
        panel.id = 'debugPanelContainer';
        panel.style.cssText = 'position: fixed; bottom: 70px; left: 20px; width: 400px; height: 300px; background: #1e1e1e; border: 2px solid #667eea; border-radius: 8px; z-index: 999; display: flex; flex-direction: column; box-shadow: 0 4px 20px rgba(0,0,0,0.5);';
        
        const header = document.createElement('div');
        header.style.cssText = 'padding: 10px; background: #667eea; color: white; font-weight: bold; display: flex; justify-content: space-between; align-items: center;';
        header.innerHTML = '<span>🐛 Debug Console</span><button onclick="clearDebugPanel()" style="background: transparent; border: none; color: white; cursor: pointer;">Clear</button>';
        
        const debugPanel = document.createElement('div');
        debugPanel.id = 'debugPanel';
        debugPanel.style.cssText = 'flex: 1; overflow-y: auto; padding: 10px; font-family: monospace; font-size: 11px; color: #e0e0e0;';
        
        const stats = document.createElement('div');
        stats.id = 'debugStats';
        stats.style.cssText = 'padding: 10px; border-top: 1px solid #3d3d3d; font-size: 11px; color: #888;';
        updateDebugStats();
        
        panel.appendChild(header);
        panel.appendChild(debugPanel);
        panel.appendChild(stats);
        document.body.appendChild(panel);
        
        debugLog('DEBUG', 'Debug panel created');
      } else {
        // Toggle visibility
        panel.style.display = panel.style.display === 'none' ? 'flex' : 'none';
        debugLog('DEBUG', 'Debug panel toggled: ' + panel.style.display);
      }
    }
    
    function clearDebugPanel() {
      const panel = document.getElementById('debugPanel');
      if (panel) {
        panel.innerHTML = '';
        debugLog('DEBUG', 'Debug panel cleared');
      }
    }
    
    function updateDebugStats() {
      const stats = document.getElementById('debugStats');
      if (stats) {
        stats.innerHTML = 
          'Connected: ' + (uiState.isConnected ? '✅' : '❌') + ' | ' +
          'Messages: ' + uiState.messageCount + ' | ' +
          'Sending: ' + (uiState.isSending ? 'Yes' : 'No') + ' | ' +
          'Last Error: ' + (uiState.lastError || 'None');
      }
      
      // Update every second
      setTimeout(updateDebugStats, 1000);
    }
    
    // Add CSS animations
    const style = document.createElement('style');
    style.textContent = 
      '@keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }' +
      '@keyframes slideOut { from { transform: translateX(0); } to { transform: translateX(100%); } }' +
      '@keyframes ripple-effect { to { transform: scale(4); opacity: 0; } }' +
      '.debug-entry { padding: 2px 0; border-bottom: 1px solid #3d3d3d; }' +
      '.debug-time { color: #888; font-size: 10px; }' +
      '.debug-cat { color: #667eea; font-weight: bold; }' +
      '.connection-status { position: absolute; top: 10px; right: 10px; width: 10px; height: 10px; border-radius: 50%; background: #4ade80; }' +
      '#charCounter { position: absolute; bottom: 5px; right: 5px; font-size: 11px; color: #888; }' +
      '.ripple { pointer-events: none; }';
    document.head.appendChild(style);
    
    // Enter key handler moved to DOMContentLoaded event above
  </script>
</body>
</html>
      `
      
      return new NextResponse(fallbackHtml, {
        headers: {
          'Content-Type': 'text/html',
        },
      })
    }
  } catch (error) {
    console.error('Error serving Cline UI:', error)
    return NextResponse.json({ error: 'Failed to load Cline UI' }, { status: 500 })
  }
}