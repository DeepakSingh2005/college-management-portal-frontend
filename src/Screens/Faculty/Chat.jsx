import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import axiosWrapper from "../../utils/AxiosWrapper";

const formatName = (person = {}) =>
  [person.firstName, person.middleName, person.lastName].filter(Boolean).join(" ");

const Chat = () => {
  const [chatList, setChatList] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [conversationWith, setConversationWith] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);

  const fetchChatList = useCallback(async () => {
    setLoadingChats(true);
    try {
      const response = await axiosWrapper.get("/chat/faculty");
      const list = response.data?.data || [];
      setChatList(list);
      if (list.length > 0) {
        setSelectedStudentId((current) => current || list[0].student?._id);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load chats");
    } finally {
      setLoadingChats(false);
    }
  }, []);

  const fetchMessages = useCallback(async (studentId, showLoader = true) => {
    if (!studentId) {
      setMessages([]);
      setConversationWith(null);
      return;
    }

    if (showLoader) {
      setLoadingMessages(true);
    }

    try {
      const response = await axiosWrapper.get(`/chat/faculty/${studentId}`);
      setMessages(response.data?.data?.messages || []);
      setConversationWith(response.data?.data?.conversationWith || null);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load messages");
    } finally {
      if (showLoader) {
        setLoadingMessages(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchChatList();
  }, [fetchChatList]);

  useEffect(() => {
    fetchMessages(selectedStudentId);
  }, [selectedStudentId, fetchMessages]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      fetchChatList();
      if (selectedStudentId) {
        fetchMessages(selectedStudentId, false);
      }
    }, 8000);

    return () => clearInterval(intervalId);
  }, [fetchChatList, fetchMessages, selectedStudentId]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!selectedStudentId || !messageText.trim()) {
      return;
    }

    setSendingMessage(true);
    try {
      const response = await axiosWrapper.post(`/chat/faculty/${selectedStudentId}`, {
        text: messageText,
      });
      setMessages(response.data?.data || []);
      setMessageText("");
      fetchChatList();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to send message");
    } finally {
      setSendingMessage(false);
    }
  };

  const selectedStudent = useMemo(
    () => chatList.find((item) => item.student?._id === selectedStudentId)?.student || conversationWith,
    [chatList, selectedStudentId, conversationWith]
  );

  return (
    <div className="chat-screen grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 pb-10">
      <div className="chat-card bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-emerald-600 to-teal-600">
          <h2 className="text-lg font-semibold text-white">Student Chats</h2>
          <p className="text-sm text-emerald-100">Students who contacted you</p>
        </div>

        <div className="chat-list max-h-[580px] overflow-y-auto">
          {loadingChats ? (
            <div className="p-6 text-gray-500">Loading chats...</div>
          ) : chatList.length === 0 ? (
            <div className="p-6 text-gray-500">No student conversations yet.</div>
          ) : (
            chatList.map((item) => {
              const isActive = selectedStudentId === item.student?._id;
              return (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setSelectedStudentId(item.student?._id)}
                  className={`chat-list-item w-full text-left px-5 py-4 border-b border-gray-100 transition ${
                    isActive ? "bg-emerald-50 chat-list-item-active" : "hover:bg-gray-50"
                  }`}
                >
                  <div className="font-semibold text-gray-900">
                    {formatName(item.student)}
                  </div>
                  <div className="text-sm text-gray-600">
                    Semester {item.student?.semester}
                  </div>
                  <div className="text-xs text-gray-500 mt-1 line-clamp-2">
                    {item.lastMessage?.text || "No messages"}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="chat-card bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden min-h-[580px] flex flex-col">
        <div className="chat-header px-6 py-4 border-b border-gray-100 bg-gray-50">
          <h2 className="text-lg font-semibold text-gray-900">
            {selectedStudent ? formatName(selectedStudent) : "Student Chat"}
          </h2>
          <p className="text-sm text-gray-500">
            {selectedStudent ? selectedStudent.email : "Select a student conversation"}
          </p>
        </div>

        <div className="chat-messages flex-1 p-6 space-y-4 overflow-y-auto bg-gradient-to-b from-slate-50 to-white">
          {loadingMessages ? (
            <div className="text-gray-500">Loading messages...</div>
          ) : messages.length === 0 ? (
            <div className="text-gray-500">No messages available for this student.</div>
          ) : (
            messages.map((message) => (
              <div
                key={message._id}
                className={`flex ${
                  message.senderType === "faculty" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-xl px-4 py-3 rounded-2xl shadow-sm ${
                    message.senderType === "faculty"
                      ? "bg-emerald-600 text-white rounded-br-md"
                      : "chat-received-message bg-white border border-gray-200 text-gray-800 rounded-bl-md"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{message.text}</p>
                  <div
                    className={`mt-2 text-xs ${
                      message.senderType === "faculty"
                        ? "text-emerald-100"
                        : "text-gray-400"
                    }`}
                  >
                    {new Date(message.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSendMessage} className="chat-form p-4 border-t border-gray-100 bg-white">
          <div className="flex gap-3">
            <textarea
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              rows={2}
              placeholder="Reply to the student..."
              className="flex-1 resize-none rounded-2xl border border-gray-200 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={!selectedStudentId || sendingMessage || !messageText.trim()}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-semibold disabled:opacity-50"
            >
              {sendingMessage ? "Sending..." : "Send"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Chat;
