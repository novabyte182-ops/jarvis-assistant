// AI Chat Controller

let chatHistory = [];

async function sendChatMessage() {
    const inputEl = document.getElementById('chat-input');
    const message = inputEl.value.trim();
    
    if (!message) return;
    
    // Clear input
    inputEl.value = '';
    
    // Add user message to UI
    appendMessage(message, 'user');
    
    // Show typing indicator
    document.getElementById('typing-indicator').classList.remove('hidden');
    scrollToBottom();
    
    try {
        // Send to backend
        const data = await apiCall('/api/chat', 'POST', {
            message: message,
            history: chatHistory
        });
        
        // Hide typing indicator
        document.getElementById('typing-indicator').classList.add('hidden');
        
        if (data.response) {
            appendMessage(data.response, 'jarvis');
            speak(data.response.replace(/[*_#`]/g, '')); // Speak response without markdown
            
            // Update history
            chatHistory.push({ role: 'user', parts: message });
            chatHistory.push({ role: 'model', parts: data.response });
            
            // Keep history manageable
            if (chatHistory.length > 20) {
                chatHistory = chatHistory.slice(chatHistory.length - 20);
            }
        }
    } catch (error) {
        document.getElementById('typing-indicator').classList.add('hidden');
        appendMessage("I'm sorry, I'm having trouble connecting right now.", 'jarvis');
    }
}

function sendSuggestion(text) {
    document.getElementById('chat-input').value = text;
    sendChatMessage();
}

function appendMessage(text, sender) {
    const messagesContainer = document.getElementById('chat-messages');
    
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${sender}`;
    
    const avatar = sender === 'user' ? 'U' : 'J';
    
    // Proper markdown parsing for the response
    let formattedText = escapeHTML(text);
    if (sender === 'jarvis') {
        if (typeof marked !== 'undefined') {
            formattedText = marked.parse(text);
        } else {
            formattedText = formattedText.replace(/\n/g, '<br>');
        }
    }
    
    bubble.innerHTML = `
        <div class="bubble-avatar">${avatar}</div>
        <div class="bubble-content">
            <p>${formattedText}</p>
        </div>
    `;
    
    messagesContainer.appendChild(bubble);
    scrollToBottom();
}

function scrollToBottom() {
    const container = document.getElementById('chat-messages');
    container.scrollTop = container.scrollHeight;
}

// Handle Enter key
document.getElementById('chat-input')?.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        sendChatMessage();
    }
});
