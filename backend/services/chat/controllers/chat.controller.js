import Conversation from "../models/conversation.model.js";

export const createConversation = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const conversation = await Conversation.create({
      userId: userId
    });

    res.json(conversation);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


export const getConversations = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const conversations = await Conversation.find({
      userId: userId
    }).sort({
      updatedAt: -1
    });

    res.json(conversations);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};



import Message from "../models/message.model.js";

export const saveMessage = async (req, res) => {
  try {
    const { conversationId, role, content, images, attachment, artifacts } = req.body;

    const message = await Message.create({
      conversationId,
      role,
      images,
      content,
      attachment: attachment || null,
      artifacts: artifacts || []
    });

    await Conversation.findByIdAndUpdate(
      conversationId,
      { $set: { updatedAt: message.createdAt } },
      { timestamps: false }
    );

    res.json(message);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


export const getMessages = async (req, res) => {
  try {
    const messages = await Message.find({
      conversationId: req.params.id
    }).sort({
      createdAt: 1
    });

    res.json(messages);
    
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


export const updateConversation = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const { conversationId, title } = req.body;
    const conversation = await Conversation.findOneAndUpdate(
      { _id: conversationId, userId },
      { title: String(title || "").trim() || "New Chat" },
      { new: true }
    );

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found"
      });
    }

    res.json(conversation);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

export const deleteConversation = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const { id } = req.params;

    const conversation = await Conversation.findOneAndDelete({
      _id: id,
      userId
    });

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found"
      });
    }

    await Message.deleteMany({ conversationId: id });

    res.json({
      success: true,
      deletedId: id
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

export const truncateMessages = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const { conversationId, keepCount } = req.body;
    const safeKeepCount = Math.max(0, Number(keepCount) || 0);

    const conversation = await Conversation.findOne({
      _id: conversationId,
      userId
    });

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found"
      });
    }

    const messages = await Message.find({ conversationId })
      .sort({ createdAt: 1 })
      .select("_id");

    const idsToDelete = messages.slice(safeKeepCount).map((m) => m._id);

    if (idsToDelete.length > 0) {
      await Message.deleteMany({ _id: { $in: idsToDelete } });
    }

    res.json({
      success: true,
      deletedCount: idsToDelete.length
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};
