import React, { useState } from 'react';
import ChoiceBox from './ChoiceBox';
import { ChevronDownIcon } from '../icons/ChevronDownIcon';
import InputField from '../ui/InputField';
import Button from '../ui/Button';
import { SparklesIcon } from '../icons/SparklesIcon';

interface ActionPanelProps {
    choices: string[];
    onChoice: (choice: string) => void;
    isLoading: boolean;
    customAction: string;
    onCustomActionChange: (action: string) => void;
    canRewrite: boolean;
    onRequestRewrite: () => void;
    canCorrect: boolean;
    onRequestCorrection: () => void;
    creativeEventPrompt: string;
    onCreativeEventPromptChange: (prompt: string) => void;
    onRequestCreativeEvents: () => void;
    isGeneratingCreativeEvents: boolean;
}

const ActionPanel: React.FC<ActionPanelProps> = (props) => {
    const [isOpen, setIsOpen] = useState(true);

    const handleCreativeSubmit = () => {
        if (!props.isGeneratingCreativeEvents) {
            props.onRequestCreativeEvents();
        }
    }

    return (
        <div className={`bg-[#1d1526]/80 rounded-2xl border border-solid border-[#633aab]/70 shadow-[0_0_20px_rgba(99,58,171,0.4)] transition-all duration-300 overflow-hidden ${isOpen ? 'p-4' : 'p-0'}`}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full flex justify-between items-center text-left transition-colors duration-300 ${isOpen ? 'pb-4' : 'p-4 hover:bg-white/5'}`}
            >
                <span className="font-rajdhani uppercase tracking-wider font-bold text-lg text-white">
                    {isOpen ? 'Sự kiện' : 'Hiển thị Bảng Sự kiện'}
                </span>
                <ChevronDownIcon className={`h-6 w-6 text-[#a08cb6] transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            
            <div className={`transition-all duration-500 ease-in-out ${isOpen ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'}`}>
                 <ChoiceBox 
                    choices={props.choices}
                    onChoice={props.onChoice}
                    isLoading={props.isLoading}
                    customAction={props.customAction}
                    onCustomActionChange={props.onCustomActionChange}
                    canRewrite={props.canRewrite}
                    onRequestRewrite={props.onRequestRewrite}
                    canCorrect={props.canCorrect}
                    onRequestCorrection={props.onRequestCorrection}
                />
                <div className="mt-4 pt-4 border-t border-[#3a2d47]/50">
                    <p className="text-sm text-center text-[#a08cb6] mb-2">Gợi ý cho AI để tạo thêm sự kiện:</p>
                    <div className="flex items-center gap-2">
                        <input
                            placeholder="Gợi ý... (VD: 'Một cuộc cãi vã ở quán trọ')"
                            value={props.creativeEventPrompt}
                            onChange={(e) => props.onCreativeEventPromptChange(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') handleCreativeSubmit(); }}
                            disabled={props.isLoading || props.isGeneratingCreativeEvents}
                            className="flex-grow w-full px-4 py-3 bg-[#120c18] border-2 border-[#3a2d47] rounded-lg text-white placeholder:text-[#a08cb6]/50 focus:outline-none focus:ring-2 focus:ring-[#e02585] focus:border-[#e02585] transition-all"
                        />
                         <Button
                            onClick={handleCreativeSubmit}
                            disabled={props.isLoading || props.isGeneratingCreativeEvents || !props.creativeEventPrompt.trim()}
                            className="!w-auto flex-shrink-0 !py-2.5 !px-4"
                            title="AI Sáng tạo Sự kiện"
                        >
                            <SparklesIcon isLoading={props.isGeneratingCreativeEvents} />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ActionPanel;
