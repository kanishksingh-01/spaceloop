import React from 'react';

interface HostInquiriesPanelProps {
  inquiries: any[];
  replyingInquiryId: number | null;
  setReplyingInquiryId: (id: number | null) => void;
  replyText: string;
  setReplyText: (text: string) => void;
  sendingReply: boolean;
  onSendReply: (inquiryId: number) => void;
}

export const HostInquiriesPanel: React.FC<HostInquiriesPanelProps> = ({
  inquiries,
  replyingInquiryId,
  setReplyingInquiryId,
  replyText,
  setReplyText,
  sendingReply,
  onSendReply,
}) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 floating-container">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Guest Space Inquiries</h2>
          <p className="text-xs text-slate-400">
            Direct questions from seekers with automated AI responses grounded in your property amenities.
          </p>
        </div>
        {inquiries.length > 0 && (
          <span className="text-xs font-bold text-indigo-400">
            {inquiries.length} {inquiries.length === 1 ? 'inquiry' : 'inquiries'}
          </span>
        )}
      </div>

      {inquiries.length === 0 ? (
        <div className="py-8 text-center text-slate-500 text-xs">
          No seeker inquiries received yet. Direct questions about your listing's amenities, quietness, and WiFi will appear here.
        </div>
      ) : (
        <div className="space-y-3">
          {inquiries.map((inq: any) => (
            <div key={inq.id} className="p-4 bg-slate-950 border border-slate-800/80 rounded-2xl floating-interactive">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-amber-400">Space #{inq.space_id} Inquiry</span>
                <span className="text-[10px] text-slate-500">{new Date(inq.created_at).toLocaleDateString()}</span>
              </div>
              <div className="text-xs font-semibold text-white mb-2">Q: {inq.question}</div>
              {inq.ai_response && (
                <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl mb-2">
                  <div className="text-[10px] font-bold text-indigo-300 mb-0.5">🤖 AI Instant Answer:</div>
                  <div className="text-xs text-slate-300 leading-relaxed">{inq.ai_response}</div>
                </div>
              )}
              {inq.response ? (
                <div className="p-3 bg-emerald-950/30 border border-emerald-500/20 rounded-xl">
                  <div className="text-[10px] font-bold text-emerald-400 mb-0.5">👤 Your Host Response:</div>
                  <div className="text-xs text-slate-300">{inq.response}</div>
                </div>
              ) : replyingInquiryId === inq.id ? (
                <div className="space-y-2 mt-2 pt-2 border-t border-slate-800">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write your host reply to this seeker..."
                    className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                    rows={2}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={sendingReply || !replyText.trim()}
                      onClick={() => onSendReply(inq.id)}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg transition disabled:opacity-50"
                    >
                      {sendingReply ? 'Sending...' : 'Send Answer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingInquiryId(null);
                        setReplyText('');
                      }}
                      className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-900">
                  <span className="text-[11px] text-emerald-400 flex items-center gap-1.5">
                    <span>✓ Answered automatically via AI Space Inspector metadata</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyingInquiryId(inq.id);
                      setReplyText('');
                    }}
                    className="text-[11px] text-indigo-400 hover:text-indigo-300 font-bold underline"
                  >
                    Add Personal Host Reply
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
