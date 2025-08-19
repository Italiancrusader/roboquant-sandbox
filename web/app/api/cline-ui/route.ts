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
    .send-button {
      padding: 10px 20px;
      background: #667eea;
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      transition: background 0.2s;
    }
    .send-button:hover {
      background: #5a67d8;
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
    <div class="input-row">
      <input 
        type="text" 
        class="input-field" 
        id="messageInput"
        placeholder="Tell me what you want to build..."
        autofocus
      />
      <button class="send-button" onclick="sendMessage()">Send</button>
    </div>
  </div>

  <script>
    // Initialize Cline communication
    window.addEventListener('load', () => {
      parent.postMessage({ type: 'cline:ready' }, '*');
    });

    // Handle messages from parent
    window.addEventListener('message', (event) => {
      const { type, payload } = event.data;
      
      switch (type) {
        case 'init':
          console.log('Cline initialized with:', payload);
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
      }
    });

    function sendMessage() {
      const input = document.getElementById('messageInput');
      const message = input.value.trim();
      if (!message) return;
      
      addMessage('user', message);
      input.value = '';
      
      // Send to parent for processing
      parent.postMessage({
        type: 'cline:message',
        payload: { message: { id: Date.now().toString(), role: 'user', content: message } }
      }, '*');
      
      // Start processing
      processMessage(message);
    }

    async function processMessage(message) {
      showThinking();
      
      try {
        // Send to Claude API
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
        
        const data = await response.json();
        hideThinking();
        
        if (data.refusal) {
          addMessage('assistant', '⚠️ ' + data.content);
        } else {
          // Process Claude's response
          let content = data.content;
          
          // Check for commands in the response
          if (content.includes('<bash>') || content.includes('<read>')) {
            // Parse and execute commands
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
            
            // Show Claude's response
            addMessage('assistant', content.replace(/<(bash|read)>.*?<\/(bash|read)>/gs, '[Command executed]'));
          } else {
            // Just show the response
            addMessage('assistant', content);
          }
        }
      } catch (error) {
        hideThinking();
        addMessage('assistant', 'Error connecting to Claude: ' + error.message);
        console.error('Claude API error:', error);
      }
    }

    function generateTaskSteps(message) {
      // Generate task steps based on the message
      const steps = [];
      
      if (message.toLowerCase().includes('analyze')) {
        steps.push(
          { id: '1', type: 'read_file', description: 'Reading project structure', status: 'pending' },
          { id: '2', type: 'execute_command', description: 'Checking dependencies', status: 'pending' },
          { id: '3', type: 'think', description: 'Analyzing codebase', status: 'pending' }
        );
      } else {
        steps.push(
          { id: '1', type: 'think', description: 'Planning approach', status: 'pending' },
          { id: '2', type: 'write_file', description: 'Implementing solution', status: 'pending' },
          { id: '3', type: 'execute_command', description: 'Testing changes', status: 'pending' }
        );
      }
      
      return steps;
    }

    function executeNextStep(task) {
      if (task.currentStepIndex >= task.steps.length) {
        addMessage('assistant', 'Task completed successfully!');
        return;
      }
      
      const step = task.steps[task.currentStepIndex];
      step.status = 'in_progress';
      
      showTaskStep(step);
      
      // Send step to parent for execution
      parent.postMessage({
        type: 'cline:task:step',
        payload: { step }
      }, '*');
    }

    function handleStepResult(payload) {
      // Handle step completion
      addMessage('system', \`Step completed: \${payload.output}\`);
    }

    function handleApprovalResponse(payload) {
      // Handle approval response
      addMessage('system', \`Approval: \${payload.decision}\`);
    }

    function addMessage(role, content) {
      const chat = document.getElementById('chat');
      const messageDiv = document.createElement('div');
      messageDiv.className = \`message \${role}\`;
      messageDiv.innerHTML = \`<div class="message-bubble">\${content}</div>\`;
      chat.appendChild(messageDiv);
      chat.scrollTop = chat.scrollHeight;
    }

    function showThinking() {
      const chat = document.getElementById('chat');
      const thinkingDiv = document.createElement('div');
      thinkingDiv.id = 'thinking';
      thinkingDiv.className = 'thinking';
      thinkingDiv.innerHTML = \`
        <span>Cline is thinking</span>
        <div class="thinking-dots">
          <span></span>
          <span></span>
          <span></span>
        </div>
      \`;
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
      stepDiv.innerHTML = \`
        <div class="task-step \${step.status}">
          <span>▶</span>
          <span>\${step.description}</span>
        </div>
      \`;
      chat.appendChild(stepDiv);
      chat.scrollTop = chat.scrollHeight;
    }

    // Handle Enter key
    document.getElementById('messageInput').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') sendMessage();
    });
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