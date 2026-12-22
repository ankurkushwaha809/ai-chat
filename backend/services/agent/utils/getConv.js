import axios from "axios";

export const getConversationHistory = async (conversationId) => {
  const response = await axios.get(
    `${process.env.CHAT_SERVICE}/get-messages/${conversationId}`
  );

  return response.data;
};

export const getRecentConversationHistory = async (
  userId,
  currentConversationId
) => {
  const { data: conversations } = await axios.get(
    `${process.env.CHAT_SERVICE}/get-conversations`,
    {
      headers: {
        "x-user-id": userId
      }
    }
  );

  const previousConversations = conversations
    .filter(
      (conversation) =>
        String(conversation._id) !== String(currentConversationId)
    )
    .slice(0, 3);

  const histories = await Promise.all(
    previousConversations.map(async (conversation) => {
      const { data: messages } = await axios.get(
        `${process.env.CHAT_SERVICE}/get-messages/${conversation._id}`
      );

      return messages.map((message) => ({
        role: message.role,
        content: message.content,
        conversationTitle: conversation.title,
        createdAt: message.createdAt
      }));
    })
  );

  return histories
    .flat()
    .filter(
      (message) =>
        ["user", "assistant"].includes(message.role) &&
        typeof message.content === "string" &&
        message.content.trim()
    )
    .sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )
    .slice(-8)
    .map(({ role, content, conversationTitle }) => ({
      role,
      content: content.slice(0, 1500),
      conversationTitle
    }));
};
