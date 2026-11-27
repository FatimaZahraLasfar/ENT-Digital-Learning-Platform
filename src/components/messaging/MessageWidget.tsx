import React, { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import ChatWindow from "@/components/messaging/ChatWindow";

const MessageWidget: React.FC = () => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) return null;

  return (
    <div className="fixed bottom-8 right-8 z-50">
      <Button
        onClick={() => setIsChatOpen(!isChatOpen)}
        className="h-16 w-16 rounded-full bg-[#2a5086] hover:bg-[#259056] shadow-xl border-2 border-white transition-all transform hover:scale-105"
        aria-label={isChatOpen ? "Fermer le chat" : "Ouvrir le chat"}
      >
        {isChatOpen ? (
          <X size={28} className="text-white" />
        ) : (
          <MessageCircle size={28} className="text-white" />
        )}
      </Button>

      {isChatOpen && (
        <div className="fixed bottom-32 right-8 w-96 h-[600px] bg-white rounded-xl shadow-2xl border-2 border-[#2a5086]/20 overflow-hidden flex flex-col transition-all animate-in fade-in-80">
          <div className="bg-[#2a5086] text-white p-4 flex justify-between items-center border-b-2 border-[#259056]/30">
            <div>
              <h2 className="text-lg font-bold">Assistant ESTS</h2>
              <p className="text-xs opacity-90">Service d'assistance numérique</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 hover:bg-[#259056]/20 rounded-lg"
              onClick={() => setIsChatOpen(false)}
            >
              <X size={20} className="text-white hover:text-[#259056]" />
            </Button>
          </div>
          <ChatWindow />
        </div>
      )}
    </div>
  );
};

export default MessageWidget;