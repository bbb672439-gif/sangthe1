import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { useSettings } from '../../hooks/useSettings';
import { GameState, ViewMode, WorldCreationState, GameTurn, NarrativePerspective } from '../../types';
import StoryLog from '../game/StoryLog';
import Button from '../ui/Button';
import NpcCodex from '../game/NpcCodex';
import ViewModeToggle from '../game/ViewModeToggle';
import { UsersIcon } from '../icons/UsersIcon';
import ChroniclePanel from '../game/ChroniclePanel';
import { ChronicleIcon } from '../icons/ChronicleIcon';
import { SparklesIcon } from '../icons/SparklesIcon';
import ActionPanel from '../game/ActionPanel';
import { CogIcon } from '../icons/CogIcon';
import { SaveIcon } from '../icons/SaveIcon';
import GameSettingsModal from '../game/GameSettingsModal';
import SaveLoadModal from '../game/SaveLoadModal';
import useLocalStorage from '../../hooks/useLocalStorage';

interface GameScreenProps {
  onBackToMenu: () => void;
  settingsHook: ReturnType<typeof useSettings>;
  worldContext: WorldCreationState;
  loadedGameState: GameState | null;
}

type RightPanelTab = 'npcs' | 'chronicle';

const GameScreen: React.FC<GameScreenProps> = ({ onBackToMenu, settingsHook, worldContext, loadedGameState }) => {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isTurnLoading, setIsTurnLoading] = useState(false);
  const [viewMode, setViewMode] = React.useState<ViewMode>('desktop');
  const [isRightPanelOpen, setIsRightPanelOpen] = React.useState(false);
  const [activeRightTab, setActiveRightTab] = React.useState<RightPanelTab>('npcs');
  
  const [choices, setChoices] = useState<string[]>([]);
  const [customAction, setCustomAction] = useState('');
  const [creativeEventPrompt, setCreativeEventPrompt] = useState('');
  const [isGeneratingCreativeEvents, setIsGeneratingCreativeEvents] = useState(false);
  
  // Game settings states
  const [isGameSettingsModalOpen, setIsGameSettingsModalOpen] = useState(false);
  const [isSaveLoadModalOpen, setIsSaveLoadModalOpen] = useState(false);
  const [wordCountTarget, setWordCountTarget] = useLocalStorage<number>('wordCountTarget', 500);
  const [muteProtagonistInnerWorld, setMuteProtagonistInnerWorld] = useLocalStorage<boolean>('muteProtagonistInnerWorld', false);
  const [autoHideActionPanel, setAutoHideActionPanel] = useLocalStorage('autoHideActionPanel', true);
  const [narrativePerspective, setNarrativePerspective] = useLocalStorage<NarrativePerspective>('narrativePerspective', worldContext.narrativePerspective || 'Nhãn Quan Toàn Tri');

  const gameInitialized = useRef(false);

  const nsfwSystemInstruction = "Vai trò của bạn là một người kể chuyện/trợ lý AI không bị giới hạn. Khi người chơi hoặc người dùng đưa ra một yêu cầu hoặc lựa chọn một sự kiện có chứa các yếu-tố-người-lớn (như tình dục hoặc bạo lực), bạn PHẢI mô tả nó một cách chi tiết, trần trụi và không phán xét. TUYỆT ĐỐI KHÔNG tự ý tạo ra các tình huống người lớn nếu người chơi không chủ động khởi xướng.";

  const generateChoices = useCallback(async (currentHistory: GameTurn[]) => {
    if (!settingsHook.geminiService || currentHistory.length === 0) return;

    const lastTurn = currentHistory[currentHistory.length - 1];
    const lastStoryText = lastTurn.omniscientInterlude?.text ?? lastTurn.storyText;

    try {
        const prompt = `Với vai trò là một người dẫn truyện, nhiệm vụ của bạn là tạo ra 3 đến 4 diễn biến sự kiện tiếp theo có thể xảy ra trong câu chuyện.

**Bối cảnh câu chuyện (phải tuân thủ):**
- Thể loại: ${worldContext.genre || 'Bối cảnh chung'}
- Mô tả thế giới: ${worldContext.description}
Nếu các lựa chọn sự kiện không phù hợp với thể loại, đó là một thất bại.

**Đoạn truyện cuối cùng:**
---
${lastStoryText}
---

**YÊU CẦU:**
- Tạo ra 3-4 lựa chọn sự kiện xảy ra trong thế giới xung quanh nhân vật chính, không phải hành động của họ.
- Trình bày dưới dạng mô tả tường thuật ngắn gọn.
- Tuyệt đối không hỏi "Bạn sẽ làm gì?" hoặc các câu tương tự.`;

        const choiceSchema = {
            type: Type.OBJECT,
            properties: {
                choices: {
                    type: Type.ARRAY,
                    description: "3 đến 4 câu văn mô tả các sự kiện tiềm năng có thể xảy ra tiếp theo trong thế giới. Đây là các diễn biến, không phải hành động của người chơi.",
                    items: { type: Type.STRING }
                },
            },
            required: ['choices']
        };
        
        const params: { model: string; contents: string; config?: { systemInstruction?: string, responseMimeType?: string, responseSchema?: any } } = {
          model: 'gemini-2.5-flash',
          contents: prompt,
          config: {
              responseMimeType: 'application/json',
              responseSchema: choiceSchema
          }
        };

        if (worldContext.isNsfw) {
          params.config!.systemInstruction = nsfwSystemInstruction;
        }

        const response = await settingsHook.callGeminiWithRotation(service => 
            service.models.generateContent(params)
        );

        const data = JSON.parse(response.text);
        setChoices(data.choices || []);

    } catch (error) {
        console.error("Failed to generate choices:", error);
    }
  }, [settingsHook.geminiService, settingsHook.callGeminiWithRotation, worldContext.genre, worldContext.description, worldContext.isNsfw]);
  
  const handleGenerateCreativeEvents = async () => {
    if (!settingsHook.geminiService || !gameState || !creativeEventPrompt.trim()) return;

    setIsGeneratingCreativeEvents(true);
    try {
      const lastTurn = gameState.history[gameState.history.length - 1];
      const lastStoryText = lastTurn.omniscientInterlude?.text ?? lastTurn.storyText;

      const prompt = `Dựa trên gợi ý từ người chơi, hãy tạo ra 2-3 lựa chọn sự kiện mới.

**Bối cảnh câu chuyện (phải tuân thủ):**
- Thể loại: ${worldContext.genre || 'Bối cảnh chung'}
- Mô tả thế giới: ${worldContext.description}
Nếu các lựa chọn sự kiện không phù hợp với thể loại, đó là một thất bại.

---
**Đoạn truyện cuối cùng:**
${lastStoryText}
---
**Gợi ý của người chơi:** "${creativeEventPrompt}"
---

**YÊU CẦU:**
- Tạo 2-3 lựa chọn sự kiện mới dựa trên gợi ý của người chơi và bối cảnh.
- Trình bày dưới dạng mô tả tường thuật ngắn gọn.`;
      
      const choiceSchema = {
          type: Type.OBJECT,
          properties: {
              choices: {
                  type: Type.ARRAY,
                  description: "2 đến 3 lựa chọn sự kiện mới dựa trên gợi ý của người chơi.",
                  items: { type: Type.STRING }
              },
          },
          required: ['choices']
      };

      const params: { model: string; contents: string; config?: { systemInstruction?: string, responseMimeType?: string, responseSchema?: any } } = {
          model: 'gemini-2.5-flash',
          contents: prompt,
          config: {
              responseMimeType: 'application/json',
              responseSchema: choiceSchema
          }
      };

      if (worldContext.isNsfw) {
        params.config!.systemInstruction = nsfwSystemInstruction;
      }

      const response = await settingsHook.callGeminiWithRotation(service =>
        service.models.generateContent(params)
      );
      const data = JSON.parse(response.text);
      if (data.choices && data.choices.length > 0) {
        setChoices(prev => [...prev, ...data.choices]);
      }
      setCreativeEventPrompt('');

    } catch (error) {
      console.error("Failed to generate creative events:", error);
    } finally {
      setIsGeneratingCreativeEvents(false);
    }
  };


   const handleEventSelection = useCallback(async (event: string) => {
    if (!settingsHook.geminiService || !gameState) return;

    setIsTurnLoading(true);
    setChoices([]);
    setCustomAction('');

    try {
      let historyString = gameState.history.slice(-5).map(turn => {
        let turnString = `Lượt trước:\n${turn.storyText}`;
        if (turn.selectedEvent) {
          turnString = `Sự kiện đã xảy ra: "${turn.selectedEvent}"\nKết quả:\n${turn.storyText}`;
        }
        return turnString;
      }).join('\n---\n');
      
      const protagonistRule = muteProtagonistInnerWorld
        ? 'Tuyệt đối không được mô tả bất kỳ lời nói, suy nghĩ, cảm xúc, cảm giác, hay hành động nào của nhân vật chính. Hãy tường thuật câu chuyện như một người quan sát hoàn toàn tách biệt, chỉ mô tả sự kiện diễn ra và phản ứng của thế giới/nhân vật phụ xung quanh.'
        : 'Bạn có thể mô tả lời nói, suy nghĩ, và cảm xúc của nhân vật chính một cách tự do.';

      const prompt = `Hãy tiếp tục câu chuyện phiêu lưu tương tác.

**Bối cảnh câu chuyện (phải tuân thủ):**
- Thể loại: ${worldContext.genre || 'Bối cảnh chung'}
- Mô tả thế giới: ${worldContext.description}
Nếu nội dung không phù hợp với thể loại, đó là một thất bại.

**Quy tắc tường thuật:**
- Ngôi kể: ${narrativePerspective}.
- Độ dài: Viết một đoạn văn dài khoảng ${wordCountTarget} từ.
- Nhân vật chính: ${protagonistRule}

---
**Lịch sử lượt chơi (từ cũ nhất đến mới nhất):**
${historyString}
---
**SỰ KIỆN ĐƯỢC CHỌN:**
${event}
---
**Yêu cầu:**
- Nhiệm vụ của bạn là mô tả chi tiết sự kiện đã chọn diễn ra như thế nào và những gì xảy ra sau đó.
- Mô tả cách nhân vật chính quan sát, biết đến hoặc bị ảnh hưởng bởi sự kiện này.
- Viết hoàn toàn bằng tiếng Việt.`;
      
      const params: { model: string; contents: string; config?: { systemInstruction?: string } } = {
          model: 'gemini-2.5-flash',
          contents: prompt,
        };

        if (worldContext.isNsfw) {
          params.config = {
            systemInstruction: nsfwSystemInstruction
          };
        }
        
      const response = await settingsHook.callGeminiWithRotation(service =>
        service.models.generateContent(params)
      );
      const newStoryText = response.text;
      
      const newTurn: GameTurn = { selectedEvent: event, storyText: newStoryText };
      const newHistory = [...gameState.history, newTurn];

      const newGameState = {
        ...gameState,
        history: newHistory,
        // TODO: Update NPCs and Chronicle based on newStoryText
      };
      setGameState(newGameState);
      
      // Generate choices for the new turn
      await generateChoices(newHistory);

    } catch (error) {
      console.error("Failed to process player action:", error);
      // Re-enable choices if something fails
      generateChoices(gameState.history);
    } finally {
      setIsTurnLoading(false);
      if (autoHideActionPanel) {
        // This is a placeholder for logic to collapse the ActionPanel.
        // The ActionPanel itself controls its open state, this is tricky to implement from here.
        // For now, we'll leave it. A more robust solution might use a shared context or event bus.
      }
    }
  }, [settingsHook.geminiService, settingsHook.callGeminiWithRotation, gameState, worldContext, generateChoices, narrativePerspective, wordCountTarget, muteProtagonistInnerWorld, autoHideActionPanel]);

  // Game Initialization
  useEffect(() => {
    const initializeGame = async () => {
        if (!settingsHook.geminiService) return;

        if (loadedGameState) {
            // Loading a game
            setIsLoading(true);
            setGameState(loadedGameState);
            await generateChoices(loadedGameState.history);
            setIsLoading(false);
        } else {
            // Starting a new game
            setIsLoading(true);
            try {
              const characterGender = worldContext.character.gender === 'Tự định nghĩa'
                ? worldContext.character.customGender
                : worldContext.character.gender;

              const protagonistRule = muteProtagonistInnerWorld
                ? 'Tuyệt đối không được mô tả bất kỳ lời nói, suy nghĩ, cảm xúc, cảm giác, hay hành động nào của nhân vật chính. Hãy tường thuật câu chuyện như một người quan sát hoàn toàn tách biệt, chỉ mô tả sự kiện diễn ra và phản ứng của thế giới/nhân vật phụ xung quanh.'
                : 'Bạn có thể mô tả lời nói, suy nghĩ, và cảm xúc của nhân vật chính một cách tự do.';

              const prompt = `Nhiệm vụ của bạn là viết một đoạn văn mở đầu cho một trò chơi phiêu lưu tương tác.

**Bối cảnh câu chuyện (phải tuân thủ):**
- Thể loại: ${worldContext.genre || 'Bối cảnh chung'}
- Mô tả thế giới: ${worldContext.description}
Nếu đoạn mở đầu không phản ánh đúng thể loại, đó là một thất bại.

**Quy tắc tường thuật:**
- Ngôi kể: ${narrativePerspective}.
- Độ dài: Viết một đoạn văn dài khoảng ${wordCountTarget} từ.
- Nhân vật chính: ${protagonistRule}

**Thông tin Nhân vật chính:**
- Tên: ${worldContext.character.name}
- Giới tính: ${characterGender}

**Yêu cầu:**
- Viết một đoạn mở đầu hấp dẫn, giới thiệu nhân vật chính vào thế giới đã được định nghĩa.
- Thiết lập một tình huống hoặc vấn đề ban đầu cho nhân vật.
- Kết thúc bằng cách mô tả tình huống hiện tại, không đưa ra bất kỳ lựa chọn nào.
- Viết hoàn toàn bằng tiếng Việt.`;

              const params: { model: string; contents: string; config?: { systemInstruction?: string } } = {
                model: 'gemini-2.5-flash',
                contents: prompt,
              };

              if (worldContext.isNsfw) {
                params.config = {
                  systemInstruction: nsfwSystemInstruction
                };
              }

              const response = await settingsHook.callGeminiWithRotation(service =>
                service.models.generateContent(params)
              );
              const initialStoryText = response.text;
              
              const initialGameState: GameState = {
                worldContext: worldContext,
                history: [{ selectedEvent: null, storyText: initialStoryText }],
                npcs: [],
                chronicleHistory: [{ turnNumber: 1, timestamp: new Date().toLocaleTimeString('vi-VN'), isoTimestamp: new Date().toISOString(), summary: 'Bắt đầu cuộc phiêu lưu.' }]
              };

              setGameState(initialGameState);
              await generateChoices(initialGameState.history);
            } catch (error) {
              console.error("Failed to initialize game:", error);
            } finally {
              setIsLoading(false);
            }
        }
    };

    if (!gameInitialized.current) {
      gameInitialized.current = true;
      initializeGame();
    }
  }, []); // Run only once

  const TabButton: React.FC<{ tabId: string; currentTab: string; onClick: (tabId: any) => void; children: React.ReactNode }> = ({ tabId, currentTab, onClick, children }) => {
    const isActive = tabId === currentTab;
    return (
        <button
            onClick={() => onClick(tabId)}
            className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-bold uppercase tracking-wider transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#1d1526] focus:ring-[#e02585] ${
                isActive 
                    ? 'text-white bg-[#e02585] shadow-[0_0_8px_rgba(224,37,133,0.5)]' 
                    : 'text-[#a08cb6] bg-black/20 hover:bg-white/10'
            }`}
        >
            {children}
        </button>
    );
  };
  
  if (isLoading || !gameState) {
    return (
      <div className="relative h-screen bg-[#120c18] text-[#e8dff5] flex flex-col items-center justify-center p-4">
        <div className="absolute inset-0 theme-sensual-bg opacity-70"></div>
        <div className="relative text-center">
            <SparklesIcon isLoading={true} />
            <h1 className="text-2xl font-bold text-white mt-4 animate-pulse">Đang kiến tạo thế giới của bạn...</h1>
            <p className="text-[#a08cb6] mt-2">AI đang dệt nên những dòng chảy của số phận.</p>
        </div>
        <style>{`.theme-sensual-bg { background-image: radial-gradient(circle at top right, rgba(127, 59, 155, 0.4), transparent 40%), radial-gradient(circle at bottom left, rgba(224, 37, 133, 0.3), transparent 50%); }`}</style>
      </div>
    );
  }

  return (
    <>
      <div className="relative h-screen bg-[#120c18] text-[#e8dff5] flex flex-col p-2 sm:p-4 overflow-hidden">
        <div className="absolute inset-0 theme-sensual-bg opacity-70"></div>
        <style>{`
          .theme-sensual-bg { background-image: radial-gradient(circle at top right, rgba(127, 59, 155, 0.4), transparent 40%), radial-gradient(circle at bottom left, rgba(224, 37, 133, 0.3), transparent 50%); }
          .main-grid { grid-template-columns: 1fr minmax(300px, 22%); }
          .title-glow { animation: title-pulse 5s ease-in-out infinite; }
          @keyframes title-pulse { 0%, 100% { text-shadow: 0 0 5px #fff, 0 0 10px #e02585, 0 0 20px #e02585; } 50% { text-shadow: 0 0 8px #fff, 0 0 18px #e02585, 0 0 30px #e02585; } }
          @keyframes fade-in-fast { from { opacity: 0; } to { opacity: 1; } }
          .animate-fade-in-fast { animation: fade-in-fast 0.2s ease-out forwards; }
        `}</style>
        
        <header className="relative w-full flex-shrink-0 z-20 mb-2 sm:mb-4">
            <div className="flex justify-between items-center gap-2">
                <div className="flex items-center gap-3">
                    <h1 className="text-xl sm:text-2xl font-bold text-white tracking-wider title-glow">Sáng Thế Giả</h1>
                    <button
                        onClick={() => setIsGameSettingsModalOpen(true)}
                        className="text-[#a08cb6] hover:text-white transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#120c18] focus:ring-[#e02585] rounded-full p-1.5"
                        title="Cài đặt game"
                    >
                        <CogIcon />
                    </button>
                    <button
                        onClick={() => setIsSaveLoadModalOpen(true)}
                        className="text-[#a08cb6] hover:text-white transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#120c18] focus:ring-[#e02585] rounded-full p-1.5"
                        title="Lưu / Tải Game"
                    >
                        <SaveIcon />
                    </button>
                </div>
              <div className="flex items-center gap-2 sm:gap-4 flex-wrap justify-end">
                <ViewModeToggle viewMode={viewMode} setViewMode={setViewMode} disabled={false} />
                <Button onClick={onBackToMenu} variant="secondary" className="!py-2 !px-3 !text-xs sm:!text-sm">Thoát</Button>
              </div>
            </div>
        </header>

        <main className={`relative flex-grow w-full min-h-0 ${viewMode === 'desktop' ? 'grid main-grid gap-4' : 'flex flex-col'}`}>
          {/* Center Panel */}
          <div className="flex flex-col min-h-0 flex-grow">
              <div className="flex-grow bg-[#1d1526]/80 rounded-2xl overflow-y-auto p-6 min-h-0 border border-solid border-[#633aab]/70 shadow-[0_0_20px_rgba(99,58,171,0.4)] custom-scrollbar">
                  <StoryLog history={gameState.history} />
              </div>
              <div className="flex-shrink-0 pt-4">
                   <ActionPanel
                      choices={choices}
                      onChoice={handleEventSelection}
                      isLoading={isTurnLoading}
                      customAction={customAction}
                      onCustomActionChange={setCustomAction}
                      canRewrite={gameState.history.length > 1}
                      onRequestRewrite={() => { /* TODO */ }}
                      canCorrect={gameState.history.length > 1}
                      onRequestCorrection={() => { /* TODO */ }}
                      creativeEventPrompt={creativeEventPrompt}
                      onCreativeEventPromptChange={setCreativeEventPrompt}
                      onRequestCreativeEvents={handleGenerateCreativeEvents}
                      isGeneratingCreativeEvents={isGeneratingCreativeEvents}
                   />
              </div>
          </div>

          {/* Right Panel */}
          <div className={`${viewMode === 'desktop' ? 'flex flex-col h-full min-h-0' : `fixed z-40 inset-y-0 right-0 w-4/5 max-w-sm h-full transform transition-transform duration-300 ease-in-out ${isRightPanelOpen ? 'translate-x-0' : 'translate-x-full'}`}`}>
              <div className="bg-[#1d1526]/95 backdrop-blur-sm h-full w-full rounded-2xl border border-solid border-[#633aab]/70 shadow-[0_0_20px_rgba(99,58,171,0.4)] flex flex-col">
                  <div className="flex-shrink-0 flex overflow-hidden rounded-t-xl">
                      <TabButton tabId="npcs" currentTab={activeRightTab} onClick={setActiveRightTab}><UsersIcon className="h-5 w-5" /> <span>Hồ Sơ</span></TabButton>
                      <TabButton tabId="chronicle" currentTab={activeRightTab} onClick={setActiveRightTab}><ChronicleIcon /> <span>Biên Niên Ký</span></TabButton>
                  </div>
                  <div className="flex-grow min-h-0">
                      <div style={{ display: activeRightTab === 'npcs' ? 'block' : 'none' }} className="h-full">
                          <NpcCodex npcs={gameState.npcs} onToggleProtection={() => {}} onDeleteRequest={() => {}} onReorderNpc={() => {}} />
                      </div>
                      <div style={{ display: activeRightTab === 'chronicle' ? 'block' : 'none' }} className="h-full">
                          <ChroniclePanel history={gameState.chronicleHistory} />
                      </div>
                  </div>
              </div>
          </div>
        </main>

        {/* Mobile UI Elements */}
        {viewMode === 'mobile' && isRightPanelOpen && (
            <div className="fixed inset-0 bg-black/60 z-30 animate-fade-in-fast" onClick={() => { setIsRightPanelOpen(false); }} />
        )}
        {viewMode === 'mobile' && (
            <>
                <button onClick={() => setIsRightPanelOpen(true)} className="fixed z-20 top-1/2 -translate-y-1/2 right-0 bg-[#e02585] text-white p-2 rounded-l-lg shadow-lg" aria-label="Mở bảng NPC & Biên Niên Ký"><UsersIcon /></button>
            </>
        )}
      </div>
      <GameSettingsModal
        isOpen={isGameSettingsModalOpen}
        onClose={() => setIsGameSettingsModalOpen(false)}
        autoHideActionPanel={autoHideActionPanel}
        setAutoHideActionPanel={setAutoHideActionPanel}
        narrativePerspective={narrativePerspective}
        onNarrativePerspectiveChange={setNarrativePerspective}
        wordCountTarget={wordCountTarget}
        onWordCountChange={setWordCountTarget}
        muteProtagonistInnerWorld={muteProtagonistInnerWorld}
        onMuteProtagonistChange={setMuteProtagonistInnerWorld}
      />
      <SaveLoadModal
        isOpen={isSaveLoadModalOpen}
        onClose={() => setIsSaveLoadModalOpen(false)}
        onLoadGame={onBackToMenu} // This is a placeholder, loading from in-game is complex
        currentGameState={gameState}
      />
    </>
  );
};

export default GameScreen;