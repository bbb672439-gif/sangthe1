import React from 'react';
import Modal from '../ui/Modal';
import ToggleSwitch from '../ui/ToggleSwitch';
import Button from '../ui/Button';
import { NarrativePerspective } from '../../types';

interface GameSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  autoHideActionPanel: boolean;
  setAutoHideActionPanel: (enabled: boolean) => void;
  narrativePerspective: NarrativePerspective | undefined;
  onNarrativePerspectiveChange: (perspective: NarrativePerspective) => void;
  wordCountTarget: number;
  onWordCountChange: (count: number) => void;
  muteProtagonistInnerWorld: boolean;
  onMuteProtagonistChange: (enabled: boolean) => void;
}

const perspectiveDescriptions: Record<NarrativePerspective, { title: string; text: string; special?: string }> = {
  'Nhãn Quan Toàn Tri': {
    title: 'Nhãn Quan Toàn Tri (Khuyến khích)',
    text: 'Bạn sẽ theo chân nhân vật chính (ngôi thứ ba giới hạn), nhưng đôi khi, AI sẽ hé lộ những "cảnh cắt" đặc biệt về các sự kiện, suy nghĩ và bí mật mà nhân vật của bạn không hề hay biết, tạo ra sự kịch tính và chiều sâu cho cốt truyện.',
    special: 'Các "cảnh cắt" này sẽ được hiển thị trong một khung riêng biệt với biểu tượng con mắt (👁️) để bạn dễ dàng nhận ra.',
  },
  'Ngôi thứ ba Giới hạn': {
    title: 'Ngôi thứ ba Giới hạn',
    text: 'Câu chuyện được kể qua góc nhìn của nhân vật chính. Bạn chỉ biết những gì nhân vật của bạn biết, thấy, và cảm nhận. Một trải nghiệm nhập vai cổ điển.',
  },
  'Ngôi thứ hai': {
    title: 'Ngôi thứ hai',
    text: 'AI sẽ kể chuyện trực tiếp với bạn, sử dụng đại từ "Bạn". Đây là lối kể chuyện nhập vai sâu, khiến bạn cảm thấy mình thực sự là nhân vật chính.',
  },
  'Ngôi thứ ba Toàn tri': {
    title: 'Ngôi thứ ba Toàn tri (Cũ)',
    text: 'Người kể chuyện biết mọi thứ. AI có thể mô tả suy nghĩ và hành động của bất kỳ nhân vật nào, ở bất kỳ đâu, và lồng ghép chúng trực tiếp vào dòng tự sự chính.',
  },
};

const WORD_COUNT_OPTIONS = [100, 300, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000];

const GameSettingsModal: React.FC<GameSettingsModalProps> = ({ 
  isOpen, 
  onClose, 
  autoHideActionPanel, 
  setAutoHideActionPanel,
  narrativePerspective,
  onNarrativePerspectiveChange,
  wordCountTarget,
  onWordCountChange,
  muteProtagonistInnerWorld,
  onMuteProtagonistChange,
}) => {
  
  const handleOpenGuide = () => {
    const guideUrl = 'https://docs.google.com/document/d/1xqN7Qmy7XV3X7P0wNjHsZcN-6kxHnPXi-c-FXT5cfuM/edit?tab=t.0';
    window.open(guideUrl, '_blank', 'noopener,noreferrer');
  };

  const currentDescription = narrativePerspective ? perspectiveDescriptions[narrativePerspective] : null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Cài Đặt Trong Game" size="lg">
      <div className="space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar pr-3">
        
        <div>
            <h3 className="text-xl font-rajdhani uppercase tracking-wider font-bold text-white mb-4">Kiểm Soát Tường Thuật AI</h3>
            <div className="p-4 bg-[#2a2135] rounded-lg space-y-5">
                <div>
                    <label htmlFor="word-count-target" className="block text-sm font-medium text-[#e8dff5] mb-2">Độ dài Nội dung (Số từ mục tiêu)</label>
                    <select
                        id="word-count-target"
                        value={wordCountTarget}
                        onChange={e => onWordCountChange(Number(e.target.value))}
                        className="w-full px-4 py-3 bg-[#120c18] border-2 border-[#3a2d47] rounded-lg text-white placeholder:text-[#a08cb6]/50 focus:outline-none focus:ring-2 focus:ring-[#e02585] focus:border-[#e02585] transition-all"
                    >
                       {WORD_COUNT_OPTIONS.map(count => (
                         <option key={count} value={count}>{count} từ</option>
                       ))}
                    </select>
                    <p className="text-xs text-[#a08cb6] mt-2">AI sẽ cố gắng viết nội dung có độ dài gần với mức bạn chọn.</p>
                </div>
                <ToggleSwitch
                    id="mute-protagonist"
                    label="Tắt Nội tâm Nhân vật chính"
                    description="AI sẽ không mô tả bất kỳ lời nói, suy nghĩ, cảm xúc, cảm giác hay hành động nào của nhân vật chính."
                    enabled={muteProtagonistInnerWorld}
                    setEnabled={onMuteProtagonistChange}
                />
            </div>
        </div>

        <div>
            <h3 className="text-xl font-rajdhani uppercase tracking-wider font-bold text-white mb-4">Giao Diện & Ngôi kể</h3>
            <div className="p-4 bg-[#2a2135] rounded-lg space-y-5">
                <ToggleSwitch
                    id="auto-hide-panel-toggle"
                    label="Tự động ẩn Bảng Sự kiện"
                    description="Tự động thu gọn bảng lựa chọn sau khi bạn chọn một sự kiện."
                    enabled={autoHideActionPanel}
                    setEnabled={setAutoHideActionPanel}
                />
                 <div>
                    <label htmlFor="narrative-perspective-ingame" className="block text-sm font-medium text-[#e8dff5] mb-2">Ngôi kể</label>
                    <select
                        id="narrative-perspective-ingame"
                        value={narrativePerspective}
                        onChange={e => onNarrativePerspectiveChange(e.target.value as NarrativePerspective)}
                        className="w-full px-4 py-3 bg-[#120c18] border-2 border-[#3a2d47] rounded-lg text-white placeholder:text-[#a08cb6]/50 focus:outline-none focus:ring-2 focus:ring-[#e02585] focus:border-[#e02585] transition-all"
                        disabled={!narrativePerspective}
                    >
                        <option value="Nhãn Quan Toàn Tri">Nhãn Quan Toàn Tri (Khuyến khích)</option>
                        <option value="Ngôi thứ ba Giới hạn">Ngôi thứ ba Giới hạn</option>
                        <option value="Ngôi thứ hai">Ngôi thứ hai</option>
                        <option value="Ngôi thứ ba Toàn tri">Ngôi thứ ba Toàn tri (Cũ)</option>
                    </select>
                    
                    {currentDescription && (
                      <div className="mt-3 p-3 bg-black/20 rounded-lg border border-[#e02585]/30 transition-all duration-300 animate-fade-in-fast">
                          <p className="text-sm font-semibold text-[#e02585]">{currentDescription.title}</p>
                          <p className="text-xs text-gray-300 mt-1">{currentDescription.text}</p>
                          {currentDescription.special && (
                              <p className="text-xs text-amber-300 mt-2 font-bold">[ĐIỂM ĐẶC BIỆT] {currentDescription.special}</p>
                          )}
                      </div>
                    )}
                    
                    <p className="text-xs text-[#a08cb6] mt-2">Thay đổi ngôi kể sẽ có hiệu lực từ lượt tiếp theo.</p>
                </div>
            </div>
        </div>

        <div>
            <h3 className="text-xl font-rajdhani uppercase tracking-wider font-bold text-white mb-4">Trợ Giúp</h3>
            <div className="p-4 bg-[#2a2135] rounded-lg space-y-3">
                <p className="text-sm text-[#a08cb6]">Truy cập tài liệu hướng dẫn chi tiết về cơ chế trò chơi, các mẹo và thủ thuật để có trải nghiệm tốt nhất.</p>
                <Button onClick={handleOpenGuide} variant="guide">
                    Mở Hướng dẫn
                </Button>
            </div>
        </div>
        
      </div>
      <div className="pt-6 mt-4 border-t border-[#e02585]/30">
           <Button onClick={onClose} variant="secondary" className="w-full">
             Đóng
           </Button>
        </div>
       <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #633aab;
          border-radius: 10px;
        }
        @keyframes fade-in-fast {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in-fast {
          animation: fade-in-fast 0.3s ease-out forwards;
        }
      `}</style>
    </Modal>
  );
};

export default GameSettingsModal;