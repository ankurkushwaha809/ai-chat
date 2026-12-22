export const getCurrentUser = async (req, res) => {
  try {
    const { userId, email, avatar, name } = req.user;

    return res.status(200).json({
      success: true,
      user: {
        _id: userId,
        userId,
        email,
        avatar,
        name
      }
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
