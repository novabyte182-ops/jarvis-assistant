"""AI chat service for JARVIS using free providers or local models."""
import requests
import config

SYSTEM_PROMPT = (
    "You are JARVIS, an intelligent AI study assistant for a university student. "
    "You help with academics, exam preparation, assignment planning, concept explanations, "
    "study strategies, and time management. Be concise, helpful, and proactive. "
    "When the user mentions a task or deadline, suggest adding it to their task list. "
    "When asked about prayer times, let them know they can check the Prayer tab. "
    "Respond in English. Keep responses under 300 words unless detailed explanation is needed. "
    "Use bullet points and clear formatting when explaining concepts."
)

def _chat_with_ollama(message: str, history: list) -> str:
    """Chat using a local Ollama model (e.g., llama3)."""
    url = f"{config.OLLAMA_URL}/api/chat"
    
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    
    if history:
        for msg in history[-10:]:
            role = "assistant" if msg.get("role") == "model" else "user"
            content = msg.get("parts", msg.get("text", ""))
            if isinstance(content, list):
                content = " ".join(content)
            messages.append({"role": role, "content": content})
            
    messages.append({"role": "user", "content": message})
    
    try:
        response = requests.post(url, json={
            "model": "llama3",  # Default model for local usage
            "messages": messages,
            "stream": False
        }, timeout=60)
        
        if response.status_code == 200:
            return response.json().get("message", {}).get("content", "Error parsing response")
        else:
            return f"Ollama error: {response.text}"
    except Exception as e:
        return f"Failed to connect to local Ollama model at {config.OLLAMA_URL}. Ensure it is running. Error: {e}"

def _chat_with_g4f(message: str, history: list) -> str:
    """Chat using g4f free providers."""
    import g4f
    
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    
    if history:
        for msg in history[-10:]:
            role = "assistant" if msg.get("role") == "model" else "user"
            content = msg.get("parts", msg.get("text", ""))
            if isinstance(content, list):
                content = " ".join(content)
            messages.append({"role": role, "content": content})
            
    messages.append({"role": "user", "content": message})
    
    try:
        client = g4f.client.Client()
        response = client.chat.completions.create(
            model="gpt-4",
            messages=messages
        )
        return response.choices[0].message.content
    except Exception as e:
        return f"I encountered an issue connecting to my free providers. Please try again. Error: {e}"

def chat(message: str, history: list = None) -> str:
    """
    Send a message to the chosen AI provider.
    
    Args:
        message: User's message text.
        history: List of {"role": "user"|"model", "parts": "text"} dicts.
    """
    provider = config.AI_PROVIDER.lower()
    
    if provider == "ollama":
        return _chat_with_ollama(message, history)
    else:
        return _chat_with_g4f(message, history)
