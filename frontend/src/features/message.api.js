import api from "../utils/axios";

export const getMessages = async (conversationId) => {
  const { data } = await api.get(`/api/chat/get-messages/${conversationId}`);
  return data;
};

export const truncateMessages = async (conversationId, keepCount) => {
  const { data } = await api.post("/api/chat/truncate-messages", {
    conversationId,
    keepCount
  });
  return data;
};
