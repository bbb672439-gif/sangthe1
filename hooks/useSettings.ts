import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Settings, ApiKeySource } from '../types';

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const storedSettings = localStorage.getItem('appSettings');
      if (storedSettings) {
        const parsed = JSON.parse(storedSettings);
        
        // Migration from old format (customApiKey: string) to new format (customApiKeys: string[])
        if (typeof parsed.customApiKey === 'string' && !Array.isArray(parsed.customApiKeys)) {
          return {
            apiKeySource: parsed.apiKeySource || ApiKeySource.DEFAULT,
            customApiKeys: parsed.customApiKey ? [parsed.customApiKey] : [],
            currentApiKeyIndex: 0,
          };
        }

        // Basic validation for new format
        if (parsed.apiKeySource && Array.isArray(parsed.customApiKeys) && typeof parsed.currentApiKeyIndex === 'number') {
          return parsed;
        }
      }
    } catch (error) {
      console.error("Failed to parse settings from localStorage", error);
    }
    // Default settings
    return {
      apiKeySource: ApiKeySource.DEFAULT,
      customApiKeys: [],
      currentApiKeyIndex: 0,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem('appSettings', JSON.stringify(settings));
    } catch (error) {
      console.error("Failed to save settings to localStorage", error);
    }
  }, [settings]);

  const setApiKeySource = (source: ApiKeySource) => {
    setSettings(prev => ({ ...prev, apiKeySource: source }));
  };

  const setCustomApiKeys = (keys: string[]) => {
    setSettings(prev => {
        // Ensure the current index is valid after keys are removed.
        const newIndex = Math.max(0, Math.min(prev.currentApiKeyIndex, keys.length - 1));
        return { ...prev, customApiKeys: keys, currentApiKeyIndex: newIndex };
    });
  };

  const rotateApiKey = useCallback(() => {
    setSettings(prev => {
      const validKeys = prev.customApiKeys.filter(k => k.trim() !== '');
      if (prev.apiKeySource !== ApiKeySource.CUSTOM || validKeys.length <= 1) {
        return prev; // No rotation possible or needed.
      }
      const nextIndex = (prev.currentApiKeyIndex + 1) % prev.customApiKeys.length;
      console.log(`Rotating API key from index ${prev.currentApiKeyIndex} to ${nextIndex}`);
      return { ...prev, currentApiKeyIndex: nextIndex };
    });
  }, []);

  const setCurrentApiKeyIndex = (index: number) => {
    setSettings(prev => {
      if (prev.apiKeySource !== ApiKeySource.CUSTOM || index < 0 || index >= prev.customApiKeys.length) {
        return prev; // Invalid index or not in custom mode
      }
      if (index !== prev.currentApiKeyIndex) {
         console.log(`Manually setting API key to index: ${index}`);
         return { ...prev, currentApiKeyIndex: index };
      }
      return prev;
    });
  };
  
  const effectiveApiKey = useMemo(() => {
    if (settings.apiKeySource === ApiKeySource.CUSTOM) {
        const keys = settings.customApiKeys;
        const index = settings.currentApiKeyIndex;
        if (keys && keys.length > 0 && index >= 0 && index < keys.length) {
            return keys[index];
        }
        return ''; // No custom key available
    }
    return process.env.API_KEY;
  }, [settings]);
  
  const isKeyConfigured = useMemo(() => {
      if (settings.apiKeySource === ApiKeySource.DEFAULT) {
          return !!process.env.API_KEY;
      }
      return settings.customApiKeys.some(key => !!key.trim());
  }, [settings]);

  const geminiService = useMemo(() => {
    if (!effectiveApiKey) {
      return null;
    }
    try {
      return new GoogleGenAI({ apiKey: effectiveApiKey });
    } catch (error) {
      console.error("Failed to initialize Gemini AI Client:", error);
      return null;
    }
  }, [effectiveApiKey]);
  
  const callGeminiWithRotation = useCallback(async <T>(
    apiCall: (service: GoogleGenAI) => Promise<T>
  ): Promise<T> => {
    if (!isKeyConfigured) {
        throw new Error("No API key configured.");
    }
    
    const validCustomKeys = settings.customApiKeys.filter(k => k.trim());
    if (settings.apiKeySource !== ApiKeySource.CUSTOM || validCustomKeys.length <= 1) {
      if (!geminiService) throw new Error("Gemini service not initialized.");
      try {
        return await apiCall(geminiService);
      } catch (error) {
        console.error("API call failed with the single available key:", error);
        throw error;
      }
    }
    
    // Logic for multiple custom keys
    let lastError: any = null;
    const startIndex = Math.max(0, Math.min(settings.currentApiKeyIndex, validCustomKeys.length - 1));

    for (let i = 0; i < validCustomKeys.length; i++) {
        const keyIndexInValidArray = (startIndex + i) % validCustomKeys.length;
        const currentApiKey = validCustomKeys[keyIndexInValidArray];
        const keyIndexInOriginalArray = settings.customApiKeys.indexOf(currentApiKey);
        
        try {
            console.log(`Attempting API call with key index: ${keyIndexInOriginalArray}`);
            const tempService = new GoogleGenAI({ apiKey: currentApiKey });
            const result = await apiCall(tempService);
            
            if (keyIndexInOriginalArray !== settings.currentApiKeyIndex) {
                setCurrentApiKeyIndex(keyIndexInOriginalArray);
            }
            return result;
        } catch (error: any) {
            console.error(`API call failed with key index ${keyIndexInOriginalArray}:`, error.message);
            lastError = error;
            const isKeyRelatedError = (error.toString().includes('429') || error.toString().toLowerCase().includes('quota') || error.toString().includes('API_KEY_INVALID'));
            
            if (!isKeyRelatedError) {
                throw error;
            }
        }
    }
    
    rotateApiKey();
    throw lastError || new Error("All API keys failed after attempting rotation.");

  }, [settings, geminiService, isKeyConfigured, setCurrentApiKeyIndex, rotateApiKey]);


  return {
    settings,
    setApiKeySource,
    setCustomApiKeys,
    rotateApiKey,
    setCurrentApiKeyIndex,
    effectiveApiKey,
    isKeyConfigured,
    geminiService,
    callGeminiWithRotation,
  };
}