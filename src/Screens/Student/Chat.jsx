import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import axiosWrapper from "../../utils/AxiosWrapper";

const formatName = (person = {}) =>
  [person.firstName, person.middleName, person.lastName].filter(Boolean).join(" ");

const Chat = () => {
  const [facultyList, setFacultyList] = useState([]);
  const [selectedFacultyId, setSelectedFacultyId] = useState("");
  const [messages, setMessages] = useState([]);
  const [conversationWith, setConversationWith] = useState(null);
  const [messageText, setMessageText] = useState("");
  const [loadingFaculty, setLoadingFaculty] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);

  const fetchFacultyList = useCallback(async () => {
    setLoadingFaculty(true);
    try {
      const response = await axiosWrapper.get("/chat/faculty-options");
      const list = response.data?.data || [];
      setFacultyList(list);
      if (list.length > 0) {
        setSelectedFacultyId((current) => current || list[0]._id);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load faculty");
    } finally {
      setLoadingFaculty(false);
    }
  }, []);

  const fetchMessages = useCallback(
    async (facultyId, showLoader = true) => {
      if (!facultyId) {
        setMessages([]);
        setConversationWith(null);
        return;
      }

      if (showLoader) {
        setLoadingMessages(true);
      }

      try {
        const response = await axiosWrapper.get(`/chat/student/${facultyId}`);
        setMessages(response.data?.data?.messages || []);
        setConversationWith(response.data?.data?.conversationWith || null);
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to load chat");
      } finally {
        if (showLoader) {
          setLoadingMessages(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    fetchFacultyList();
  }, [fetchFacultyList]);

  useEffect(() => {
    fetchMessages(selectedFacultyId);
  }, [selectedFacultyId, fetchMessages]);

  useEffect(() => {
    if (!selectedFacultyId) return undefined;

    const intervalId = setInterval(() => {
      fetchMessages(selectedFacultyId, false);
    }, 8000);

    return () => clearInterval(intervalId);
  }, [selectedFacultyId, fetchMessages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!selectedFacultyId || !messageText.trim()) {
      return;
    }

    setSendingMessage(true);
    try {
      const response = await axiosWrapper.post(`/chat/student/${selectedFacultyId}`, {
        text: messageText,
      });
      setMessages(response.data?.data || []);
      setMessageText("");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to send message");
    } finally {
      setSendingMessage(false);
    }
  };

  const selectedFaculty = useMemo(
    () => facultyList.find((item) => item._id === selectedFacultyId) || conversationWith,
    [facultyList, selectedFacultyId, conversationWith]
  );

  return (
    <div className="chat-screen grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 pb-10">
      <div className="chat-card bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-blue-600 to-indigo-600">
          <h2 className="text-lg font-semibold text-white">Choose Faculty</h2>
          <p className="text-sm text-blue-100">Start a chat with your branch faculty</p>
        </div>

        <div className="chat-list max-h-[580px] overflow-y-auto">
          {loadingFaculty ? (
            <div className="p-6 text-gray-500">Loading faculty...</div>
          ) : facultyList.length === 0 ? (
            <div className="p-6 text-gray-500">No faculty available right now.</div>
          ) : (
            facultyList.map((faculty) => {
              const isActive = selectedFacultyId === faculty._id;
              return (
                <button
                  key={faculty._id}
                  type="button"
                  onClick={() => setSelectedFacultyId(faculty._id)}
                  className={`chat-list-item w-full text-left px-5 py-4 border-b border-gray-100 transition ${
                    isActive ? "bg-blue-50 chat-list-item-active" : "hover:bg-gray-50"
                  }`}
                >
                  <div className="font-semibold text-gray-900">
                    {formatName(faculty)}
                  </div>
                  <div className="text-sm text-gray-600">{faculty.designation}</div>
                  <div className="text-xs text-gray-500 mt-1">{faculty.email}</div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="chat-card bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden min-h-[580px] flex flex-col">
        <div className="chat-header px-6 py-4 border-b border-gray-100 bg-gray-50">
          <h2 className="text-lg font-semibold text-gray-900">
            {selectedFaculty ? formatName(selectedFaculty) : "Faculty Chat"}
          </h2>
          <p className="text-sm text-gray-500">
            {selectedFaculty?.designation || "Select a faculty member to start chatting"}
          </p>
        </div>

        <div className="chat-messages flex-1 p-6 space-y-4 overflow-y-auto bg-gradient-to-b from-slate-50 to-white">
          {loadingMessages ? (
            <div className="text-gray-500">Loading messages...</div>
          ) : messages.length === 0 ? (
            <div className="text-gray-500">
              No messages yet. Send the first message to begin the conversation.
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message._id}
                className={`flex ${
                  message.senderType === "student" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-xl px-4 py-3 rounded-2xl shadow-sm ${
                    message.senderType === "student"
                      ? "bg-blue-600 text-white rounded-br-md"
                      : "chat-received-message bg-white border border-gray-200 text-gray-800 rounded-bl-md"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{message.text}</p>
                  <div
                    className={`mt-2 text-xs ${
                      message.senderType === "student"
                        ? "text-blue-100"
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
              placeholder="Type your message here..."
              className="flex-1 resize-none rounded-2xl border border-gray-200 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={!selectedFacultyId || sendingMessage || !messageText.trim()}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold disabled:opacity-50"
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
