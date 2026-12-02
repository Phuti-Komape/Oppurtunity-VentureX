import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Send,
  X,
  ShieldCheck,
  User,
  Clock,
  Car,
  AlertCircle,
} from 'lucide-react';
import { Booking, Ride, UserProfile, ChatMessage } from '../types';
import { dbService } from '../services/supabase';
import { sanitizeChatMessage } from '../services/sanitizer';

interface RideChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking;
  ride: Ride;
  currentUser: UserProfile;
}

export const RideChatModal: React.FC<RideChatModalProps> = ({
  isOpen,
  onClose,
  booking,
  ride,
  currentUser,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Identify counterpart
  const isDriver = currentUser.id === ride.driverId;
  const otherPartyId = isDriver ? booking.passengerId : ride.driverId;
  const otherPartyName = isDriver ? booking.passengerName : ride.driverName;

  // Load existing messages and subscribe to Realtime updates
  useEffect(() => {
    if (!isOpen) return;

    // Initial load matching active participant
    const initial = dbService.getMessages(booking.id, currentUser.id);
    setMessages(initial);

    // Subscribe to realtime updates strictly matching currentUser
    const unsubscribe = dbService.subscribeToMessages(booking.id, (newMsg) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === newMsg.id)) return prev;
        return [...prev, newMsg];
      });
    }, currentUser.id);

    return () => {
      unsubscribe();
    };
  }, [isOpen, booking.id]);

  // Scroll to bottom on new message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice(null);

    // XSS Sanitization with DOMPurify
    const cleanText = sanitizeChatMessage(inputText);
    if (!cleanText) return;

    // Check if user is suspended/banned
    if (currentUser.isBanned) {
      setErrorNotice('Your account has been suspended from messaging due to a security violation.');
      return;
    }

    setIsSending(true);

    try {
      const sent = dbService.sendMessage({
        bookingId: booking.id,
        senderId: currentUser.id,
        receiverId: otherPartyId,
        senderName: currentUser.fullName,
        messageText: cleanText,
      });

      setMessages((prev) => {
        if (prev.some((m) => m.id === sent.id)) return prev;
        return [...prev, sent];
      });

      setInputText('');
    } catch (err: any) {
      setErrorNotice('Failed to transmit message across realtime channel.');
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[600px] max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white tracking-tight">
                  Chat with {otherPartyName}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                  {isDriver ? 'Passenger' : 'Verified Driver'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 flex items-center gap-1.5 mt-0.5">
                <Car className="w-3 h-3 text-amber-500" />
                <span>
                  {ride.origin.split(',')[0]} → {ride.destination.split(',')[0]} (Booking #{booking.id.slice(0, 6)})
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Security Notice */}
        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-between text-[11px] text-amber-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Scoped In-App Channel (Row Level Security & DOMPurify Active)</span>
          </div>
          <span className="text-[10px] text-zinc-400">WebSockets Realtime</span>
        </div>

        {/* Messages Body */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-zinc-950/40">
          {errorNotice && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorNotice}</span>
            </div>
          )}

          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-500 space-y-2">
              <MessageSquare className="w-10 h-10 opacity-30 text-amber-500" />
              <p className="text-xs">No messages in this ride thread yet.</p>
              <p className="text-[11px] text-zinc-600 max-w-xs">
                Coordinate pickup spots, landmarks, or timing updates securely before departure.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderId === currentUser.id;
              // Clean via DOMPurify before display
              const safeText = sanitizeChatMessage(msg.messageText);

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 mb-1 px-1">
                    <span>{msg.senderName}</span>
                    <span>•</span>
                    <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed break-words ${
                      isMine
                        ? 'bg-amber-500 text-slate-950 font-medium rounded-br-none shadow-sm'
                        : 'bg-zinc-800 text-zinc-100 rounded-bl-none border border-zinc-700/60'
                    }`}
                  >
                    {safeText}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSendMessage} className="p-3 border-t border-zinc-800 bg-zinc-950/80 flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type a safe message (DOMPurify sanitized)..."
            disabled={currentUser.isBanned || isSending}
            className="flex-1 px-4 py-2.5 bg-zinc-900 border border-zinc-700 rounded-xl text-white text-xs placeholder-zinc-500 focus:outline-none focus:border-amber-500 transition-colors disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isSending || currentUser.isBanned}
            className="p-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-black font-bold rounded-xl transition-colors shadow"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
