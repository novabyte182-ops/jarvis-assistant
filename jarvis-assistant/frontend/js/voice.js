// Voice Interface (Speech Recognition & Synthesis)

let recognition = null;
let isListening = false;
let synth = window.speechSynthesis;
let jarvisVoice = null;

function initVoice() {
    // Setup Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onstart = () => {
            isListening = true;
            document.getElementById('mic-fab').classList.add('listening');
            document.getElementById('voice-overlay').classList.remove('hidden');
            document.getElementById('voice-transcript').textContent = 'Listening...';
        };

        recognition.onresult = (event) => {
            let interimTranscript = '';
            let finalTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                } else {
                    interimTranscript += event.results[i][0].transcript;
                }
            }

            document.getElementById('voice-transcript').textContent = finalTranscript || interimTranscript;

            if (finalTranscript) {
                processVoiceCommand(finalTranscript.trim());
            }
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error', event.error);
            stopVoice();
            if (event.error !== 'no-speech') {
                showToast(`Voice error: ${event.error}`, 'error');
            }
        };

        recognition.onend = () => {
            stopVoice();
        };
    } else {
        console.warn('Speech Recognition API not supported in this browser.');
        document.getElementById('mic-fab').style.display = 'none';
    }

    // Setup Speech Synthesis Voices
    if (synth) {
        // Voices load asynchronously
        synth.onvoiceschanged = () => {
            const voices = synth.getVoices();
            // Try to find a good British/Professional male voice for Jarvis
            jarvisVoice = voices.find(v => v.name.includes('Google UK English Male')) || 
                          voices.find(v => v.lang === 'en-GB' && v.name.includes('Male')) ||
                          voices.find(v => v.lang.startsWith('en')) || 
                          voices[0];
        };
    }
}

function toggleVoice() {
    if (!recognition) return showToast('Voice not supported on this device.', 'error');
    
    if (isListening) {
        stopVoice();
    } else {
        try {
            recognition.start();
        } catch (e) {
            console.error('Recognition already started');
        }
    }
}

function stopVoice() {
    isListening = false;
    document.getElementById('mic-fab').classList.remove('listening');
    document.getElementById('voice-overlay').classList.add('hidden');
    if (recognition) {
        try { recognition.stop(); } catch(e) {}
    }
}

function speak(text) {
    if (!synth) return;
    
    // Cancel any ongoing speech
    synth.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    if (jarvisVoice) utterance.voice = jarvisVoice;
    utterance.rate = 1.0;
    utterance.pitch = 0.9; // Slightly lower pitch for Jarvis feel
    
    synth.speak(utterance);
}

// Process voice commands intelligently
function processVoiceCommand(transcript) {
    const lower = transcript.toLowerCase();
    
    // Command patterns
    if (lower.includes('add task') || lower.includes('remind me to')) {
        const title = lower.replace(/add task|remind me to/g, '').trim();
        if (title) {
            openTaskModal(title);
            switchTab('tasks');
            speak("I've opened the task form for you. Please confirm the details.");
            return;
        }
    }
    
    if (lower.includes('show my tasks') || lower.includes('what are my tasks')) {
        switchTab('tasks');
        speak("Here are your current tasks, sir.");
        return;
    }
    
    if (lower.includes('prayer times') || lower.includes('when is')) {
        switchTab('prayers');
        speak("Displaying today's prayer schedule.");
        return;
    }
    
    if (lower.includes('schedule') || lower.includes('agenda')) {
        switchTab('schedule');
        speak("Here is your schedule for today.");
        return;
    }

    // Default: Send to AI Chat
    switchTab('chat');
    document.getElementById('chat-input').value = transcript;
    sendChatMessage();
}
