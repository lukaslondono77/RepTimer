import { useState, useEffect, useRef, useCallback } from 'react';
import AICoachWorker from '../workers/ai.worker.js?worker';

export default function useAI(onAction) {
  const [status, setStatus] = useState('idle'); // idle | loading | ready | generating | error
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [messages, setMessages] = useState([]);
  
  const workerRef = useRef(null);

  // Initialize the worker on mount
  useEffect(() => {
    workerRef.current = new AICoachWorker();

    workerRef.current.onmessage = (e) => {
      const { type, data } = e.data;

      if (type === 'progress') {
        setProgress(data);
      } else if (type === 'ready') {
        setStatus('ready');
        setProgress(null);
        setError(null);
      } else if (type === 'error') {
        setStatus('error');
        setError(data);
        setProgress(null);
      } else if (type === 'result') {
        setStatus('ready');
        setError(null);
        
        let replyText = data;
        let parsedCommand = null;

        // Parse command from LLM response
        // Matches CMD: followed by a JSON block
        const cmdMatch = replyText.match(/CMD:({.*})/);
        if (cmdMatch) {
          try {
            parsedCommand = JSON.parse(cmdMatch[1]);
            // Remove the CMD line from user display
            replyText = replyText.replace(/CMD:{.*}/, '').trim();
          } catch (err) {
            console.error('Failed to parse command JSON:', err);
          }
        }

        // Add assistant reply to messages
        setMessages((prev) => [...prev, { role: 'assistant', content: replyText }]);

        // Execute action callback if present
        if (parsedCommand && onAction) {
          onAction(parsedCommand);
        }
      }
    };

    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
      }
    };
  }, [onAction]);

  const loadModel = useCallback(() => {
    if (status !== 'idle' && status !== 'error') return;
    setStatus('loading');
    setError(null);
    workerRef.current.postMessage({ type: 'load' });
  }, [status]);

  const sendMessage = useCallback((text, contextSystemMessage) => {
    if (status !== 'ready') return;
    
    // Add user message to history
    const newMessages = [...messages, { role: 'user', content: text }];
    setMessages(newMessages);
    setStatus('generating');

    // Build payload including dynamic context if provided
    const payload = [];
    if (contextSystemMessage) {
      payload.push({ role: 'system', content: contextSystemMessage });
    }
    payload.push(...newMessages);

    // Post to worker
    workerRef.current.postMessage({
      type: 'generate',
      messages: payload
    });
  }, [status, messages]);

  const clearChat = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    status,
    progress,
    error,
    messages,
    loadModel,
    sendMessage,
    clearChat,
    setMessages
  };
}
