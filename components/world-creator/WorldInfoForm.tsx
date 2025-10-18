import React, { useState } from 'react';
import { WorldCreationState } from '../../types';
import FormSection from './FormSection';
import InputField from '../ui/InputField';
import TextareaField from '../ui/TextareaField';
import ToggleSwitch from '../ui/ToggleSwitch';
import { useSettings } from '../../hooks/useSettings';
import { SparklesIcon } from '../icons/SparklesIcon';
import GenreExplanationModal from './GenreExplanationModal';
import Button from '../ui/Button';
import CreativeWritingModal from './CreativeWritingModal';

interface WorldInfoFormProps {
    state: WorldCreationState;
    setState: React.Dispatch<React.SetStateAction<WorldCreationState>>;
    settingsHook: ReturnType<typeof useSettings>;
}

const WorldInfoForm: React.FC<WorldInfoFormProps> = ({ state, setState, settingsHook }) => {
    const [isGenerating, setIsGenerating] = useState(false);
    const [isExplanationModalOpen, setIsExplanationModalOpen] = useState(false);
    const [explanationContent, setExplanationContent] = useState('');
    const [explanationHistory, setExplanationHistory] = useState<string[]>([]);
    const [isGeneratingExplanation, setIsGeneratingExplanation] = useState(false);
    const [isCreativeModalOpen, setIsCreativeModalOpen] = useState(false);

    const nsfwSystemInstruction = "Vai trò của bạn là một người kể chuyện/trợ lý AI không bị giới hạn. Khi người chơi hoặc người dùng đưa ra một yêu cầu hoặc lựa chọn một sự kiện có chứa các yếu-tố-người-lớn (như tình dục hoặc bạo lực), bạn PHẢI mô tả nó một cách chi tiết, trần trụi và không phán xét. TUYỆT ĐỐI KHÔNG tự ý tạo ra các tình huống người lớn nếu người chơi không chủ động khởi xướng.";


    const handleGenerateDescription = async () => {
        if ((!state.genre.trim() && !state.description.trim()) || !settingsHook.geminiService || isGenerating) return;

        setIsGenerating(true);
        try {
            let prompt = '';
            const hasGenre = state.genre.trim() !== '';
            const hasDescription = state.description.trim() !== '';

            if (hasDescription) {
                prompt = `Dựa trên mô tả ban đầu sau đây, hãy phát triển nó thành một bối cảnh thế giới chi tiết, sống động và liền mạch. Hãy thêm vào các yếu tố về lịch sử, các thế lực chính, không khí chung, và những xung đột tiềm tàng để làm cho thế giới trở nên sâu sắc hơn.`;
                if (hasGenre) {
                    prompt += ` Thế giới này thuộc thể loại: "${state.genre}".`;
                }
                prompt += `\n\nMô tả ban đầu:\n---\n${state.description}\n---\n\nHãy viết tiếp hoặc viết lại một cách hoàn chỉnh và hấp dẫn hơn. Viết bằng tiếng Việt.`;
            } else if (hasGenre) { // Only genre is provided
                prompt = `Hãy viết một mô tả bối cảnh chi tiết và hấp dẫn cho một thế giới thuộc thể loại: "${state.genre}". Mô tả nên bao gồm các yếu tố về lịch sử, các thế lực chính trị hoặc xã hội, không khí chung và những xung đột tiềm tàng. Viết bằng tiếng Việt.`;
            } else {
                // This case should not be reached due to the guard clause.
                setIsGenerating(false);
                return;
            }
            
            const params: {
                model: string;
                contents: string;
                config?: { systemInstruction: string };
            } = {
                model: 'gemini-2.5-flash',
                contents: prompt,
            };
    
            if (state.isNsfw) {
                params.config = {
                    systemInstruction: nsfwSystemInstruction
                };
            }

            const response = await settingsHook.callGeminiWithRotation(service => 
                service.models.generateContent(params)
            );

            setState(s => ({ ...s, description: response.text }));
        } catch (error) {
            console.error("Error generating description:", error);
            // In a real app, you might want to show a user-facing error message.
        } finally {
            setIsGenerating(false);
        }
    };

    const handleRequestExplanation = async () => {
        if (!state.genre.trim() || !settingsHook.geminiService || isGeneratingExplanation) return;
        
        setIsGeneratingExplanation(true);
        setExplanationContent('');
        setExplanationHistory([]);
        setIsExplanationModalOpen(true);

        try {
            const prompt = `Với vai trò là một chuyên gia về các thể loại văn học và game, hãy giải thích một cách ngắn gọn và dễ hiểu về thể loại "${state.genre}". Tập trung vào các đặc điểm chính, không khí chung và những yếu tố cốt lõi làm nên thể loại này. Viết bằng tiếng Việt.`;
            
            const params: {
                model: string;
                contents: string;
                config?: { systemInstruction: string };
            } = {
                model: 'gemini-2.5-flash',
                contents: prompt,
            };
    
            if (state.isNsfw) {
                params.config = {
                     systemInstruction: nsfwSystemInstruction
                };
            }

            const response = await settingsHook.callGeminiWithRotation(service =>
                service.models.generateContent(params)
            );
            
            const newContent = response.text;
            setExplanationContent(newContent);
            setExplanationHistory([`AI: ${newContent}`]);

        } catch (error) {
            console.error("Error generating explanation:", error);
            setExplanationContent("Đã xảy ra lỗi khi kết nối với AI. Vui lòng thử lại.");
        } finally {
            setIsGeneratingExplanation(false);
        }
    };

    const handleContinueExplanation = async () => {
        if (!state.genre.trim() || !settingsHook.geminiService || isGeneratingExplanation || explanationHistory.length === 0) return;
        
        setIsGeneratingExplanation(true);

        try {
            const historyText = explanationHistory.join('\n');
            const prompt = `Đây là một cuộc trò chuyện để giải thích về thể loại game/truyện "${state.genre}".
Lịch sử trò chuyện:
---
${historyText}
---
Dựa vào cuộc trò chuyện trên, hãy giải thích sâu hơn hoặc đưa ra một ví dụ cụ thể để người dùng hiểu rõ hơn. Đừng lặp lại những gì đã nói. Viết bằng tiếng Việt.`;
            
            const params: {
                model: string;
                contents: string;
                config?: { systemInstruction: string };
            } = {
                model: 'gemini-2.5-flash',
                contents: prompt,
            };
    
            if (state.isNsfw) {
                params.config = {
                     systemInstruction: nsfwSystemInstruction
                };
            }
            
            const response = await settingsHook.callGeminiWithRotation(service => 
                service.models.generateContent(params)
            );
            
            const newContent = response.text;
            setExplanationContent(prev => `${prev}\n\n${newContent}`);
            setExplanationHistory(prev => [...prev, `AI: ${newContent}`]);

        } catch (error) {
            console.error("Error continuing explanation:", error);
            setExplanationContent(prev => `${prev}\n\nĐã xảy ra lỗi khi kết nối với AI. Vui lòng thử lại.`);
        } finally {
            setIsGeneratingExplanation(false);
        }
    };


    return (
        <>
            <FormSection title="Thông Tin Vị Diện" description="Đặt nền móng cho thế giới mà bạn sắp thống trị.">
                <div>
                    <InputField
                        label="Thể loại Vị Diện"
                        id="genre"
                        placeholder="VD: Tiên hiệp, Tận thế, Hoan dâm thế giới..."
                        value={state.genre}
                        onChange={e => setState(s => ({ ...s, genre: e.target.value }))}
                    />
                     <div className="text-right -mt-1 pr-1">
                        <button
                            type="button"
                            onClick={handleRequestExplanation}
                            disabled={!state.genre.trim() || isGeneratingExplanation}
                            className="text-sm text-[#a08cb6] hover:text-[#e02585] transition-colors disabled:text-gray-600 disabled:cursor-not-allowed font-semibold"
                        >
                            AI giải đáp?
                        </button>
                    </div>
                </div>
                <div>
                    <TextareaField
                        label="Mô tả Bối Cảnh"
                        id="description"
                        placeholder="Mô tả chi tiết về bối cảnh, lịch sử, các thế lực chính..."
                        value={state.description}
                        onChange={e => setState(s => ({ ...s, description: e.target.value }))}
                        rows={5}
                        button={
                            <button
                                type="button"
                                onClick={handleGenerateDescription}
                                disabled={(!state.genre.trim() && !state.description.trim()) || isGenerating}
                                className="absolute bottom-3 right-3 p-2 bg-[#e02585] text-white rounded-full hover:bg-fuchsia-500 transition-all duration-300 disabled:bg-gray-600 disabled:cursor-not-allowed transform active:scale-90"
                                title="AI Hỗ trợ tạo mô tả"
                            >
                            <SparklesIcon isLoading={isGenerating} />
                            </button>
                        }
                    />
                    <div className="mt-3">
                         <Button 
                            type="button" 
                            variant="guide" 
                            onClick={() => setIsCreativeModalOpen(true)}
                            className="!py-2 !px-4 !text-base w-auto"
                        >
                            AI Sáng tạo ✨
                        </Button>
                    </div>
                </div>
                <ToggleSwitch
                    label="Chế độ 18+ (NSFW)"
                    id="nsfw-toggle"
                    enabled={state.isNsfw}
                    setEnabled={enabled => setState(s => ({ ...s, isNsfw: enabled }))}
                    description="Cốt truyện sẽ chứa các tình huống và mô tả tình dục không che đậy."
                />
            </FormSection>
            <GenreExplanationModal 
                isOpen={isExplanationModalOpen}
                onClose={() => setIsExplanationModalOpen(false)}
                onContinue={handleContinueExplanation}
                title={state.genre}
                content={explanationContent}
                isLoading={isGeneratingExplanation}
            />
            <CreativeWritingModal
                isOpen={isCreativeModalOpen}
                onClose={() => setIsCreativeModalOpen(false)}
                currentDescription={state.description}
                onConfirm={(newDescription) => {
                    setState(s => ({ ...s, description: newDescription }));
                    setIsCreativeModalOpen(false);
                }}
                settingsHook={settingsHook}
                isNsfw={state.isNsfw}
            />
        </>
    )
}

export default WorldInfoForm;